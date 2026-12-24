import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, figures } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { runningOn, serversOf } from "../src/servers.js";
import { questions, serversText } from "../src/commands.js";
import { pagesData } from "../src/pages.js";
import { validate } from "../src/validate.js";
import { whySentences } from "../src/why.js";

const bakery = () => new Graph(load(EXAMPLE));

test("a server knows what runs on it, counting apps whose code runs there", () => {
  const g = bakery();
  const r = runningOn(g, "server:office-server");
  assert.deepEqual(r.apps.map((n) => n.id), ["app:back-office", "app:price-book", "app:recipe-book", "app:trade-desk"]);
  assert.deepEqual(r.code.map((n) => n.id), ["implementation:month-end-export", "implementation:nightly-cleanup"]);
  assert.deepEqual(serversOf(g, "app:online-shop").map((n) => n.id), ["server:shop-web-host"]);
});

test("a server sits under what runs on it, so its why reads up through the code", () => {
  const g = bakery();
  const up = g.reach("server:shop-web-host", "up");
  assert.ok(up.has("implementation:preorder-api"));
  assert.ok(up.has("persona:online-customer"));
  const { whys } = whySentences(g, "server:shop-web-host");
  assert.match(whys.map((w) => w.text).join("\n"), /^Shop web host runs Preorder API, which delivers /m);
});

test("servers change no code coverage figure", () => {
  const without = load(EXAMPLE);
  without.nodes = without.nodes.filter((n) => n.type !== "server");
  for (const n of without.nodes) n.links = n.links.filter((l) => l.type !== "runs_on");
  // Every figure but the share of reviewed nodes, which counts the servers themselves.
  const { reviewed: _a, ...a } = figures(new Graph(without));
  const { reviewed: _b, ...b } = figures(bakery());
  assert.deepEqual(a, b);
});

test("once a map has servers, it asks where each app runs and what runs on an empty server", () => {
  const qs = questions(bakery());
  assert.deepEqual(qs.filter((q) => q.kind === "Nothing runs here").map((q) => q.about), ["server:old-reports-box"]);
  const where = qs.filter((q) => q.kind === "Where it runs").map((q) => q.about);
  assert.ok(where.includes("app:driver-app"));
  // Back office runs on the office server, so nobody is asked about it.
  assert.ok(!where.includes("app:back-office"));
  // A map with no servers asks nothing about them.
  const none = load(EXAMPLE);
  none.nodes = none.nodes.filter((n) => n.type !== "server");
  for (const n of none.nodes) n.links = n.links.filter((l) => l.type !== "runs_on");
  assert.ok(!questions(new Graph(none)).some((q) => q.kind === "Where it runs" || q.kind === "Nothing runs here"));
});

test("orbit servers lists every server with what it is, its apps and code, and the apps with none", () => {
  const text = serversText(bakery());
  assert.match(text, /Office server \(production\)  server:office-server  \[Unreviewed\]\n  Windows · \.NET Framework · .*\n  Hosts: backoffice-01\n  Also called: back office PC\n  Apps: Back office, Price book, Recipe book, Trade desk\n  Code: Month-end export, Nightly cleanup job/);
  assert.match(text, /Old reports box .*\n  Windows\n  Nothing recorded runs here\./);
  assert.match(text, /Store app host .*\n.*\n  Hosts: apps\.bakery\.example\n  Also called: app box\n  Apps: Catering portal, Kitchen display, Staff rota, Store till, Wholesale portal/);
  assert.match(text, /Apps with no server recorded: Driver app$/);
});

test("runs_on only goes from an app or code to a server, and an empty server is a warning", () => {
  const repo = load(EXAMPLE);
  const rule = repo.nodes.find((n) => n.type === "rule")!;
  rule.links.push({ to: "server:office-server", type: "runs_on", status: "proposed" });
  const problems = validate(repo);
  assert.ok(problems.some((p) => p.level === "error" && p.id === rule.id && /runs_on/.test(p.message)));
  assert.ok(validate(load(EXAMPLE)).some((p) => p.level === "warning" && p.id === "server:old-reports-box"));
});

test("a server's page lists what runs there, and the apps whose code does", () => {
  const page = pagesData(bakery(), "2026-12-07").pages.find((p: { id: string }) => p.id === "server:office-server")!;
  assert.ok(page.sections.some((s: { heading: string }) => s.heading === "Runs here"));
  const repo = load(EXAMPLE);
  repo.nodes.find((n) => n.id === "implementation:refund-tool")!.links.push({ to: "server:shop-web-host", type: "runs_on", status: "proposed" });
  const shop = pagesData(new Graph(repo), "").pages.find((p) => p.id === "server:shop-web-host")!;
  assert.deepEqual(shop.sections.find((s) => s.heading === "Apps whose code runs here")!.items.map((i) => i.id), ["app:store-till"]);
});
