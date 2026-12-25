import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { gitSource } from "./diff.js";
import { Graph } from "./graph.js";
import { diskSource, load, loadFrom } from "./load.js";
import { isMap, reportFile } from "./mcp.js";
import { validate } from "./validate.js";
const short = (s) => createHash("sha256").update(s).digest("hex").slice(0, 8);
const FRESH_MS = 5 * 60_000, REFRESH_MS = 15_000, FIRST_MS = 120_000;
const MAP = "refs/orbit/map";
/** `nodes/` alone could be anybody's folder, so where an agent happens to be counts only with Orbit's own file in it. */
const isOrbits = (dir) => existsSync(join(dir, "orbit.config.yaml")) || existsSync(join(dir, "orbit.config.yml"));
const isKnowledge = (dir) => isOrbits(dir) || existsSync(join(dir, "nodes"));
/** An address without the sign-in some people put in it. */
const clean = (s) => s.replace(/(\w+:\/\/)[^/@\s]+@/g, "$1");
export const NO_MAP = "No map is set on this machine. Ask the person for their knowledge repo's git address, then call `use_map` with it.";
/** Runs git with no way to stop and ask, since nobody is looking at a terminal. `ask` allows a sign-in window. */
function git(args, { timeout = REFRESH_MS, ask = false, input, env = {} } = {}) {
    return new Promise((done, fail) => {
        const run = execFile("git", args, 
        // Only ways of getting a repo that can't run a command on this machine.
        { timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "https:http:ssh:file", ...(ask ? {} : { GCM_INTERACTIVE: "never" }), LC_ALL: "C", ...env } }, (e, out, err) => {
            if (!e)
                return done({ out: String(out).trim(), err: String(err) });
            const said = String(err).split("\n").map((l) => l.replace(/^(fatal|error|remote): */i, "").trim()).filter(Boolean);
            fail(new Error(e.killed ? `it took longer than ${Math.round(timeout / 1000)} seconds` : e.code === "ENOENT" ? "git isn't installed here" : clean(said[0] ?? e.message)));
        });
        run.stdin?.on("error", () => { });
        run.stdin?.end(input ?? "");
    });
}
export class MapCopy {
    around;
    fetched = 0;
    trouble = "";
    busy;
    last;
    constructor(around) {
        this.around = around;
    }
    get settings() {
        return join(this.around.home, "settings.json");
    }
    at(where) {
        if (existsSync(where) && isKnowledge(where))
            return { dir: resolve(where) };
        const [address, folder = ""] = where.split("#");
        const name = basename(address.replace(/[\\/]+$/, "").replace(/\.git$/, "")).replace(/[^\w.-]/g, "-");
        return { address, folder: folder.replace(/^\/+|\/+$/g, ""), copy: join(this.around.home, "maps", `${name}-${short(address)}.git`) };
    }
    /** The map to use: what was asked for, else the knowledge repo somebody is working in, else the one saved for this machine. */
    source() {
        if (this.around.fixed)
            return this.at(this.around.fixed);
        if (isOrbits(this.around.cwd))
            return { dir: this.around.cwd };
        try {
            const { knowledge } = JSON.parse(readFileSync(this.settings, "utf8"));
            return typeof knowledge === "string" && knowledge ? this.at(knowledge) : null;
        }
        catch {
            return null;
        }
    }
    async fetch(s, first) {
        mkdirSync(join(this.around.home, "maps"), { recursive: true });
        if (!existsSync(join(s.copy, "HEAD"))) {
            // Two tools can start at the same moment on a machine that has never had a copy. Each makes an empty one under a name
            // of its own, and the first one put in place is the one they all use. Git's sample hooks are left out: nothing runs them.
            const own = `${s.copy}.${process.pid}`;
            await git(["init", "-q", "--bare", "--template=", own]);
            try {
                renameSync(own, s.copy);
            }
            catch (e) {
                rmSync(own, { recursive: true, force: true });
                if (!existsSync(join(s.copy, "HEAD")))
                    throw e;
            }
        }
        await git(["--git-dir", s.copy, "fetch", "-q", "--no-tags", "--", s.address, `+HEAD:${MAP}`], { timeout: first ? FIRST_MS : REFRESH_MS, ask: first });
        this.fetched = this.around.now();
        this.trouble = "";
    }
    /** The commit the copy is at, and its day, or nothing when there is no copy yet. */
    async tip(s) {
        if (!existsSync(join(s.copy, "HEAD")))
            return null;
        return git(["--git-dir", s.copy, "log", "-1", "--format=%H %cs", MAP]).then(({ out }) => ({ commit: out.split(" ")[0], day: out.split(" ")[1] }), () => null);
    }
    /** Gets what changed, when it has been a while. One at a time; a failure is kept to say so, and the copy still answers. */
    refresh() {
        const s = this.source();
        if (!s || "dir" in s || this.around.now() - this.fetched < FRESH_MS)
            return Promise.resolve();
        return (this.busy ??= (async () => {
            const had = await this.tip(s);
            try {
                await this.fetch(s, !had);
            }
            catch (e) {
                this.trouble = e.message;
                // Not again on every call: a laptop off the network would wait each time.
                if (had)
                    this.fetched = this.around.now() - FRESH_MS + 60_000;
            }
        })().finally(() => { this.busy = undefined; }));
    }
    files(s) {
        return gitSource(s.copy, MAP, s.folder ? `${s.folder}/` : "");
    }
    graphOf(s, commit) {
        const key = `${s.copy}#${s.folder}@${commit}`;
        if (this.last?.key !== key)
            this.last = { key, graph: new Graph(this.repoOf(s, commit)) };
        return this.last.graph;
    }
    /**
     * The map at one commit. Reading a big one out of its files takes most of a second, and a hook starts from nothing for
     * every file an agent changes, so what was read is kept in the copy until the map or Orbit changes.
     */
    repoOf(s, commit) {
        const kept = join(s.copy, `orbit-${short(s.folder)}.json`), as = `${this.around.version} ${commit}`;
        try {
            const had = JSON.parse(readFileSync(kept, "utf8"));
            if (had.as === as)
                return had.repo;
        }
        catch {
            // Not there yet, or half of one: it is read again and replaced.
        }
        const repo = loadFrom(this.files(s), clean(s.address)), own = `${kept}.${process.pid}`;
        try {
            writeFileSync(own, JSON.stringify({ as, repo }));
            renameSync(own, kept);
        }
        catch {
            rmSync(own, { force: true });
        }
        return repo;
    }
    /** The map as it is now, or an error saying what to do about there being none. */
    async current() {
        const s = this.source();
        if (!s)
            throw new Error(NO_MAP);
        if ("dir" in s) {
            const graph = new Graph(load(s.dir));
            return { graph, as: `Map: ${graph.repo.config.name}, from the files in ${s.dir}.` };
        }
        await this.refresh();
        const tip = await this.tip(s);
        if (!tip)
            throw new Error(`Couldn't get the map from ${clean(s.address)}: ${this.trouble || "nothing came back"}. The person can check that \`git ls-remote ${clean(s.address)}\` works on this machine, or give another address for \`use_map\`.`);
        const graph = this.graphOf(s, tip.commit);
        return { graph, as: `Map: ${graph.repo.config.name}, last changed ${tip.day} (${tip.commit.slice(0, 7)}).${this.trouble ? ` Couldn't check for anything newer: ${this.trouble}.` : ""}` };
    }
    /** The commit of the copy that is here. A folder somebody works in has none, since its files change without one. */
    async commit() {
        const s = this.source();
        return !s || "dir" in s ? undefined : (await this.tip(s))?.commit;
    }
    /** What is here already, without waiting for a network. */
    async here() {
        const s = this.source();
        if (!s)
            return null;
        if ("dir" in s)
            return new Graph(load(s.dir));
        const tip = await this.tip(s);
        return tip && this.graphOf(s, tip.commit);
    }
    /** Whether the agent is in the knowledge repo itself. */
    get itself() {
        return !this.around.fixed && isOrbits(this.around.cwd);
    }
    /** Whether this machine has a map to use, fetched or not. */
    get set() {
        return this.source() !== null;
    }
    /** Sets the map for every tool and every code repo on this machine, once it has been seen to work. */
    async use(where) {
        const address = where.trim();
        if (/^\w+:\/\/[^/@\s]*:[^/@\s]+@/.test(address))
            throw new Error("That address has a password in it. Give it without one: git signs in on its own.");
        const s = this.at(address);
        if (!("dir" in s) && !/^(https?:\/\/|ssh:\/\/|file:\/\/|[\w.-]+@[\w.-]+:)\S+$/.test(address) && !existsSync(s.address))
            throw new Error(`${address} isn't a git address or a folder with a map in it. It looks like https://github.com/<owner>/<repo>.`);
        let graph;
        if ("dir" in s)
            graph = new Graph(load(s.dir));
        else {
            await this.fetch(s, true).catch((e) => { throw new Error(`Couldn't get ${clean(address)}: ${e.message}. Check that \`git ls-remote ${clean(s.address)}\` works on this machine.`); });
            graph = this.graphOf(s, (await this.tip(s)).commit);
        }
        if (!isMap(graph.repo))
            throw new Error(`There is no Orbit map at ${clean(address)}: it has nothing in nodes/ or gaps/.${"dir" in s || s.folder ? "" : " If the map is in a folder of that repo, add it after a #, like …/repo#knowledge."}`);
        mkdirSync(this.around.home, { recursive: true });
        writeFileSync(this.settings, JSON.stringify({ knowledge: "dir" in s ? s.dir : address }, null, 2) + "\n");
        return `Using ${graph.repo.config.name} (${graph.nodes.length} things on it) for every code repo on this machine. It stays current by itself.`;
    }
    /** Puts a report on a branch of the knowledge repo, or in the folder when somebody works in one. */
    async report(args) {
        const s = this.source();
        if (!s)
            throw new Error(NO_MAP);
        this.fetched = 0;
        const { graph } = await this.current();
        const by = String(args.by ?? "").trim() || (await git(["config", "user.name"]).then((r) => r.out, () => ""));
        if (!by)
            throw new Error("Say who this is from, in `by`: their git host username.");
        const files = "dir" in s ? diskSource(s.dir) : this.files(s);
        // Held to the same checks as any other file, on the map as it would be with this in it.
        const made = reportFile(graph, args, by, (file) => validate(loadFrom(withFile(files, file), graph.repo.root)).filter((p) => p.file === file.path));
        if ("problem" in made)
            throw new Error(made.problem);
        const ask = made.ask ? ` ${made.ask} is who it asks.` : "";
        if ("dir" in s) {
            mkdirSync(join(s.dir, "gaps"), { recursive: true });
            writeFileSync(join(s.dir, made.path), made.text);
            return `Wrote ${made.path} in ${s.dir}. It isn't committed.${ask}`;
        }
        const index = join(this.around.home, `index-${process.pid}-${this.around.now()}`), at = (a, input) => git(["--git-dir", s.copy, ...a], { input, env: { GIT_INDEX_FILE: index } }).then((r) => r.out);
        try {
            const blob = await at(["hash-object", "-w", "--stdin"], made.text);
            await at(["read-tree", MAP]);
            await at(["update-index", "--add", "--cacheinfo", `100644,${blob},${s.folder ? `${s.folder}/` : ""}${made.path}`]);
            const commit = await at(["commit-tree", await at(["write-tree"]), "-p", MAP, "-m", `Report: ${String(args.question).trim()}`]);
            const push = (branch) => git(["--git-dir", s.copy, "push", "--", s.address, `${commit}:refs/heads/${branch}`], { timeout: 60_000, ask: true }).then((r) => ({ branch, err: r.err }));
            // Somebody may have sent one by this name that nobody has merged yet.
            const { branch, err } = await push(`report/${made.slug}`).catch(() => push(`report/${made.slug}-${commit.slice(0, 5)}`));
            const link = clean(err).match(/https?:\/\/\S+/)?.[0];
            return `Sent, on the branch ${branch} of ${graph.repo.config.name}.${ask}${link ? ` Open a pull request for it: ${link}` : " Somebody still has to open a pull request for it."}`;
        }
        catch (e) {
            throw new Error(`Couldn't send it, and nothing on the map changed: ${e.message}.`);
        }
        finally {
            rmSync(index, { force: true });
        }
    }
}
const withFile = (src, file) => ({
    list: (dir) => (file.path.startsWith(`${dir}/`) ? [...src.list(dir), file.path] : src.list(dir)),
    read: (p) => (p === file.path ? file.text : src.read(p)),
    exists: (p) => p === file.path || src.exists(p),
});
