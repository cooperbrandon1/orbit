import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { appsOf, membersOf } from "../src/apps.js";
import { agendaMarkdown, contextMarkdown, questions } from "../src/commands.js";
import { search } from "../src/search.js";
import { coverage } from "../src/coverage.js";
import { listData } from "../src/list.js";
import { validate } from "../src/validate.js";
import { mapData } from "../src/viz.js";
import { whySentences } from "../src/why.js";

const bakery = () => new Graph(load(EXAMPLE));

test("an app knows what people use it for and what it is built from, and both ends know their apps", () => {
  const g = bakery();
  const m = membersOf(g, "app:wholesale-portal");
  assert.deepEqual(m.useCases.map((n) => n.id), ["use_case:place-standing-order", "use_case:view-wholesale-invoice"]);
  assert.deepEqual(m.code.map((n) => n.id), ["implementation:invoice-generator", "implementation:wholesale-portal"]);
  // A use case can happen in more than one app.
  assert.deepEqual(appsOf(g, "use_case:earn-loyalty-points").map((a) => a.id), ["app:online-shop", "app:store-till"]);
});

test("apps sit beside the why chain: no traversal, why sentence or coverage figure passes through one", () => {
  const g = bakery();
  assert.ok(![...g.reach("implementation:wholesale-portal", "up")].some((id) => id.startsWith("app:")));
  const { whys } = whySentences(g, "implementation:wholesale-portal");
  assert.ok(whys.every((w) => w.parts.every((p) => typeof p === "string" || !p.id.startsWith("app:"))));
  // Taking every app link away changes no coverage figure.
  const without = load(EXAMPLE);
  for (const n of without.nodes) n.links = n.links.filter((l) => l.type !== "happens_in" && l.type !== "part_of");
  assert.deepEqual(coverage(new Graph(without)), coverage(g));
});

test("search finds an app by any of the names people use for it", () => {
  assert.equal(search(bakery(), "POS")[0]?.node.id, "app:store-till");
  assert.equal(search(bakery(), "trade portal")[0]?.node.id, "app:wholesale-portal");
});

test("the context of an app is what it is used for, what it is built from, and the rules on those", () => {
  const md = contextMarkdown(bakery(), ["app:wholesale-portal"]);
  assert.match(md, /also called trade portal, wholesale API/);
  assert.match(md, /Used for: Place a standing order/);
  assert.match(md, /Built from: Invoice generator/);
  assert.match(md, /## Rules that apply/);
  // A use case's context names the apps it happens in.
  assert.match(contextMarkdown(bakery(), ["use_case:place-preorder"]), /- Apps: Online shop/);
});

test("validate warns about an app nobody is recorded using", () => {
  const repo = load(EXAMPLE);
  for (const n of repo.nodes) n.links = n.links.filter((l) => !(l.type === "happens_in" && l.to === "app:driver-app"));
  const ps = validate(repo).filter((p) => p.id === "app:driver-app");
  assert.equal(ps.length, 1);
  assert.equal(ps[0].level, "warning");
});

test("the map and the List view carry apps, their other names and who uses them", () => {
  const g = bakery();
  const node = mapData(g).nodes.find((n) => n.id === "app:store-till") as { also_called?: string[] };
  assert.deepEqual(node.also_called, ["POS", "counter app"]);
  const page = listData(g, "").pages.find((p) => p.id === "app:store-till")!;
  assert.deepEqual(page.sections.map((s) => s.heading), ["Used for", "Built from", "Runs on"]);
  assert.equal(page.derived[0].heading, "People who use it");
  assert.equal(page.whys, null);
});

test("a knowledge repo can call apps systems", () => {
  const repo = load(EXAMPLE);
  const t = repo.config.types.find((x) => x.id === "app")!;
  Object.assign(t, { label: "System", plural: "Systems" });
  const g = new Graph(repo);
  assert.equal(g.label("app"), "System");
  assert.equal(mapData(g).types.app.plural, "Systems");
});

test("an interview agenda on an app covers what it is used for and built from, by any of its names", () => {
  const md = agendaMarkdown(bakery(), "trade portal", undefined, 0);
  assert.match(md, /Confirm or correct: Wholesale portal/);
  assert.match(md, /Standing order changes start after the next cutoff/);
});

test("an app nobody is recorded using gets asked about", () => {
  const repo = load(EXAMPLE);
  for (const n of repo.nodes) n.links = n.links.filter((l) => !(l.type === "happens_in" && l.to === "app:driver-app"));
  const md = agendaMarkdown(new Graph(repo), "Driver app", undefined, 0);
  assert.match(md, /## Ask who uses it\n\n- \[ \] Who uses Driver app, and what do they do in it\?/);
});

test("a question that names nobody goes to whoever knows its app, and never back to its own author", () => {
  const app = (slug: string, owner?: string) => ({ id: `app:${slug}`, type: "app", title: slug, status: "proposed", summary: "s", ...(owner ? { owner } : {}), review: { author: "ana", sources: ["interview:a"] } });
  const inApp = (slug: string, apps: string[], author = "sam") => ({
    id: `use_case:${slug}`, type: "use_case", title: slug, status: "proposed", summary: "s",
    review: { author, evidence: "inferred", sources: ["code:shop/a.cs"] },
    links: apps.map((a) => ({ to: `app:${a}`, type: "happens_in", status: "proposed" })),
  });
  const rule = { id: "rule:late", type: "rule", title: "late", status: "proposed", statement: "It holds.", review: { author: "sam", evidence: "inferred", sources: ["code:shop/a.cs"] }, links: [{ to: "use_case:pay", type: "constrains", status: "proposed" }] };
  const asked = (docs: Record<string, unknown>[]) => Object.fromEntries(questions(new Graph(memRepo(docs))).filter((q) => q.kind === "Inferred").map((q) => [q.about, q.routeTo]));
  assert.deepEqual(asked([app("till", "rosa"), app("shop"), inApp("pay", ["till"]), inApp("both", ["till", "shop"]), rule]), { "use_case:pay": "rosa", "use_case:both": "rosa", "rule:late": "rosa" });
  const term = { id: "concept:float", type: "concept", title: "float", status: "proposed", definition: "Cash in the till.", review: { author: "sam", evidence: "inferred", sources: ["code:shop/a.cs"] } };
  const reached = asked([app("till", "rosa"), inApp("pay", ["till"]), { ...rule, links: [...rule.links, { to: "concept:float", type: "about", status: "proposed" }] }, term]);
  assert.equal(reached["concept:float"], "rosa", "through the rule that uses it");
  const alone = asked([app("till", "rosa"), persona("cashier"), { ...inApp("pay", ["till"]), links: [...inApp("pay", ["till"]).links, { to: "persona:cashier", type: "serves", status: "proposed" }] }, { ...inApp("count", []), links: [{ to: "persona:cashier", type: "serves", status: "proposed" }] }]);
  assert.equal(alone["use_case:count"], undefined, "the same people using another app doesn't say who knows this work");
  assert.deepEqual(asked([app("till", "rosa"), app("shop", "dana"), inApp("both", ["till", "shop"])]), { "use_case:both": undefined }, "two people could each be the wrong one");
  assert.deepEqual(asked([app("till", "rosa"), inApp("pay", ["till"], "rosa")]), { "use_case:pay": undefined }, "whoever had it read out can't settle it");
  assert.deepEqual(asked([app("till", "rosa"), { ...inApp("pay", ["till"]), owner: "dana" }]), { "use_case:pay": "dana" }, "a name on the claim itself wins");
});
