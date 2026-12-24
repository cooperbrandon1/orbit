import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { blast, blastAll, blastText, lit, picksAll, SHOW_DEFAULT, systemView } from "../src/system.js";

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

// Picks: what lighting one node shows in System, before and after the reader ticks "Also show" boxes.
const picksOf = (g: Graph) => picksAll(g, systemView(g));
const opt = (p: ReturnType<typeof picksOf> extends Map<string, infer P> ? P : never, key: string) => p.options.find((o) => o.key === key)!;
const sorted = (xs: Iterable<string>) => [...xs].sort();

test("a persona lights its use cases, with the apps they happen in shown faintly, and can add more from those apps", () => {
  const p = picksOf(shop()).get("persona:clerk")!;
  assert.deepEqual(sorted(p.base), ["use_case:check-out", "use_case:look-up"]);
  assert.deepEqual(p.context, ["app:till"]);
  // Its use cases are already shown, so that box is ticked and greyed; the till's calls are on offer.
  assert.deepEqual(opt(p, "use_cases"), { key: "use_cases", enabled: false, always: true });
  assert.equal(opt(p, "calls").enabled, true);
  assert.deepEqual(sorted(lit(p, []).near), ["use_case:check-out", "use_case:look-up"]);
  assert.deepEqual(sorted(lit(p, ["calls"]).near), ["app:shop", "integration:payments", "use_case:check-out", "use_case:look-up"]);
  // Ticking apps lights the till, so it no longer shows faintly.
  assert.deepEqual(lit(p, ["apps"]).context.size, 0);
});

test("a server lights what runs on it; a box with nothing to add is greyed, ticked only when the pick already shows that kind", () => {
  const p = picksOf(shop()).get("server:web")!;
  assert.deepEqual(p.base, ["app:shop"]);
  assert.deepEqual(opt(p, "apps"), { key: "apps", enabled: false, always: true });
  assert.deepEqual(opt(p, "servers"), { key: "servers", enabled: false, always: true });
  assert.deepEqual(opt(p, "databases"), { key: "databases", enabled: false, always: false });
  assert.equal(opt(p, "use_cases").enabled, true);
  assert.deepEqual(sorted(lit(p, ["use_cases"]).near), ["app:shop", "use_case:buy-online"]);
});

test("shared code lights the apps that build it in, and a database reached through it brings the code along faintly", () => {
  const lib = (id: string, links: Record<string, unknown>[]) => ({ ...node(id, links), library: true });
  const g = shop([
    node("database:stock"),
    lib("implementation:common", [link("app:shop", "part_of"), link("implementation:inner", "depends_on")]),
    lib("implementation:inner", [link("app:shop", "part_of"), link("database:stock", "uses")]),
    node("implementation:shop-page", [link("app:shop", "part_of"), link("implementation:common", "depends_on")]),
    node("implementation:till-page", [link("app:till", "part_of"), link("implementation:common", "depends_on")]),
  ]);
  const picks = picksOf(g);
  const common = picks.get("implementation:common")!;
  assert.ok(["app:shop", "app:till"].every((a) => common.base.includes(a)));
  // The till reaches the stock database only through the two libraries, which show faintly to carry the line.
  const till = picks.get("app:till")!;
  assert.equal(opt(till, "databases").enabled, true);
  const { near, context } = lit(till, ["databases"]);
  assert.ok(near.has("database:stock"));
  assert.deepEqual(sorted(context), ["implementation:common", "implementation:inner"]);
  assert.deepEqual(SHOW_DEFAULT.app, ["servers", "calls", "shared"]);
});

test("a known-false link lights nothing", () => {
  const g = shop([node("use_case:refund", [link("persona:clerk", "serves", "contradicted"), link("app:till", "happens_in")])]);
  assert.ok(!picksOf(g).get("persona:clerk")!.base.includes("use_case:refund"));
});

test("the page lights a pick the same way lit does, for every pick and every set of ticked boxes", async () => {
  // The page can't import TypeScript, so it keeps its own few lines that combine a pick with the ticked boxes. This
  // runs those lines from viz/map.html against lit on the whole example, so the two can't drift apart.
  const { readFileSync } = await import("node:fs");
  const { templatePath } = await import("../src/viz.js");
  const { SHOW_KEYS } = await import("../src/system.js");
  const html = readFileSync(templatePath(), "utf8");
  const src = html.slice(html.indexOf("  const SHOW = ["), html.indexOf("  function lightOf("));
  const g = new Graph(await load(EXAMPLE));
  const view = systemView(g);
  const picks = picksAll(g, view);
  const page = new Function("DATA", "byId", "T", `${src}\nreturn { nextTo, shownFor };`)(
    { picks: Object.fromEntries(picks), showDefault: SHOW_DEFAULT },
    g.byId,
    () => ({ plural: "Apps" }),
  ) as { nextTo: (id: string) => { near: Set<string>; context: Set<string> }; shownFor: Map<string, Set<string>> };
  for (const n of view.nodes) {
    const type = g.byId.get(n.id)!.type;
    for (let mask = 0; mask < 1 << SHOW_KEYS.length; mask++) {
      const ticked = SHOW_KEYS.filter((_, i) => mask & (1 << i));
      page.shownFor.set(type, new Set(ticked));
      const a = page.nextTo(n.id), b = lit(picks.get(n.id)!, ticked);
      assert.deepEqual([sorted(a.near), sorted(a.context)], [sorted(b.near), sorted(b.context)], `${n.id} with ${ticked.join(", ") || "nothing"} ticked`);
    }
  }
});

test("a third party an app calls only through shared code lights under Calls, the shared code faint to carry the line", () => {
  const lib = (id: string, links: Record<string, unknown>[]) => ({ ...node(id, links), library: true });
  const g = shop([
    node("integration:sms"),
    lib("implementation:texts", [link("app:shop", "part_of"), link("integration:sms", "depends_on")]),
    node("implementation:shop-notify", [link("app:shop", "part_of"), link("implementation:texts", "depends_on")]),
    node("implementation:till-notify", [link("app:till", "part_of"), link("implementation:texts", "depends_on")]),
  ]);
  const till = picksOf(g).get("app:till")!;
  assert.equal(opt(till, "calls").enabled, true);
  const { near, context } = lit(till, ["calls"]);
  assert.ok(near.has("integration:sms"));
  assert.deepEqual(sorted(context), ["implementation:texts"]);
});
