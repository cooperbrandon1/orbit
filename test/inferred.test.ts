import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, stringify } from "yaml";
import { memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { validate } from "../src/validate.js";
import { diffRepos } from "../src/diff.js";
import { coverage } from "../src/coverage.js";
import { contextMarkdown, questions } from "../src/commands.js";
import { whySentences } from "../src/why.js";
import { applyCall, StampError } from "../src/stamp.js";
import { corroboration, inferredNote } from "../src/sources.js";
import { TRUST_WORDS, trustOf } from "../src/model.js";

// Inferred knowledge: read out of code or documents by an agent, and nobody has said it yet. A cold start for a map
// of a system nobody documented, kept apart from what people said by its own trust word.

const ON = "2026-12-14";
const CONFIG = { review: { require_source: true, require_reviewer: true } };

const guessed = (more: Record<string, unknown> = {}) => ({
  id: "use_case:reindex",
  type: "use_case",
  title: "Rebuild product search",
  status: "proposed",
  summary: "Rebuilds the search index for a store's products.",
  review: { author: "sam", evidence: "inferred", sources: ["code:shop/src/Admin/Reindex.cs#Run"] },
  links: [{ to: "persona:shopper", type: "serves", status: "proposed", evidence: "inferred" }],
  ...more,
});
const code = (more: Record<string, unknown> = {}) => ({
  id: "implementation:reindex",
  type: "implementation",
  title: "Reindex job",
  status: "proposed",
  summary: "Rebuilds the index.",
  paths: ["src/Admin/Reindex.cs"],
  review: { author: "sam", sources: ["code:shop/src/Admin/Reindex.cs"] },
  links: [{ to: "use_case:reindex", type: "realizes", status: "proposed", evidence: "inferred" }],
  ...more,
});
const errors = (docs: Record<string, unknown>[]) => validate(memRepo(docs)).filter((p) => p.level === "error").map((p) => p.message);
const warnings = (docs: Record<string, unknown>[]) => validate(memRepo(docs)).filter((p) => p.level === "warning").map((p) => p.message);

test("a proposed node read out of code is Inferred, weaker than Unreviewed and Needs re-check", () => {
  assert.equal(trustOf({ status: "proposed", review: { evidence: "inferred" } }), "inferred");
  assert.equal(TRUST_WORDS.inferred, "Inferred");
  assert.equal(trustOf({ status: "proposed", review: {} }), "unreviewed");
  // A rejected guess is known false like anything else.
  assert.equal(trustOf({ status: "contradicted", review: { evidence: "inferred" } }), "known-false");
});

test("the why sentence through a guess carries Inferred", () => {
  const g = new Graph(memRepo([persona(), guessed(), code()]));
  const { whys } = whySentences(g, "implementation:reindex");
  assert.equal(whys[0].trust, "inferred");
});

test("validate: inferred knowledge stays proposed, cites what it was read from, and objectives never come from code", () => {
  assert.deepEqual(errors([persona(), guessed()]), []);
  assert.ok(errors([persona(), guessed({ status: "confirmed", review: { author: "sam", reviewed_by: ["rosa"], evidence: "inferred", sources: ["code:x"] } })]).some((m) => m.includes("can't be confirmed as it is")));
  assert.ok(errors([persona(), guessed({ review: { author: "sam", evidence: "inferred" } })]).some((m) => m.includes("needs `review.sources`")));
  assert.ok(errors([persona(), guessed({ review: { author: "sam", evidence: "guessed", sources: ["code:x"] } })]).some((m) => m.includes("only `inferred`")));
  const objective = (sources: string[]) => ({ id: "objective:speed", type: "objective", title: "Fast search", status: "proposed", summary: "Search stays fast.", review: { author: "sam", evidence: "inferred", sources } });
  assert.ok(errors([objective(["code:shop/src/Search.cs"])]).some((m) => m.includes("can't be read out of code")));
  assert.deepEqual(errors([objective(["doc:wiki/Strategy#goals@2025-01-10", "code:shop/src/Search.cs"])]), []);
  // Once a person said it, the inferred mark is out of date.
  assert.ok(warnings([persona(), guessed({ review: { author: "sam", evidence: "inferred", sources: ["code:x", "interview:2026-12-14-rosa"] } })]).some((m) => m.includes("isn't inferred any more")));
});

test("confirm refuses a guess; override puts it on a person's word and clears the mark; reject records it false", () => {
  const n = guessed();
  const node = memRepo([persona(), n]).nodes.find((x) => x.id === n.id)!;
  const text = stringify(n);
  assert.throws(() => applyCall(text, node, { kind: "confirm", by: "rosa" }, ON, CONFIG), (e: unknown) => e instanceof StampError && /Nobody has said Rebuild product search yet/.test(e.message));
  const over = parse(applyCall(text, node, { kind: "override", by: "rosa", reason: "I run the rebuild every quarter.", set: {} }, ON, CONFIG).text);
  assert.equal(over.status, "confirmed");
  assert.equal(over.review.author, "rosa");
  assert.equal(over.review.evidence, undefined);
  const rej = parse(applyCall(text, node, { kind: "reject", by: "rosa", reason: "Nobody uses that screen; it's left over from 2019." }, ON, CONFIG).text);
  assert.equal(rej.status, "contradicted");
});

test("diff: taking the inferred mark off needs a person's words or their call", () => {
  const base = memRepo([persona(), guessed()]);
  const quietly = memRepo([persona(), guessed({ review: { author: "sam", sources: ["code:shop/src/Admin/Reindex.cs#Run"] } })]);
  assert.ok(diffRepos(base, quietly, "sam").problems.some((p) => p.level === "error" && p.message.includes("a person stands behind it now")));
  const said = memRepo([persona(), guessed({ review: { author: "rosa", sources: ["code:shop/src/Admin/Reindex.cs#Run", "interview:2026-12-14-rosa"] } })]);
  assert.deepEqual(diffRepos(base, said, "sam").problems.filter((p) => p.level === "error"), []);
});

test("coverage counts what a use case read from the code explains, and never counts it as something a person stands behind", () => {
  const c = coverage(new Graph(memRepo([persona(), guessed(), code()])));
  assert.equal(c.codeToPersona.hit, 1);
  assert.deepEqual(c.darkCode, []);
  assert.deepEqual([c.reviewed.hit, c.reviewed.total], [0, 2]);
  assert.deepEqual([c.useCasesWithWhy.hit, c.useCasesWithWhy.total], [0, 1]);
});

test("gaps ask whether each guess is right, best supported first, routed to the owner and never to the author", () => {
  const two = guessed({
    id: "use_case:order-catering",
    title: "Order catering",
    owner: "rosa",
    review: { author: "sam", evidence: "inferred", sources: ["code:shop/src/Catering/Order.cs", "doc:wiki/Catering/Orders#ordering@2024-03-02"] },
  });
  const qs = questions(new Graph(memRepo([persona(), guessed(), two, code()]))).filter((q) => q.kind === "Inferred");
  assert.deepEqual(qs.map((q) => q.about), ["use_case:order-catering", "use_case:reindex"]);
  assert.equal(qs[0].routeTo, "rosa");
  assert.equal(qs[1].routeTo, undefined);
  assert.match(qs[0].text, /read from a document and code/);
  // A guess asks one question. What it is missing comes after someone says it is right.
  const all = questions(new Graph(memRepo([persona(), guessed(), code()])));
  assert.ok(!all.some((q) => q.about === "use_case:reindex" && q.kind !== "Inferred"));
  assert.ok(!all.some((q) => q.kind === "Dark code"));
});

test("corroboration counts separate documents once each and code once", () => {
  const n = memRepo([persona(), guessed({ review: { author: "sam", evidence: "inferred", sources: ["code:a/x.cs", "code:a/y.cs", "doc:wiki/A#one@2024-01-01", "doc:wiki/A#two@2024-01-01", "doc:wiki/B@2023-05-01"] } })]).nodes.find((x) => x.id === "use_case:reindex")!;
  assert.equal(corroboration(n), 3);
  assert.equal(inferredNote(n), "read from 2 documents and code");
});

test("context tells an agent to treat Inferred as a guess and says what it was read from", () => {
  const md = contextMarkdown(new Graph(memRepo([persona(), guessed(), code()])), ["implementation:reindex"]);
  assert.match(md, /Treat Inferred as a guess/);
  assert.match(md, /Use case: Rebuild product search \(Inferred, read from code\)/);
});
