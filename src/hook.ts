import { affected, decideLine, type Affected } from "./affected.js";
import { appsOf } from "./apps.js";
import { falseSentence, trustWord, wrongSentence } from "./commands.js";
import { decisions } from "./decisions.js";
import { Graph, field } from "./graph.js";
import { codeAt, hereFor, lookUp, onMap, placed, strings, type Here } from "./mcp.js";
import { refOf } from "./steps.js";

// What Orbit does when an agent is about to change a file (`orbit hook`, which the plugin has Claude Code and Codex run).
// An agent is told at the start of a session to look files up first, and it can still forget. Words a hook adds to an edit
// reach the agent beside the edit's result, which is too late. So the edit is held, once, with what the map says, and the
// same edit goes through after that. Nothing is held when there is nothing it has to know, or when it has looked already.
// Pure: the tool's message and a map in, what to say and what has been said out. src/run-hook.ts reads and writes.

type Json = Record<string, unknown>;
const isJson = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === "string" ? v : "");

/** What a coding tool says before or after it runs something. Claude Code and Codex use the same names. */
export interface Call {
  event: string;
  /** Who is being told: a session, and an agent of its own inside one, which hasn't read what the session has. */
  who: string;
  cwd: string;
  tool: string;
  input: Json;
}

/** What somebody has been told this session: things on the map by id, and the files looked up at that commit of it. */
export interface Told {
  ids: string[];
  files: string[];
  at?: string;
}
export const NOTHING: Told = { ids: [], files: [] };

/** A file on this machine: its path from the top of its checkout, and what its repo might be called on the map. */
export interface Spot {
  file: string;
  path: string;
  names: string[];
}

export function callOf(message: unknown): Call | null {
  if (!isJson(message) || !text(message.session_id)) return null;
  const who = [message.session_id, message.agent_id].map(text).filter(Boolean).join(" ");
  return { event: text(message.hook_event_name), who, cwd: text(message.cwd), tool: text(message.tool_name), input: isJson(message.tool_input) ? message.tool_input : {} };
}

/** The files an edit would change. Codex sends a patch, which names each on a line of its own. */
export function filesIn(input: Json): string[] {
  const one = text(input.file_path) || text(input.notebook_path);
  return one ? [one] : [...new Set([...text(input.command).matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+?)\s*$/gm)].map((m) => m[1]))];
}

/** Something to know before changing some code, and the id it is remembered by. */
interface Item {
  id: string;
  about: "decide" | "wrong" | "shared" | "rule";
  says: string;
}

const HEADS: [Item["about"], string][] = [
  ["decide", "Nobody has decided this yet. Ask the person you are working for before you build either side:"],
  ["wrong", "Known to be wrong, so don't copy it or build on it:"],
  ["shared", "Other code uses this, so a change here reaches it too:"],
  ["rule", "Rules it has a part in:"],
];
/** How many of one kind to spell out. An app read from its code can have dozens of rules on one page. */
const MOST = 8;

const some = (xs: string[], most: number) => (xs.length > most ? `${xs.slice(0, most).join(", ")} and ${xs.length - most} more` : xs.join(", "));

/** Who else runs this code, when some of them are in another repo or another app. */
function shared(g: Graph, a: Affected, repo: string): Item[] {
  const apps = new Set([...a.code, ...a.dependents].flatMap((x) => appsOf(g, x.node.id).map((app) => app.id)));
  if (!a.dependents.length || (apps.size < 2 && a.dependents.every((d) => field(d.node, "repo") === repo))) return [];
  const names = a.dependents.map((d) => `${d.node.title}${field(d.node, "repo") && field(d.node, "repo") !== repo ? ` (${field(d.node, "repo")})` : ""}`);
  return [{ id: `shared ${a.code.map((c) => c.node.id).sort().join(" ")}`, about: "shared", says: `${a.code.map((c) => c.node.title).join(", ")} is used by ${some(names, MOST)}.` }];
}

/** What there is to know about one file. */
function itemsOn(g: Graph, { path, repo }: { path: string; repo: string }): Item[] {
  const a = affected(g, [path], repo);
  return [
    ...a.toDecide.map((d): Item => ({ id: d.gap.id, about: "decide", says: decideLine(d) })),
    ...a.wrong.map((w): Item => ({ id: `${w.ref} ${w.asked}`, about: "wrong", says: wrongSentence(g, w) })),
    ...a.contradictions.map((e): Item => ({ id: `${e.from} ${e.type} ${e.to}`, about: "wrong", says: `${falseSentence(g, e)}. ${e.note ?? ""}`.trim() })),
    ...shared(g, a, repo),
    ...a.governedBy.map((r): Item => ({ id: r.id, about: "rule", says: `${r.title} (${trustWord(g, r.id)}): ${field(r, "statement") ?? ""}` })),
  ];
}

/** Where a file is on the map. A path means nothing without its repo, so a repo nobody has put on the map has nothing here. */
function onTheMap(g: Graph, s: Spot): { path: string; repo: string } | null {
  const repo = s.names.map((n) => onMap(g, n)).find(Boolean);
  if (repo) return { path: s.path, repo };
  const at = placed(g, s.file);
  return at.repo ? { path: at.path, repo: at.repo } : null;
}

/** What to say about an edit before it is made, or nothing to let it through, and what has been said after this. */
export function beforeEdit(g: Graph, spots: Spot[], told: Told): { say: string | null; told: Told } {
  const had = new Set(told.ids), items = new Map<string, Item>(), named: string[] = [];
  for (const s of spots) {
    const at = onTheMap(g, s), fresh = at ? itemsOn(g, at).filter((i) => !had.has(i.id)) : [];
    if (fresh.length) named.push(at!.path);
    for (const i of fresh) items.set(i.id, i);
  }
  const now: Told = { ...told, ids: [...told.ids, ...items.keys()], files: [...new Set([...told.files, ...spots.map((s) => s.file)])] };
  if (!items.size) return { say: null, told: now };
  const out = [`Orbit held this edit, so nothing has changed yet. The map of ${g.repo.config.name} has something on ${some(named, 3)} that you haven't looked at in this session.`, ""];
  for (const [about, head] of HEADS) {
    const of = [...items.values()].filter((i) => i.about === about);
    if (of.length) out.push(head, ...of.slice(0, MOST).map((i) => `- ${i.says}`), ...(of.length > MOST ? [`- And ${of.length - MOST} more, which \`context\` has.`] : []), "");
  }
  out.push("If your edit doesn't settle any of that or go against it, make the same edit again and it goes through. Each of these is said once. Orbit's `context` tool has the rest about a file.");
  return { say: out.join("\n"), told: now };
}

/** What an agent has seen after it looked something up by itself, so it isn't held for it. */
export function afterLookup(g: Graph, call: Call, at: Here, told: Told): Told {
  const reach = call.tool.endsWith("affected"), here = hereFor(g, call.input, at), asked = strings(reach ? call.input.files : call.input.about);
  // `context` answers for all the code a file belongs to, so it covers every file there that a question points at.
  const code = new Set(reach ? [] : lookUp(g, asked, here));
  const beside = decisions(g).flatMap((d) => d.sides.flatMap((s) => s.code)).filter((p) => p.node && code.has(p.node.id)).flatMap((p) => refOf(p.ref) ?? []);
  const files = [...asked.map((f) => codeAt(g, f, here)).filter((x) => x.code.length).map((x) => ({ path: x.path, repo: x.repo ?? field(x.code[0], "repo") ?? "" })), ...beside];
  // It doesn't say who else uses the code, which `affected` does.
  const seen = files.flatMap((f) => itemsOn(g, f)).filter((i) => reach || i.about !== "shared").map((i) => i.id);
  return { ...told, ids: [...new Set([...told.ids, ...seen])] };
}

/** The answer that stops an edit and shows the agent why, in the shape both tools read. */
export const held = (say: string): string => JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: say } });
