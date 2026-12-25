import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CORE_LINK_TYPES } from "../src/model.js";

const at = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const SKILLS = at("plugin/skills");
const skills = readdirSync(SKILLS).map((name) => ({ name, text: readFileSync(join(SKILLS, name, "SKILL.md"), "utf8") }));

test("every command and option a skill tells an agent to run is one the CLI has", () => {
  const help = execFileSync(process.execPath, [at("dist/src/cli.js"), "validate", "--help"], { encoding: "utf8" });
  const commands = new Set([...help.matchAll(/^ {2}([a-z]+) /gm)].map((m) => m[1]));
  const options = new Set(help.match(/--[a-z][a-z-]*/g));
  assert.ok(commands.has("drift") && options.has("--code-dir"), "read from the help text");
  for (const { name, text } of skills)
    for (const [said, command, rest] of text.matchAll(/(?<![\w/-])orbit ([a-z]+)([^`\n]*)/g)) {
      assert.ok(commands.has(command), `${name} says \`${said}\`, and there is no such command`);
      for (const o of rest.match(/--[a-z][a-z-]*/g) ?? []) assert.ok(options.has(o), `${name} says \`${said}\`, and there is no ${o}`);
    }
});

test("each skill is named after its folder, says when to use it, and is in the README", () => {
  const readme = readFileSync(at("README.md"), "utf8");
  for (const { name, text } of skills) {
    const head = text.match(/^---\nname: (.+)\ndescription: (.+)\n---\n/);
    assert.equal(head?.[1], name);
    assert.match(head![2], /Use (when|for|it)/, `${name}: the description says when to use it`);
    assert.ok(head![2].length <= 1024, `${name}: the description is at most 1,024 characters, and it has ${head![2].length}`);
    assert.ok(readme.includes(`| ${name} |`), `${name} is in the README's table`);
  }
});

test("Claude Code and Codex install the same plugin, and each can find the server in it", () => {
  const json = (p: string) => JSON.parse(readFileSync(at(p), "utf8"));
  const one = json("plugin/.claude-plugin/plugin.json"), other = json("plugin/.codex-plugin/plugin.json"), { version } = json("package.json");
  assert.deepEqual([one.version, other.version, other.name, other.description], [version, version, one.name, one.description]);
  assert.deepEqual([other.skills, other.mcpServers], ["./skills/", "./codex.mcp.json"]);
  const cli = "cli/dist/src/cli.js", claude = json("plugin/.mcp.json").mcpServers.orbit, codex = json("plugin/codex.mcp.json").mcpServers.orbit;
  assert.deepEqual([claude.command, claude.args], ["node", ["${CLAUDE_PLUGIN_ROOT}/" + cli, "mcp"]]);
  // Codex leaves ${…} as it is and starts the server where `cwd` says, seen from the plugin's folder.
  assert.deepEqual([codex.command, codex.args, codex.cwd], ["node", ["./" + cli, "mcp"], "."]);
  assert.ok(codex.env_vars.includes("SSH_AUTH_SOCK") && codex.env_vars.includes("HTTPS_PROXY"), "what git needs to sign in and get out");
  // One hooks file for both. Each fills in the plugin's folder, and calls its editing tools by names of its own.
  const { hooks } = json("plugin/hooks/hooks.json") as { hooks: Record<string, { matcher: string; hooks: { type: string; command: string; timeout: number }[] }[]> };
  for (const h of Object.values(hooks).flat().flatMap((x) => x.hooks)) assert.deepEqual([h.type, h.command, h.timeout], ["command", `node "\${CLAUDE_PLUGIN_ROOT}/${cli}" hook`, 10]);
  const runs = (event: string, name: string) => hooks[event].some((x) => new RegExp(`^(?:${x.matcher})$`).test(name));
  assert.deepEqual(["Edit", "Write", "NotebookEdit", "apply_patch", "Read", "Bash"].map((t) => runs("PreToolUse", t)), [true, true, true, true, false, false]);
  assert.deepEqual(["mcp__plugin_orbit_orbit__context", "mcp__orbit__affected", "mcp__orbit__search"].map((t) => runs("PostToolUse", t)), [true, true, false]);
  assert.deepEqual(["compact", "clear", "startup"].map((t) => runs("SessionStart", t)), [true, true, false]);
  const lists = [json(".claude-plugin/marketplace.json"), json(".agents/plugins/marketplace.json")];
  for (const l of lists) assert.deepEqual([l.name, l.plugins[0].name, l.plugins[0].source.ref, l.plugins[0].source.url], ["orbit", "orbit", "release", lists[0].plugins[0].source.url]);
});

test("the interview skill's table has every link in the model", () => {
  const { text } = skills.find((s) => s.name === "knowledge-interview")!;
  for (const l of CORE_LINK_TYPES) assert.match(text, new RegExp(`^\\| .*\`${l.id}\``, "m"), `${l.id} is in the table`);
});
