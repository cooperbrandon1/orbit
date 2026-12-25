import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { contextMarkdown } from "../src/commands.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { MapCopy } from "../src/map-copy.js";
import { NEW, OLD, TOOLS, instructions, lookUp, placed, read, reply, reportFile, type Server } from "../src/mcp.js";
import { validate } from "../src/validate.js";

const at = (p: string) => fileURLToPath(new URL(`../../${p}`, import.meta.url));
const CLI = at("dist/src/cli.js"), BAKERY = at("examples/bakery");
const g = new Graph(load(BAKERY));

// A knowledge repo on a "server": a bare repo somewhere else on this disk, and a clone of it somebody else works in.
function team() {
  const dir = mkdtempSync(join(tmpdir(), "orbit-mcp-")), work = join(dir, "work"), remote = join(dir, "knowledge.git"), home = join(dir, "home"), code = join(dir, "src/TradeDesk");
  const git = (cwd: string, ...args: string[]) => execFileSync("git", ["-c", "user.name=rosa", "-c", "user.email=rosa@example.com", "-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  cpSync(BAKERY, work, { recursive: true });
  git(dir, "init", "-q", "--bare", "-b", "main", remote);
  git(dir, "init", "-q", "-b", "main", work);
  git(work, "add", "-A");
  git(work, "commit", "-qm", "The map");
  git(work, "push", "-q", remote, "main");
  mkdirSync(join(code, "orders"), { recursive: true });
  git(dir, "init", "-q", code);
  return { dir, work, remote, home, code, git, url: `file://${remote}` };
}

/** Starts `orbit mcp` the way a coding tool does, and talks to it a line at a time. */
function start(cwd: string, home: string, env: Record<string, string> = {}, ...args: string[]) {
  const p = spawn(process.execPath, [CLI, "mcp", ...args], { cwd, env: { ...process.env, ORBIT_HOME: home, CLAUDE_PROJECT_DIR: "", ORBIT_KNOWLEDGE: "", GIT_AUTHOR_NAME: "sam", GIT_AUTHOR_EMAIL: "sam@example.com", GIT_COMMITTER_NAME: "sam", GIT_COMMITTER_EMAIL: "sam@example.com", ...env }, stdio: ["pipe", "pipe", "pipe"] });
  // A test that fails halfway leaves nothing running.
  after(() => p.kill());
  const waiting = new Map<number, (m: Record<string, any>) => void>();
  createInterface({ input: p.stdout }).on("line", (l) => { const m = JSON.parse(l); waiting.get(m.id)?.(m); });
  let id = 0;
  const ask = (method: string, params: Record<string, unknown> = {}) => new Promise<Record<string, any>>((done) => { waiting.set(++id, done); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); });
  const call = async (name: string, args: Record<string, unknown>) => { const r = (await ask("tools/call", { name, arguments: args })).result; return { text: r.content[0].text as string, isError: !!r.isError }; };
  const stop = () => new Promise<number | null>((done) => { p.on("exit", done); p.stdin.end(); });
  return { ask, call, stop };
}

test("both generations of the protocol get an answer in their own shape", async () => {
  const server: Server = { version: "9.9.9", instructions: () => "Read me.", call: async (tool, args, folders) => { if (args.words === "where") return { text: folders.join(" ") }; if (args.words === "boom") throw new Error("It broke."); return { text: `${tool} ran` }; } };
  const ask = (method: string, params: object = {}, id: unknown = 1) => reply({ jsonrpc: "2.0", ...(id === undefined ? {} : { id }), method, params }, server) as Promise<Record<string, any> | null>;
  const now = { _meta: { "io.modelcontextprotocol/protocolVersion": NEW, "io.modelcontextprotocol/clientCapabilities": {} } };

  const hello = (await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "x", version: "1" } }))!.result;
  assert.deepEqual([hello.protocolVersion, hello.serverInfo.name, hello.serverInfo.version, hello.instructions], ["2025-06-18", "orbit", "9.9.9", "Read me."]);
  assert.equal((await ask("initialize", { protocolVersion: "1999-01-01" }))!.result.protocolVersion, OLD[0], "a version it doesn't know gets the newest one it does");
  assert.equal(await reply({ jsonrpc: "2.0", method: "notifications/initialized" }, server), null, "a notification gets no answer");
  assert.deepEqual((await ask("ping"))!.result, {});
  const old = (await ask("tools/list"))!.result;
  assert.deepEqual([old.tools.map((t: { name: string }) => t.name), old.resultType], [["context", "affected", "search", "report", "use_map"], undefined]);

  const found = (await ask("server/discover", now))!.result;
  assert.deepEqual([found.resultType, found.supportedVersions[0], found.instructions, found._meta["io.modelcontextprotocol/serverInfo"].name], ["complete", NEW, "Read me.", "orbit"]);
  const list = (await ask("tools/list", now))!.result;
  assert.deepEqual([list.resultType, typeof list.ttlMs, list.cacheScope], ["complete", "number", "private"]);
  assert.deepEqual((await ask("tools/call", { ...now, name: "search", arguments: { words: "cutoff" } }))!.result, { resultType: "complete", content: [{ type: "text", text: "search ran" }] });
  const codex = { "x-codex-turn-metadata": { workspaces: { "/home/ana/src/TradeDesk": { has_changes: true } } } };
  assert.equal((await ask("tools/call", { _meta: codex, name: "search", arguments: { words: "where" } }))!.result.content[0].text, "/home/ana/src/TradeDesk");
  const wrong = (await ask("tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": "1900-01-01" } }))!.error;
  assert.deepEqual([wrong.code, wrong.data.requested, wrong.data.supported.includes(NEW)], [-32022, "1900-01-01", true]);

  assert.equal((await ask("tools/call", { name: "nope" }))!.error.code, -32602);
  assert.equal((await ask("resources/list"))!.error.code, -32601);
  assert.equal(((await reply("hello", server)) as Record<string, any>).error.code, -32600);
  for (const [args, says] of [[{}, "search needs words."], [{ words: "boom" }, "It broke."]] as const) {
    const r = (await ask("tools/call", { name: "search", arguments: args }))!.result;
    assert.deepEqual([r.isError, r.content[0].text], [true, says], "the agent is told in words it can act on");
  }
});

test("what an agent is told at the start fits what is there, and stands alone in its first 512 characters", () => {
  const repos = ["TradeDesk", "Includes"], here = instructions({ name: "Riverside Bakery", repos, knows: "TradeDesk", repo: "TradeDesk" });
  assert.match(here.slice(0, 512), /TradeDesk is on it\. Before you change code here, call `context`[\s\S]*ask before you build it/);
  assert.match(instructions({ name: "Riverside Bakery", repos, repo: "my-blog" }), /my-blog isn't on it, so use these tools only when the person asks/);
  // Codex doesn't say where it is until the first call.
  const nowhere = instructions({ name: "Riverside Bakery", repos });
  assert.match(nowhere.slice(0, 512), /Before you change code in a repo that is on it, call `context`[\s\S]*ask before you build it/);
  assert.match(nowhere, /Repos on it: TradeDesk, Includes\.$/);
  assert.match(instructions({ name: "Riverside Bakery", repos, repo: "knowledge", itself: true }), /you are in the repo it is kept in/);
  assert.match(instructions(null), /No map is set[\s\S]*leave these tools alone/);
  for (const t of TOOLS) assert.ok(t.description.length < 400, t.name);
});

test("a path is found however an agent writes it, and only in its own repo", () => {
  const here = { top: "C:/work/td-2", under: "", repo: "TradeDesk" };
  for (const p of ["orders/edit.asp", "./orders/edit.asp", "orders\\edit.asp", "c:\\work\\td-2\\orders\\edit.asp"]) assert.deepEqual(placed(g, p, here), { path: "orders/edit.asp", repo: "TradeDesk" }, p);
  assert.deepEqual(placed(g, "C:\\src\\TradeDesk\\orders\\edit.asp"), { path: "orders/edit.asp", repo: "TradeDesk" });
  assert.deepEqual(placed(g, "/home/ana/src/Includes/inc_dates.asp", here), { path: "inc_dates.asp", repo: "Includes" }, "a file from the repo next door");
  assert.deepEqual(placed(g, "/tmp/scratch/x.asp", here), { path: "/tmp/scratch/x.asp" });
  assert.deepEqual(lookUp(g, ["orders/edit.asp"], here), ["implementation:trade-desk-orders"]);
  assert.deepEqual(lookUp(g, ["edit.asp"], { ...here, under: "orders/" }), ["implementation:trade-desk-orders"], "said from the folder it is in");
  assert.deepEqual(lookUp(g, ["orders/edit.asp"], { repo: "bakery-web" }), []);
  assert.deepEqual(lookUp(g, ["Trade desk"]), ["app:trade-desk"]);
  assert.match(read(g, "context", { about: ["C:\\src\\TradeDesk\\orders\\edit.asp"] }).text, /Nobody has decided these yet[\s\S]*When does a change to a standing order start\?/);
  assert.match(read(g, "affected", { files: ["orders/edit.asp", "/src/Includes/inc_dates.asp"] }, here).text, /^TradeDesk:[\s\S]*\n\nIncludes:/);
  assert.match(read(g, "context", { about: ["orders/edit.asp"] }, { top: "/src/my-blog", under: "", repo: undefined }).text, /TradeDesk\/orders/, "a repo that isn't on the map doesn't hide what is");
  assert.match(read(g, "affected", { files: ["orders/edit.asp"], repo: "tradedesk" }, { top: "/src/my-blog", under: "posts/" }).text, /TradeDesk\/orders: orders\/edit\.asp/);
  // Two repos can have the same path. Asking beats answering about the wrong one.
  const twins = new Graph(load(BAKERY));
  const [desk, book] = ["implementation:trade-desk-orders", "implementation:price-book-pages"].map((id) => twins.byId.get(id)!);
  desk.fields.paths = book.fields.paths = ["src/**"];
  assert.deepEqual(read(twins, "context", { about: ["src/index.asp"] }), { text: "src/index.asp could be in PriceBook or TradeDesk. Call it again with `repo`.", isError: true });
  assert.ok(!read(twins, "context", { about: ["src/index.asp"], repo: "PriceBook" }).isError);
  assert.match(read(g, "context", { about: ["toaster"] }).text, /Nothing on the map for toaster\. It has code from .*TradeDesk[\s\S]*whole path or from the top[\s\S]*instead of guessing/);
});

test("a report is a question for a person, checked like any other file", () => {
  const ok = { about: ["Standing order changes start after the next cutoff"], question: "Does a pause wait for the cutoff too?", found: "A paused order was still baked at 02:10.", seen_in: ["code:TradeDesk/orders/edit.asp"] };
  const r = reportFile(g, ok, "ana", () => []) as { path: string; text: string; ask: string };
  assert.equal(r.path, "gaps/does-a-pause-wait-for-the-cutoff.yaml");
  assert.deepEqual(parse(r.text), { id: "gap:does-a-pause-wait-for-the-cutoff", kind: "report", question: ok.question, category: "business", found: ok.found, status: "open", about: ["rule:standing-changes-after-cutoff"], raised_by: "ana", route_to: "rosa", sources: ok.seen_in });
  assert.match((reportFile(g, { ...ok, about: ["toaster"] }, "ana", () => []) as { problem: string }).problem, /Nothing on the map is called toaster/);
  assert.match((reportFile(g, ok, "ana", () => [{ level: "error", message: "No." }]) as { problem: string }).problem, /No\./);
  const taken = g.repo.gaps[0].question;
  assert.notEqual((reportFile(g, { ...ok, question: taken }, "ana", () => []) as { path: string }).path, g.repo.gaps[0].file);
});

test("an agent in a code repo gets the map without anybody cloning it, and it stays current", async () => {
  const t = team();
  const s = start(t.code, t.home);
  assert.match((await s.ask("initialize", { protocolVersion: OLD[0] })).result.instructions, /No map is set/);
  const none = await s.call("context", { about: ["orders/edit.asp"] });
  assert.deepEqual([none.isError, /Ask the person for their knowledge repo's git address/.test(none.text)], [true, true]);
  assert.match((await s.call("use_map", { address: t.url })).text, /Using Example Bakery.*for every code repo on this machine/);
  const said = await s.call("context", { about: [join(t.code, "orders/edit.asp")] });
  assert.match(said.text, /When does a change to a standing order start\?[\s\S]*\n\nMap: Example Bakery, last changed \d{4}-\d\d-\d\d \([0-9a-f]{7}\)\.$/);
  assert.equal(await s.stop(), 0, "it ends when the tool that started it does");

  // The next session, in this tool or another one, knows it already and says which repo it is in.
  const next = start(t.code, t.home);
  assert.match((await next.ask("initialize", { protocolVersion: OLD[0] })).result.instructions, /TradeDesk is on it\. Before you change code here/);
  assert.match((await next.call("search", { words: "standing order" })).text, /use_case:place-standing-order/);
  await next.stop();

  // Somebody changes the map; five minutes later so has the copy. Before that nobody asks the server again.
  let now = Date.now();
  const copy = new MapCopy({ home: t.home, cwd: t.code, now: () => now, version: "1" });
  await copy.current();
  writeFileSync(join(t.work, "nodes/concept/crumb.yaml"), "id: concept:crumb\ntype: concept\ntitle: Crumb\nstatus: proposed\ndefinition: The inside of a loaf.\nreview: { author: rosa }\n");
  t.git(t.work, "add", "-A");
  t.git(t.work, "commit", "-qm", "Crumb");
  t.git(t.work, "push", "-q", t.remote, "main");
  assert.ok(!(await copy.current()).graph.byId.has("concept:crumb"));
  now += 6 * 60_000;
  assert.ok((await copy.current()).graph.byId.has("concept:crumb"));

  // Off the network the last copy still answers, and says so.
  renameSync(t.remote, `${t.remote}.gone`);
  now += 6 * 60_000;
  const old = await copy.current();
  assert.ok(old.graph.byId.has("concept:crumb"));
  assert.match(old.as, /Couldn't check for anything newer: /);
});

test("an address that doesn't work says what to do, and isn't kept", async () => {
  const t = team(), copy = new MapCopy({ home: t.home, cwd: t.code, now: Date.now, version: "1" });
  await assert.rejects(copy.use("https://ana:rye-42@example.com/knowledge.git"), (e: Error) => /has a password in it/.test(e.message) && !/rye-42/.test(e.message));
  await assert.rejects(copy.use("ext::sh -c touch% /tmp/x"), /isn't a git address/);
  await assert.rejects(copy.use("--upload-pack=touch /tmp/x"), /isn't a git address/);
  await assert.rejects(copy.use(`file://${join(t.dir, "nothing.git")}`), /Couldn't get file:.*git ls-remote/);
  // A repo with no map in it, and one with the map in a folder.
  const both = join(t.dir, "both");
  mkdirSync(join(both, "docs"), { recursive: true });
  cpSync(BAKERY, join(both, "docs/knowledge"), { recursive: true });
  t.git(t.dir, "init", "-q", both);
  t.git(both, "add", "-A");
  t.git(both, "commit", "-qm", "x");
  await assert.rejects(copy.use(`file://${both}`), /There is no Orbit map at .*add it after a #/);
  assert.ok(!existsSync(join(t.home, "settings.json")));
  assert.match(await copy.use(`file://${both}#docs/knowledge`), /Using Example Bakery/);
  assert.ok((await copy.current()).graph.nodes.length > 100);
});

test("a report goes to the knowledge repo as a branch, and nothing on the map changes", async () => {
  const t = team(), s = start(t.code, t.home);
  await s.call("use_map", { address: t.url });
  const before = t.git(t.remote, "rev-parse", "main");
  const report = { about: ["rule:standing-changes-after-cutoff"], question: "Does a pause wait for the cutoff too?", found: "A paused order was still baked at 02:10.", seen_in: ["code:TradeDesk/orders/edit.asp"], by: "ana" };
  const said = await s.call("report", report);
  assert.match(said.text, /Sent, on the branch report\/does-a-pause-wait-for-the-cutoff of Example Bakery\. rosa is who it asks\./);
  assert.equal(t.git(t.remote, "rev-parse", "main"), before);
  const branch = "report/does-a-pause-wait-for-the-cutoff";
  assert.equal(t.git(t.remote, "diff", "--name-status", "main", branch), "A\tgaps/does-a-pause-wait-for-the-cutoff.yaml");
  assert.equal(t.git(t.remote, "log", "-1", "--format=%an: %s", branch), "sam: Report: Does a pause wait for the cutoff too?");
  assert.match((await s.call("report", { ...report, found: "The driver still had it on the run." })).text, /Sent, on the branch report\/does-a-pause-wait-for-the-cutoff-[0-9a-f]{5} /, "a second one by that name doesn't push over the first");
  const secret = await s.call("report", { ...report, found: "It connects to 10.20.0.15 with Password=rye-42;" });
  assert.deepEqual([secret.isError, /rye-42|10\.20/.test(secret.text)], [true, false], "held to the same checks as the rest of the map, without repeating the value");
  await s.stop();
  assert.equal(JSON.parse(readFileSync(join(t.home, "settings.json"), "utf8")).knowledge, t.url);
});

test("several tools can start at once on a machine that has never had a copy", async () => {
  const t = team();
  mkdirSync(t.home, { recursive: true });
  writeFileSync(join(t.home, "settings.json"), JSON.stringify({ knowledge: t.url }));
  const said = await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { const s = start(t.code, t.home), r = await s.call("search", { words: "cutoff" }); await s.stop(); return r; }));
  assert.deepEqual(said.filter((r) => r.isError || !/Map: Example Bakery/.test(r.text)), []);
  assert.equal(readdirSync(join(t.home, "maps")).length, 1, "they share one copy, and nobody leaves one behind");
});

test("in a knowledge repo it reads the files as they are, changes nobody has committed included", async () => {
  const t = team(), s = start(t.work, t.home);
  writeFileSync(join(t.work, "nodes/concept/crumb.yaml"), "id: concept:crumb\ntype: concept\ntitle: Crumb\nstatus: proposed\ndefinition: The inside of a loaf.\nreview: { author: rosa }\n");
  assert.match((await s.call("context", { about: ["Crumb"] })).text, /The inside of a loaf\.[\s\S]*from the files in /);
  const said = await s.call("report", { about: ["Crumb"], question: "Is crust part of the crumb?", found: "A page calls the crust crumb.", seen_in: ["session:2026-12-24-crumb"], by: "ana" });
  assert.match(said.text, /Wrote gaps\/is-crust-part-of-the-crumb\.yaml in .*It isn't committed/);
  assert.ok(existsSync(join(t.work, "gaps/is-crust-part-of-the-crumb.yaml")));
  await s.stop();
  const fixed = start(t.code, join(t.dir, "elsewhere"), {}, t.work);
  assert.match((await fixed.call("search", { words: "crumb" })).text, /concept:crumb/, "a folder on the command line wins");
  await fixed.stop();
});

test("what was read is kept beside the copy, says the same, and goes when the map or Orbit changes", async () => {
  const t = team(), at = (version: string) => new MapCopy({ home: t.home, cwd: t.code, now: Date.now, version });
  await at("1").use(t.url);
  const copy = join(t.home, "maps", readdirSync(join(t.home, "maps"))[0]), kept = join(copy, readdirSync(copy).find((f) => /^orbit-\w+\.json$/.test(f))!);
  const again = (await at("1").here())!;
  for (const n of g.nodes) assert.equal(contextMarkdown(again, [n.id]), contextMarkdown(g, [n.id]), n.id);
  assert.deepEqual(validate(again.repo).map((p) => p.message), validate(g.repo).map((p) => p.message));

  // Proof that it is what gets read: a word changed in it shows, until there is a reason to read the files again.
  const edited = () => writeFileSync(kept, readFileSync(kept, "utf8").replaceAll("Example Bakery", "Somewhere else"));
  const name = async (version: string) => (await at(version).here())!.repo.config.name;
  edited();
  assert.equal(await name("1"), "Somewhere else");
  assert.equal(await name("2"), "Example Bakery", "another version of Orbit reads the files itself");
  edited();
  t.git(t.work, "commit", "-q", "--allow-empty", "-m", "Something new");
  t.git(t.work, "push", "-q", t.remote, "main");
  const now = at("2");
  await now.refresh();
  assert.equal((await now.here())!.repo.config.name, "Example Bakery", "and so does anybody once the map has changed");
  writeFileSync(kept, '{"as": "2');
  assert.equal(await name("2"), "Example Bakery", "half a file is no file");
  assert.deepEqual(readdirSync(copy).filter((f) => f.startsWith("orbit-")).length, 1);
});
