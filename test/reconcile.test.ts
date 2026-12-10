import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { validate } from "../src/validate.js";
import { diffAgainst, diffRepos } from "../src/diff.js";
import { similar, similarMarkdown, touchedBetween, COMMENT_MARKER } from "../src/similar.js";
import { distinct, merge, MergeError } from "../src/merge.js";

const useCase = (slug: string, serves: string[], more: Record<string, unknown> = {}) => ({
  id: `use_case:${slug}`,
  type: "use_case",
  title: slug.replace(/-/g, " "),
  status: "proposed",
  summary: `Does ${slug}.`,
  review: { author: "ana" },
  links: serves.map((p) => ({ to: p, type: "serves", status: "proposed" })),
  ...more,
});

const twins = (extra: Record<string, unknown> = {}) =>
  memRepo([
    persona("wholesale-buyer", { title: "Wholesale buyer", summary: "Buys bread by the tray for a restaurant." }),
    persona("wholesale-customer", { title: "Wholesale customer", summary: "A café on account.", ...extra }),
    useCase("place-standing-order", ["persona:wholesale-buyer", "persona:wholesale-customer"]),
    useCase("view-invoice", ["persona:wholesale-buyer", "persona:wholesale-customer"]),
  ]);

const errors = (r: { level: string; message: string }[]) => r.filter((p) => p.level === "error").map((p) => p.message);

// ------------------------------------------------------------ finding what may be written twice

test("similar finds two personas served by the same use cases, with reasons a person can check", () => {
  const s = similar(new Graph(twins()));
  assert.equal(s.duplicates.length, 1);
  const d = s.duplicates[0];
  assert.deepEqual([d.a, d.b].sort(), ["persona:wholesale-buyer", "persona:wholesale-customer"]);
  assert.ok(d.reasons.some((r) => r.includes('share "wholesale"')));
  assert.ok(d.reasons.some((r) => r.includes("place standing order and view invoice")));
});

test("once someone says two things differ, similar stops asking", () => {
  const said = twins({ distinct_from: [{ id: "persona:wholesale-buyer", reason: "Cafés, not restaurants.", by: "rosa" }] });
  assert.equal(similar(new Graph(said)).duplicates.length, 0);
});

test("similar keeps quiet about the bakery example, where nothing is written twice", () => {
  const s = similar(new Graph(load(EXAMPLE)));
  assert.deepEqual(s.duplicates, [], "earn and redeem loyalty points share words but are different things to do");
  assert.ok(s.rules.length > 0, "rules on the same use case are listed to read together");
});

test("against a base, similar only reports pairs that include something the change touched", () => {
  const base = memRepo([persona("wholesale-buyer", { title: "Wholesale buyer" }), persona("store-manager", { title: "Store manager" }), persona("shop-manager", { title: "Store manager" })]);
  const head = memRepo([...base.nodes.map((n) => ({ id: n.id, type: n.type, title: n.title, status: n.status, review: n.review, ...n.fields })), persona("wholesale-customer", { title: "Wholesale buyer" })]);
  const touched = touchedBetween(base, head);
  assert.deepEqual([...touched], ["persona:wholesale-customer"]);
  const s = similar(new Graph(head), touched);
  assert.equal(s.duplicates.length, 1);
  assert.equal(s.duplicates[0].a, "persona:wholesale-customer", "the new node comes first");
  assert.equal(similar(new Graph(head)).duplicates.length, 2, "without a base the older pair shows too");
});

test("the pull request comment is plain words, marked so CI can edit it, and empty when there is nothing to ask", () => {
  const g = new Graph(twins());
  const md = similarMarkdown(g, similar(g));
  assert.ok(md.startsWith(COMMENT_MARKER));
  assert.ok(md.includes("may be the same as"));
  assert.ok(md.includes('say "same"'));
  assert.equal(similarMarkdown(g, { duplicates: [], rules: [] }), "");
});

// ------------------------------------------------------------ recording the answer

/** The bakery example in a temporary git repo, with a second wholesale persona committed. */
function bakeryWithTwin(twin: Record<string, unknown> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "orbit-merge-"));
  const kb = join(dir, "kb");
  cpSync(EXAMPLE, kb, { recursive: true });
  const doc = {
    id: "persona:wholesale-customer",
    type: "persona",
    title: "Wholesale customer",
    status: "proposed",
    summary: "A café that orders bread every week on account.",
    review: { author: "sam", sources: ["interview:2026-11-20-sam"] },
    ...twin,
  };
  writeFileSync(join(kb, "nodes/persona/wholesale-customer.yaml"), stringify(doc));
  const uc = join(kb, "nodes/use_case/place-standing-order.yaml");
  const u = parse(readFileSync(uc, "utf8"));
  u.links.push({ to: "persona:wholesale-customer", type: "serves", status: "proposed" });
  writeFileSync(uc, stringify(u));
  writeFileSync(join(kb, "gaps/wholesale-terms.yaml"), stringify({ id: "gap:wholesale-terms", question: "What terms?", status: "open", about: ["persona:wholesale-customer"] }));
  const git = (...a: string[]) => execFileSync("git", ["-C", dir, "-c", "user.email=t@t", "-c", "user.name=t", ...a], { encoding: "utf8" });
  git("init", "-q");
  git("add", ".");
  git("commit", "-qm", "base");
  return kb;
}

test("merge keeps one node, moves links and questions to it, records what it replaces, and confirms nothing", () => {
  const kb = bakeryWithTwin();
  const r = merge(kb, "persona:wholesale-customer", "persona:wholesale-buyer", { by: "rosa", on: "2026-11-21" });
  assert.ok(r.removed.includes("nodes/persona/wholesale-customer.yaml"));
  assert.ok(!existsSync(join(kb, "nodes/persona/wholesale-customer.yaml")));

  const repo = load(kb);
  assert.deepEqual(errors(validate(repo)), []);
  const kept = repo.nodes.find((n) => n.id === "persona:wholesale-buyer")!;
  assert.equal(kept.status, "proposed");
  assert.deepEqual(kept.fields.replaces, [{ id: "persona:wholesale-customer", title: "Wholesale customer", text: "A café that orders bread every week on account.", by: "rosa", on: "2026-11-21" }]);
  assert.ok(kept.review.sources!.includes("interview:2026-11-20-sam"));
  const uc = repo.nodes.find((n) => n.id === "use_case:place-standing-order")!;
  assert.equal(uc.links.filter((l) => l.to === "persona:wholesale-buyer").length, 1, "the duplicate link collapses into one");
  assert.deepEqual(repo.gaps.find((x) => x.id === "gap:wholesale-terms")!.about, ["persona:wholesale-buyer"]);

  const d = diffAgainst(kb, "HEAD", "sam");
  assert.deepEqual(errors(d.problems), []);
  assert.ok(d.changes.some((c) => c.kind === "merged" && c.id === "persona:wholesale-customer" && c.into === "persona:wholesale-buyer"));
  assert.ok(!d.problems.some((p) => p.message.includes("was deleted")), "a merge is not a deletion");
  assert.deepEqual(d.changes.find((c) => c.id === "use_case:place-standing-order")?.substantive ?? [], [], "pointing a link at the kept node is not a new claim");
});

test("merge leaves long lines and flow lists as people wrote them", () => {
  const kb = bakeryWithTwin();
  const before = readFileSync(join(kb, "nodes/persona/wholesale-buyer.yaml"), "utf8");
  merge(kb, "persona:wholesale-customer", "persona:wholesale-buyer");
  const after = readFileSync(join(kb, "nodes/persona/wholesale-buyer.yaml"), "utf8");
  const summary = (s: string) => s.split("\n").find((l) => l.startsWith("summary:"));
  assert.equal(summary(after), summary(before));
});

test("merge refuses what a person has to sort out first", () => {
  const kb = bakeryWithTwin({ status: "confirmed", review: { author: "sam", reviewed_by: ["rosa"], sources: ["s"] } });
  assert.throws(() => merge(kb, "persona:wholesale-customer", "persona:wholesale-buyer"), (e: Error) => e instanceof MergeError && e.message.includes("Keep the reviewed one"));
  assert.throws(() => merge(kb, "persona:wholesale-buyer", "use_case:place-standing-order"), /same type/);
  distinct(kb, "persona:wholesale-buyer", "persona:wholesale-customer", "Cafés, not restaurants.", "rosa");
  assert.throws(() => merge(kb, "persona:wholesale-buyer", "persona:wholesale-customer"), /already said these are different/);
});

test("distinct records the answer on both nodes, with the reason", () => {
  const kb = bakeryWithTwin();
  assert.throws(() => distinct(kb, "persona:wholesale-buyer", "persona:wholesale-customer", " "), /Say how they differ/);
  const r = distinct(kb, "persona:wholesale-buyer", "persona:wholesale-customer", "Cafés, not restaurants.", "rosa");
  assert.equal(r.changed.length, 2);
  const repo = load(kb);
  assert.deepEqual(errors(validate(repo)), []);
  for (const [a, b] of [["persona:wholesale-buyer", "persona:wholesale-customer"], ["persona:wholesale-customer", "persona:wholesale-buyer"]]) {
    assert.deepEqual(repo.nodes.find((n) => n.id === a)!.fields.distinct_from, [{ id: b, reason: "Cafés, not restaurants.", by: "rosa" }]);
  }
  assert.equal(similar(new Graph(repo)).duplicates.length, 0);
});

// ------------------------------------------------------------ the rules around it

test("merging reviewed knowledge needs someone else's approval, when approvals are known", () => {
  const reviewed = { status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["s"] } };
  const base = memRepo([persona("a", reviewed), persona("b", reviewed)]);
  const head = memRepo([persona("a", { ...reviewed, replaces: [{ id: "persona:b", title: "b" }] })]);
  assert.deepEqual(errors(diffRepos(base, head, "cy").problems), [], "no approvals passed: the check is off");
  assert.ok(errors(diffRepos(base, head, "cy", []).problems).some((m) => m.includes("approval is the decision")));
  assert.ok(errors(diffRepos(base, head, "cy", ["cy"]).problems).some((m) => m.includes("approval is the decision")), "approving your own change does not count");
  assert.deepEqual(errors(diffRepos(base, head, "cy", ["dee"]).problems), []);
});

test("validate points stale ids at the node they were merged into, and checks the records", () => {
  const kept = persona("a", { replaces: [{ id: "persona:b", title: "b" }] });
  const stale = memRepo([kept, useCase("x", ["persona:b"])]);
  assert.ok(errors(validate(stale)).some((m) => m.includes("was merged into persona:a. Point it there instead")));

  const stillThere = memRepo([kept, persona("b")]);
  assert.ok(errors(validate(stillThere)).some((m) => m.includes("that node still exists")));

  const noReason = memRepo([persona("a", { distinct_from: [{ id: "persona:b" }] }), persona("b")]);
  assert.ok(errors(validate(noReason)).some((m) => m.includes("needs a `reason`")));
});

test("similar's limit caps each list, and 0 shows every pair", () => {
  const g = new Graph(twins());
  assert.equal(similar(g, undefined, 0).duplicates.length, similar(g, undefined, 50).duplicates.length);
  assert.ok(similar(g, undefined, 0).duplicates.length > 0);
});
