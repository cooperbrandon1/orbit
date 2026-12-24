import { execFileSync } from "node:child_process";
import { field, fieldList } from "./graph.js";
import { matchesAny } from "./glob.js";
import { TRUST_WORDS } from "./model.js";
import { checkedAt } from "./sources.js";
import { refOf, stepLabel, stepsOf, stepsTouched, touchedLine } from "./steps.js";
/** Why a folder's history can't be read, or undefined when it can. */
export function noHistory(codeDir) {
    try {
        execFileSync("git", ["-C", codeDir, "rev-parse", "HEAD"], { stdio: "ignore" });
        return undefined;
    }
    catch {
        return `${codeDir} has no git history, so there is nothing to compare the map with. If the code isn't in git yet, commit it as it is now (\`git init\`, then one commit); changes show from there.`;
    }
}
/** `--relative` keeps paths relative to the folder given, as `survey` lists them, when it is a folder inside a bigger repo. */
const log = (codeDir, range) => execFileSync("git", ["-C", codeDir, "log", range, "--relative", "--name-only", "--format=%x01%cs"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
    .split("\x01")
    .filter((b) => b.trim())
    .map((b) => {
    const [date, ...files] = b.split("\n").map((s) => s.trim()).filter(Boolean);
    return { date, files };
});
/** Commits since a day, newest first, with the files each touched. */
export const commitsSince = (codeDir, since) => log(codeDir, `--since=${since}T00:00:00`);
/** What is different here from the code at a commit, or undefined when this repo doesn't have that commit. */
export function changedSince(codeDir, commit) {
    const git = (...args) => execFileSync("git", ["-C", codeDir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
    const works = (...args) => {
        try {
            git(...args);
            return true;
        }
        catch {
            return false;
        }
    };
    if (!works("cat-file", "-e", `${commit}^{commit}`))
        return undefined;
    const files = git("diff", "--relative", "--name-only", "--no-renames", "-z", commit, "HEAD").split("\0").filter(Boolean);
    if (works("merge-base", "--is-ancestor", commit, "HEAD"))
        return { files, commits: files.length ? log(codeDir, `${commit}..HEAD`) : [] };
    const refs = git("for-each-ref", `--contains=${commit}`, "--format=%(refname:lstrip=2)", "refs/heads", "refs/remotes").split("\n").map((r) => r.trim());
    return { files, commits: [], elsewhere: [...new Set(refs.filter((r) => r && !r.endsWith("/HEAD")).map((r) => r.replace(/^origin\//, "")))] };
}
/** The same day or commit is asked about for many use cases, and each answer is a run of git. */
function once(fn) {
    const had = new Map();
    return (key) => {
        if (!had.has(key))
            had.set(key, fn(key));
        return had.get(key);
    };
}
export function drift(g, commitsIn, repoName, sinceIn = () => undefined) {
    const commitsFor = once(commitsIn), sinceCommit = once(sinceIn);
    const dated = [];
    const undated = [];
    for (const n of g.ofType("implementation")) {
        const repo = field(n, "repo");
        if (repoName && repo && repo !== repoName)
            continue;
        const globs = fieldList(n, "paths");
        if (!globs.length)
            continue;
        const at = checkedAt(n);
        if (at)
            dated.push({ node: n, since: at.day, at: at.commit, globs });
        else
            undated.push(n);
    }
    const changed = [];
    const unknown = [];
    const row = (d, files, hits, elsewhere) => {
        const rests = g
            .edgesOf(d.node.id)
            .filter((e) => e.from === d.node.id && e.status !== "contradicted")
            .map((e) => g.byId.get(e.to))
            .filter((n) => n.type !== "implementation" && n.type !== "integration");
        changed.push({ node: d.node, since: d.since, ...(d.at ? { at: d.at } : {}), ...(elsewhere ? { elsewhere } : {}), commits: hits.length, last: hits[0]?.date, files, rests, steps: stepsTouched(g, files, field(d.node, "repo") ?? repoName) });
    };
    const byDay = dated.filter((d) => !d.at);
    const commits = byDay.length ? commitsFor(byDay.map((d) => d.since).sort()[0]) : [];
    for (const d of byDay) {
        // Strictly after the day it was checked: a commit on that day is taken as the one that was checked.
        const hits = commits.filter((c) => c.date > d.since && c.files.some((f) => matchesAny(f, d.globs)));
        if (hits.length)
            row(d, [...new Set(hits.flatMap((c) => c.files.filter((f) => matchesAny(f, d.globs))))].sort(), hits);
    }
    for (const d of dated) {
        if (!d.at)
            continue;
        const since = sinceCommit(d.at);
        if (!since)
            unknown.push({ node: d.node, at: d.at });
        else {
            const files = since.files.filter((f) => matchesAny(f, d.globs)).sort();
            if (files.length)
                row(d, files, since.commits.filter((c) => c.files.some((f) => files.includes(f))), since.elsewhere);
        }
    }
    const again = [];
    let readings = 0;
    for (const u of g.ofType("use_case")) {
        const r = u.reading;
        if (!r)
            continue;
        const places = stepsOf(u).filter((s) => s.read).flatMap((s) => s.code).map(refOf).filter((p) => !!p && (!repoName || p.repo === repoName));
        const files = [...new Set(places.map((p) => p.path))];
        if (!files.length)
            continue;
        const repos = [...new Set(places.map((p) => p.repo))], at = r.commits[repos[0]];
        const since = at ? sinceCommit(at) : undefined;
        if (at && !since) {
            unknown.push({ node: u, at });
            continue;
        }
        readings++;
        const moved = since ? since.files : r.on ? commitsFor(r.on).filter((c) => c.date > r.on).flatMap((c) => c.files) : [];
        const hit = files.filter((f) => moved.includes(f)).sort();
        if (hit.length)
            again.push({ useCase: u, on: r.on, ...(at ? { at } : {}), files: hit, steps: stepsTouched(g, hit, repoName).filter((s) => s.useCase === u) });
    }
    const first = (n) => (n.status === "confirmed" ? 0 : 1);
    changed.sort((a, b) => first(a.node) - first(b.node) || b.commits - a.commits || a.node.title.localeCompare(b.node.title));
    return { again: again.sort((a, b) => b.files.length - a.files.length || a.useCase.title.localeCompare(b.useCase.title)), readings, changed, undated: undated.sort((a, b) => first(a) - first(b) || a.title.localeCompare(b.title)), unknown, checked: dated.length - unknown.length };
}
export function driftText(g, d) {
    const t = (n) => (g.trust(n.id) === "read" ? n.title : `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`);
    const some = (names) => `${names.slice(0, 10).join(", ")}${names.length > 10 ? `, and ${names.length - 10} more` : ""}`;
    const row = (r, how) => [
        `${t(r.node)}  ${r.node.id}`,
        `  ${how}`,
        `  ${r.files.slice(0, 5).join(", ")}${r.files.length > 5 ? `, and ${r.files.length - 5} more` : ""}`,
        ...(r.rests.length ? [`  Re-check what rests on it: ${r.rests.map(t).join("; ")}`] : []),
        ...(r.steps.length ? [`  Steps in those files: ${r.steps.map(touchedLine).join("; ")}`] : []),
    ].join("\n");
    const elsewhere = d.changed.filter((r) => r.elsewhere);
    const since = d.changed.filter((r) => !r.elsewhere);
    const out = [];
    if (d.again.length) {
        out.push(`Read these again: the code isn't what it was when they were read (${d.again.length} of ${d.readings}):`);
        for (const r of d.again)
            out.push([`${r.useCase.title}  ${r.useCase.id}`, `  read ${r.on}${r.at ? ` at ${r.at}` : ""}; changed since: ${some(r.files)}`, ...r.steps.map((s) => `  ${s.app ? `${s.app.title}: ` : ""}${stepLabel(s.step)}`)].join("\n"));
    }
    else if (d.readings)
        out.push(`No use case has to be read again: none of the code behind them has changed (${d.readings} compared).`);
    if (!d.checked) {
        if (d.readings && !d.unknown.length)
            return out.join("\n\n");
        out.push(d.unknown.length
            ? "Nothing was compared."
            : d.undated.length
                ? "Nothing was compared: no code on the map says when it was last checked against the code (`review.verified_at`), so there is no day to look from. A survey writes that day on the code it reads."
                : "Nothing was compared: no code on the map with `paths` is in this repo.");
    }
    else if (!d.changed.length)
        out.push(`No code has changed since it was last checked (${d.checked} compared).`);
    if (since.length) {
        out.push(`Code changed since the map was last checked against it (${since.length} of ${d.checked}):`);
        for (const r of since)
            out.push(row(r, `checked ${r.since}${r.at ? ` at ${r.at}` : ""}${r.commits ? `; ${r.commits} commit${r.commits === 1 ? "" : "s"} since, latest ${r.last}` : ""}`));
    }
    if (elsewhere.length) {
        out.push(`Read from another copy of the code, and different in this one (${elsewhere.length} of ${d.checked}). What the map says about it may not hold here:`);
        for (const r of elsewhere)
            out.push(row(r, `read ${r.since} at ${r.at}${r.elsewhere.length ? `, which is on ${r.elsewhere.slice(0, 3).join(", ")}` : ""} and not in this copy`));
    }
    if (d.unknown.length) {
        out.push(`Not compared, read at a commit this repo doesn't have (${d.unknown.length}): ${some(d.unknown.map((u) => `${t(u.node)} at ${u.at}`))}\nFetch the whole history if this is a shallow clone, or the branch it was read from. If that branch was squashed when it was merged, write the merged commit instead. When the map covers several repos, \`--repo\` keeps it to this one.`);
    }
    if (d.undated.length)
        out.push(`Not compared, with no \`review.verified_at\` (${d.undated.length}): ${some(d.undated.map(t))}`);
    return out.join("\n\n");
}
