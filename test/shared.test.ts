import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { validate } from "../src/validate.js";
import { pagesData } from "../src/pages.js";
import { usersOf } from "../src/databases.js";
import { appsBuilding, sharedCode, sharedIds, sharedText } from "../src/shared.js";
import { blast, blastText, systemView } from "../src/system.js";
import { words } from "../src/similar.js";

const bakery = () => new Graph(load(EXAMPLE));

const app = (slug: string) => ({ id: `app:${slug}`, type: "app", title: slug, status: "proposed", summary: "An app.", review: { author: "ana" } });
const code = (slug: string, links: Record<string, unknown>[] = [], more: Record<string, unknown> = {}) => ({
  id: `implementation:${slug}`,
  type: "implementation",
  title: slug,
  status: "proposed",
  summary: "Code.",
  paths: [`${slug}/**`],
  review: { author: "ana" },
  links: links.map((l) => ({ status: "proposed", ...l })),
  ...more,
});
const lib = (slug: string, links: Record<string, unknown>[] = []) => code(slug, links, { library: true });
const dep = (slug: string) => ({ to: `implementation:${slug}`, type: "depends_on" });
const partOf = (slug: string) => ({ to: `app:${slug}`, type: "part_of" });

test("a library two or more apps build in is shared code, and one only one app builds in is not", () => {
  const g = bakery();
  assert.deepEqual([...sharedIds(g)].sort(), [
    "implementation:bakery-common",
    "implementation:classic-dates",
    "implementation:classic-db",
    "implementation:trade-desk-pricing",
  ]);
  // The mail helper is a library too, but only the Trade desk builds it in.
  assert.ok(!sharedIds(g).has("implementation:classic-mail"));
  assert.deepEqual(appsBuilding(g, "implementation:classic-mail").map((a) => a.id), ["app:trade-desk"]);
  // Code an app serves over a call is that app's, not built into its callers: Bake calendar is called by three apps.
  assert.ok(!sharedIds(g).has("implementation:bake-calendar"));
});

test("shared code says which apps build it in, which app it belongs to, and what it looks like it does and doesn't", () => {
  const all = new Map(sharedCode(bakery()).map((s) => [s.node.id, s]));
  const pricing = all.get("implementation:trade-desk-pricing")!;
  assert.deepEqual(pricing.apps.map((a) => [a.app.id, a.direct]), [["app:price-book", true], ["app:trade-desk", true]]);
  assert.deepEqual(pricing.belongsTo.map((a) => a.id), ["app:trade-desk"]);
  assert.deepEqual(pricing.builds.map((n) => n.id), ["implementation:classic-db", "implementation:classic-dates"]);
  const dates = all.get("implementation:classic-dates")!;
  assert.deepEqual(dates.wrong.map((w) => [w.rule?.id, w.does]), [["rule:sales-day-closes-at-3am", "At midnight, by the server's clock"]]);
  assert.deepEqual(all.get("implementation:classic-db")!.databases.map((d) => d.id), ["database:trade-desk-db"]);

  const text = sharedText(bakery());
  assert.match(text, /^4 libraries are built into more than one app\./);
  assert.match(text, /inc_pricing\.asp .*\n  Built into 2 apps: Price book, Trade desk\n  Belongs to Trade desk; Price book reaches into it\.\n  Builds in: conn\.asp, inc_dates\.asp/);
  assert.match(text, /Known false: When does a sales day end\? "At 3 a\.m\., store time" \(Priya decided, 2026-12-09\)\. inc_dates\.asp \(Includes\/inc_dates\.asp#GetBusinessDay\) does something else/);
  assert.match(text, /Port order .*\n  1\. Bakery\.Common, conn\.asp, inc_dates\.asp\n  2\. inc_pricing\.asp$/);
});

test("apps that build a library in only through another library are counted, but not as direct", () => {
  const g = new Graph(memRepo([app("a"), app("b"), code("a-pages", [partOf("a"), dep("helpers")]), code("b-pages", [partOf("b"), dep("core")]), lib("helpers", [dep("core")]), lib("core")]));
  const core = sharedCode(g).find((s) => s.node.id === "implementation:core")!;
  assert.deepEqual(core.apps.map((a) => [a.app.id, a.direct]), [["app:a", false], ["app:b", true]]);
  assert.match(sharedText(g), /Built into 2 apps: b; through other libraries: a/);
});

test("libraries that build each other in are ported together", () => {
  const g = new Graph(memRepo([app("a"), app("b"), code("a-pages", [partOf("a"), dep("x")]), code("b-pages", [partOf("b"), dep("y")]), lib("x", [dep("y")]), lib("y", [dep("x"), dep("leaf")]), lib("leaf")]));
  const order = new Map(sharedCode(g).map((s) => [s.node.id, [s.order, s.cycle]]));
  assert.deepEqual(order.get("implementation:leaf"), [1, false]);
  assert.deepEqual(order.get("implementation:x"), [2, true]);
  assert.deepEqual(order.get("implementation:y"), [2, true]);
  assert.match(sharedText(g), /2\. x, y \(some of these build each other in: move them together\)/);
});

test("System draws shared code beside the apps that build it in, and building in adds no call", () => {
  const g = bakery();
  const v = systemView(g);
  assert.deepEqual(v.nodes.filter((n) => n.row === "shared").map((n) => n.id).sort(), [...sharedIds(g)].sort());
  const has = (a: string, kind: string, b: string) => v.links.some((l) => l.a === a && l.kind === kind && l.b === b);
  assert.ok(has("app:price-book", "builds_in", "implementation:trade-desk-pricing"));
  assert.ok(has("implementation:trade-desk-pricing", "builds_in", "implementation:classic-dates"));
  assert.ok(has("implementation:classic-db", "data", "database:trade-desk-db"));
  // The modern back office builds in the old VB.NET library through its month-end export.
  assert.ok(has("app:back-office", "builds_in", "implementation:bakery-common"));
  // Not a call between apps: the Price book doesn't call the Trade desk, it builds in the Trade desk's include.
  assert.ok(!has("app:price-book", "calls", "app:trade-desk"));
  // A library only one app builds in stays out; what it calls is that app's.
  assert.ok(!v.nodes.some((n) => n.id === "implementation:classic-mail"));
  assert.ok(has("app:trade-desk", "calls", "integration:mailpost"));
});

test("a bad change to shared code reaches every app that builds it in, as its own footprint", () => {
  const g = bakery();
  const b = blast(g, "implementation:classic-dates");
  const hit = new Map(b.affected.map((r) => [r.id, r]));
  for (const id of ["app:trade-desk", "app:price-book"]) {
    assert.equal(hit.get(id)?.partly, true, `${id} loses the part that builds it in`);
    assert.equal(hit.get(id)?.calls, 0);
  }
  assert.ok(hit.has("implementation:trade-desk-pricing"));
  assert.ok(hit.has("use_case:set-wholesale-prices"));
  assert.ok(!hit.has("app:wholesale-portal"));
  assert.match(blastText(g, "implementation:classic-dates"), /^inc_dates\.asp\n\nAffected if it breaks:\n  Direct:/);
  assert.match(blastText(g, "implementation:classic-mail"), /built into only one app/);
});

test("an app going down leaves the libraries it holds running in the other apps", () => {
  // The Price book builds in the Trade desk's inc_pricing.asp; the Trade desk site being stopped doesn't stop that copy.
  const g = new Graph(memRepo([app("a"), app("b"), code("a-pages", [partOf("a"), dep("rules")]), lib("rules", [partOf("b")]), code("b-pages", [partOf("b"), dep("rules")])]));
  const hit = new Set(blast(g, "app:b").affected.map((r) => r.id));
  assert.ok(!hit.has("implementation:rules"));
  assert.ok(!hit.has("app:a"));
  // A bad change to it still reaches both.
  const broke = new Set(blast(g, "implementation:rules").affected.map((r) => r.id));
  assert.ok(broke.has("app:a") && broke.has("app:b"));
});

test("a database a library uses is shared by every app that builds the library in", () => {
  assert.deepEqual(usersOf(bakery(), "database:trade-desk-db").apps.map((a) => a.id), ["app:price-book", "app:trade-desk"]);
});

test("a library's page names the apps that share it", () => {
  const page = pagesData(bakery(), "").pages.find((p) => p.id === "implementation:classic-db")!;
  const shared = page.sections.find((d) => d.heading === "Shared by these apps")!;
  assert.deepEqual(shared.items.map((i) => i.id), ["app:price-book", "app:trade-desk"]);
});

test("library is true or false, only on code, and a library has no server of its own", () => {
  const errs = (docs: Record<string, unknown>[]) => validate(memRepo(docs)).filter((p) => p.level === "error").map((p) => p.message);
  assert.ok(errs([{ ...app("a"), library: true }]).some((m) => /Only code has `library`/.test(m)));
  assert.ok(errs([code("x", [], { library: "yes" })]).some((m) => /`library` is true or false/.test(m)));
  const server = { id: "server:box", type: "server", title: "Box", status: "proposed", summary: "A box.", review: { author: "ana" } };
  const warnings = validate(memRepo([server, lib("x", [{ to: "server:box", type: "runs_on" }])])).filter((p) => p.level === "warning");
  assert.ok(warnings.some((p) => p.id === "implementation:x" && /no server of its own/.test(p.message)));
});

test("an app's page lists the libraries it builds in and what else shares them, and links to its place in System", () => {
  const d = pagesData(bakery(), "");
  const desk = d.pages.find((p) => p.id === "app:trade-desk")!;
  const libs = desk.sections.find((s) => s.heading === "Libraries it builds in")!;
  // Its own inc_pricing.asp is under "Built from"; what it builds in from elsewhere is listed here.
  assert.deepEqual(libs.items.map((i) => i.id), ["implementation:classic-db", "implementation:classic-dates", "implementation:classic-mail"]);
  assert.equal((libs.items[0] as { note?: string }).note, "also in Price book");
  assert.equal((libs.items[2] as { note?: string }).note, undefined);
  assert.equal(desk.inSystem, true);
  assert.equal(d.pages.find((p) => p.id === "implementation:classic-dates")!.inSystem, true);
  assert.equal(d.pages.find((p) => p.id === "implementation:classic-mail")!.inSystem, false);
  assert.equal(d.pages.find((p) => p.id === "rule:sales-day-closes-at-3am")!.inSystem, false);
});

test("similar doesn't pair code for its file type: every classic include is inc_….asp", () => {
  assert.deepEqual([...words("inc_dates.asp")], ["date"]);
  assert.deepEqual([...words("RecipeBook.Web.vbproj")], ["recipebook", "web"]);
});
