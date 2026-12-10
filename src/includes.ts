import { posix } from "node:path";

// The include reader: what builds what in, read from the lines that say so, without a model opening files. Classic
// ASP `#include file=` and `#include virtual=`, .vbproj and .csproj project and DLL references, and COM objects made
// with CreateObject. Pure: the shell hands in the text of the files it read; nothing here touches the disk. Only
// directive lines and names ever leave this module, never other file content, so a file that holds a connection
// string or a password can be read for its includes without anything secret coming out.

/** A file the shell read: its path within its repo, and its text. */
export interface SourceFile {
  repo: string;
  path: string;
  text: string;
}

/** A web address prefix and the repo folder it points to, as a person said ("/includes" is the Includes repo). */
export interface VirtualMap {
  prefix: string;
  repo: string;
}

export type LineKind =
  | "include file"
  | "include virtual"
  | "project reference"
  | "dll reference"
  | "com object"
  | "import"
  | "script"
  | "stylesheet"
  | "package";

export interface FoundLine {
  kind: LineKind;
  /** The file the line is in. */
  repo: string;
  path: string;
  line: number;
  /** The directive itself, as written: safe to quote in a note. */
  text: string;
  /** What it points at, resolved: a file in some repo, or for a COM object its ProgID. */
  target?: { repo: string; path: string } | { progId: string };
  /** For a package import: the package name, scope included. */
  packageName?: string;
  /** For a DLL reference: the assembly name, and the HintPath when there is one. */
  assembly?: string;
  hintPath?: string;
  /** Why it couldn't be resolved, as a question a person can answer. */
  question?: string;
}

export interface IncludeReport {
  repo: string;
  files: number;
  lines: FoundLine[];
  /** Files something else builds in: candidates for `library: true`, with who includes them, directly or not. */
  libraries: { repo: string; path: string; includedBy: string[] }[];
  /** Files that look like they hold connection details. Name them from where they're included; never open them. */
  holdsConnection: { repo: string; path: string }[];
  /** Web address prefixes used by `virtual=` includes, scripts or stylesheets that no mapping covers. */
  unmapped: string[];
  /** Import path aliases ("@/", "~/") the reader can't resolve: they're set in tsconfig or the bundler config. */
  aliases: string[];
}

const INCLUDE = /<!--\s*#include\s+(file|virtual)\s*=\s*"([^"]+)"\s*-->/gi;
const COM = /\bCreateObject\s*\(\s*"([^"]+)"\s*\)/gi;
const PROJECT_REF = /<ProjectReference\s+Include\s*=\s*"([^"]+)"/gi;
const DLL_REF = /<Reference\s+Include\s*=\s*"([^"]+)"\s*>([\s\S]*?)<\/Reference>/gi;
const HINT = /<HintPath>\s*([^<]+?)\s*<\/HintPath>/i;
// import x from "y", import "y", export … from "y", require("y"), import("y").
const JS_IMPORT = /(?:\bimport\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?|\bexport\s+(?:type\s+)?[\w*{}\s,$]+?\s+from\s+|\brequire\s*\(\s*|\bimport\s*\(\s*)["']([^"'\n]+)["']/g;
const SCRIPT_SRC = /<script\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi;
const STYLESHEET = /<link\b[^>]*?\bhref\s*=\s*["']([^"']+\.css(?:\?[^"']*)?)["']/gi;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi;
const CONNECTION = /(connectionstring|provider\s*=|data source\s*=|password\s*=|pwd\s*=|<connectionStrings)/i;

/** COM objects that come with Windows or IIS: not anyone's code, so not worth a question. */
const BUILT_IN = /^(ADODB|ADOX|Scripting|MSXML2?|Microsoft\.XMLHTTP|Microsoft\.XMLDOM|WScript|CDO|CDONTS|MSWC|Shell)\b/i;

const ASP = /\.(asp|inc|asa|aspx|ascx|htm|html|shtml|stm|vbs)$/i;
const PROJECT = /\.(vbproj|csproj)$/i;
const JS = /\.(js|jsx|ts|tsx|mjs|cjs)$/i;
const CSS = /\.(css|scss|less)$/i;
const JS_TRY = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", "/index.ts", "/index.tsx", "/index.js", "/index.jsx"];
const SCRIPT = /\.(asp|inc|asa|aspx|ascx|vbs|vb|cls|bas)$/i;

/** The files the reader needs the text of: everything it scans for lines, and what may hold connection details. */
export const readable = (path: string): boolean => JS.test(path) || CSS.test(path) || ASP.test(path) || PROJECT.test(path) || SCRIPT.test(path) || /(^|\/)web\.config$|global\.asa$/i.test(path);

const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;
const norm = (p: string) => posix.normalize(p.replace(/\\/g, "/")).replace(/^\.\//, "");
const key = (repo: string, path: string) => `${repo.toLowerCase()}/${path.toLowerCase()}`;

/**
 * Read one repo's lines, following includes into mapped repos so a page's includes of includes are known.
 * `all` is every file the shell read: this repo's and those of the repos the mappings point to.
 */
export function readIncludes(repo: string, all: SourceFile[], maps: VirtualMap[]): IncludeReport {
  // Windows serves these sites, so paths match without regard to case.
  const byKey = new Map(all.map((f) => [key(f.repo, f.path), f]));
  const find = (r: string, p: string) => byKey.get(key(r, p));
  const sorted = [...maps].sort((a, b) => b.prefix.length - a.prefix.length);
  const unmapped = new Set<string>();
  // Path aliases ("@/components") live in tsconfig or the bundler config, which says which folder they mean.
  const aliases = new Set<string>();

  const linesIn = (f: SourceFile): FoundLine[] => {
    const out: FoundLine[] = [];
    if (ASP.test(f.path)) {
      for (const m of f.text.matchAll(INCLUDE)) {
        const kind = m[1].toLowerCase() === "file" ? "include file" : "include virtual";
        const raw = m[2].trim();
        const base: FoundLine = { kind, repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0] };
        if (kind === "include file") {
          const path = norm(posix.join(posix.dirname(f.path), raw.replace(/\\/g, "/")));
          const hit = !path.startsWith("../") && find(f.repo, path);
          out.push(hit ? { ...base, target: { repo: hit.repo, path: hit.path } } : { ...base, question: `${f.path} includes ${raw}, and ${f.repo} has no such file. Was it moved, or does it live outside this repo?` });
        } else {
          const addr = "/" + norm(raw.replace(/^\//, ""));
          const map = sorted.find((x) => addr.toLowerCase() === x.prefix.toLowerCase() || addr.toLowerCase().startsWith(x.prefix.toLowerCase().replace(/\/?$/, "/")));
          if (!map) {
            const prefix = "/" + addr.split("/")[1];
            unmapped.add(prefix);
            out.push({ ...base, question: `${f.path} includes ${addr} by its address on the web server. Which folder is ${prefix}? (orbit includes --map ${prefix}=<folder>)` });
            continue;
          }
          const rest = norm(addr.slice(map.prefix.replace(/\/$/, "").length).replace(/^\//, ""));
          const hit = find(map.repo, rest);
          out.push(hit ? { ...base, target: { repo: hit.repo, path: hit.path } } : { ...base, question: `${f.path} includes ${addr}, which points into ${map.repo}, and ${map.repo} has no ${rest}. Was it moved or deleted?` });
        }
      }
    }
    // A path a page or a module points at: relative to the file, or an address on the web server through a mapping.
    const point = (raw: string, base: FoundLine, tries: string[]): FoundLine | undefined => {
      if (/^([a-z]+:)?\/\//i.test(raw) || raw.includes("<%") || raw.startsWith("data:")) return undefined;
      const clean = raw.split(/[?#]/)[0];
      if (clean.startsWith("/")) {
        const addr = "/" + norm(clean.slice(1));
        const map = sorted.find((x) => addr.toLowerCase().startsWith(x.prefix.toLowerCase().replace(/\/?$/, "/")));
        if (!map) {
          const prefix = "/" + addr.split("/")[1];
          unmapped.add(prefix);
          return { ...base, question: `${f.path} loads ${addr} by its address on the web server. Which folder is ${prefix}?` };
        }
        const rest = norm(addr.slice(map.prefix.replace(/\/$/, "").length).replace(/^\//, ""));
        for (const t of tries) { const hit = find(map.repo, rest + t); if (hit) return { ...base, target: { repo: hit.repo, path: hit.path } }; }
        return { ...base, question: `${f.path} loads ${addr}, which points into ${map.repo}, and ${map.repo} has no ${rest}.` };
      }
      const path = norm(posix.join(posix.dirname(f.path), clean));
      if (!path.startsWith("../")) for (const t of tries) { const hit = find(f.repo, path + t); if (hit) return { ...base, target: { repo: hit.repo, path: hit.path } }; }
      // A module imported as .js that is written in TypeScript.
      if (/\.js$/.test(path)) for (const ext of [".ts", ".tsx"]) { const hit = find(f.repo, path.replace(/\.js$/, ext)); if (hit) return { ...base, target: { repo: hit.repo, path: hit.path } }; }
      return { ...base, question: `${f.path} points at ${raw}, and ${f.repo} has no such file. Generated, moved, or outside this repo?` };
    };
    if (JS.test(f.path))
      for (const m of f.text.matchAll(JS_IMPORT)) {
        const raw = m[1];
        const base: FoundLine = { kind: "import", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0].replace(/\s+/g, " ").slice(0, 160) };
        if (raw.startsWith(".") || raw.startsWith("/")) { const l = point(raw, base, JS_TRY); if (l) out.push(l); }
        else if (/^(@\/|~\/|#)/.test(raw)) {
          aliases.add(raw.match(/^(@\/|~\/|#[^/]*)/)![1]);
        } else {
          const name = raw.startsWith("@") ? raw.split("/").slice(0, 2).join("/") : raw.split("/")[0];
          if (!name.startsWith("node:")) out.push({ ...base, kind: "package", packageName: name });
        }
      }
    if (ASP.test(f.path)) {
      for (const m of f.text.matchAll(SCRIPT_SRC)) { const l = point(m[1], { kind: "script", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0] }, [""]); if (l) out.push(l); }
      for (const m of f.text.matchAll(STYLESHEET)) { const l = point(m[1], { kind: "stylesheet", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0] }, [""]); if (l) out.push(l); }
    }
    if (CSS.test(f.path))
      for (const m of f.text.matchAll(CSS_IMPORT)) { const l = point(m[1], { kind: "stylesheet", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0] }, ["", ".css", ".scss"]); if (l) out.push(l); }
    if (SCRIPT.test(f.path))
      for (const m of f.text.matchAll(COM))
        if (!BUILT_IN.test(m[1])) out.push({ kind: "com object", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0], target: { progId: m[1] } });
    if (PROJECT.test(f.path)) {
      for (const m of f.text.matchAll(PROJECT_REF)) {
        const path = norm(posix.join(posix.dirname(f.path), m[1].replace(/\\/g, "/")));
        const hit = !path.startsWith("../") && find(f.repo, path);
        out.push({ kind: "project reference", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: m[0], ...(hit ? { target: { repo: hit.repo, path: hit.path } } : { question: `${f.path} references the project ${m[1]}, which isn't in ${f.repo}. Which repo holds it?` }) });
      }
      for (const m of f.text.matchAll(DLL_REF)) {
        const hint = HINT.exec(m[2])?.[1];
        // Framework assemblies have no HintPath: they come with .NET, not from another repo.
        if (!hint) continue;
        const assembly = m[1].split(",")[0].trim();
        out.push({ kind: "dll reference", repo: f.repo, path: f.path, line: lineOf(f.text, m.index!), text: `<Reference Include="${m[1]}"><HintPath>${hint}</HintPath>`, assembly, hintPath: hint, question: `${f.path} uses a copy of ${assembly}.dll (${hint}). Which repo builds it, and is the copy current?` });
      }
    }
    return out;
  };

  // This repo's lines, then the includes they reach in other repos, following includes of includes.
  const own = all.filter((f) => f.repo === repo);
  const lines = own.flatMap(linesIn);
  const reached = new Map<string, Set<string>>(); // included file -> files that include it, directly or not
  const includesOf = new Map<string, FoundLine[]>();
  const linesOf = (f: SourceFile) => {
    const k = key(f.repo, f.path);
    if (!includesOf.has(k)) includesOf.set(k, f.repo === repo ? lines.filter((l) => l.repo === f.repo && l.path === f.path) : linesIn(f));
    return includesOf.get(k)!;
  };
  for (const page of own) {
    const seen = new Set([key(page.repo, page.path)]);
    let frontier = [page];
    while (frontier.length) {
      const next: SourceFile[] = [];
      for (const f of frontier)
        for (const l of linesOf(f)) {
          if (!(l.kind === "include file" || l.kind === "include virtual") || !l.target || !("path" in l.target)) continue;
          const t = find(l.target.repo, l.target.path)!;
          const k = key(t.repo, t.path);
          if (!reached.has(k)) reached.set(k, new Set());
          reached.get(k)!.add(`${page.repo}/${page.path}`);
          if (!seen.has(k)) { seen.add(k); next.push(t); }
        }
      frontier = next;
    }
  }
  const libraries = [...reached].map(([k, by]) => {
    const f = byKey.get(k)!;
    return { repo: f.repo, path: f.path, includedBy: [...by].sort() };
  }).sort((a, b) => `${a.repo}/${a.path}`.localeCompare(`${b.repo}/${b.path}`));
  // A connection lives in the repo or in what it builds in: list both, so neither gets opened for its values.
  const scope = new Set([...own.map((f) => key(f.repo, f.path)), ...reached.keys()]);
  const holdsConnection = all.filter((f) => scope.has(key(f.repo, f.path)) && CONNECTION.test(f.text)).map((f) => ({ repo: f.repo, path: f.path }));
  return { repo, files: own.length, lines, libraries, holdsConnection, unmapped: [...unmapped].sort(), aliases: [...aliases].sort() };
}

/** Two folders deep: the level code nodes usually sit at, so a JS repo's thousands of imports read as a few lines. */
const area = (path: string) => {
  const parts = path.split("/");
  return parts.length <= 1 ? "(top level)" : parts.slice(0, Math.min(2, parts.length - 1)).join("/") + "/";
};

/**
 * For the CLI and the survey: what builds what in, grouped by what is built in, with one line each to quote; the
 * libraries; packages; and the questions, in the order a survey uses them. Never file content beyond those lines.
 */
export function includesText(r: IncludeReport, limit = 25): string {
  const name = (repo: string, path: string) => `${repo === r.repo ? "" : repo + "/"}${path}`;
  const count = (...ks: LineKind[]) => r.lines.filter((l) => ks.includes(l.kind)).length;
  const out = [
    `${r.repo}: ${r.files} files read; ${count("include file", "include virtual")} includes, ${count("import")} imports of its own files, ${count("package")} of packages, ${count("script", "stylesheet")} scripts and stylesheets, ${count("project reference", "dll reference")} references, ${count("com object")} COM objects`,
    "",
  ];
  const resolved = r.lines.filter((l) => l.target && "path" in l.target) as (FoundLine & { target: { repo: string; path: string } })[];
  const capped = (rows: string[]) => (limit > 0 && rows.length > limit ? [...rows.slice(0, limit), `  … ${rows.length - limit} more (--json lists them all)`] : rows);
  // Into other repos: always worth seeing whole, since that's where one app reaches into another.
  const outside = resolved.filter((l) => l.target.repo !== r.repo);
  if (outside.length) {
    const by = new Map<string, typeof outside>();
    for (const l of outside) by.set(name(l.target.repo, l.target.path), [...(by.get(name(l.target.repo, l.target.path)) ?? []), l]);
    out.push("Built in from other repos:");
    for (const [t, ls] of [...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])))
      out.push(`  ${t}  ← ${ls.length} file${ls.length === 1 ? "" : "s"}, e.g. ${ls[0].path}:${ls[0].line}  ${ls[0].text}`);
    out.push("");
  }
  // Within the repo, between areas: includes per target, imports per pair of folders.
  const inside = resolved.filter((l) => l.target.repo === r.repo && area(l.path) !== area(l.target.path));
  if (inside.length) {
    const by = new Map<string, typeof inside>();
    for (const l of inside) {
      const k = l.kind === "import" ? `${area(l.path)} → ${area(l.target.path)}` : `${l.target.path}`;
      by.set(k, [...(by.get(k) ?? []), l]);
    }
    out.push("Within the repo, across folders:");
    out.push(...capped([...by].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([k, ls]) => `  ${k}  ← ${ls.length}, e.g. ${ls[0].path}:${ls[0].line}  ${ls[0].text}`)));
    out.push("");
  }
  if (r.libraries.length) {
    out.push("Included by other files (library: true), with every file that builds each in, directly or not:");
    out.push(...capped(r.libraries.map((x) => `  ${name(x.repo, x.path)}: ${x.includedBy.length} file${x.includedBy.length === 1 ? "" : "s"} (${x.includedBy.slice(0, 6).map((p) => p.replace(r.repo + "/", "")).join(", ")}${x.includedBy.length > 6 ? ", …" : ""})`)));
    out.push("");
  }
  const pkgs = new Map<string, number>();
  for (const l of r.lines) if (l.kind === "package") pkgs.set(l.packageName!, (pkgs.get(l.packageName!) ?? 0) + 1);
  if (pkgs.size) {
    out.push(`Packages (${pkgs.size}; a package is nobody's code on the map unless your organization builds it):`);
    out.push("  " + [...pkgs].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30).map(([p, n]) => `${p} (${n})`).join(", ") + (pkgs.size > 30 ? ", …" : ""));
    out.push("");
  }
  const com = r.lines.filter((l) => l.kind === "com object");
  if (com.length) {
    out.push("COM objects (code or a third party nobody may have mapped):");
    for (const l of com) out.push(`  ${l.path}:${l.line}: ${(l.target as { progId: string }).progId}`);
    out.push("");
  }
  if (r.holdsConnection.length) {
    out.push("Looks like it holds connection details. Name it from where it's included; never open it for its values:");
    for (const x of r.holdsConnection) out.push(`  ${name(x.repo, x.path)}`);
    out.push("");
  }
  const qs = r.lines.filter((l) => l.question);
  if (qs.length || r.aliases.length) {
    out.push(`Questions (${qs.length + r.aliases.length}):`);
    out.push(...capped(qs.map((l) => `  ${l.question}`)));
    for (const a of r.aliases) out.push(`  Imports start with ${a}: which folder is that? It's set in tsconfig.json or the bundler config.`);
    out.push("");
  }
  if (r.unmapped.length) out.push(`Web addresses with no folder yet: ${r.unmapped.join(", ")}. Ask which repo each is, and record it under web_addresses in orbit.config.yaml so nobody is asked again.`);
  return out.join("\n").trimEnd();
}
