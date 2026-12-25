import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { text as whole } from "node:stream/consumers";
import { afterLookup, beforeEdit, callOf, filesIn, held, NOTHING } from "./hook.js";
import { MapCopy } from "./map-copy.js";
import { hereOn } from "./mcp.js";
import { checkout } from "./serve.js";
// `orbit hook`: the shell around src/hook.ts. A coding tool starts it for one edit, gives it a message and waits, so it uses
// the copy of the map that is here and never the network. Whatever goes wrong, the edit goes through: a map that can't be
// read is no reason to stop somebody's work.
const WEEK_MS = 7 * 24 * 60 * 60_000;
/** What each session has been told, a small file each. The ones nobody has touched in a week go when a new one is made. */
class Sessions {
    dir;
    now;
    constructor(dir, now) {
        this.dir = dir;
        this.now = now;
    }
    at = (who) => join(this.dir, `${createHash("sha256").update(who).digest("hex").slice(0, 16)}.json`);
    read(who) {
        try {
            const t = JSON.parse(readFileSync(this.at(who), "utf8"));
            return Array.isArray(t.ids) && Array.isArray(t.files) ? t : NOTHING;
        }
        catch {
            return NOTHING;
        }
    }
    write(who, told) {
        const file = this.at(who), own = `${file}.${process.pid}`;
        if (!existsSync(file)) {
            mkdirSync(this.dir, { recursive: true });
            for (const old of readdirSync(this.dir).map((f) => join(this.dir, f)))
                if (this.now - (statSync(old, { throwIfNoEntry: false })?.mtimeMs ?? this.now) > WEEK_MS)
                    rmSync(old, { force: true });
        }
        writeFileSync(own, JSON.stringify(told));
        renameSync(own, file);
    }
    forget(who) {
        rmSync(this.at(who), { force: true });
    }
}
/** Where a file is in its checkout. A new file can be in folders that aren't there yet. */
function spot(file) {
    let dir = dirname(file);
    while (!existsSync(dir) && dirname(dir) !== dir)
        dir = dirname(dir);
    const { under, names } = checkout(dir);
    return { file, path: under + relative(dir, file).replace(/\\/g, "/"), names };
}
export async function runHook(version) {
    const call = callOf(JSON.parse(await whole(process.stdin)));
    if (!call)
        return;
    const home = process.env.ORBIT_HOME || join(homedir(), ".orbit"), cwd = call.cwd || process.cwd();
    const sessions = new Sessions(join(home, "told"), Date.now());
    // What was said is gone from the agent's memory once its session has been cut down, so it gets said again.
    if (call.event === "SessionStart")
        return sessions.forget(call.who);
    const copy = new MapCopy({ home, cwd, fixed: process.env.ORBIT_KNOWLEDGE || undefined, now: Date.now, version });
    if (!copy.set || copy.itself)
        return;
    const files = filesIn(call.input).map((f) => resolve(cwd, f)), editing = call.event === "PreToolUse";
    if (editing && !files.length)
        return;
    const had = sessions.read(call.who), at = await copy.commit();
    // The map can change while somebody works, and what it says about a file with it.
    const told = { ids: had.ids, files: at && had.at === at ? had.files : [], ...(at ? { at } : {}) };
    if (editing && files.every((f) => told.files.includes(f)))
        return;
    const g = await copy.here();
    if (!g)
        return;
    if (!editing)
        return sessions.write(call.who, afterLookup(g, call, hereOn(g, [checkout(cwd)]), told));
    const { say, told: now } = beforeEdit(g, files.map(spot), told);
    // Written down first. If it can't be, the same edit would be held for ever.
    sessions.write(call.who, now);
    if (say)
        process.stdout.write(held(say));
}
