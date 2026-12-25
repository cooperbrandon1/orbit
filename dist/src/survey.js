import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { field, fieldList } from "./graph.js";
import { refOf, stepsOf, tableName } from "./steps.js";
import { matchesAny } from "./glob.js";
import { coverage } from "./coverage.js";
import { TRUST_WORDS } from "./model.js";
/** The commit and branch a folder of code is at on the day it is read, or null when it isn't in git. */
export function copyOf(codeDir, day) {
    const git = (...args) => execFileSync("git", ["-C", codeDir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    try {
        const commit = git("rev-parse", "--short=10", "HEAD");
        const branch = git("rev-parse", "--abbrev-ref", "HEAD");
        return { commit, ...(branch !== "HEAD" ? { branch } : {}), uncommitted: !!git("status", "--porcelain", "--untracked-files=no", "--", "."), verified_at: `${day}@${commit}` };
    }
    catch {
        return null;
    }
}
/** Which copy this is and what to write down about it, or what to do first when a commit can't say. */
function copyLine(c) {
    if (!c)
        return "This copy isn't in git, so nothing can say later which code was read or what has changed. Commit it as it is now (`git init`, then one commit) before you read it.";
    const at = `This copy is at ${c.commit}${c.branch ? ` (${c.branch})` : ""}`;
    return c.uncommitted
        ? `${at}, with changes nobody has committed. Commit them before you read it, or the commit won't say what was read.`
        : `${at}. On code you read here, write \`verified_at: ${c.verified_at}\`.`;
}
/** Tracked files of a code repo, relative to `codeDir`. Falls back to walking the folder when it is not in git. */
export function listCodeFiles(codeDir) {
    try {
        const out = execFileSync("git", ["-C", codeDir, "ls-files", "-z"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
        return out.split("\0").filter(Boolean).sort();
    }
    catch {
        const files = [];
        const walk = (d) => {
            for (const name of readdirSync(d).sort()) {
                if (name.startsWith(".") || name === "node_modules")
                    continue;
                const p = join(d, name);
                if (statSync(p).isDirectory())
                    walk(p);
                else
                    files.push(relative(codeDir, p).split(sep).join("/"));
            }
        };
        walk(codeDir);
        return files;
    }
}
/** Groups files two folders deep below the slice, so a slice of a big repo still breaks into parts. */
const folderOf = (file, prefix = "") => {
    const parts = file.slice(prefix.length).split("/");
    if (parts.length === 1)
        return prefix || "(top level)";
    return prefix + parts.slice(0, Math.min(2, parts.length - 1)).join("/") + "/";
};
/**
 * `under` narrows the survey to one folder of a large repo (one project of thirty) so each session reads one
 * slice. Paths on the map stay relative to the repo root, so matching still sees every file: a node is only
 * called gone when nothing in the whole repo matches it.
 */
export function survey(g, allFiles, repoName, under) {
    const prefix = under ? under.replace(/^\.\//, "").replace(/\/?$/, "/") : "";
    const inSlice = (f) => f.startsWith(prefix);
    const files = allFiles.filter(inSlice);
    const c = coverage(g);
    const claimed = new Set();
    const mapped = [];
    const gone = [];
    const noPaths = [];
    for (const n of g.ofType("implementation")) {
        const repo = field(n, "repo");
        if (repoName && repo && repo !== repoName)
            continue;
        const globs = fieldList(n, "paths");
        if (!globs.length) {
            if (!repoName || repo === repoName)
                noPaths.push(n);
            continue;
        }
        const anywhere = allFiles.filter((f) => matchesAny(f, globs));
        if (!anywhere.length) {
            // Only call it gone when the node names this repo; an unnamed node may live in another one. In a slice,
            // only report what points into the slice.
            if ((!repoName || repo === repoName) && (!prefix || globs.some((x) => x.startsWith(prefix))))
                gone.push({ node: n, paths: globs });
            continue;
        }
        const hit = anywhere.filter(inSlice);
        if (!hit.length)
            continue;
        hit.forEach((f) => claimed.add(f));
        mapped.push({ node: n, files: hit.length, traces: g.reachesType(n.id, "persona") });
    }
    const byFolder = new Map();
    for (const f of files) {
        if (claimed.has(f))
            continue;
        const d = folderOf(f, prefix);
        byFolder.set(d, [...(byFolder.get(d) ?? []), f]);
    }
    const unmapped = [...byFolder.entries()]
        .map(([dir, fs]) => ({ dir, files: fs.length, sample: fs.slice(0, 3).map((f) => (f.startsWith(dir) ? f.slice(dir.length) : f)) }))
        .sort((a, b) => b.files - a.files || a.dir.localeCompare(b.dir));
    const byTitle = (a, b) => a.title.localeCompare(b.title);
    return {
        repo: repoName,
        ...(prefix ? { under: prefix } : {}),
        files: files.length,
        wanting: {
            useCases: c.orphanedUseCases.map((id) => g.byId.get(id)).sort(byTitle),
            rules: c.unenforcedRules.map((id) => g.byId.get(id)).sort(byTitle),
        },
        unread: g
            .ofType("use_case")
            .filter((u) => u.status !== "contradicted" && !c.orphanedUseCases.includes(u.id) && !stepsOf(u).some((s) => s.read) && !u.reading?.nothing_in.length)
            .filter((u) => !repoName || g.edgesOf(u.id).some((e) => e.type === "realizes" && e.to === u.id && field(g.byId.get(e.from), "repo") === repoName))
            .sort(byTitle),
        gone: gone.sort((a, b) => byTitle(a.node, b.node)),
        mapped: mapped.sort((a, b) => byTitle(a.node, b.node)),
        noPaths: noPaths.sort(byTitle),
        unmapped,
        unmappedFiles: files.length - claimed.size,
    };
}
/** `code:<repo>/<path>#<symbol>` sources, the `at` of links and calls, steps' code and the code on each side of a decision, for one repo, as [node, written form, path, symbol]. */
function sourceRefs(g, repoName) {
    const out = [];
    const split = (x) => {
        const i = x.indexOf("#");
        return i < 0 ? [x, undefined] : [x.slice(0, i), x.slice(i + 1) || undefined];
    };
    for (const n of g.ofType("implementation")) {
        for (const src of n.review.sources ?? []) {
            if (!src.startsWith(`code:${repoName}/`))
                continue;
            const [path, symbol] = split(src.slice(`code:${repoName}/`.length));
            out.push([n, src, path, symbol]);
        }
        if (field(n, "repo") !== repoName)
            continue;
        for (const l of n.links)
            for (const a of l.at ?? []) {
                const [path, symbol] = split(a);
                out.push([n, `${l.type} ${l.to} at ${a}`, path, symbol]);
            }
        const calls = Array.isArray(n.fields.calls) ? n.fields.calls : [];
        for (const c of calls) {
            const at = c && typeof c === "object" ? c.at : undefined;
            if (typeof at !== "string" || !at)
                continue;
            const [path, symbol] = split(at);
            out.push([n, `calls at ${at}`, path, symbol]);
        }
    }
    // A step's code is a source like any other: when the page moves, the step has to say where it went.
    for (const n of g.ofType("use_case"))
        for (const s of stepsOf(n))
            for (const c of s.code) {
                if (!c.startsWith(`code:${repoName}/`))
                    continue;
                const [path, symbol] = split(c.slice(`code:${repoName}/`.length));
                out.push([n, `step ${s.id}: ${c}`, path, symbol]);
            }
    for (const gap of g.repo.gaps)
        for (const c of [...gap.options.flatMap((o) => o.code), ...(gap.answer?.code ?? [])]) {
            if (!c.startsWith(`code:${repoName}/`))
                continue;
            const [path, symbol] = split(c.slice(`code:${repoName}/`.length));
            out.push([{ id: gap.id, title: gap.question }, c, path, symbol]);
        }
    return out;
}
/** The files the sources of one repo name, so the shell reads only those to check their symbols and tables. */
export function sourceFiles(g, repoName, files) {
    const have = new Set(files);
    return [...new Set(sourceRefs(g, repoName).map(([, , path]) => path).filter((p) => have.has(p)))];
}
const wordIn = (body, w, loose) => new RegExp(`(^|[^A-Za-z0-9_])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9_])`, loose ? "i" : "").test(body);
/**
 * Tables a step says it reads or changes that none of its files name, or that the database doesn't have. A step whose
 * files are in several repos is only held against the ones that are here when they settle it.
 */
export function brokenTables(g, repoName, text, schemas = new Map()) {
    const out = [];
    for (const n of g.ofType("use_case"))
        for (const s of stepsOf(n).filter((x) => x.read)) {
            const places = s.code.map(refOf).filter((r) => !!r), here = places.filter((r) => r.repo === repoName);
            if (!here.length)
                continue;
            const bodies = here.map((r) => text(r.path)).filter((b) => b !== undefined);
            for (const t of new Set([...s.reads, ...s.changes])) {
                const schema = schemas.get(t.db), table = t.name.split(".").pop();
                const source = `step ${s.id}: ${tableName(t)}`;
                if (out.some((b) => b.node === n && b.source === source))
                    continue;
                if (schema && !schema.has(table.toLowerCase()))
                    out.push({ node: n, source, problem: "not in the database" });
                else if (here.length === places.length && bodies.length && !bodies.some((b) => wordIn(b, table, true)))
                    out.push({ node: n, source, problem: "no table" });
            }
        }
    return out;
}
/**
 * Sources that point at nothing: a path that is neither a file nor a folder of this repo, or a symbol the named file
 * doesn't contain. A source is the provable part of a code fact, so it must hold against the code. Pure: `text` gives
 * the content of a file the shell has read. Classic ASP and VB are matched without regard to case, as they run.
 */
export function brokenSources(g, repoName, files, text) {
    const have = new Set(files);
    const isFolder = (p) => files.some((f) => f.startsWith(p.replace(/\/?$/, "/")));
    const out = [];
    for (const [node, source, path, symbol] of sourceRefs(g, repoName)) {
        if (!have.has(path)) {
            if (!isFolder(path))
                out.push({ node, source, problem: "no file" });
            continue;
        }
        if (!symbol)
            continue;
        const body = text(path) ?? "";
        const loose = /\.(asp|aspx|asa|inc|vb|vbs|cls|bas|frm)$/i.test(path);
        if (!symbol.split(".").every((w) => wordIn(body, w, loose)))
            out.push({ node, source, problem: "no symbol" });
    }
    return out.sort((a, b) => a.node.title.localeCompare(b.node.title) || a.source.localeCompare(b.source));
}
export function surveyText(g, s) {
    const t = (n) => `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`;
    const out = [`${s.repo ?? "Code"}${s.under ? ` ${s.under}` : ""} against ${g.repo.config.name}: ${s.files} file${s.files === 1 ? "" : "s"}`, ...(s.copy === undefined ? [] : [copyLine(s.copy)]), ""];
    if (!g.nodes.some((n) => ["objective", "persona", "use_case", "rule"].includes(n.type))) {
        out.push("Nothing is on the map yet about what people do here. Read it out of the code: who can sign in, what each of them can do, and how. What it should do, and why, still has to come from people.", "");
    }
    if (s.wanting.useCases.length || s.wanting.rules.length) {
        out.push("Start here. The map says these exist and no code is tied to them; look for them in this repo:");
        for (const n of s.wanting.useCases)
            out.push(`  ${n.id}  ${n.title}: nobody has found its code`);
        for (const n of s.wanting.rules)
            out.push(`  ${n.id}  ${t(n)}: nothing in the code follows it`);
        out.push("");
    }
    if (s.unread.length) {
        out.push(`Code found, not read yet (${s.unread.length}). Read how each is done:`);
        for (const n of s.unread)
            out.push(`  ${n.id}  ${n.title}`);
        out.push("");
    }
    if (s.broken?.length) {
        const why = { "no file": "no such file", "no symbol": "the file doesn't contain that symbol", "no table": "none of that step's files names the table", "not in the database": "the database has no such table" };
        out.push(`What the map says about this code and the code doesn't bear out (${s.broken.length}). The code moved, or it was read wrong:`);
        for (const b of s.broken)
            out.push(`  ${b.node.id}  ${b.source}: ${why[b.problem]}`);
        out.push("");
    }
    if (s.notThere?.length) {
        out.push(`This code writes to things the database doesn't have (${s.notThere.length}). It fails when it runs, so what it says it does is not what happens:`);
        for (const x of s.notThere)
            out.push(`  ${x.table}${x.column ? `.${x.column}` : ""}: ${x.at.slice(0, 6).join(", ")}${x.at.length > 6 ? `, and ${x.at.length - 6} more` : ""}`);
        out.push("");
    }
    if (s.procs?.length) {
        out.push(`Stored procedures this code runs that no step lists (${s.procs.length}). \`orbit procs --from <name>\` says what each one sets off:`);
        for (const x of s.procs)
            out.push(`  ${x.name}: ${x.at.slice(0, 6).join(", ")}${x.at.length > 6 ? `, and ${x.at.length - 6} more` : ""}`);
        out.push("");
    }
    if (s.unsaid?.length) {
        out.push(`What the database also does when a step runs (${s.unsaid.length}). Add it to the step, unless that step never sets it off:`);
        for (const x of s.unsaid)
            out.push(`  ${x.useCase}  step ${x.step}: ${x.because} also changes ${x.changes.join(", ")}`);
        out.push("");
    }
    if (s.gone.length) {
        out.push(`On the map, not in the code (${s.gone.length}). Moved, renamed or deleted:`);
        for (const x of s.gone)
            out.push(`  ${x.node.id}  ${x.node.title}: ${x.paths.join(", ")} matches no file`);
        out.push("");
    }
    if (s.mapped.length) {
        out.push(`On the map (${s.mapped.length}):`);
        for (const x of s.mapped)
            out.push(`  ${x.node.title}: ${x.files} file${x.files === 1 ? "" : "s"}${x.traces ? "" : ", and nobody's work leads to it"}`);
        out.push("");
    }
    if (s.noPaths.length) {
        out.push(`On the map with no \`paths\`, so not matched (${s.noPaths.length}): ${s.noPaths.map((n) => n.title).join(", ")}`, "");
    }
    if (s.unmappedFiles) {
        out.push(`Not on the map: ${s.unmappedFiles} file${s.unmappedFiles === 1 ? "" : "s"} in ${s.unmapped.length} folder${s.unmapped.length === 1 ? "" : "s"}`);
        for (const u of s.unmapped)
            out.push(`  ${u.dir.padEnd(32)} ${String(u.files).padStart(5)}  e.g. ${u.sample.join(", ")}`);
        out.push("", "Find out who can reach it before anything else. What nobody can reach any more is worth knowing too: a new version can leave it out.");
    }
    else
        out.push("Every file is claimed by a code node.");
    return out.join("\n").trimEnd();
}
