import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { stringify } from "yaml";
import { EXAMPLE, FIXTURE, memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { diffRepos, diffText } from "../src/diff.js";
import { load } from "../src/load.js";
import { trustOf } from "../src/model.js";
import { journeysOf, stepsOf } from "../src/steps.js";
import { brokenSources, brokenTables, survey, surveyText } from "../src/survey.js";
import { notInDatabase, readSchema, sqlWrites } from "../src/tables.js";
import { validate } from "../src/validate.js";
import { parse } from "yaml";

// What the code does is read from it, into a folder nobody writes in by hand, so reading it again never touches what
// people said.

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));
type Doc = Record<string, unknown>;
const order = (more: Doc = {}) => ({ id: "use_case:order", type: "use_case", title: "Order", status: "proposed", summary: "s", review: { author: "ana", sources: ["interview:one"] }, links: [{ to: "persona:buyer", type: "serves" }], ...more });
const code = (slug: string, more: Doc = {}) => ({ id: `implementation:${slug}`, type: "implementation", title: slug, summary: "s", repo: "shop", paths: [`${slug}/**`], ...more });
const db = { id: "database:db", type: "database", title: "DB", status: "proposed", summary: "s", review: { author: "ana" } };
const step = (more: Doc = {}) => ({ id: "pay", title: "Pay", code: ["code:shop/pay/Card.asp#Charge"], ...more });
const read = (more: Doc = {}): Record<string, string> => ({ "read/order.yaml": stringify({ of: "use_case:order", read: "2026-12-24", steps: [step()], ...more }) });
const make = (extra: Record<string, string>, docs: Doc[] = [persona("buyer"), order(), code("pay"), db]) => memRepo(docs, extra);
const problems = (extra: Record<string, string>, docs?: Doc[]) => validate(make(extra, docs)).map((p) => `${p.level}: ${p.message}`);

test("a reading goes on its use case, and the code its steps run delivers it", () => {
  const g = new Graph(make(read()));
  const u = g.byId.get("use_case:order")!;
  assert.deepEqual([u.reading!.on, u.reading!.file, stepsOf(u).map((s) => [s.id, s.read])], ["2026-12-24", "read/order.yaml", [["pay", true]]]);
  assert.deepEqual(g.pathsUp("implementation:pay"), [["implementation:pay", "use_case:order", "persona:buyer"]], "nobody has to link the two as well");
  assert.equal(trustOf(g.byId.get("implementation:pay")!), "read");
  // A library is reached through the code that builds it in, so running it delivers nothing by itself.
  const lib = new Graph(make(read(), [persona("buyer"), order(), code("pay", { library: true }), db]));
  assert.deepEqual(lib.pathsUp("implementation:pay"), []);
});

test("a reading takes the place of the steps somebody drafted from the same app, and leaves another app's alone", () => {
  const apps = ["desk", "till"].map((a) => ({ id: `app:${a}`, type: "app", title: a, status: "proposed", summary: "s", review: { author: "ana" } }));
  const old = order({ links: [{ to: "persona:buyer", type: "serves" }, ...apps.map((a) => ({ to: a.id, type: "happens_in" }))], steps: [{ id: "old-pay", title: "Old", app: "app:desk", evidence: "inferred", code: ["code:shop/pay/a.asp"] }, { id: "ring-up", title: "Ring it up", app: "app:till" }] });
  const g = new Graph(make(read({ steps: [step({ app: "app:desk" })] }), [persona("buyer"), ...apps, old, code("pay"), db]));
  assert.deepEqual(journeysOf(g, g.byId.get("use_case:order")!).map((j) => [j.app?.id, j.read, j.steps.map((s) => s.id)]), [["app:desk", "2026-12-24", ["pay"]], ["app:till", null, ["ring-up"]]]);
});

test("validate holds a reading to its shape, and says how to fix it", () => {
  const has = (more: Doc, re: RegExp) => assert.ok(problems(read(more)).some((m) => re.test(m)), `${re} in\n${problems(read(more)).join("\n")}`);
  assert.deepEqual(problems(read()).filter((m) => m.startsWith("error")), []);
  has({ of: "use_case:gone" }, /error: .*use_case:gone/);
  has({ read: "last week" }, /needs `read`: the day the code was read/);
  has({ commits: { shop: "main" } }, /`commits\.shop` is the commit that was read/);
  has({ steps: undefined }, /needs `steps`, or `nothing_in`/);
  has({ nothing_in: ["persona:buyer"] }, /isn't an app on the map/);
  has({ steps: [step({ evidence: "inferred" })] }, /leave `evidence` out/);
  has({ steps: [step({ code: undefined })] }, /what it was read from/);
  has({ steps: [step({ reads: ["tblOrders"] })] }, /Write the database first: trade-desk-db\.tblOrders/);
  has({ steps: [step({ changes: ["gone.tblOrders"] })] }, /there is no database:gone on the map/);
  has({ steps: [step({ calls: ["integration:gone"] })] }, /isn't on the map\. If nobody knows what it is yet, write its name in plain words/);
  has({ steps: [step({ when: "it is late" })] }, /only happens sometimes, so it comes after the step it happens from/);
  has({ steps: [step({ system: "Posts to http://10.20.0.15/pay" })] }, /network address/);
  has({ stesp: [] }, /doesn't read `stesp`/);
  assert.ok(problems({ ...read(), "read/again.yaml": read()["read/order.yaml"] }).some((m) => /^error: .*(two|already|both)/i.test(m)), "two readings of one use case");
});

test("reading the code again asks nobody for a review, even on a reviewed use case", () => {
  const docs = [persona("buyer"), order({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:one"] } }), code("pay"), db];
  const r = diffRepos(make(read(), docs), make(read({ read: "2026-12-25", steps: [step({ title: "Pay by card" })] }), docs), "sam", []);
  assert.deepEqual([r.changes, r.problems, r.read], [[], [], ["use_case:order"]]);
  assert.match(diffText(r), /read {5}use_case:order {2}\(from the code; nothing to review\)/);
});

test("a survey holds a reading against the code: files, functions and tables", () => {
  const g = new Graph(make(read({ steps: [step({ code: ["code:shop/pay/Card.asp#Charge", "code:shop/pay/Gone.asp"], reads: ["db.tblOrders"], changes: ["db.tblRefunds"] })] })));
  const text = (p: string) => (p === "pay/Card.asp" ? 'Sub Charge()\n  sql = "SELECT * FROM tblOrders"\nEnd Sub' : undefined);
  assert.deepEqual(brokenSources(g, "shop", ["pay/Card.asp"], text).map((b) => [b.source, b.problem]), [["step pay: code:shop/pay/Gone.asp", "no file"]]);
  const whole = new Graph(make(read({ steps: [step({ reads: ["db.tblOrders"], changes: ["db.tblRefunds"] })] })));
  assert.deepEqual(brokenTables(whole, "shop", text).map((b) => [b.source, b.problem]), [["step pay: db.tblRefunds", "no table"]]);
  // The code can name a table the database dropped years ago.
  assert.deepEqual(brokenTables(whole, "shop", text, new Map([["database:db", readSchema("tblRefunds,Amount")]])).map((b) => [b.source, b.problem]), [["step pay: db.tblOrders", "not in the database"], ["step pay: db.tblRefunds", "no table"]]);
});

test("a survey says which use cases somebody still has to read, in the repo that delivers them", () => {
  const linked = code("pay", { links: [{ to: "use_case:order", type: "realizes" }] });
  const g = new Graph(make({}, [persona("buyer"), order(), linked, db]));
  assert.deepEqual(survey(g, ["pay/Card.asp"], "shop").unread.map((n) => n.id), ["use_case:order"]);
  assert.match(surveyText(g, survey(g, ["pay/Card.asp"], "shop")), /Order/);
  assert.deepEqual(survey(new Graph(make(read())), ["pay/Card.asp"], "shop").unread, []);
});

// ------------------------------------------------------------ what the code writes against what the database has

test("statements that write are read off the code, and a button that says Update is not one", () => {
  const asp = [
    "' UPDATE tblOld SET Gone = 1",
    'sql = "INSERT INTO tblOrders (AcctID, [Due Date], Qty) VALUES (" & id & ")"',
    'sql = "UPDATE [dbo].[tblOrders] SET Paused = 1, Note = \'\' WHERE OrderID = 4"',
    'sql = "UPDATE tblTrays " & _',
    '      "SET Returned = 1"',
    '<input type="submit" value="Update Order">',
    'sql = "DELETE FROM tblCarts WHERE Age > 7"',
  ].join("\n");
  assert.deepEqual(sqlWrites(asp), [
    { table: "tblOrders", columns: ["AcctID", "Qty"], line: 2 },
    { table: "tblOrders", columns: ["Paused", "Note"], line: 3 },
    { table: "tblTrays", columns: [], line: 4 },
    { table: "tblCarts", columns: [], line: 7 },
  ]);
});

test("a schema is the SQL that makes the tables, or a list of names", () => {
  const sql = "CREATE TABLE [dbo].[Orders] (Id INT NOT NULL, Total DECIMAL(10, 2), CONSTRAINT pk PRIMARY KEY (Id));\nALTER TABLE Orders ADD Paused BIT;\nALTER TABLE Orders DROP COLUMN Total;\nCREATE TABLE Old (Id INT);\nDROP TABLE Old;";
  assert.deepEqual([...readSchema(sql)].map(([t, c]) => [t, [...c]]), [["orders", ["id", "paused"]]]);
  for (const list of ["TABLE_NAME,COLUMN_NAME\nOrders,Id\nOrders,Paused", "dbo,Orders,Id\ndbo,Orders,Paused", "Orders.Id\nOrders.Paused", "TABLE_CATALOG,TABLE_SCHEMA,TABLE_NAME,COLUMN_NAME,COLUMN_DEFAULT\nBakery,dbo,Orders,Id,\nBakery,dbo,Orders,Paused,\"((0),1)\"", "\uFEFF\"schema\",\"table\",\"column\",\"type\"\n\"dbo\",\"Orders\",\"Id\",\"int\"\n\"dbo\",\"Orders\",\"Paused\",\"bit\""]) assert.deepEqual([...readSchema(list)].map(([t, c]) => [t, [...c]]), [["orders", ["id", "paused"]]], list);
});

test("code that saves into a column the database dropped is found, with every place that does it", () => {
  const uses = (l: string) => sqlWrites(`sql = "${l}"`);
  const files = [{ path: "a.asp", uses: uses("UPDATE Orders SET Total = 1, Paused = 0") }, { path: "b.asp", uses: uses("INSERT INTO Orders (Total) VALUES (1)") }, { path: "c.asp", uses: uses("DELETE FROM Carts") }];
  assert.deepEqual(notInDatabase([readSchema("Orders,Id\nOrders,Paused")], files).map((x) => [x.table, x.column, x.at]), [["Carts", undefined, ["c.asp:1"]], ["Orders", "Total", ["a.asp:1", "b.asp:1"]]]);
  assert.deepEqual(notInDatabase([], files), [], "with no schema there is nothing to hold it against");
});

test("orbit survey --schema and --strict say so from the command line", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-schema-")), kb = join(dir, "kb"), shop = join(dir, "shop"), schema = join(dir, "schema.csv");
  for (const d of ["nodes/use_case", "nodes/persona", "nodes/implementation", "nodes/database", "read"]) mkdirSync(join(kb, d), { recursive: true });
  mkdirSync(join(shop, "pay"), { recursive: true });
  const put = (p: string, d: unknown) => writeFileSync(join(kb, p), stringify(d));
  put("orbit.config.yaml", { name: "Shop" });
  put("nodes/persona/buyer.yaml", persona("buyer"));
  put("nodes/use_case/order.yaml", order());
  put("nodes/implementation/pay.yaml", code("pay"));
  put("nodes/database/db.yaml", db);
  writeFileSync(join(kb, "read/order.yaml"), read({ steps: [step({ changes: ["db.tblOrders"] })] })["read/order.yaml"]);
  writeFileSync(join(shop, "pay/Card.asp"), 'Sub Charge()\n  sql = "UPDATE tblOrders SET Paid = 1, OldFlag = 0"\nEnd Sub\n');
  writeFileSync(schema, "tblOrders,Paid\n");
  const run = (...args: string[]) => {
    try {
      return { status: 0, out: execFileSync("node", [CLI, "survey", kb, "--code-dir", shop, "--repo", "shop", ...args], { encoding: "utf8", stdio: "pipe" }) };
    } catch (e) {
      const x = e as { status: number; stdout: string };
      return { status: x.status, out: x.stdout };
    }
  };
  const r = run("--schema", `db=${schema}`);
  assert.match(r.out, /This code writes to things the database doesn't have \(1\)\. It fails when it runs/);
  assert.match(r.out, /tblOrders\.OldFlag: pay\/Card\.asp:2/);
  // A folder of scripts, one for each table, does as well as one file.
  mkdirSync(join(dir, "scripts"));
  writeFileSync(join(dir, "scripts/tblOrders.sql"), "CREATE TABLE tblOrders (Paid BIT, OldFlag BIT)");
  writeFileSync(join(dir, "scripts/tblCarts.sql"), "CREATE TABLE tblCarts (Id INT)");
  assert.doesNotMatch(run("--schema", `db=${join(dir, "scripts")}`).out, /doesn't have/);
  assert.equal(run("--strict").status, 0);
  writeFileSync(join(kb, "read/order.yaml"), readFileSync(join(kb, "read/order.yaml"), "utf8").replace("Card.asp#Charge", "Card.asp#Refund"));
  assert.equal(run("--strict").status, 1);
});

test("maps from before readings load, validate and draw as they did", () => {
  for (const dir of [FIXTURE]) assert.deepEqual(validate(load(dir)).filter((p) => p.level === "error"), []);
  const old = memRepo([persona("buyer"), order({ steps: [{ id: "pick", title: "Pick" }, { id: "pay", title: "Pay", evidence: "inferred", code: ["code:shop/pay/Card.asp"], stamp: { by: "rosa", on: "2026-12-23" } }, { id: "tip", title: "Tip", side_trip: true, evidence: "inferred", code: ["code:shop/pay/Tip.asp"] }] }), code("pay", { status: "confirmed", review: { author: "sam", reviewed_by: ["jon"], sources: ["code:shop"] }, links: [{ to: "use_case:order", type: "realizes", status: "confirmed" }] })]);
  assert.deepEqual(validate(old).filter((p) => p.level === "error"), []);
  const g = new Graph(old), [j] = journeysOf(g, g.byId.get("use_case:order")!);
  assert.deepEqual(j.steps.map((s) => [s.id, s.n]), [["pick", 1], ["pay", 2], ["tip", null]]);
});

test("the example's readings hold no table its own files don't name", () => {
  const g = new Graph(load(EXAMPLE)), root = fileURLToPath(new URL("../../examples/bakery-code/", import.meta.url));
  const text = (repo: string) => (p: string) => { try { return readFileSync(join(root, repo, p), "utf8"); } catch { return undefined; } };
  let tables = 0;
  for (const u of g.ofType("use_case")) for (const s of stepsOf(u).filter((x) => x.read)) {
    const all = s.code.map((c) => { const [repo, ...rest] = c.slice(5).split("#")[0].split("/"); return text(repo)(rest.join("/")); });
    assert.ok(all.every((x) => x !== undefined), `${u.id} ${s.id}: a file is gone`);
    for (const t of [...s.reads, ...s.changes]) { tables++; assert.match(all.join("\n"), new RegExp(`\\b${t.name}\\b`), `${u.id} ${s.id}: ${t.name}`); }
  }
  assert.ok(tables > 80);
  assert.ok(parse(readFileSync(join(EXAMPLE, "read/place-standing-order.yaml"), "utf8")).steps.length === 5);
});
