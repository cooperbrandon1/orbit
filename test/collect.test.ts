import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync as run_, type ExecFileSyncOptions } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { follow, readDatabase } from "../src/procs.js";
import { readSchema } from "../src/tables.js";

// The script that collects an old system off its server, run on a made-up one: IIS's settings, a folder of logs and the
// example's code. GitHub's machines have PowerShell; without it these are skipped. The queries run on a real
// SQL Server in CI, in test/on-sql-server.ps1.

// A run that never comes back fails its test instead of holding up the rest.
const execFileSync = (file: string, args: string[], options: ExecFileSyncOptions) => run_(file, args, { timeout: 90_000, ...options }) as string;
const SCRIPT = fileURLToPath(new URL("../../plugin/skills/knowledge-discover/collect.ps1", import.meta.url));
const CODE = fileURLToPath(new URL("../../examples/bakery-code", import.meta.url));
const SHELL = process.env.ORBIT_PWSH ?? "pwsh";
const has = (() => { try { execFileSync(SHELL, ["-NoProfile", "-NonInteractive", "-Command", "exit 0"], { stdio: "ignore" }); return true; } catch { return false; } })();
const skip = has ? false : "no PowerShell here";
const pwsh = (command: string) => execFileSync(SHELL, ["-NoProfile", "-NonInteractive", "-Command", command], { encoding: "utf8", stdio: "pipe" });
const quote = (s: string) => `'${s.replace(/'/g, "''")}'`;
const lib = (command: string) => JSON.parse(pwsh(`. ${quote(SCRIPT)} -Library; ${command} | ConvertTo-Json -Depth 5 -Compress`));
const files = (dir: string) => (readdirSync(dir, { recursive: true, withFileTypes: true }) as { name: string; parentPath: string; isFile(): boolean }[]).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).replaceAll("\\", "/"));
const csv = (file: string) => readFileSync(file, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map((l) => [...l.matchAll(/"([^"]*)"/g)].map((m) => m[1]));

test("passwords and keys are taken out of code, and everything else about it stays", { skip }, () => {
  const hide = (s: string) => lib(`Hide-Secrets ${quote(s)}`) as string;
  assert.equal(hide('objConn.Open "Provider=SQLOLEDB;Data Source=bakery;Initial Catalog=TradeDesk;User ID=orders;Password=sourdough1"'), 'objConn.Open "Provider=SQLOLEDB;Data Source=bakery;Initial Catalog=TradeDesk;User ID=***;Password=***"');
  assert.equal(hide('strPassword = "sourdough1"'), 'strPassword = "***"');
  assert.equal(hide('<add key="PayGateApiKey" value="rye-42" />'), '<add key="PayGateApiKey" value="***" />');
  assert.equal(hide('{ "ApiKey": "rye-42", "Store": "Riverside" }'), '{ "ApiKey": "***", "Store": "Riverside" }');
  const started = Date.now();
  assert.equal(lib("(Hide-Secrets ('0x' + ('4D5A90AF' * 200000) + ' password: \"rye-42\"')).EndsWith('password: \"***\"')"), true, "a long line of hex doesn't hold it up");
  assert.ok(Date.now() - started < 10000);
  for (const same of [
    'sql = "UPDATE tblAccounts SET Password = \'" & strNew & "\' WHERE AcctID = " & id',
    '<input type="password" name="pw">',
    'If Request.Form("password") = "" Then',
    'Response.Redirect "edit.asp?uid=" & uid',
    "SELECT Qty FROM tblStandingOrders WHERE Paused = 0",
  ]) assert.equal(hide(same), same);
});

test("logs become counts: visits, the button when the address says one, and nothing about anybody", { skip }, () => {
  const log = [
    "#Software: Microsoft Internet Information Services", "#Fields: date time cs-method cs-uri-stem cs-uri-query cs-username c-ip cs(User-Agent) sc-status",
    "2026-11-02 09:00:00 GET /orders/Standing.asp email=ana@example.com BAKERY\\ana 10.20.0.15 Browser 200",
    "2026-11-02 09:00:01 GET /img/loaf.png - - 10.20.0.15 Browser 200",
    "2026-11-02 09:01:00 POST /orders/confirm.asp file=/docs/slip.pdf - 10.20.0.15 Browser 302",
    "2026-11-02 09:02:00 GET /orders/edit.asp cmd=pause&order=12 - 10.20.0.15 Browser 200",
    "2026-11-02 11:00:00 GET /orders/standing.asp - - 10.20.0.15 Browser 200",
    "2026-11-03 09:00:00 GET /orders/standing.asp cmd=77 - 10.20.0.16 Browser 500",
  ].join("\n");
  const out = lib(`$t = New-Tally; Add-ToTally $t (New-Object IO.StringReader(${quote(log)})); @{ from = $t.From; to = $t.To; sessions = $t.Sessions; pages = @(Get-PageRows $t); moves = @(Get-MoveRows $t) }`);
  assert.deepEqual([out.from, out.to, out.sessions], ["2026-11-02", "2026-11-03", 3], "two hours later is another visit");
  assert.deepEqual(out.pages.map((p: Record<string, unknown>) => [p.page, p.method, p.button, p.sessions, p.requests, p.failed]), [
    ["/orders/standing.asp", "GET", "", 3, 3, 1], ["/orders/confirm.asp", "POST", "", 1, 1, 0], ["/orders/edit.asp", "GET", "cmd=pause", 1, 1, 0],
  ]);
  assert.deepEqual(out.moves.map((m: Record<string, unknown>) => [m.from, m.to, m.sessions]), [["/orders/confirm.asp", "/orders/edit.asp", 1], ["/orders/standing.asp", "/orders/confirm.asp", 1]]);
  assert.doesNotMatch(JSON.stringify(out), /ana|10\.20|example\.com|order=|77|Browser/);
});

test("a database is asked only about its own catalog, a few things at a time, and never waits on anybody", { skip }, () => {
  const asked = lib("$Questions") as Record<string, string>;
  assert.match(asked.First, /SET LOCK_TIMEOUT \{0\}; SET DEADLOCK_PRIORITY LOW; SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED/);
  for (const [name, sql] of Object.entries(asked)) {
    for (const [, from] of sql.matchAll(/\b(?:FROM|JOIN)\s+(\S+)/g)) assert.match(from, /^(sys\.|msdb\.dbo\.sysjob)/, name);
    assert.doesNotMatch(sql, /\b(OBJECT_NAME|OBJECT_DEFINITION|SCHEMA_NAME|INSERT|UPDATE|DELETE|INTO|EXEC)\b/i, name);
    // Anything that grows with the size of the database comes in batches, or is only names.
    if (["Columns", "Keys", "Text", "Calls"].includes(name)) assert.match(sql, /IN \(\{0\}\)/, name);
  }
});

test("it rests three times as long as it works, and longer when the server is slow", { skip }, () => {
  assert.deepEqual(lib("@((Get-RestMs 200 25), (Get-RestMs 2000 25), (Get-RestMs 200 50), (Get-RestMs 200 100), (Get-RestMs 60000 5))"), [600, 6000, 200, 0, 30000]);
});

test("a busy server is asked for less, then left alone", { skip }, () => {
  // Each run: the sizes it asked for, what it skipped, the least it waited, and how it ended.
  const run = (busyWhen: string, ids = "1..100") => lib(`$log = New-Object Collections.ArrayList; $waits = New-Object Collections.ArrayList; $s = @{ Busy = 0; Skipped = (New-Object Collections.ArrayList) }; $end = 'done'; $n = 0
    try { Read-InBatches (${ids}) 25 { param($some) [void]$log.Add($some.Count); $script:n = $log.Count; if (${busyWhen}) { throw 'Lock request time out period exceeded.' } } { param($s) [void]$waits.Add($s) } $s } catch { $end = $_.Exception.Message }
    @{ asked = @($log); skipped = @($s.Skipped); waits = @($waits); end = $end }`) as { asked: number[]; skipped: number[]; waits: number[]; end: string };
  assert.deepEqual(run("$false").asked, [25, 25, 25, 25]);
  const once = run("$n -eq 2");
  assert.deepEqual([once.asked, once.end], [[25, 25, 25, 25, 12, 13], "done"], "the batch it couldn't get comes back in two halves");
  assert.equal(Math.max(...once.waits), 10, "and it waits ten seconds before it asks again");
  const always = run("$true");
  assert.equal(always.asked.length, 3);
  assert.match(always.end, /too busy right now.*-Continue/);
  assert.deepEqual(run("$some -contains 7", "5..8").skipped, [7], "one that never answers is left out, and the rest comes through");
  // Anything else that goes wrong is a real problem and says so.
  assert.match(lib(`$e = ''; try { Read-InBatches (1..3) 2 { param($x) throw 'Invalid object name' } {} @{ Busy = 0; Skipped = (New-Object Collections.ArrayList) } } catch { $e = $_.Exception.Message }; $e`) as unknown as string, /Invalid object name/);
});

test("a database's procedures and triggers come off it as files Orbit can follow, and a second run asks for nothing twice", { skip }, () => {
  const out = mkdtempSync(join(tmpdir(), "orbit-structure-"));
  // Stands in for SQL Server: rows for each question, and -Deny for a sign-in that may not see something.
  const fake = `$asked = New-Object Collections.ArrayList
    $row = { param($h) [pscustomobject]$h }
    $ask = { param($sql) [void]$asked.Add($sql)
      if ($sql -match 'HAS_PERMS') { & $row @{ text = 1 } }
      elseif ($sql -match 'sql_expression_dependencies') { throw "The SELECT permission was denied on the object 'sql_expression_dependencies'" }
      elseif ($sql -match 'sysjobs') { & $row @{ job = 'Nightly'; enabled = 1; step = 'Run'; command = "EXEC usp_Close @Password = 'rye-42'" } }
      elseif ($sql -match 'foreign_key') { & $row @{ table = 'tblLines'; column = 'OrderID'; to_table = 'tblOrders'; to_column = 'OrderID'; on_delete = 'CASCADE'; on_update = 'NO_ACTION' } }
      elseif ($sql -match 'sys.columns') { foreach ($t in 'tblOrders', 'tblLines', 'tblAudit') { & $row @{ schema = 'dbo'; table = $t; column = 'OrderID'; type = 'int' } } }
      elseif ($sql -match 'sys.tables t WHERE') { 1..3 | ForEach-Object { & $row @{ id = $_ } } }
      elseif ($sql -match 'sys.sql_modules') {
        if ($sql -match '\\b11\\b') { & $row @{ id = 11; text = 'CREATE PROC dbo.usp_Close AS UPDATE tblOrders SET Open = 0 EXEC usp_Old' } }
        if ($sql -match '\\b12\\b') { & $row @{ id = 12; text = 'CREATE TRIGGER dbo.trg_Audit ON tblOrders FOR UPDATE AS INSERT INTO tblAudit SELECT 1' } }
        if ($sql -match '\\b13\\b') { & $row @{ id = 13; text = [DBNull]::Value } } }
      elseif ($sql -match 'sys.objects o JOIN') { & $row @{ id = 11; kind = 'SQL_STORED_PROCEDURE'; schema = 'dbo'; name = 'usp_Close' }; & $row @{ id = 12; kind = 'SQL_TRIGGER'; schema = 'dbo'; name = 'trg_Audit' }; & $row @{ id = 13; kind = 'SQL_STORED_PROCEDURE'; schema = 'dbo'; name = 'usp_Old' } }
      elseif ($sql -match 'sys.triggers') { & $row @{ trigger = 'trg_Audit'; schema = 'dbo'; table = 'tblOrders'; on = 'UPDATE'; instead = $false; off = $false } }
    }
    $Out = ${quote(out)}; Save-Structure 'TradeDesk' 'databases/TradeDesk' $ask {} 6>$null; @{ asked = @($asked); notes = @($notes) }`;
  const first = lib(fake) as unknown as { asked: string[]; notes: string[] };
  assert.equal(first.notes.length, 2);
  assert.match(first.notes[0], /usp_Old is encrypted or hidden/);
  assert.match(first.notes[1], /Couldn't see what calls what .* in TradeDesk: .*permission was denied/);
  assert.ok(first.asked.every((q) => q.endsWith("OPTION (MAXDOP 1)")));
  const dir = join(out, "databases/TradeDesk");
  assert.deepEqual(files(dir).map((f) => f.slice(dir.length + 1)).sort(), ["code/dbo.trg_Audit.sql", "code/dbo.usp_Close.sql", "columns.csv", "jobs.csv", "keys.csv", "triggers.csv"]);
  assert.doesNotMatch(readFileSync(join(dir, "jobs.csv"), "utf8"), /rye-42/);
  const db = readDatabase(files(dir).map((f) => ({ path: f.slice(dir.length + 1), text: readFileSync(f, "utf8") })));
  assert.deepEqual([...db.schema.keys()].sort(), ["tblaudit", "tbllines", "tblorders"]);
  assert.deepEqual(follow(db, "usp_Close")!.lines.map((l) => l.text), ["changes tblOrders", "sets off trg_Audit", "adds to tblAudit", "runs usp_Old, which isn't here"]);
  assert.deepEqual(follow(db, "tblOrders")!.lines.map((l) => l.text), ["changing a row", "sets off trg_Audit", "adds to tblAudit", "deleting a row", "deletes the rows of tblLines that point to it"]);
  const again = lib(fake) as unknown as { asked: string[] };
  assert.ok(again.asked.length < first.asked.length && !again.asked.some((q) => /sys\.columns c|sysjobs|sys\.triggers/.test(q)), again.asked.join("\n"));
});

test("one run on a made-up server: the code without its passwords, the addresses, the counts, and what was left behind", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-collect-")), www = join(dir, "www"), out = join(dir, "out"), logs = join(dir, "logs/W3SVC2");
  mkdirSync(join(www, "PriceBook/uploads"), { recursive: true });
  mkdirSync(logs, { recursive: true });
  writeFileSync(join(www, "PriceBook/prices.asp"), Buffer.from("<% ' caf\xe9 prices %>\r\n", "latin1"));
  writeFileSync(join(www, "PriceBook/uploads/menu.asp"), "x");
  writeFileSync(join(www, "PriceBook/loaf.png"), "x");
  // Nobody opens a folder called backup, unless an address points to it.
  mkdirSync(join(www, "PriceBook/backup/temp"), { recursive: true });
  writeFileSync(join(www, "PriceBook/backup/2019.asp"), "<% 'still used %>");
  const log = join(logs, "u_ex261102.log");
  writeFileSync(log, "#Fields: date time cs-method cs-uri-stem c-ip sc-status\n2026-11-02 09:00:00 GET /orders/standing.asp 10.20.0.15 200\n");
  const yesterday = new Date(Date.now() - 36 * 3600 * 1000);
  utimesSync(log, yesterday, yesterday);
  // Today's is still being written, so it is left alone.
  writeFileSync(join(logs, "u_ex261103.log"), "#Fields: date time cs-method cs-uri-stem c-ip sc-status\n2026-11-03 09:00:00 GET /orders/edit.asp 10.20.0.15 200\n");
  const config = join(dir, "applicationHost.config");
  writeFileSync(config, `<configuration><system.applicationHost><sites>
    <siteDefaults><logFile directory="${join(dir, "logs")}" /></siteDefaults>
    <site name="Trade desk" id="2">
      <application path="/"><virtualDirectory path="/" physicalPath="${join(CODE, "TradeDesk")}" /><virtualDirectory path="/includes" physicalPath="${join(CODE, "Includes")}" /></application>
      <application path="/prices"><virtualDirectory path="/" physicalPath="${www}/../www/PriceBook/" /><virtualDirectory path="/2019" physicalPath="${join(www, "PriceBook/backup")}" /></application>
      <bindings><binding protocol="http" bindingInformation="10.20.0.15:80:trade.bakery.example" /></bindings>
    </site></sites></system.applicationHost></configuration>`);
  const run = (...more: string[]) => execFileSync(SHELL, ["-NoProfile", "-NonInteractive", "-File", SCRIPT, "-Out", out, "-Name", "office-server", "-IisConfig", config, ...more], { encoding: "utf8", stdio: "pipe" });

  assert.match(run("-Plan"), /Trade desk {2}\/includes {2}.*Includes[\s\S]*Nothing was written/);
  assert.ok(!existsSync(out));
  assert.match(run("-Pace", "100"), /Done\. \d+ files copied/);

  const all = files(out).map((f) => [f, readFileSync(f, "latin1")]);
  // conn.asp has a made-up password planted in it for this.
  const planted = readFileSync(join(CODE, "Includes/conn.asp"), "utf8").match(/(?:Password|Pwd)\s*=\s*([^;"]+)/i)![1];
  assert.deepEqual(all.filter(([, t]) => t.includes(planted) || t.includes("10.20.0.15")).map(([f]) => f), []);
  assert.match(readFileSync(join(out, "code/Includes/conn.asp"), "utf8"), /\*\*\*/);
  assert.deepEqual(readFileSync(join(out, "code/TradeDesk/orders/standing.asp")), readFileSync(join(CODE, "TradeDesk/orders/standing.asp")), "a file with nothing to hide is copied byte for byte");
  assert.deepEqual(readFileSync(join(out, "code/PriceBook/prices.asp")), readFileSync(join(www, "PriceBook/prices.asp")));
  assert.deepEqual(csv(join(out, "sites.csv")).slice(1), [["Trade desk", "/", "trade.bakery.example", "code/TradeDesk"], ["Trade desk", "/includes", "trade.bakery.example", "code/Includes"], ["Trade desk", "/prices", "trade.bakery.example", "code/PriceBook"], ["Trade desk", "/prices/2019", "trade.bakery.example", "code/PriceBook/backup"]]);
  assert.deepEqual(csv(join(out, "left-out.csv")).slice(1).sort(), [["PriceBook", "*.png", "1", "not code"], ["PriceBook", "backup/temp/", "", "not opened, because of its name"], ["PriceBook", "uploads/", "", "not opened, because of its name"]]);
  assert.ok(existsSync(join(out, "code/PriceBook/backup/2019.asp")));
  assert.deepEqual(csv(join(out, "logs/Trade desk/pages.csv"))[1], ["/orders/standing.asp", "GET", "", "1", "1", "0"]);
  const said = JSON.parse(readFileSync(join(out, "collected.json"), "utf8"));
  assert.deepEqual([said.server, said.finished, said.left_out, said.logs["Trade desk"].sessions], ["office-server", true, 3, 1]);
  assert.ok(said.files_with_secrets_hidden >= 1);
  assert.throws(() => run(), /already has something in it/);

  // Nothing it writes may end up where a browser can open it.
  assert.throws(() => execFileSync(SHELL, ["-NoProfile", "-NonInteractive", "-File", SCRIPT, "-Out", join(www, "PriceBook/orbit"), "-IisConfig", config], { stdio: "pipe" }), /is inside a site/);

  // Out of time before it starts, it says so, and the same line with -Continue does the job.
  const late = join(dir, "late.ps1"), out2 = join(dir, "out2");
  writeFileSync(late, readFileSync(SCRIPT, "utf8").replace(".AddMinutes($Minutes)", ".AddMinutes(-1)"));
  const args = ["-Out", out2, "-IisConfig", config, "-Pace", "100"];
  assert.match(execFileSync(SHELL, ["-NoProfile", "-NonInteractive", "-File", late, ...args], { encoding: "utf8" }), /Run the same line again with -Continue[\s\S]*Not finished/);
  const sites = readFileSync(join(out2, "sites.csv"), "utf8");
  assert.deepEqual([JSON.parse(readFileSync(join(out2, "collected.json"), "utf8")).finished, sites], [false, readFileSync(join(out, "sites.csv"), "utf8")]);
  execFileSync(SHELL, ["-NoProfile", "-NonInteractive", "-File", SCRIPT, ...args, "-Continue"], { stdio: "pipe" });
  assert.deepEqual(files(out2).map((f) => f.slice(out2.length)).sort(), files(out).map((f) => f.slice(out.length)).sort());
  assert.equal(readFileSync(join(out2, "sites.csv"), "utf8"), sites);

  // Cut off half way, the same line with -Continue does the rest and copies nothing twice.
  rmSync(join(out, "code/TradeDesk/orders"), { recursive: true });
  rmSync(join(out, "logs"), { recursive: true });
  writeFileSync(join(out, "collected.json"), JSON.stringify({ ...said, logs: {} }));
  const kept = statSync(join(out, "code/Includes/conn.asp")).mtimeMs;
  assert.match(run("-Pace", "100", "-Continue"), /Done\. 4 files copied, \d+ already there/);
  assert.equal(statSync(join(out, "code/Includes/conn.asp")).mtimeMs, kept);
  assert.ok(existsSync(join(out, "code/TradeDesk/orders/standing.asp")) && existsSync(join(out, "logs/Trade desk/pages.csv")));
  assert.equal(JSON.parse(readFileSync(join(out, "collected.json"), "utf8")).files, said.files);
  assert.deepEqual(files(out).filter((f) => f.endsWith(".part")), []);
});

test("Windows PowerShell can read the script, and the page about it names settings it has", () => {
  const script = readFileSync(SCRIPT, "utf8"), page = readFileSync(join(SCRIPT, "../iis-sql-server.md"), "utf8");
  // Windows PowerShell 5.1 takes a file with no mark for the old Windows characters, so anything else comes out wrong.
  assert.doesNotMatch(script, /[^\x00-\x7f]/);
  const has = new Set([...script.slice(script.indexOf("param("), script.indexOf("Set-StrictMode")).matchAll(/\$([A-Z]\w+)/g)].map((m) => m[1]));
  const says = new Set([...page.matchAll(/(?<=[\s`])-([A-Z]\w+)/g)].map((m) => m[1]));
  assert.ok(says.size >= 8);
  for (const o of says) assert.ok(has.has(o), `-${o} is a setting`);
  for (const [, name, value] of page.matchAll(/^\| `-(\w+)` \| (\d+) \|/gm)) assert.match(script, new RegExp(`\\$${name} = ${value}\\b`), `-${name} is ${value} when left out`);
});

test("the columns it writes are a schema `orbit survey` can read", () => {
  assert.deepEqual([...readSchema('"schema","table","column","type"\r\n"dbo","tblTiers","Tier","char"\r\n')].map(([t, c]) => [t, [...c]]), [["tbltiers", ["tier"]]]);
});
