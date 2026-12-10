import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { databasesOf, usersOf } from "../src/databases.js";
import { databasesText, questions, serversText } from "../src/commands.js";
import { coverage } from "../src/coverage.js";
import { listData } from "../src/list.js";
import { validate } from "../src/validate.js";
import { whySentences } from "../src/why.js";
import { blast, systemView } from "../src/system.js";

const bakery = () => new Graph(load(EXAMPLE));
const errors = (repo: ReturnType<typeof load>) => validate(repo).filter((p) => p.level === "error").map((p) => p.message);

test("a database knows the apps that share it, counting apps whose code uses it", () => {
  const g = bakery();
  const u = usersOf(g, "database:orders-db");
  assert.deepEqual(u.apps.map((n) => n.id), ["app:back-office", "app:online-shop", "app:store-till", "app:wholesale-portal"]);
  assert.ok(u.code.some((n) => n.id === "implementation:preorder-api"));
  assert.deepEqual(u.servers.map((n) => n.id), ["server:shop-web-host"]);
  // Staff rota uses the back office database itself; nobody has mapped its code. The Recipe book builds in a library
  // that uses it, so it shares it too.
  assert.deepEqual(usersOf(g, "database:back-office-db").apps.map((n) => n.id), ["app:back-office", "app:recipe-book", "app:staff-rota"]);
  // An app's databases include its code's.
  assert.deepEqual(databasesOf(g, "app:back-office").map((n) => n.id), ["database:back-office-db", "database:orders-db"]);
});

test("a database sits under what uses it, so its why reads up through the code", () => {
  const g = bakery();
  const up = g.reach("database:orders-db", "up");
  assert.ok(up.has("implementation:preorder-api"));
  assert.ok(up.has("persona:online-customer"));
  // The server a database runs on reaches up through it.
  assert.ok(g.reach("server:shop-web-host", "up").has("database:orders-db"));
  const { whys } = whySentences(g, "database:orders-db", 20);
  assert.match(whys.map((w) => w.text).join("\n"), /^Orders database is used by Preorder API, which delivers /m);
});

test("databases change no code coverage figure", () => {
  const without = load(EXAMPLE);
  without.nodes = without.nodes.filter((n) => n.type !== "database");
  for (const n of without.nodes) n.links = n.links.filter((l) => l.type !== "uses");
  // Every figure but the share of reviewed nodes, which counts the databases themselves.
  const { reviewed: _a, ...a } = coverage(new Graph(without));
  const { reviewed: _b, ...b } = coverage(bakery());
  assert.deepEqual(a, b);
});

test("orbit databases lists every database with what it is, where it runs and the apps that share it", () => {
  const text = databasesText(bakery());
  assert.match(text, /Orders database  database:orders-db  \[Unreviewed\]\n  PostgreSQL · on Shop web host\n  Shared by 4 apps: Back office, Online shop, Store till, Wholesale portal\n  Code: /);
  assert.match(serversText(bakery()), /Office server .*\n(.*\n)*  Databases: Back office database/);
  const none = load(EXAMPLE);
  none.nodes = none.nodes.filter((n) => n.type !== "database");
  assert.match(databasesText(new Graph(none)), /No databases on the map/);
});

test("a database nothing uses, or with no server once the map has servers, is a question", () => {
  const repo = load(EXAMPLE);
  repo.nodes.push({ id: "database:old-stock-db", type: "database", title: "Old stock database", status: "proposed", review: { author: "sam" }, links: [], fields: { summary: "Stock counts from before the stock app." }, file: "nodes/database/old-stock-db.yaml" });
  const qs = questions(new Graph(repo));
  assert.deepEqual(qs.filter((q) => q.about === "database:old-stock-db").map((q) => q.kind), ["Nothing uses it", "Where it runs"]);
  // The example's databases are used and placed, so nobody is asked about them.
  assert.ok(!questions(bakery()).some((q) => q.about?.startsWith("database:")));
  assert.ok(validate(repo).some((p) => p.level === "warning" && p.id === "database:old-stock-db" && /`uses`/.test(p.message)));
});

test("uses only goes from an app or code to a database; engine only on databases, as text", () => {
  const repo = load(EXAMPLE);
  const rule = repo.nodes.find((n) => n.type === "rule")!;
  rule.links.push({ to: "database:orders-db", type: "uses", status: "proposed" });
  assert.ok(validate(repo).some((p) => p.level === "error" && p.id === rule.id && /uses/.test(p.message)));
  const db = (more: Record<string, unknown>) => ({ id: "database:d", type: "database", title: "D", status: "proposed", summary: "D.", review: { author: "ana" }, ...more });
  assert.deepEqual(errors(memRepo([db({ engine: "PostgreSQL" })])), []);
  assert.ok(errors(memRepo([db({ engine: ["PostgreSQL", "16"] })])).includes("`engine` is one line of text."));
  const server = { id: "server:s", type: "server", title: "S", status: "proposed", summary: "S.", engine: "PostgreSQL", review: { author: "ana" } };
  assert.ok(errors(memRepo([server])).includes("Only databases have `engine`."));
});

test("System draws databases beside the apps that share them, and a database going down takes their code with it", () => {
  const g = bakery();
  const view = systemView(g);
  assert.ok(view.nodes.some((n) => n.id === "database:orders-db" && n.row === "hosting"));
  const data = view.links.filter((l) => l.kind === "data" && l.b === "database:orders-db").map((l) => l.a).sort();
  assert.deepEqual(data, ["app:back-office", "app:online-shop", "app:store-till", "app:wholesale-portal"]);
  assert.ok(view.links.some((l) => l.kind === "runs_on" && l.a === "database:orders-db" && l.b === "server:shop-web-host"));

  // Code that uses it is hit, so its apps lose that part only.
  const b = blast(g, "database:orders-db");
  assert.equal(b.affected.find((r) => r.id === "app:online-shop")?.partly, true);
  assert.ok(b.affected.some((r) => r.id === "use_case:place-preorder"));
  assert.ok(b.reliesOn.some((r) => r.id === "server:shop-web-host"));
  // An app that uses a database itself, with no mapped code, goes down with it; so does its server's database.
  const office = blast(g, "server:office-server");
  assert.ok(office.affected.some((r) => r.id === "database:back-office-db"));
  const rota = office.affected.find((r) => r.id === "app:staff-rota");
  assert.ok(rota && !rota.partly);
});

test("a database's page lists the apps that share it and the people who depend on it", () => {
  const page = listData(bakery(), "2026-12-08").pages.find((p: { id: string }) => p.id === "database:orders-db")!;
  assert.ok(page.sections.some((s: { heading: string }) => s.heading === "Used by"));
  assert.ok(page.derived.some((d) => d.heading === "Apps whose code uses it" && d.items.some((i) => i.id === "app:online-shop")));
  assert.ok(page.derived.some((d) => d.heading === "People who depend on it" && d.items.some((i) => i.id === "persona:online-customer")));
  assert.ok(page.fields.some((f: { label: string; value: string }) => f.label === "Engine" && f.value === "PostgreSQL"));
});
