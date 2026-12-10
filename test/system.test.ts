import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { blast, blastAll, blastText, systemView } from "../src/system.js";

// A small shop: the web host runs the shop app and its orders code; the till's lookup code calls the orders
// code; the till's checkout code calls a payment provider only.
const node = (id: string, links: Record<string, unknown>[] = [], status = "proposed") => {
  const [type, slug] = id.split(":");
  return { id, type, title: slug, status, summary: `The ${slug}.`, review: { author: "ana" }, links };
};
const link = (to: string, type: string, status = "proposed") => ({ to, type, status });

function shop(extra: Record<string, unknown>[] = []) {
  return new Graph(
    memRepo([
      node("persona:shopper"),
      node("persona:clerk"),
      node("use_case:buy-online", [link("persona:shopper", "serves"), link("app:shop", "happens_in")]),
      node("use_case:look-up", [link("persona:clerk", "serves"), link("app:till", "happens_in")]),
      node("use_case:check-out", [link("persona:clerk", "serves"), link("app:till", "happens_in")]),
      node("app:shop", [link("server:web", "runs_on")]),
      node("app:till"),
      node("server:web"),
      node("server:store-pc"),
      node("integration:payments"),
      node("implementation:orders", [link("app:shop", "part_of"), link("use_case:buy-online", "realizes"), link("server:web", "runs_on")]),
      node("implementation:lookup", [link("app:till", "part_of"), link("use_case:look-up", "realizes"), link("implementation:orders", "depends_on"), link("server:store-pc", "runs_on")]),
      node("implementation:checkout", [link("app:till", "part_of"), link("use_case:check-out", "realizes"), link("integration:payments", "depends_on"), link("server:store-pc", "runs_on")]),
      ...extra,
    ]),
  );
}

test("the system view holds people, use cases, apps, servers and third parties, with links worked out through code", () => {
  const v = systemView(shop());
  assert.deepEqual(v.nodes.map((n) => n.id.split(":")[0]).sort(), ["app", "app", "integration", "persona", "persona", "server", "server", "use_case", "use_case", "use_case"]);
  const has = (a: string, b: string, kind: string) => v.links.find((l) => l.a === a && l.b === b && l.kind === kind);
  assert.ok(has("persona:clerk", "use_case:look-up", "uses"));
  assert.ok(has("use_case:look-up", "app:till", "in"));
  assert.ok(["implementation:lookup", "implementation:checkout"].includes(has("app:till", "server:store-pc", "runs_on")?.via?.[0] ?? ""));
  assert.ok(has("app:till", "app:shop", "calls"));
  assert.ok(has("app:till", "integration:payments", "calls"));
});

test("an app is drawn inside the server most of its code runs on", () => {
  const g = shop([
    node("server:db"),
    node("implementation:till-db", [link("app:till", "part_of"), link("server:db", "runs_on")]),
    node("implementation:till-sync", [link("app:till", "part_of"), link("server:db", "runs_on")]),
  ]);
  const v = systemView(g);
  assert.equal(v.nodes.find((n) => n.id === "app:till")?.home, "server:db");
  assert.equal(v.nodes.find((n) => n.id === "app:shop")?.home, "server:web");
  assert.equal(systemView(new Graph(memRepo([node("app:lonely")]))).nodes[0].home, undefined);
});

test("a server going down takes down what runs there, and a caller only where its code calls in", () => {
  const b = blast(shop(), "server:web");
  const ids = b.affected.map((r) => r.id);
  assert.ok(ids.includes("app:shop") && ids.includes("use_case:buy-online") && ids.includes("persona:shopper"));
  assert.ok(ids.includes("use_case:look-up") && ids.includes("persona:clerk"));
  assert.ok(!ids.includes("use_case:check-out"), "the till's checkout doesn't touch the web host");
  assert.equal(b.affected.find((r) => r.id === "app:till")?.partly, true);
  assert.equal(b.affected.find((r) => r.id === "app:shop")?.partly, undefined);
});

test("what a thing relies on is everything whose going down reaches it", () => {
  const all = blastAll(shop());
  assert.deepEqual(all.get("use_case:check-out")!.reliesOn.map((r) => r.id).sort(), ["app:till", "integration:payments", "server:store-pc"]);
  assert.deepEqual(all.get("persona:shopper")!.affected, []);
});

test("distance is counted in calls: where it happens and where it runs are direct, each call is one further", () => {
  const all = blastAll(shop());
  const calls = (from: string, list: "affected" | "reliesOn") => Object.fromEntries(all.get(from)![list].map((r) => [r.id, r.calls]));
  // Look up happens in the till, which runs on the store PC (direct), and calls the orders code in the shop (one call away).
  assert.deepEqual(calls("use_case:look-up", "reliesOn"), { "app:till": 0, "server:store-pc": 0, "app:shop": 1, "server:web": 1 });
  // The web host going down: the shop and what happens in it are direct; the till, which calls in, is one call away.
  const down = calls("server:web", "affected");
  assert.equal(down["app:shop"], 0);
  assert.equal(down["use_case:buy-online"], 0);
  assert.equal(down["app:till"], 1);
  assert.equal(down["use_case:look-up"], 1);
});

test("a known-false link is drawn but never followed", () => {
  const g = shop([node("implementation:sync", [link("app:shop", "part_of"), link("implementation:orders", "depends_on", "contradicted")])]);
  const v = systemView(g);
  assert.equal(v.links.filter((l) => l.trust === "known-false").length, 0, "code links don't make view links when known false");
  const g2 = new Graph(memRepo([node("app:a", [link("server:s", "runs_on", "contradicted")]), node("server:s")]));
  assert.equal(systemView(g2).links[0].trust, "known-false");
  assert.deepEqual(blast(g2, "server:s").affected, []);
});

test("the example: the shop's web host takes down the online shop, and the till only in part", () => {
  const text = blastText(new Graph(load(EXAMPLE)), "server:shop-web-host");
  assert.match(text, /Affected if it goes down:/);
  assert.match(text, /Online shop  \[/);
  assert.match(text, /Store till \(partly: some of its code needs it\)/);
  assert.match(blastText(new Graph(load(EXAMPLE)), "rule:order-cutoff"), /not in the system view|No node/);
});
