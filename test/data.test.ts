import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { dataReach, dataText, sharedData, storesOf } from "../src/data.js";
import { affected, affectedMarkdown, affectedText } from "../src/affected.js";
import { contextMarkdown, questions } from "../src/commands.js";
import { coverage } from "../src/coverage.js";
import { listData } from "../src/list.js";
import { validate } from "../src/validate.js";
import { whySentences } from "../src/why.js";

const bakery = () => new Graph(load(EXAMPLE));
type Doc = Record<string, unknown>;
const link = (type: string, to: string, more: Doc = {}) => ({ type, to, status: "proposed", ...more });
const node = (type: string, slug: string, links: Doc[] = [], more: Doc = {}) => ({ id: `${type}:${slug}`, type, title: slug, status: "proposed", review: { author: "ana" }, [type === "concept" ? "definition" : "summary"]: "Text.", links, ...more });
const cake = "concept:cake-order";
/** One concept, two databases and two apps, plus whatever code a test needs. */
const shop = (...code: Doc[]) => new Graph(memRepo([node("concept", "cake-order"), node("database", "one"), node("database", "two"), node("app", "till"), node("app", "shop"), ...code]));

test("code that shares a database is grouped in it; another database is another copy", () => {
  const stores = storesOf(bakery(), "concept:standing-order");
  assert.deepEqual(stores.map((s) => [s.database?.id, s.writers.map((t) => t.node.id)]), [
    ["database:orders-db", ["implementation:wholesale-portal"]],
    ["database:trade-desk-db", ["implementation:trade-desk-orders"]],
  ]);
  assert.match(dataText(bakery(), "concept:standing-order"), /Written in 2 databases: Orders database, Trade desk database\. These may be separate copies\./);
});

test("a database is found through a library, and a library's apps are the ones that build it in", () => {
  const store = storesOf(bakery(), "concept:wholesale-price-tier").find((s) => s.database?.id === "database:trade-desk-db")!;
  assert.deepEqual(store.writers.map((t) => t.node.id), ["implementation:price-book-pages"]);
  assert.deepEqual(store.readers.map((t) => t.node.id), ["implementation:trade-desk-pricing"]);
  assert.deepEqual(store.apps.map((a) => a.id), ["app:price-book", "app:trade-desk"]);
});

test("two apps writing one store come first and are counted", () => {
  const code = (slug: string, app: string) => node("implementation", slug, [link("writes", cake), link("uses", "database:one"), link("part_of", `app:${app}`)]);
  const g = shop(code("a", "till"), code("b", "shop"), node("concept", "bread"), node("implementation", "c", [link("reads", "concept:bread")]));
  assert.deepEqual(sharedData(g).map((d) => d.concept.id), [cake, "concept:bread"]);
  assert.match(dataText(g), /one: 2 apps write it\n {4}Written by: a \(till\), b \(shop\)/);
});

test("a change reaches code on the same data, not code that keeps its own copy", () => {
  const g = shop(
    node("implementation", "writer", [link("writes", cake), link("uses", "database:one")]),
    node("implementation", "same", [link("reads", cake), link("uses", "database:one")]),
    node("implementation", "copy", [link("writes", cake), link("uses", "database:two")]),
    node("implementation", "unknown", [link("reads", cake)]),
    node("implementation", "wrong", [link("reads", cake, { status: "contradicted", note: "No." }), link("uses", "database:one")]),
  );
  const [d] = dataReach(g, new Set(["implementation:writer"]));
  assert.deepEqual(d.others.map((t) => [t.node.id, t.unsure]), [["implementation:same", false], ["implementation:unknown", true]]);
  // Changing code that only reads breaks nobody else's data.
  assert.deepEqual(dataReach(g, new Set(["implementation:same"])), []);
});

test("orbit affected and context say who shares the data", () => {
  const g = bakery();
  const a = affected(g, ["admin/tiers.asp"], "PriceBook");
  assert.match(affectedText(g, a), /Shares the data it writes with:\n  inc_pricing\.asp \(Price book, Trade desk\) reads Wholesale price tier\. Unreviewed link, inferred\.\n/);
  assert.match(affectedMarkdown(g, a), /#### Shares the data it writes with\n\n- inc_pricing\.asp/);
  assert.match(contextMarkdown(g, ["implementation:price-book-pages"]), /## Data it reads and writes[\s\S]*Trade desk database: written by PriceBook\/admin \(Price book\); read by inc_pricing\.asp/);
});

test("data read where nothing writes it is a technical question, unless the writer's database is unrecorded", () => {
  const asked = (g: Graph) => questions(g).filter((q) => q.kind === "Nothing writes it");
  assert.deepEqual(asked(bakery()).map((q) => [q.about, q.category, q.text]), [["concept:wholesale-price-tier", "technical", "What writes Wholesale price tier in Orders database? Wholesale portal reads it."]]);
  const reader = node("implementation", "reader", [link("reads", cake), link("uses", "database:one")]);
  assert.equal(asked(shop(reader)).length, 1);
  assert.equal(asked(shop(reader, node("implementation", "writer", [link("writes", cake)]))).length, 0);
});

test("shared data changes no coverage figure and no why sentence", () => {
  const without = load(EXAMPLE);
  for (const n of without.nodes) n.links = n.links.filter((l) => l.type !== "reads" && l.type !== "writes");
  const plain = new Graph(without), g = bakery();
  assert.deepEqual(coverage(g), coverage(plain));
  for (const id of ["concept:standing-order", "implementation:trade-desk-orders"]) assert.deepEqual(whySentences(g, id, 20), whySentences(plain, id, 20));
});

test("reads and writes go from an app or code to a concept, and count as a use of it", () => {
  const messages = (...docs: Doc[]) => validate(memRepo(docs)).map((p) => p.message);
  assert.ok(messages(node("concept", "cake-order"), node("database", "one", [link("writes", cake)])).some((m) => /cannot "writes"/.test(m)));
  assert.ok(messages(node("database", "one"), node("implementation", "a", [link("writes", "database:one")])).some((m) => /must point at concept/.test(m)));
  assert.ok(!messages(node("concept", "cake-order"), node("app", "till", [link("reads", cake)])).some((m) => m.startsWith("No rule or code links to this concept")));
  assert.ok(messages(node("concept", "cake-order")).some((m) => m.startsWith("No rule or code links to this concept")), "a concept nothing uses is still pointed out");
});

test("a concept's page names its writers, readers and the databases it is kept in", () => {
  const page = listData(bakery(), "2026-12-22").pages.find((p) => p.id === "concept:wholesale-price-tier")!;
  assert.ok(page.sections.some((s) => s.heading === "Written by") && page.sections.some((s) => s.heading === "Read by"));
  const kept = page.derived.find((d) => d.heading === "Kept in")!;
  assert.deepEqual(kept.items.map((i) => i.id), ["database:orders-db", "database:trade-desk-db"]);
});
