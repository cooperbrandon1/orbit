import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { Graph, field, fieldList } from "./graph.js";
import { stepsOf } from "./steps.js";
import { matchesAny } from "./glob.js";
import { coverage } from "./coverage.js";
import { TRUST_WORDS, isInferred, type KNode } from "./model.js";

/**
 * A code repo held up against the map. The map comes first: a repo is one part of the business, so the survey
 * starts from what the business says exists and has no code tied to it, then lists the code the map does not know.
 * Code that is off the map is a question to ask, never a reason to invent a use case for it.
 */
export interface Survey {
  repo?: string;
  /** The folder this survey was narrowed to, ending in "/". */
  under?: string;
  files: number;
  /** Business knowledge with no code tied to it. Look for these in the repo first. */
  wanting: { useCases: KNode[]; rules: KNode[] };
  /** Code on the map whose paths match no file in the repo. */
  gone: { node: KNode; paths: string[] }[];
  /** Code on the map that is in the repo, and whether it traces to a person. */
  mapped: { node: KNode; files: number; traces: "reviewed" | "unreviewed" | "inferred" | "none" }[];
  /** Code on the map with no `paths`, so it cannot be matched to files. */
  noPaths: KNode[];
  /** Files no code node claims, grouped by folder, largest first. */
  unmapped: { dir: string; files: number; sample: string[] }[];
  unmappedFiles: number;
  /** Sources and call `at`s naming a file or symbol the repo doesn't have. Filled by the shell, which reads the files. */
  broken?: BrokenSource[];
  /** Which copy of the code this is, or null when it isn't in git. Filled by the shell. */
  copy?: Copy | null;
}

/** One copy of a code repo, so what is read from it can say which one it was. */
export interface Copy {
  commit: string;
  branch?: string;
  /** It has changes no commit holds, so the commit doesn't say what is in the files. */
  uncommitted: boolean;
  /** What to write in `review.verified_at` on code read from this copy. */
  verified_at: string;
}

/** The commit and branch a folder of code is at on the day it is read, or null when it isn't in git. */
export function copyOf(codeDir: string, day: string): Copy | null {
  const git = (...args: string[]) => execFileSync("git", ["-C", codeDir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  try {
    const commit = git("rev-parse", "--short=10", "HEAD");
    const branch = git("rev-parse", "--abbrev-ref", "HEAD");
    return { commit, ...(branch !== "HEAD" ? { branch } : {}), uncommitted: !!git("status", "--porcelain", "--untracked-files=no", "--", "."), verified_at: `${day}@${commit}` };
  } catch {
    return null;
  }
}

/** Which copy this is and what to write down about it, or what to do first when a commit can't say. */
function copyLine(c: Copy | null): string {
  if (!c) return "This copy isn't in git, so nothing can say later which code was read or what has changed. Commit it as it is now (`git init`, then one commit) before you read it.";
  const at = `This copy is at ${c.commit}${c.branch ? ` (${c.branch})` : ""}`;
  return c.uncommitted
    ? `${at}, with changes nobody has committed. Commit them before you read it, or the commit won't say what was read.`
    : `${at}. On code you read here, write \`verified_at: ${c.verified_at}\`.`;
}

/** Tracked files of a code repo, relative to `codeDir`. Falls back to walking the folder when it is not in git. */
export function listCodeFiles(codeDir: string): string[] {
  try {
    const out = execFileSync("git", ["-C", codeDir, "ls-files", "-z"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
    return out.split("\0").filter(Boolean).sort();
  } catch {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const name of readdirSync(d).sort()) {
        if (name.startsWith(".") || name === "node_modules") continue;
        const p = join(d, name);
        if (statSync(p).isDirectory()) walk(p);
        else files.push(relative(codeDir, p).split(sep).join("/"));
      }
    };
    walk(codeDir);
    return files;
  }
}

/** Groups files two folders deep below the slice, so a slice of a big repo still breaks into parts. */
const folderOf = (file: string, prefix = ""): string => {
  const parts = file.slice(prefix.length).split("/");
  if (parts.length === 1) return prefix || "(top level)";
  return prefix + parts.slice(0, Math.min(2, parts.length - 1)).join("/") + "/";
};

/**
 * `under` narrows the survey to one folder of a large repo (one project of thirty) so each session reads one
 * slice. Paths on the map stay relative to the repo root, so matching still sees every file: a node is only
 * called gone when nothing in the whole repo matches it.
 */
export function survey(g: Graph, allFiles: string[], repoName?: string, under?: string): Survey {
  const prefix = under ? under.replace(/^\.\//, "").replace(/\/?$/, "/") : "";
  const inSlice = (f: string) => f.startsWith(prefix);
  const files = allFiles.filter(inSlice);
  const c = coverage(g);
  const claimed = new Set<string>();
  const mapped: Survey["mapped"] = [];
  const gone: Survey["gone"] = [];
  const noPaths: KNode[] = [];
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName) continue;
    const globs = fieldList(n, "paths");
    if (!globs.length) {
      if (!repoName || repo === repoName) noPaths.push(n);
      continue;
    }
    const anywhere = allFiles.filter((f) => matchesAny(f, globs));
    if (!anywhere.length) {
      // Only call it gone when the node names this repo; an unnamed node may live in another one. In a slice,
      // only report what points into the slice.
      if ((!repoName || repo === repoName) && (!prefix || globs.some((x) => x.startsWith(prefix)))) gone.push({ node: n, paths: globs });
      continue;
    }
    const hit = anywhere.filter(inSlice);
    if (!hit.length) continue;
    hit.forEach((f) => claimed.add(f));
    const said = (e: { from: string; to: string }) => ![e.from, e.to].some((id) => isInferred(g.byId.get(id)!));
    const traces = g.reachesType(n.id, "persona", (e) => e.status === "confirmed")
      ? "reviewed"
      : g.reachesType(n.id, "persona", said)
        ? "unreviewed"
        : g.reachesType(n.id, "persona")
          ? "inferred"
          : "none";
    mapped.push({ node: n, files: hit.length, traces });
  }
  const byFolder = new Map<string, string[]>();
  for (const f of files) {
    if (claimed.has(f)) continue;
    const d = folderOf(f, prefix);
    byFolder.set(d, [...(byFolder.get(d) ?? []), f]);
  }
  const unmapped = [...byFolder.entries()]
    .map(([dir, fs]) => ({ dir, files: fs.length, sample: fs.slice(0, 3).map((f) => (f.startsWith(dir) ? f.slice(dir.length) : f)) }))
    .sort((a, b) => b.files - a.files || a.dir.localeCompare(b.dir));
  const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);
  return {
    repo: repoName,
    ...(prefix ? { under: prefix } : {}),
    files: files.length,
    wanting: {
      useCases: c.orphanedUseCases.map((id) => g.byId.get(id)!).sort(byTitle),
      rules: c.unenforcedRules.map((id) => g.byId.get(id)!).sort(byTitle),
    },
    gone: gone.sort((a, b) => byTitle(a.node, b.node)),
    mapped: mapped.sort((a, b) => byTitle(a.node, b.node)),
    noPaths: noPaths.sort(byTitle),
    unmapped,
    unmappedFiles: files.length - claimed.size,
  };
}

/** A `code:` source, or the `at` of a recorded call, that names a file or symbol this repo doesn't have. */
export interface BrokenSource {
  node: KNode;
  source: string;
  problem: "no file" | "no symbol";
}

/** `code:<repo>/<path>#<symbol>` sources, call `at`s and steps' code on nodes of one repo, as [node, written form, path, symbol]. */
function sourceRefs(g: Graph, repoName: string): [KNode, string, string, string | undefined][] {
  const out: [KNode, string, string, string | undefined][] = [];
  const split = (x: string): [string, string | undefined] => {
    const i = x.indexOf("#");
    return i < 0 ? [x, undefined] : [x.slice(0, i), x.slice(i + 1) || undefined];
  };
  for (const n of g.ofType("implementation")) {
    for (const src of n.review.sources ?? []) {
      if (!src.startsWith(`code:${repoName}/`)) continue;
      const [path, symbol] = split(src.slice(`code:${repoName}/`.length));
      out.push([n, src, path, symbol]);
    }
    if (field(n, "repo") !== repoName) continue;
    const calls = Array.isArray(n.fields.calls) ? n.fields.calls : [];
    for (const c of calls) {
      const at = c && typeof c === "object" ? (c as { at?: unknown }).at : undefined;
      if (typeof at !== "string" || !at) continue;
      const [path, symbol] = split(at);
      out.push([n, `calls at ${at}`, path, symbol]);
    }
  }
  // A step's code is a source like any other: when the page moves, the step has to say where it went.
  for (const n of g.ofType("use_case"))
    for (const s of stepsOf(n))
      for (const c of s.code) {
        if (!c.startsWith(`code:${repoName}/`)) continue;
        const [path, symbol] = split(c.slice(`code:${repoName}/`.length));
        out.push([n, `step ${s.id}: ${c}`, path, symbol]);
      }
  return out;
}

/** The files the sources of one repo name, so the shell reads only those to check their symbols. */
export function sourceFiles(g: Graph, repoName: string, files: string[]): string[] {
  const have = new Set(files);
  return [...new Set(sourceRefs(g, repoName).filter(([, , path, symbol]) => symbol && have.has(path)).map(([, , path]) => path))];
}

/**
 * Sources that point at nothing: a path that is neither a file nor a folder of this repo, or a symbol the named file
 * doesn't contain. A source is the provable part of a code fact, so it must hold against the code. Pure: `text` gives
 * the content of a file the shell has read. Classic ASP and VB are matched without regard to case, as they run.
 */
export function brokenSources(g: Graph, repoName: string, files: string[], text: (path: string) => string | undefined): BrokenSource[] {
  const have = new Set(files);
  const isFolder = (p: string) => files.some((f) => f.startsWith(p.replace(/\/?$/, "/")));
  const out: BrokenSource[] = [];
  for (const [node, source, path, symbol] of sourceRefs(g, repoName)) {
    if (!have.has(path)) {
      if (!isFolder(path)) out.push({ node, source, problem: "no file" });
      continue;
    }
    if (!symbol) continue;
    const body = text(path) ?? "";
    const loose = /\.(asp|aspx|asa|inc|vb|vbs|cls|bas|frm)$/i.test(path);
    const word = (w: string) => new RegExp(`(^|[^A-Za-z0-9_])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9_])`, loose ? "i" : "").test(body);
    if (!symbol.split(".").every(word)) out.push({ node, source, problem: "no symbol" });
  }
  return out.sort((a, b) => a.node.title.localeCompare(b.node.title) || a.source.localeCompare(b.source));
}

export function surveyText(g: Graph, s: Survey): string {
  const t = (n: KNode) => `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`;
  const out = [`${s.repo ?? "Code"}${s.under ? ` ${s.under}` : ""} against ${g.repo.config.name}: ${s.files} file${s.files === 1 ? "" : "s"}`, ...(s.copy === undefined ? [] : [copyLine(s.copy)]), ""];
  if (!g.nodes.some((n) => ["objective", "persona", "use_case", "rule"].includes(n.type))) {
    out.push("The map holds no business knowledge yet, so this code has nothing to attach to. Start with an interview about what the business does and who it is for; until then a survey can only list code and ask what it is for.", "");
  }
  if (s.wanting.useCases.length || s.wanting.rules.length) {
    out.push("Start here. The map says these exist and no code is tied to them; look for them in this repo:");
    for (const n of s.wanting.useCases) out.push(`  ${n.id}  ${t(n)}: nothing implements it`);
    for (const n of s.wanting.rules) out.push(`  ${n.id}  ${t(n)}: no code enforces it`);
    out.push("");
  }
  if (s.broken?.length) {
    out.push(`Sources that point at nothing (${s.broken.length}). The code moved, or the source was written wrong:`);
    for (const b of s.broken) out.push(`  ${b.node.id}  ${b.source}: ${b.problem === "no file" ? "no such file" : "the file doesn't contain that symbol"}`);
    out.push("");
  }
  if (s.gone.length) {
    out.push(`On the map, not in the code (${s.gone.length}). Moved, renamed or deleted:`);
    for (const x of s.gone) out.push(`  ${x.node.id}  ${x.node.title}: ${x.paths.join(", ")} matches no file`);
    out.push("");
  }
  if (s.mapped.length) {
    out.push(`On the map (${s.mapped.length}):`);
    const why = { reviewed: "traces to a person", unreviewed: "traces to a person on unreviewed links only", inferred: "traces to a person only through inferred knowledge", none: "dark: traces to no one" };
    for (const x of s.mapped) out.push(`  ${t(x.node)}: ${x.files} file${x.files === 1 ? "" : "s"}, ${why[x.traces]}`);
    out.push("");
  }
  if (s.noPaths.length) {
    out.push(`On the map with no \`paths\`, so not matched (${s.noPaths.length}): ${s.noPaths.map((n) => n.title).join(", ")}`, "");
  }
  if (s.unmappedFiles) {
    out.push(`Not on the map: ${s.unmappedFiles} file${s.unmappedFiles === 1 ? "" : "s"} in ${s.unmapped.length} folder${s.unmapped.length === 1 ? "" : "s"}`);
    for (const u of s.unmapped) out.push(`  ${u.dir.padEnd(32)} ${String(u.files).padStart(5)}  e.g. ${u.sample.join(", ")}`);
    out.push("", "Code off the map is a question, not knowledge. Record what it is, link it to what the map already holds, and ask who needs the rest.");
  } else out.push("Every file is claimed by a code node.");
  return out.join("\n").trimEnd();
}
