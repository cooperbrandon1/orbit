import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { affected, affectedMarkdown, affectedText } from "../src/affected.js";
import { contextMarkdown, questions } from "../src/commands.js";
import { coverage } from "../src/coverage.js";
import { Graph } from "../src/graph.js";
import { listData } from "../src/list.js";
import { load } from "../src/load.js";
import { earlierThan, laterThan } from "../src/sequence.js";
import { validate } from "../src/validate.js";
import { whySentences } from "../src/why.js";

type Doc = Record<string, unknown>;
const bakery = () => new Graph(load(EXAMPLE));
const link = (to: string, type: string, more: Doc = {}) => ({ to, type, status: "proposed", ...more });
const after = (to: string, more: Doc = {}) => link(`use_case:${to}`, "comes_after", more);
const app = (slug: string) => ({ id: `app:${slug}`, type: "app", title: slug, status: "proposed", summary: "s", review: { author: "ana" } });
const doing = (slug: string, links: Doc[] = [], more: Doc = {}) => ({ id: `use_case:${slug}`, type: "use_case", title: slug, status: "proposed", summary: "s", review: { author: "ana" }, links: [link("persona:buyer", "serves"), ...links], ...more });
/** order → bake → deliver, order → invoice, and deliver needs the van loaded too. */
const chain = () => [persona("buyer"), app("shop"), app("van"), doing("order", [link("app:shop", "happens_in")]), doing("bake", [after("order")]), doing("load"), doing("deliver", [after("bake"), after("load"), link("app:van", "happens_in")]), doing("invoice", [after("order", { evidence: "inferred", note: "It adds up the orders." })])];
const ids = (hops: { node: { id: string } }[]) => hops.map((h) => h.node.id.split(":")[1]);

test("what comes first is listed in the order it happens, and what comes after with what it follows", () => {
  const g = new Graph(memRepo(chain()));
  assert.deepEqual(ids(earlierThan(g, "use_case:deliver")), ["order", "bake", "load"]);
  assert.deepEqual(laterThan(g, "use_case:order").map((h) => [h.node.title, h.beside.title]), [["bake", "order"], ["invoice", "order"], ["deliver", "bake"]]);
  assert.deepEqual(ids(earlierThan(g, "use_case:order")), []);
});

test("a known-false link or use case breaks the chain", () => {
  const g = new Graph(memRepo([persona("buyer"), doing("order"), doing("bake", [after("order", { status: "contradicted", note: "Baked to stock." })]), doing("wrap", [], { status: "contradicted", notes: "Nobody does." }), doing("deliver", [after("wrap"), after("bake")])]));
  assert.deepEqual(ids(earlierThan(g, "use_case:deliver")), ["bake"]);
  assert.deepEqual(laterThan(g, "use_case:order"), []);
});

test("a use case can't come after itself, and each loop is said once", () => {
  const wrong = validate(memRepo([persona("buyer"), doing("order", [after("deliver")]), doing("bake", [after("order")]), doing("deliver", [after("bake")]), doing("pay", [after("order")])])).filter((p) => p.message.startsWith("Comes after itself"));
  assert.equal(wrong.length, 1);
  assert.equal(wrong[0].level, "error");
  assert.match(wrong[0].message, /order after deliver after bake after order|bake after order after deliver after bake|deliver after bake after order after deliver/);
  assert.ok(!validate(memRepo(chain())).some((p) => p.message.startsWith("Comes after itself")));
  assert.ok(validate(memRepo([persona("buyer"), app("shop"), doing("order", [link("app:shop", "comes_after")])])).some((p) => /must point at use_case/.test(p.message)));
});

test("an agent is told what has to happen first and what starts from here, across apps", () => {
  const g = new Graph(memRepo(chain()));
  const deliver = contextMarkdown(g, ["use_case:deliver"]);
  assert.match(deliver, /## What comes before\n\nEach leaves something a later one starts from\. .*\n\n1\. order, in shop \(Unreviewed, `use_case:order`\)\.\n2\. bake .*\n3\. load /);
  assert.doesNotMatch(deliver, /## What comes after/);
  const order = contextMarkdown(g, ["use_case:order"]);
  assert.match(order, /- After order: invoice \(Unreviewed, `use_case:invoice`\)\. Nobody has said these are linked\. It adds up the orders\.\n/);
  assert.match(order, /- After bake: deliver, in van /);
  // Asked about the app, an agent hears what starts from it elsewhere, not what is already in front of it.
  const trade = contextMarkdown(bakery(), ["app:trade-desk"]);
  assert.match(trade, /- After Place a standing order: Follow a delivery route, in Driver app/);
  assert.doesNotMatch(trade, /- After Place a standing order: View a wholesale invoice/);
});

test("a change to one app names the use cases in others that start from what it leaves", () => {
  const g = bakery();
  const a = affected(g, ["orders/standing.asp"], "TradeDesk");
  assert.ok(ids(a.later).includes("confirm-delivery"));
  assert.match(affectedText(g, a), /Comes after it, and starts from what it leaves:\n {2}Follow a delivery route \(Unreviewed\), in Driver app, after Place a standing order/);
  assert.match(affectedMarkdown(g, a), /#### Comes after it\n\nThese start from what the use cases above leave, so check them too\.\n\n- Follow a delivery route · _Unreviewed_, in Driver app/);
});

test("an order an agent read out of code is a question for whoever knows the later app", () => {
  const qs = (docs: Doc[]) => questions(new Graph(memRepo(docs))).filter((q) => q.kind === "Inferred order");
  const [q] = qs(chain());
  assert.deepEqual([q.text, q.category, q.about], ['Does "invoice" start from what "order" leaves? It adds up the orders.', "business", "use_case:invoice"]);
  assert.equal(qs(chain()).length, 1, "a link a person stated is not asked about");
  const guess = { review: { author: "sam", evidence: "inferred", sources: ["code:shop/a.cs"] } };
  assert.deepEqual(qs([persona("buyer"), doing("order", [], guess), doing("bake", [after("order", { evidence: "inferred" })])]), [], "whether the use case is right comes first");
  assert.equal(questions(bakery()).find((x) => x.kind === "Inferred order")?.routeTo, "dana", "the Trade desk's owner");
});

test("what comes next gives nothing a reason to exist: coverage and why sentences stay as they were", () => {
  const g = bakery();
  const repo = load(EXAMPLE);
  const bare = new Graph({ ...repo, nodes: repo.nodes.map((n) => ({ ...n, links: n.links.filter((l) => l.type !== "comes_after") })) });
  assert.deepEqual(coverage(g), coverage(bare));
  for (const id of ["use_case:confirm-delivery", "implementation:trade-desk-orders"]) assert.deepEqual(whySentences(g, id, 20), whySentences(bare, id, 20));
});

test("the page shows where a journey starts from and where it carries on", () => {
  const pages = listData(bakery(), "2026-12-24").pages;
  const order = pages.find((p) => p.id === "use_case:place-standing-order")!;
  assert.deepEqual(order.journeys[0].next.map((n) => [n.title, n.where])[0], ["Follow a delivery route", "Driver app"]);
  assert.deepEqual(pages.find((p) => p.id === "use_case:cancel-order")!.journeys[0].before.map((n) => n.id), ["use_case:place-preorder"]);
  assert.equal(order.sections[0].heading, "What comes next", "right under the steps");
  assert.equal(pages.find((p) => p.id === "use_case:confirm-delivery")!.sections[0].heading, "Comes after");
});
