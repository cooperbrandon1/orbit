import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { databaseText, findCode, follow, followText, procsNamed, readDatabase, unsaid, type Database } from "../src/procs.js";

// A made-up bakery's database, written the ways real ones are: brackets, aliases, comma joins, old hints, nested comments.
const TABLES = `
CREATE TABLE [dbo].[tblOrders] (OrderID INT, AcctID INT, Status CHAR(1), Total MONEY)
GO
CREATE TABLE [dbo].[tblOrderLines] (OrderID INT, SKU VARCHAR(20), Qty INT)
GO
ALTER TABLE [dbo].[tblOrderLines] WITH CHECK ADD CONSTRAINT [FK_Lines] FOREIGN KEY([OrderID]) REFERENCES [dbo].[tblOrders] ([OrderID]) ON UPDATE NO ACTION ON DELETE CASCADE
GO
CREATE TABLE tblStock (SKU VARCHAR(20), OnHand INT)
CREATE TABLE tblAudit (Note VARCHAR(100))
CREATE TABLE tblMailQueue (Msg VARCHAR(100))
CREATE TABLE tblPrices (SKU VARCHAR(20), Price MONEY)
GO
`;
const CODE = `
SET ANSI_NULLS ON
GO
/* Takes an order. /* INSERT INTO tblOld VALUES (1) */ UPDATE tblOld SET X = 1 */
CREATE PROCEDURE [dbo].[usp_PlaceOrder] @AcctID INT, @Total MONEY = 0 OUTPUT
WITH RECOMPILE, EXECUTE AS OWNER
AS
BEGIN
  DECLARE @rc INT, @t TABLE (ID INT)
  -- DELETE FROM tblStock
  INSERT INTO @t SELECT OrderID FROM tblOrders (NOLOCK) WHERE AcctID = @AcctID
  INSERT [dbo].[tblOrders] (AcctID, Total) VALUES (@AcctID, dbo.fnPriceFor('BREAD', 'UPDATE tblNothing SET x = 1'))
  EXEC @rc = dbo.usp_ReserveStock @AcctID
  IF @rc = 0 EXECUTE usp_Missing
END
GO
CREATE PROC usp_ReserveStock @AcctID INT AS
  UPDATE s SET s.OnHand = s.OnHand - l.Qty
  FROM tblOrderLines l, tblStock s, #work w WHERE s.SKU = l.SKU
  DECLARE @sql NVARCHAR(200)
  SET @sql = N'DELETE FROM ' + 'tblBasket'
  EXEC sp_executesql @sql
GO
CREATE FUNCTION dbo.fnPriceFor (@SKU VARCHAR(20), @x VARCHAR(50)) RETURNS MONEY AS
BEGIN RETURN (SELECT Price FROM [tblPrices] WHERE SKU = @SKU) END
GO
CREATE TRIGGER dbo.trg_Orders_Audit ON dbo.tblOrders AFTER INSERT, UPDATE AS
  IF UPDATE(Status) INSERT INTO tblAudit SELECT 'order ' + Status FROM inserted
  UPDATE dbo.tblOrders SET Status = 'N' FROM inserted i WHERE i.OrderID = tblOrders.OrderID
GO
CREATE TRIGGER trg_Stock_Low ON tblStock FOR UPDATE AS
  INSERT INTO tblMailQueue (Msg) SELECT 'low' FROM inserted WHERE OnHand < 5
  EXEC msdb.dbo.sp_send_dbmail @recipients = 'baker'
GO
CREATE VIEW vwOrderTotals AS SELECT o.OrderID, l.Qty FROM tblOrders o INNER JOIN tblOrderLines AS l ON l.OrderID = o.OrderID
GO
CREATE TRIGGER trg_Everything ON DATABASE FOR CREATE_TABLE AS INSERT INTO tblAudit VALUES ('table')
GO
`;
const db = (...more: { path: string; text: string }[]): Database => readDatabase([{ path: "tables.sql", text: TABLES }, { path: "code.sql", text: CODE }, ...more]);
const one = (text: string) => readDatabase([{ path: "x.sql", text }]).code[0];
const what = (d: Database, name: string) => { const f = follow(d, name)!; return { changes: f.changes, reads: f.reads }; };

test("a procedure is followed through what it runs, the triggers on what it saves, and what those do", () => {
  const f = follow(db(), "usp_PlaceOrder")!;
  assert.deepEqual(f.lines.map((l) => "  ".repeat(l.depth) + l.text), [
    "adds to tblOrders",
    "  sets off trg_Orders_Audit",
    "    adds to tblAudit",
    "    changes tblOrders",
    "uses fnPriceFor",
    "  reads tblPrices",
    "runs usp_ReserveStock",
    "  changes tblStock",
    "    sets off trg_Stock_Low",
    "      adds to tblMailQueue",
    "      runs msdb.dbo.sp_send_dbmail, which isn't here (most likely SQL Server's own)",
    "  reads tblOrderLines, tblStock",
    "runs usp_Missing, which isn't here",
    "reads tblOrders",
  ]);
  assert.deepEqual(f.changes, ["tblOrders", "tblAudit", "tblStock", "tblMailQueue"]);
  assert.deepEqual(f.reads, ["tblPrices", "tblOrderLines"], "what it also changes is under changes");
  assert.deepEqual(f.missing, ["msdb.dbo.sp_send_dbmail", "usp_Missing"]);
  assert.deepEqual(f.open.map((o) => [o.name, o.why]), [["usp_ReserveStock", "puts its SQL together while it runs"]]);
  assert.equal(CODE.split("\n")[f.open[0].line - 1].trim(), "EXEC sp_executesql @sql");
  const text = followText("usp_PlaceOrder", f, "orders-db");
  assert.match(text, /changes: \[orders-db\.tblOrders, orders-db\.tblAudit, orders-db\.tblStock, orders-db\.tblMailQueue\]/);
  assert.match(text, /Read these yourself[\s\S]*code\.sql:\d+: puts its SQL together/);
});

test("saving to a table says what runs on its own, foreign keys that delete included", () => {
  const f = follow(db(), "tblOrders")!;
  assert.deepEqual(f.lines.map((l) => "  ".repeat(l.depth) + l.text), [
    "adding or changing a row", "  sets off trg_Orders_Audit", "    adds to tblAudit", "    changes tblOrders",
    "deleting a row", "  deletes the rows of tblOrderLines that point to it",
  ]);
  assert.match(followText("tblAudit", follow(db(), "tblAudit")!, "db"), /Saving to tblAudit\n {2}sets nothing off/);
  assert.equal(follow(db(), "tblNowhere"), null);
});

test("statements are read however they are written", () => {
  const w = (body: string) => one(`CREATE PROC p AS ${body}`).writes.map((x) => `${x.how} ${x.table}`);
  assert.deepEqual(w("UPDATE TOP (5) o SET x = 1 FROM dbo.tblOrders AS o JOIN tblStock s ON 1 = 1"), ["update dbo.tblOrders"]);
  assert.deepEqual(w("DELETE o FROM tblOrders o"), ["delete tblOrders"]);
  assert.deepEqual(w("WITH d AS (SELECT ROW_NUMBER() OVER (ORDER BY x) rn FROM tblOrders), e (a) AS (SELECT 1) DELETE FROM d WHERE rn > 1"), ["delete tblOrders"]);
  assert.deepEqual(w("MERGE INTO tblStock WITH (HOLDLOCK) AS t USING (SELECT SKU FROM tblOrderLines) AS s ON t.SKU = s.SKU WHEN MATCHED THEN UPDATE SET OnHand = 1 WHEN NOT MATCHED THEN INSERT (SKU) VALUES (s.SKU); DELETE FROM tblOld"), ["update tblStock", "insert tblStock", "delete tblOld"]);
  assert.deepEqual(w("SELECT * INTO tblCopy FROM tblOrders; SELECT * INTO #t FROM tblOrders; TRUNCATE TABLE tblBasket"), ["insert tblCopy", "empty tblBasket"]);
  assert.deepEqual(w("UPDATE tblOrders SET x = 1 OUTPUT deleted.x INTO tblLog WHERE y = 2"), ["update tblOrders", "insert tblLog"]);
  assert.deepEqual(w("DECLARE c CURSOR FOR SELECT x FROM tblOrders FOR UPDATE OF x; FETCH NEXT FROM c INTO @x; UPDATE STATISTICS tblOrders"), []);
  assert.deepEqual(w("INSERT INTO [Other DB]..[tbl Orders] (a) SELECT a FROM Srv.Other.dbo.tblX"), ["insert Other DB..tbl Orders"]);
  const r = one("CREATE PROC p AS DECLARE c CURSOR FOR SELECT x FROM tblA a, tblB, (SELECT 1 y FROM tblC) c, tblD WITH (NOLOCK); FETCH NEXT FROM cur INTO @x; SELECT * FROM OPENQUERY(Srv, 'SELECT 1') q");
  assert.deepEqual(r.reads, ["tblA", "tblB", "tblD", "tblC"].sort((a, b) => r.reads.indexOf(a) - r.reads.indexOf(b)));
  assert.equal(r.reads.length, 4);
  assert.deepEqual(r.open.map((o) => o.why), ["asks another server"]);
  assert.deepEqual(one("CREATE PROC p AS EXEC (@sql); EXEC @name 1; EXEC usp_x; EXEC dbo.[usp y] 2").runs.map((x) => x.name), ["usp_x", "dbo.usp y"]);
  assert.equal(one("CREATE PROC p AS EXEC (@sql); EXEC @name 1").open.length, 2);
});

test("a trigger that runs instead, one switched off, procedures that call each other, and other names for things", () => {
  const d = readDatabase([{ path: "x.sql", text: `
    CREATE TRIGGER trg_Instead ON vwOpen INSTEAD OF DELETE AS UPDATE tblOrders SET Status = 'X'
    GO
    CREATE VIEW vwOpen AS SELECT * FROM tblOrders
    GO
    CREATE PROC usp_Drop AS DELETE FROM vwOpen
    GO
    CREATE PROC usp_Edit AS UPDATE vwOpen SET Status = 'N'
    GO
    CREATE PROC usp_A AS EXEC usp_B
    GO
    CREATE PROC usp_B AS INSERT INTO synLog VALUES (1) EXEC usp_A
    GO
    CREATE TRIGGER trg_Off ON tblOrders FOR UPDATE AS DELETE FROM tblAudit
    GO
    ALTER TABLE [dbo].[tblOrders] DISABLE TRIGGER [trg_Off]
    GO
    CREATE SYNONYM [dbo].[synLog] FOR [Archive].[dbo].[tblLog]
  ` }]);
  assert.deepEqual(what(d, "usp_Drop"), { changes: ["tblOrders"], reads: [] });
  assert.match(followText("usp_Drop", follow(d, "usp_Drop")!, "db"), /deletes from vwOpen\n {4}trg_Instead runs instead\n {6}changes tblOrders\n {8}\(trg_Off would run here, and somebody switched it off\)/);
  assert.match(followText("usp_Edit", follow(d, "usp_Edit")!, "db"), /changes vwOpen, a view over tblOrders/);
  const loop = follow(d, "usp_A")!;
  assert.deepEqual(loop.lines.map((l) => l.text), ["runs usp_B", "adds to archive.dbo.tbllog", "runs usp_A again"]);
});

test("lists the server gave fill in what the text can't say", () => {
  const d = db(
    { path: "triggers.csv", text: '"schema","table","trigger","on","instead","off"\n"dbo","tblOrders","trg_Orders_Audit","INSERT","False","True"\n"dbo","tblPrices","trg_Hidden","UPDATE","False","False"' },
    { path: "keys.csv", text: "table,column,to_table,to_column,on_delete,on_update\ntblStock,SKU,tblPrices,SKU,NO_ACTION,CASCADE" },
    { path: "calls.csv", text: "from,kind,to_server,to_database,to_schema,to_name,to_kind\ndbo.usp_PlaceOrder,SQL_STORED_PROCEDURE,,,dbo,tblOrders,USER_TABLE\ndbo.usp_PlaceOrder,SQL_STORED_PROCEDURE,,,,tblMailQueue,USER_TABLE\ndbo.usp_PlaceOrder,SQL_STORED_PROCEDURE,,,,x,\ndbo.trg_Stock_Low,SQL_TRIGGER,,msdb,dbo,sp_send_dbmail," },
    { path: "jobs.csv", text: 'job,enabled,step,command\nNightly,1,Run,"EXEC usp_PlaceOrder"' },
  );
  assert.deepEqual([...d.schema.keys()].sort(), ["tblaudit", "tblmailqueue", "tblorderlines", "tblorders", "tblprices", "tblstock"], "nothing but tables is taken for a table");
  assert.ok(findCode(d, "trg_Orders_Audit")!.off);
  const f = follow(d, "tblPrices")!;
  assert.deepEqual(f.lines.map((l) => l.text), ["changing a row", "sets off trg_Hidden", "changes the rows of tblStock that point to it", "sets off trg_Stock_Low", "adds to tblMailQueue", "runs msdb.dbo.sp_send_dbmail, which isn't here (most likely SQL Server's own)"]);
  assert.match(followText("tblPrices", f, "db"), /trg_Hidden: can't be read here/);
  assert.deepEqual(findCode(d, "usp_PlaceOrder")!.open.map((o) => o.why), ["uses tblMailQueue, and it isn't clear how"], "only what the text doesn't explain");
  const all = databaseText(d);
  assert.match(all, /^2 procedures, 1 function, 1 view, 3 triggers/);
  assert.match(all, /tblOrders: trg_Orders_Audit, on insert, update \(switched off\)/);
  assert.match(all, /Procedures nothing in the database runs \(1\)[\s\S]*usp_PlaceOrder/);
});

test("orbit procs and orbit survey say it from the command line, for a folder or a file", () => {
  const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url)), at = (p: string) => fileURLToPath(new URL(`../../examples/${p}`, import.meta.url));
  const run = (...args: string[]) => { const r = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" }); return { status: r.status, out: r.stdout + r.stderr }; };
  const dir = mkdtempSync(join(tmpdir(), "orbit-procs-"));
  mkdirSync(join(dir, "code"));
  writeFileSync(join(dir, "columns.csv"), "table,column\ntblStandingOrders,ProductID\ntblStandingAudit,Note\ntblStandingAudit,At");
  // SQL Server's own tools save scripts as UTF-16.
  writeFileSync(join(dir, "code/dbo.trg_Standing.sql"), Buffer.from("\ufeffCREATE TRIGGER trg_Standing ON tblStandingOrders FOR INSERT AS INSERT INTO tblStandingAudit (Note) VALUES ('new')", "utf16le"));
  writeFileSync(join(dir, "code/dbo.usp_Close.sql"), "CREATE PROC usp_Close AS EXEC (@sql)");
  const schema = ["--schema", `trade-desk-db=${dir}`];
  assert.match(run("procs", ...schema).out, /1 procedure, 0 functions, 0 views, 1 trigger[\s\S]*tblStandingOrders: trg_Standing, on insert[\s\S]*usp_Close[\s\S]*code\/dbo\.usp_Close\.sql:1: puts its SQL together/);
  assert.match(run("procs", ...schema, "--from", "tblStandingOrders").out, /adding a row\n {4}sets off trg_Standing\n {6}adds to tblStandingAudit[\s\S]*code: code\/dbo\.trg_Standing\.sql\n {2}changes: \[trade-desk-db\.tblStandingAudit\]/);
  assert.deepEqual(JSON.parse(run("procs", ...schema, "--from", "usp_Close", "--json").out).open, [{ file: "code/dbo.usp_Close.sql", name: "usp_Close", line: 1, why: "puts its SQL together while it runs" }]);
  assert.deepEqual([run("procs").status, run("procs", ...schema, "--from", "usp_Nope").status], [2, 1]);
  const s = run("survey", at("bakery"), "--code-dir", at("bakery-code/TradeDesk"), "--repo", "TradeDesk", ...schema).out;
  assert.match(s, /What the database also does when a step runs[\s\S]*use_case:place-standing-order {2}step \S+: saving to tblStandingOrders also changes tblStandingAudit/);
  assert.match(run("survey", at("bakery"), "--code-dir", at("bakery-code/TradeDesk"), "--schema", `nowhere-db=${dir}`).out, /there is no database:nowhere-db on the map/);
});

test("the survey says what a step leaves out: procedures nobody lists, and what the database does by itself", () => {
  const d = db();
  const named = procsNamed(d, [{ path: "orders/save.asp", text: "' usp_ReserveStock is old\nobjCmd.CommandText = \"usp_PlaceOrder\"\nsql = \"EXEC dbo.usp_ReserveStock \" & id\nusp_PlaceOrder = 1" }]);
  assert.deepEqual([...named].map(([c, at]) => [c.name, at]), [["dbo.usp_PlaceOrder", ["orders/save.asp:2"]], ["usp_ReserveStock", ["orders/save.asp:3"]]]);
  const step = (code: string[], ...changes: string[]) => [{ id: "use_case:order", steps: [{ id: "save", code, changes: changes.map((name) => ({ db: "database:orders", name })) }] }];
  const dbs = new Map([["database:orders", d]]);
  assert.deepEqual(unsaid(dbs, step(["code:Orders-db/code.sql#usp_PlaceOrder"], "tblOrders", "tblAudit")), [
    { useCase: "use_case:order", step: "save", because: "usp_PlaceOrder", changes: ["tblStock", "tblMailQueue"] },
    { useCase: "use_case:order", step: "save", because: "saving to tblOrders", changes: ["tblOrderLines"] },
  ]);
  assert.deepEqual(unsaid(dbs, step(["code:Orders/orders/save.asp"], "tblStock", "tblMailQueue")), []);
});
