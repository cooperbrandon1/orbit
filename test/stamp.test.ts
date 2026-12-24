import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, stringify } from "yaml";
import { memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { validate } from "../src/validate.js";
import { diffRepos } from "../src/diff.js";
import { coverage } from "../src/coverage.js";
import { contextMarkdown } from "../src/commands.js";
import { applyCall, StampError, type Call, type LinkRef } from "../src/stamp.js";
import type { Repo } from "../src/load.js";

const ON = "2026-11-25";
const CONFIG = { review: { require_source: true, require_reviewer: true } };

const objective = (more: Record<string, unknown> = {}) => ({ id: "objective:grow", type: "objective", title: "Grow", status: "proposed", summary: "More orders.", review: { author: "ana", sources: ["interview:a"] }, ...more });
const useCase = (more: Record<string, unknown> = {}) => ({
  id: "use_case:order",
  type: "use_case",
  title: "Place an order",
  status: "proposed",
  summary: "Order bread.",
  review: { author: "ana", sources: ["interview:a"] },
  links: [
    { to: "objective:grow", type: "advances", status: "proposed" },
    { to: "persona:shopper", type: "serves", status: "proposed" },
  ],
  ...more,
});
const code = (more: Record<string, unknown> = {}) => ({
  id: "implementation:orders",
  type: "implementation",
  title: "Orders",
  status: "proposed",
  summary: "Takes orders.",
  paths: ["src/Orders/**"],
  review: { author: "dev", sources: ["code:shop/src/Orders"] },
  links: [{ to: "use_case:order", type: "realizes", status: "proposed" }],
  ...more,
});
const base = (uc: Record<string, unknown> = {}) => [objective(), persona("shopper", { review: { author: "ana", sources: ["interview:a"] } }), useCase(uc), code()];

/** Apply a call to one node of a repo and return the repo after it, as the commit would leave it. */
function after(docs: Record<string, unknown>[], id: string, call: Call, link?: LinkRef): { repo: Repo; head: Repo; message: string; notify: string[]; doc: Record<string, unknown> } {
  const repo = memRepo(docs);
  const node = repo.nodes.find((n) => n.id === id)!;
  const i = docs.findIndex((d) => d.id === id);
  const r = applyCall(stringify(docs[i]), node, call, ON, CONFIG, link);
  const doc = parse(r.text) as Record<string, unknown>;
  const head = memRepo(docs.map((d, j) => (j === i ? doc : d)));
  return { repo, head, message: r.message, notify: r.notify, doc };
}
const errors = (r: { problems: { level: string; message: string }[] }) => r.problems.filter((p) => p.level === "error").map((p) => p.message);

test("confirm from the page: the person who clicks is the reviewer, and the change is the review", () => {
  const { repo, head, message } = after(base(), "use_case:order", { kind: "confirm", by: "ben" });
  const g = new Graph(head);
  assert.equal(g.trust("use_case:order"), "reviewed");
  assert.deepEqual(head.nodes.find((n) => n.id === "use_case:order")!.review.reviewed_by, ["ben"]);
  assert.match(message, /Reviewed-by: ben/);
  assert.deepEqual(errors({ problems: validate(head) }), []);
  assert.deepEqual(errors(diffRepos(repo, head, "ben", [])), [], "ben committed it himself: no pull request approval is needed");
  assert.ok(errors(diffRepos(repo, head, "cy", [])).some((m) => m.includes("ben is named as a reviewer but has not approved")), "someone else writing ben's name still needs ben");
});

test("confirm is refused for your own claim, a known-false one, and one with no source", () => {
  const docs = base();
  assert.throws(() => after(docs, "use_case:order", { kind: "confirm", by: "ana" }), /You wrote Place an order/);
  assert.throws(() => after(base({ status: "contradicted", notes: "No." }), "use_case:order", { kind: "confirm", by: "ben" }), /known false/);
  assert.throws(() => after(base({ review: { author: "ana" } }), "use_case:order", { kind: "confirm", by: "ben" }), /a review needs a source/);
});

test("override: new words, the person's name and reason, Single source, and everyone who vouched is told", () => {
  const reviewed = base({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:a"] } });
  const { repo, head, message, notify } = after(reviewed, "use_case:order", { kind: "override", by: "brandon", reason: "Orders moved to the till in March.", set: { summary: "Order bread at the till." } });
  const n = head.nodes.find((x) => x.id === "use_case:order")!;
  assert.equal(new Graph(head).trust(n.id), "single-source");
  assert.equal(n.fields.summary, "Order bread at the till.");
  assert.equal(n.review.author, "brandon");
  assert.deepEqual(n.review.reviewed_by, []);
  assert.deepEqual(n.review.stamp, { by: "brandon", on: ON });
  assert.equal(n.review.bypass, "Orders moved to the till in March.");
  assert.deepEqual(notify.sort(), ["ana", "ben"]);
  assert.match(message, /Overridden-by: brandon/);
  assert.deepEqual(errors({ problems: validate(head) }), []);
  assert.deepEqual(errors(diffRepos(repo, head, "brandon", [])), []);
  assert.ok(errors(diffRepos(repo, head, "sam", [])).some((m) => m.includes("Only the person who makes a call can stamp it")));
});

test("an override needs no source: the stamp says whose word it is", () => {
  const { head } = after(base({ review: { author: "ana" } }), "use_case:order", { kind: "override", by: "brandon", reason: "I run ordering.", set: {} });
  assert.equal(new Graph(head).trust("use_case:order"), "single-source");
  assert.deepEqual(errors({ problems: validate(head) }), []);
});

test("an override needs a reason and changes only the words of a claim", () => {
  assert.throws(() => after(base(), "use_case:order", { kind: "override", by: "brandon", reason: " ", set: { summary: "x" } }), /Say why your word is enough/);
  assert.throws(() => after(base(), "use_case:order", { kind: "override", by: "brandon", reason: "r", set: { paths: "src/**" } }), /cannot set paths/);
  const reviewed = base({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:a"] } });
  assert.throws(() => after(reviewed, "use_case:order", { kind: "override", by: "brandon", reason: "r", set: {} }), /already Reviewed/);
});

test("editing overridden knowledge needs a new call", () => {
  const { head } = after(base(), "use_case:order", { kind: "override", by: "brandon", reason: "I run ordering.", set: { summary: "Order at the till." } });
  const docs = head.nodes.map((n) => ({ id: n.id, type: n.type, title: n.title, status: n.status, review: n.review, links: n.links, ...n.fields }));
  const edited = memRepo(docs.map((d) => (d.id === "use_case:order" ? { ...d, summary: "Order online again." } : d)));
  assert.ok(errors(diffRepos(head, edited, "sam")).some((m) => m.includes("Edited after brandon's call")));
});

test("a peer's check on an override makes it Reviewed", () => {
  const first = after(base(), "use_case:order", { kind: "override", by: "brandon", reason: "I run ordering.", set: { summary: "Order at the till." } });
  const docs = first.head.nodes.map((n) => ({ id: n.id, type: n.type, title: n.title, status: n.status, review: n.review, links: n.links, ...n.fields }));
  const second = after(docs, "use_case:order", { kind: "confirm", by: "rosa" });
  const n = second.head.nodes.find((x) => x.id === "use_case:order")!;
  assert.equal(new Graph(second.head).trust(n.id), "reviewed");
  assert.equal(n.review.stamp, undefined);
  assert.equal(n.review.bypass, undefined);
  assert.deepEqual(errors(diffRepos(second.repo, second.head, "rosa", [])), []);
  assert.throws(() => after(docs, "use_case:order", { kind: "confirm", by: "brandon" }), /You wrote/);
});

test("reject: known false with the reason, and nothing is justified through it", () => {
  const before = new Graph(memRepo(base()));
  assert.ok(before.reachesType("implementation:orders", "objective"));
  const { repo, head, message, notify } = after(base(), "use_case:order", { kind: "reject", by: "brandon", reason: "Nobody orders online; it was a pilot that ended." });
  const g = new Graph(head);
  assert.equal(g.trust("use_case:order"), "known-false");
  assert.equal(head.nodes.find((n) => n.id === "use_case:order")!.fields.notes, "Nobody orders online; it was a pilot that ended.");
  assert.match(message, /Rejected-by: brandon/);
  assert.deepEqual(notify, ["ana"]);
  assert.deepEqual(errors({ problems: validate(head) }), []);
  assert.deepEqual(errors(diffRepos(repo, head, "brandon", [])), []);
  assert.ok(!g.reachesType("implementation:orders", "objective"), "the path up stops at a known-false use case");
  assert.deepEqual(g.pathsUp("implementation:orders"), []);
  assert.ok(coverage(g).darkCode.includes("implementation:orders"));
  assert.match(contextMarkdown(g, ["implementation:orders"]), /Use case \*Place an order\* \(`use_case:order`\) is known false\. Nobody orders online/);
  assert.match(contextMarkdown(g, ["use_case:order"]), /Known false: Nobody orders online.*Do not build on it/);
  assert.throws(() => after(base({ status: "contradicted", notes: "x" }), "use_case:order", { kind: "reject", by: "b", reason: "r" }), /already recorded as known false/);
  assert.throws(() => after(base(), "use_case:order", { kind: "reject", by: "b", reason: "" }), /Say why it is wrong/);
});

test("reject a link: known false, stamped, and not an edit of the node", () => {
  const reviewedCode = [objective(), persona("shopper"), useCase(), code({ status: "confirmed", review: { author: "dev", reviewed_by: ["rev"], sources: ["code:shop/src/Orders"] } })];
  const link = { type: "realizes", to: "use_case:order" };
  const { repo, head, message } = after(reviewedCode, "implementation:orders", { kind: "reject", by: "brandon", reason: "It only reads orders; the till takes them." }, link);
  const l = head.nodes.find((n) => n.id === "implementation:orders")!.links[0];
  assert.equal(l.status, "contradicted");
  assert.equal(l.note, "It only reads orders; the till takes them.");
  assert.deepEqual(l.stamp, { by: "brandon", on: ON });
  assert.match(message, /Reject link implementation:orders realizes use_case:order/);
  assert.equal(head.nodes.find((n) => n.id === "implementation:orders")!.status, "confirmed", "rejecting one link leaves the rest of the node alone");
  assert.deepEqual(errors({ problems: validate(head) }), []);
  assert.deepEqual(errors(diffRepos(repo, head, "brandon", [])), []);
  assert.ok(errors(diffRepos(repo, head, "sam", [])).some((m) => m.includes("Only the person who makes a call")));
});

test("reject a link nobody drew yet: recorded known false, so a call match is not proposed again", () => {
  const api = { id: "implementation:billing", type: "implementation", title: "Billing", status: "proposed", summary: "Bills.", paths: ["src/Billing/**"], endpoints: ["POST /orders"], review: { author: "dev" } };
  const caller = code({ status: "confirmed", calls: ["POST /orders"], review: { author: "dev", reviewed_by: ["rev"], sources: ["code:shop/src/Orders"] } });
  const docs = [objective(), persona("shopper"), useCase(), caller, api];
  const link = { type: "depends_on", to: "implementation:billing" };
  const { repo, head, message } = after(docs, "implementation:orders", { kind: "reject", by: "brandon", reason: "Orders posts to the till, not to billing." }, link);
  const l = head.nodes.find((n) => n.id === "implementation:orders")!.links.find((x) => x.type === "depends_on")!;
  assert.equal(l.status, "contradicted");
  assert.deepEqual(l.stamp, { by: "brandon", on: ON });
  assert.match(message, /Reject link implementation:orders depends_on implementation:billing/);
  assert.deepEqual(errors({ problems: validate(head) }), []);
  assert.deepEqual(errors(diffRepos(repo, head, "brandon", [])), [], "a rejection is a call, not an edit of reviewed code");
  assert.throws(() => after(base({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:a"] } }), "use_case:order", { kind: "confirm", by: "ben" }, { type: "refines", to: "use_case:order" }), /has no "refines" link/);
});

test("confirm a link on reviewed knowledge, by someone other than its author", () => {
  const reviewed = base({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:a"] } });
  const link = { type: "advances", to: "objective:grow" };
  const { repo, head } = after(reviewed, "use_case:order", { kind: "confirm", by: "ben" }, link);
  assert.equal(head.nodes.find((n) => n.id === "use_case:order")!.links[0].status, "confirmed");
  assert.deepEqual(errors({ problems: validate(head) }), []);
  assert.deepEqual(errors(diffRepos(repo, head, "ben", [])), []);
  assert.throws(() => after(reviewed, "use_case:order", { kind: "confirm", by: "ana" }, link), /someone else confirms its links/);
  assert.throws(() => after(base(), "use_case:order", { kind: "confirm", by: "ben" }, link), /Confirm Place an order first/);
  assert.throws(() => after(base(), "use_case:order", { kind: "confirm", by: "ben" }, { type: "advances", to: "objective:nope" }), StampError);
});

test("a link status changed without a stamp is still an edit", () => {
  const reviewed = (status: string) => base({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:a"] }, links: [{ to: "objective:grow", type: "advances", status }] });
  assert.ok(errors(diffRepos(memRepo(reviewed("proposed")), memRepo(reviewed("confirmed")), "sam")).some((m) => m.includes("Substantive edit")));
});

test("nobody has to confirm what code does: it is read from the code", () => {
  for (const call of [{ kind: "confirm", by: "ben" }, { kind: "override", by: "ben", reason: "I wrote it.", set: {} }] as Call[]) assert.throws(() => after(base(), "implementation:orders", call), /Orders is code, and what it does is read from it\. Nobody has to confirm that/);
  assert.throws(() => after(base(), "implementation:orders", { kind: "confirm", by: "ben" }, { type: "realizes", to: "use_case:order" }), /is code/);
  // An edit to code asks for no review either, whatever its status says from before.
  const was = [persona("shopper"), code({ status: "confirmed", review: { author: "dev", reviewed_by: ["rev"], sources: ["code:shop"] }, links: [] })];
  assert.deepEqual(errors(diffRepos(memRepo(was), memRepo([was[0], { ...was[1], summary: "Takes orders and payments." }]), "sam", [])), []);
});

test("a stamp on a proposed node is refused", () => {
  const repo = memRepo([persona("a", { review: { author: "ana", stamp: { by: "ana", on: ON } } })]);
  assert.ok(errors({ problems: validate(repo) }).some((m) => m.includes("Take `review.stamp` off")));
});

test("steps from before readings still load, and a stamp on one changes nothing", () => {
  const steps = [{ id: "pick", title: "Pick" }, { id: "pay", title: "Pay", evidence: "inferred", code: ["code:shop/pay.asp"], stamp: { by: "rosa", on: ON } }];
  const repo = memRepo(base({ steps }));
  assert.deepEqual(errors({ problems: validate(repo) }), []);
  assert.match(contextMarkdown(new Graph(repo), ["use_case:order"]), /- 2\. Pay \(`shop\/pay\.asp`\)/);
  assert.throws(() => after(base({ steps }), "use_case:order", { kind: "confirm", by: "ana" }), /You wrote/);
});
