import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Graph } from "../src/graph.js";
import { afterLookup, beforeEdit, callOf, filesIn, NOTHING, type Spot } from "../src/hook.js";
import { load } from "../src/load.js";

const at = (p: string) => fileURLToPath(new URL(`../../${p}`, import.meta.url));
const CLI = at("dist/src/cli.js"), BAKERY = at("examples/bakery");
const g = new Graph(load(BAKERY));
const spot = (repo: string, path: string): Spot => ({ file: `/src/${repo}/${path}`, path, names: [repo] });
const looked = (tool: string, input: Record<string, unknown>) => afterLookup(g, { event: "PostToolUse", who: "s", cwd: "/src/TradeDesk", tool, input }, { top: "/src/TradeDesk", under: "", repo: "TradeDesk" }, NOTHING);

test("the first edit to a file is held once, with what an agent has to know about it", () => {
  const first = beforeEdit(g, [spot("TradeDesk", "orders/edit.asp")], NOTHING);
  assert.match(first.say!, /^Orbit held this edit, so nothing has changed yet\. The map of Example Bakery has something on orders\/edit\.asp/);
  assert.match(first.say!, /Nobody has decided this yet\. Ask the person[^\n]*\n- When does a change to a standing order start\? After the next cutoff \(Rosa said so on 2026-10-14[^\n]*Ask rosa\./);
  assert.match(first.say!, /Rules it has a part in:\n- A sales day closes at 3 a\.m\. \(Single source\)/);
  assert.equal(beforeEdit(g, [spot("TradeDesk", "orders/edit.asp")], first.told).say, null, "the same edit goes through");

  const beside = beforeEdit(g, [spot("TradeDesk", "orders/standing.asp")], first.told);
  assert.match(beside.say!, /Which day does a new standing order start\?/, "a file beside it has a question of its own");
  assert.doesNotMatch(beside.say!, /Rules it has a part in/, "and nothing is said twice");
  assert.equal(beforeEdit(g, [spot("TradeDesk", "orders/old_standing.asp")], beside.told).say, null, "a file with nothing new isn't held");
});

test("what is known to be wrong is said, and who else uses shared code", () => {
  const { say } = beforeEdit(g, [spot("Includes", "inc_dates.asp")], NOTHING);
  assert.match(say!, /Known to be wrong, so don't copy it or build on it:\n- When does a sales day end\? "At 3 a\.m\., store time" \(Priya decided/);
  assert.match(say!, /Other code uses this, so a change here reaches it too:\n- inc_dates\.asp is used by PriceBook\/admin \(PriceBook\), /);
});

test("a file the map says nothing about is never held", () => {
  for (const s of [spot("TradeDesk", "readme.md"), spot("my-side-project", "orders/edit.asp"), { file: "/tmp/orders/edit.asp", path: "orders/edit.asp", names: ["tmp"] }]) assert.equal(beforeEdit(g, [s], NOTHING).say, null, s.file);
  // One checkout with an app in each folder: the folder says which one it is.
  assert.match(beforeEdit(g, [{ file: "C:\\src\\legacy\\TradeDesk\\orders\\edit.asp", path: "TradeDesk/orders/edit.asp", names: ["legacy"] }], NOTHING).say!, /When does a change to a standing order start/);
});

test("an agent that looked the file up isn't held", () => {
  const edit = [spot("TradeDesk", "orders/edit.asp")];
  for (const [tool, input] of [["mcp__plugin_orbit_orbit__context", { about: ["orders/edit.asp"] }], ["mcp__orbit__context", { about: ["/src/TradeDesk/orders/standing.asp"] }], ["mcp__orbit__affected", { files: ["orders/edit.asp"] }]] as const) assert.equal(beforeEdit(g, edit, looked(tool, input)).say, null, tool);
  assert.match(beforeEdit(g, edit, looked("mcp__orbit__context", { about: ["Recipe book"] })).say!, /held this edit/, "looking at something else doesn't count");
  // `context` doesn't say who else uses some code, so that is still worth a word.
  const after = beforeEdit(g, [spot("Includes", "inc_dates.asp")], looked("mcp__orbit__context", { about: ["inc_dates.asp"], repo: "Includes" }));
  assert.match(after.say!, /is used by PriceBook\/admin/);
  assert.doesNotMatch(after.say!, /Nobody has decided|Rules it has a part in|Known to be wrong/);
});

test("both tools' messages are read, and a patch names every file in it", () => {
  assert.deepEqual(filesIn({ file_path: "/src/a.asp" }), ["/src/a.asp"]);
  assert.deepEqual(filesIn({ notebook_path: "/src/a.ipynb" }), ["/src/a.ipynb"]);
  assert.deepEqual(filesIn({ command: "*** Begin Patch\n*** Update File: orders/edit.asp\r\n*** Move to: orders/change.asp\n@@\n-*** Not a file: x\n+y\n*** Add File: new.asp\n+z\n*** Delete File: old.asp\n*** End Patch" }), ["orders/edit.asp", "orders/change.asp", "new.asp", "old.asp"]);
  assert.deepEqual(filesIn({ command: "ls orders" }), []);
  assert.equal(callOf({ hook_event_name: "PreToolUse" }), null, "nobody to remember it for");
  assert.notEqual(callOf({ session_id: "a" })!.who, callOf({ session_id: "a", agent_id: "b" })!.who, "an agent inside a session hasn't read what the session has");
  const both = beforeEdit(g, [spot("TradeDesk", "orders/edit.asp"), spot("TradeDesk", "orders/standing.asp")], NOTHING);
  assert.match(both.say!, /something on orders\/edit\.asp, orders\/standing\.asp that/);
  assert.match(both.say!, /a change to a standing order start[^]*a new standing order start/);
});

/** A machine with a map set on it and a checkout, and the hook as a coding tool runs it. */
function machine() {
  const dir = mkdtempSync(join(tmpdir(), "orbit-hook-")), home = join(dir, "home"), code = join(dir, "src/TradeDesk");
  mkdirSync(home, { recursive: true });
  mkdirSync(join(code, "orders"), { recursive: true });
  execFileSync("git", ["init", "-q", code]);
  writeFileSync(join(home, "settings.json"), JSON.stringify({ knowledge: BAKERY }));
  const hook = (message: Record<string, unknown> | string) => execFileSync(process.execPath, [CLI, "hook"], { input: typeof message === "string" ? message : JSON.stringify({ session_id: "s1", hook_event_name: "PreToolUse", cwd: code, ...message }), env: { ...process.env, ORBIT_HOME: home, ORBIT_KNOWLEDGE: "" }, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 60_000 });
  const edit = (path: string, more: Record<string, unknown> = {}) => { const out = hook({ tool_name: "Edit", tool_input: { file_path: join(code, path) }, ...more }); return out && (JSON.parse(out).hookSpecificOutput as { permissionDecision: string; permissionDecisionReason: string }); };
  return { dir, home, code, hook, edit };
}

test("run for real, it holds an edit once, and says it again after the session is cut down", () => {
  const m = machine();
  const first = m.edit("orders/edit.asp");
  assert.ok(first && first.permissionDecision === "deny" && /When does a change to a standing order start/.test(first.permissionDecisionReason));
  assert.equal(m.edit("orders/edit.asp"), "");
  assert.ok(m.edit("orders/new/page.asp", { session_id: "s2" }), "a new page in folders that aren't there yet follows the same rules");
  assert.ok(m.edit("orders/edit.asp", { agent_id: "helper" }), "an agent inside the session is told for itself");
  m.hook({ hook_event_name: "SessionStart", source: "compact" });
  assert.ok(m.edit("orders/edit.asp"));
  m.hook({ hook_event_name: "PostToolUse", session_id: "s3", tool_name: "mcp__orbit__context", tool_input: { about: ["orders/edit.asp"] } });
  assert.equal(m.edit("orders/edit.asp", { session_id: "s3" }), "", "and one that asked first isn't held");
});

test("whatever goes wrong, the edit goes through", () => {
  const m = machine();
  assert.equal(m.hook("not json"), "");
  assert.equal(m.hook({ tool_name: "Edit" }), "");
  // Nowhere to write down what was said: a file sits where the folder would go.
  writeFileSync(join(m.home, "told"), "");
  assert.equal(m.edit("orders/edit.asp"), "", "held every time would be held for ever");
  rmSync(join(m.home, "told"));
  writeFileSync(join(m.home, "settings.json"), JSON.stringify({ knowledge: join(m.dir, "gone") }));
  assert.equal(m.edit("orders/edit.asp"), "", "the map can't be read");
  rmSync(join(m.home, "settings.json"));
  assert.equal(m.edit("orders/edit.asp"), "", "no map is set");
  assert.equal(existsSync(join(m.home, "told")), false, "and it leaves nothing behind");
});
