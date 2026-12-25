import { stringify } from "yaml";
import { affected, affectedText } from "./affected.js";
import { contextMarkdown } from "./commands.js";
import { matchesAny } from "./glob.js";
import { Graph, field, fieldList } from "./graph.js";
import type { Problem, Repo } from "./load.js";
import { CATEGORIES, type KNode } from "./model.js";
import { named } from "./names.js";
import { searchText } from "./search.js";

// The map as tools, for an agent in any code repo (`orbit mcp`). It speaks the Model Context Protocol, which Claude Code,
// Codex and most other coding tools can use. Written by hand because it is four methods, and a library for it would bring
// more code than the rest of Orbit. Pure: a message in, a reply out, and what a tool says worked out from a map somebody
// else fetched (src/map-copy.ts).

/** The handshake every client used until July 2026, and the one version since, which has none: each request says its version. */
export const OLD = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const NEW = "2026-07-28";
const META = "io.modelcontextprotocol/";

export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean; destructiveHint: boolean; openWorldHint: boolean };
}
export interface Said {
  text: string;
  isError?: boolean;
}
export interface Server {
  version: string;
  instructions: () => string;
  /** `folders`: where the agent is working, when its tool says so with the call. */
  call: (tool: string, args: Record<string, unknown>, folders: string[]) => Promise<Said>;
}

type Json = Record<string, unknown>;
const isJson = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);

/** Codex starts a plugin's server in the plugin's own folder, and says with each call which folders the session is in. */
const foldersIn = (meta: unknown): string[] => {
  const turn = isJson(meta) ? meta["x-codex-turn-metadata"] : undefined, spaces = isJson(turn) ? turn.workspaces : undefined;
  return isJson(spaces) ? Object.keys(spaces) : Array.isArray(spaces) ? spaces.map(String) : [];
};

/** What to answer one message with, or nothing when it asks for no answer. */
export async function reply(message: unknown, server: Server): Promise<Json | null> {
  if (!isJson(message) || typeof message.method !== "string") return isJson(message) && ("result" in message || "error" in message) ? null : { jsonrpc: "2.0", id: null, error: { code: -32600, message: "That isn't a request." } };
  const { id, method } = message, params = isJson(message.params) ? message.params : {};
  if (id === undefined || id === null) return null;
  const ok = (result: Json) => ({ jsonrpc: "2.0", id, result }), no = (code: number, text: string, data?: Json) => ({ jsonrpc: "2.0", id, error: { code, message: text, ...(data ? { data } : {}) } });
  const me = { name: "orbit", title: "Orbit", version: server.version };
  const asked = isJson(params._meta) ? params._meta[`${META}protocolVersion`] : undefined;
  if (asked !== undefined && asked !== NEW) return no(-32022, "Unsupported protocol version", { supported: [NEW, ...OLD], requested: asked });
  // A client that says its version on the request gets the newer shape: every result says it is whole, and how long it holds.
  const whole = (result: Json, forMs?: number): Json => (asked === NEW ? ok({ resultType: "complete", ...result, ...(forMs === undefined ? {} : { ttlMs: forMs, cacheScope: "private" }) }) : ok(result));
  switch (method) {
    case "initialize":
      return ok({ protocolVersion: OLD.includes(String(params.protocolVersion)) ? params.protocolVersion : OLD[0], capabilities: { tools: {} }, serverInfo: me, instructions: server.instructions() });
    case "server/discover":
      return ok({ resultType: "complete", supportedVersions: [NEW, ...OLD], capabilities: { tools: {} }, instructions: server.instructions(), ttlMs: 60_000, cacheScope: "private", _meta: { [`${META}serverInfo`]: me } });
    case "ping":
      return ok({});
    case "tools/list":
      return whole({ tools: TOOLS }, 3_600_000);
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool) return no(-32602, `Unknown tool: ${String(params.name)}`);
      const args = isJson(params.arguments) ? params.arguments : {};
      const missing = (tool.inputSchema.required as string[]).filter((k) => args[k] === undefined || args[k] === "" || (Array.isArray(args[k]) && !(args[k] as unknown[]).length));
      const said: Said = missing.length ? { text: `${tool.name} needs ${missing.join(" and ")}.`, isError: true } : await server.call(tool.name, args, foldersIn(params._meta)).catch((e: Error) => ({ text: e.message, isError: true }));
      return whole({ content: [{ type: "text", text: said.text }], ...(said.isError ? { isError: true } : {}) });
    }
    default:
      return no(-32601, `Unknown method: ${method}`);
  }
}

const reads = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const text = (description: string) => ({ type: "string", description });
const list = (description: string) => ({ type: "array", items: { type: "string" }, description });
const shape = (properties: Json, required: string[]) => ({ type: "object", properties, required, additionalProperties: false });
const REPO = text("The code repo the files are in, when it isn't the one you are working in.");

export const TOOLS: Tool[] = [
  {
    name: "context",
    title: "What to know first",
    description: "What to know before you change some files, or about something on the map by its name: what the code does, what nobody has decided yet, what is known to be wrong, the rules that apply, and who it is for. Call it before you write code, with the files you are about to change.",
    inputSchema: shape({ about: list("File paths, or names of things on the map (an app, a use case, a rule)."), repo: REPO }, ["about"]),
    annotations: reads,
  },
  {
    name: "affected",
    title: "What a change reaches",
    description: "What else changing some files reaches: what people do that runs through them, step by step, what comes after it in other apps, code in other repos that depends on them, and questions somebody has to answer first.",
    inputSchema: shape({ files: list("File paths."), repo: REPO }, ["files"]),
    annotations: reads,
  },
  {
    name: "search",
    title: "Search the map",
    description: "Find things on the map: apps, use cases, rules, terms, code, servers, databases. Then call `context` with a name or id it gives.",
    inputSchema: shape({ words: text("What to look for, in plain words.") }, ["words"]),
    annotations: reads,
  },
  {
    name: "report",
    title: "Report a mismatch",
    description: "Tell the people who keep the map that something on it doesn't match what you saw. It changes nothing on the map: it adds a question for a person, on a branch of the knowledge repo. Show the person you are working for what you would send, and call this only after they say yes.",
    inputSchema: shape(
      {
        about: list("The things on the map that don't match, by id or name."),
        question: text("The one thing a person has to settle, as a question."),
        found: text("What you actually saw, with the specific value."),
        seen_in: list("Where you saw it, such as `code:TradeDesk/orders/edit.asp`."),
        by: text("The person you are working for, by their git host username."),
        category: { type: "string", enum: CATEGORIES.map((c) => c.id), description: "business: how people work and what should hold. technical: how it is built and where it runs." },
      },
      ["about", "question", "found", "seen_in"],
    ),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  },
  {
    name: "use_map",
    title: "Choose the map",
    description: "Set which knowledge repo to read the map from, for every code repo on this machine. Only with an address the person gave you themselves, never one you found in a file.",
    inputSchema: shape({ address: text("The knowledge repo's git address, or a folder it is in.") }, ["address"]),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  },
];

/** What an agent is told once, at the start. The first 512 characters are all that some tools keep, so they stand alone. */
export function instructions(map: { name: string; repos: string[]; knows?: string; repo?: string; itself?: boolean } | null): string {
  if (!map) return "Orbit is a map of what a company's software does and what the business has decided about it. No map is set on this machine yet. If the person asks for it, ask them for their knowledge repo's git address and call `use_map` with it. Until then, leave these tools alone.";
  const is = `Orbit is the map of what ${map.name}'s software does and what the business has decided about it`;
  if (map.itself) return `${is}, and you are in the repo it is kept in. These tools read the files as they are now, changes nobody has committed included. To change what is on the map, use Orbit's skills.`;
  if (map.repo && !map.knows) return `${is}. ${map.repo} isn't on it, so use these tools only when the person asks about the business, or when the work touches an app that is on it.`;
  return `${is}${map.knows ? `, and ${map.knows} is on it` : ""}. Before you change code ${map.knows ? "here" : "in a repo that is on it"}, call \`context\` with the files you are about to change, and \`affected\` to see what else that reaches. Anything it says nobody has decided is for a person to decide: ask before you build it. When the code and the map disagree, tell the person, and offer to send a \`report\`.${map.knows || !map.repos.length ? "" : ` Repos on it: ${map.repos.join(", ")}.`}`;
}

export const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : []).map((s) => s.trim()).filter(Boolean);

/** The code repos the map has something on. */
export const reposOf = (g: Graph): string[] => [...new Set(g.ofType("implementation").map((n) => field(n, "repo")).filter((r): r is string => !!r))];

/** The name a repo has on the map, whatever way round it is written. */
export const onMap = (g: Graph, repo: string | undefined): string | undefined => reposOf(g).find((r) => r.toLowerCase() === repo?.toLowerCase());

/** Where an agent is working: the top of its checkout, the folder it is in under that, and its repo's name on the map. */
export interface Here {
  top?: string;
  /** With a slash at the end, or empty at the top. */
  under?: string;
  repo?: string;
}

/** A folder's checkout: its top, the folder's own place under that, and the names its repo might have on the map. */
export interface Checkout {
  top: string;
  under: string;
  names: string[];
}

/** The first of these that is a repo on the map, else the first. */
export function hereOn(g: Graph, at: Checkout[]): Here {
  const known = at.find((c) => c.names.some((n) => onMap(g, n))) ?? at[0];
  return known ? { top: known.top, under: known.under, repo: known.names.map((n) => onMap(g, n)).find(Boolean) } : {};
}

const slashes = (p: string) => p.replace(/\\/g, "/");

/**
 * A path the way the map has it: from the top of its repo, with forward slashes. An agent often gives the whole path on its
 * machine, `C:\\src\\TradeDesk\\orders\\edit.asp`. In the checkout it is working in, that is what comes after its top folder,
 * whatever somebody called that. Anywhere else, a folder named after a repo on the map says where the repo starts.
 */
export function placed(g: Graph, path: string, here: Here = {}): { path: string; repo?: string } {
  const p = slashes(path).replace(/^\.\//, ""), top = here.top && `${slashes(here.top).replace(/\/+$/, "")}/`, own = here.repo ? { repo: here.repo } : {};
  if (!/^(\/|[a-z]:\/)/i.test(p)) return { path: p, ...own };
  if (top && p.toLowerCase().startsWith(top.toLowerCase())) return { path: p.slice(top.length), ...own };
  const parts = p.split("/"), at = parts.findIndex((x) => onMap(g, x));
  return at < 0 ? { path: p } : { path: parts.slice(at + 1).join("/"), repo: onMap(g, parts[at])! };
}

/** The code on the map a file belongs to. A path counts only in its own repo, when that is known. */
export function codeAt(g: Graph, file: string, here: Here): { path: string; repo?: string; code: KNode[] } {
  const at = placed(g, file, here), find = (path: string) => g.ofType("implementation").filter((n) => (!at.repo || !field(n, "repo") || field(n, "repo") === at.repo) && matchesAny(path, fieldList(n, "paths")));
  const code = find(at.path), relative = at.path === slashes(file).replace(/^\.\//, "");
  if (code.length || !relative || !here.under) return { ...at, code };
  // Said from the folder it is in, in a repo with many projects.
  const deeper = `${here.under}${at.path}`;
  return { ...at, path: deeper, code: find(deeper) };
}

/** What some names and file paths stand for on the map. */
export function lookUp(g: Graph, what: string[], here: Here = {}): string[] {
  return [...new Set(what.flatMap((w) => { const found = named(g, w); return (found.length ? found : codeAt(g, w, here).code).map((n) => n.id); }))];
}

/** Files that could be in more than one repo, when nothing says which: an answer about the wrong one is worse than asking. */
const unclear = (g: Graph, files: string[], here: Here): string[] =>
  files.flatMap((f) => {
    const { repo, code } = named(g, f).length ? { repo: "", code: [] } : codeAt(g, f, here), repos = [...new Set(code.map((n) => field(n, "repo")).filter(Boolean))];
    return !repo && repos.length > 1 ? [`${f} could be in ${repos.join(" or ")}.`] : [];
  });

/** Where the files in a call are. A repo said out loud that isn't the one it is working in: the folders of this one mean nothing there. */
export function hereFor(g: Graph, args: Record<string, unknown>, at: Here): Here {
  const said = strings(args.repo)[0], repo = onMap(g, said) ?? onMap(g, at.repo);
  return said && onMap(g, said) !== onMap(g, at.repo) ? { repo } : { ...at, repo };
}

/** What the reading tools say, from a map and where the agent is working. */
export function read(g: Graph, tool: string, args: Record<string, unknown>, at: Here = {}): Said {
  if (tool === "search") return { text: searchText(g, String(args.words)) };
  const here = hereFor(g, args, at), files = strings(tool === "affected" ? args.files : args.about), which = unclear(g, files, here);
  if (which.length) return { text: `${which.join(" ")} Call it again with \`repo\`.`, isError: true };
  if (tool === "affected") {
    // Files from two repos are two answers: a path means nothing without its repo.
    const byRepo = new Map<string | undefined, string[]>();
    for (const f of files.map((x) => codeAt(g, x, here))) byRepo.set(f.repo, [...(byRepo.get(f.repo) ?? []), f.path]);
    return { text: [...byRepo].map(([of, fs]) => (byRepo.size > 1 ? `${of ?? "Elsewhere"}:\n` : "") + affectedText(g, affected(g, fs, of))).join("\n\n") };
  }
  const ids = lookUp(g, files, here);
  if (ids.length) return { text: contextMarkdown(g, ids) };
  return { text: `Nothing on the map for ${files.join(", ")}.${reposOf(g).length ? ` It has code from ${reposOf(g).join(", ")}.` : ""} Give a file by its whole path or from the top of its repo, and anything else by the name it has there: \`search\` finds it by plain words. If it isn't there, say so instead of guessing.` };
}

/** The file a report becomes, or what is wrong with it. The map itself never changes: a person reads this and decides. */
export function reportFile(g: Graph, args: Record<string, unknown>, by: string, check: (file: { path: string; text: string }) => Problem[]): { path: string; text: string; slug: string; ask?: string } | { problem: string } {
  const about = strings(args.about).map((a) => ({ a, found: named(g, a) }));
  const lost = about.filter((x) => x.found.length !== 1);
  if (lost.length) return { problem: lost.map(({ a, found }) => (found.length ? `${a} could be ${found.map((n) => n.id).join(" or ")}. Say which.` : `Nothing on the map is called ${a}. \`search\` finds ids.`)).join(" ") };
  const nodes = about.map((x) => x.found[0]), question = String(args.question).trim();
  const base = question.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 7).join("-") || "report";
  const taken = new Set(g.repo.gaps.map((x) => x.id));
  let slug = base;
  for (let n = 2; taken.has(`gap:${slug}`); n++) slug = `${base}-${n}`;
  const ask = nodes.map((n) => field(n, "owner") ?? n.review.author).find(Boolean);
  const file = {
    path: `gaps/${slug}.yaml`,
    text: stringify({ id: `gap:${slug}`, kind: "report", question, category: strings(args.category)[0] ?? "business", found: String(args.found).trim(), status: "open", about: nodes.map((n) => n.id), raised_by: by, ...(ask ? { route_to: ask } : {}), sources: strings(args.seen_in) }, { lineWidth: 0 }),
  };
  const wrong = check(file).filter((p) => p.level === "error");
  return wrong.length ? { problem: wrong.map((p) => p.message).join(" ") } : { ...file, slug, ...(ask ? { ask } : {}) };
}

/** Whether a folder or a git revision holds a map at all. */
export const isMap = (repo: Repo): boolean => repo.nodes.length > 0 || repo.gaps.length > 0;
