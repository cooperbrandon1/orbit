import { execFileSync } from "node:child_process";
import { Graph, field, fieldList } from "./graph.js";
import { matchesAny } from "./glob.js";
import { TRUST_WORDS, type KNode } from "./model.js";
import { checkedAt } from "./sources.js";
import { refOf, stepLabel, stepsOf, stepsTouched, touchedLine, type StepTouched } from "./steps.js";

/**
 * Code that isn't what it was when the knowledge about it was last checked. Derived from the code repo's git
 * history every time it is asked for; nothing is written to the knowledge repo.
 *
 * `review.verified_at` holds the day, and the commit when a survey wrote it. A day can only be compared with the
 * commits made after it. A commit is compared exactly, and it tells one copy of the code from another: code read on
 * a staging branch isn't in a checkout of production.
 */
export interface DriftRow {
  node: KNode;
  since: string;
  /** The commit it was read at, when that was recorded. */
  at?: string;
  /** Read from a copy this one doesn't contain: the branches that do. */
  elsewhere?: string[];
  commits: number;
  last?: string;
  files: string[];
  /** What rests on this code: the use cases it realizes and the rules and concepts it claims to enforce or implement. */
  rests: KNode[];
  /** Steps of a use case that run in the files that changed. */
  steps: StepTouched[];
}

/** A use case whose code isn't what it was when it was read. */
export interface ReadAgain {
  useCase: KNode;
  /** The day it was read, and the commit when that was recorded. */
  on: string;
  at?: string;
  files: string[];
  steps: StepTouched[];
}

export interface Drift {
  /** Use cases to read again. */
  again: ReadAgain[];
  /** Readings of this repo that were compared. */
  readings: number;
  changed: DriftRow[];
  /** Code with paths and no `review.verified_at`, confirmed first: there is no day to look from, so it was not compared. */
  undated: KNode[];
  /** Read at a commit this repo doesn't have, so it was not compared. */
  unknown: { node: KNode; at: string }[];
  checked: number;
}

/** Why a folder's history can't be read, or undefined when it can. */
export function noHistory(codeDir: string): string | undefined {
  try {
    execFileSync("git", ["-C", codeDir, "rev-parse", "HEAD"], { stdio: "ignore" });
    return undefined;
  } catch {
    return `${codeDir} has no git history, so there is nothing to compare the map with. If the code isn't in git yet, commit it as it is now (\`git init\`, then one commit); changes show from there.`;
  }
}

interface Commit {
  date: string;
  files: string[];
}

/** The code at one commit against the code in this copy. */
export interface Since {
  /** Files that aren't the same in the two. */
  files: string[];
  /** Commits made here since, newest first. */
  commits: Commit[];
  /** Set when this copy doesn't contain that commit: the branches that do. */
  elsewhere?: string[];
}

/** `--relative` keeps paths relative to the folder given, as `survey` lists them, when it is a folder inside a bigger repo. */
const log = (codeDir: string, range: string): Commit[] =>
  execFileSync("git", ["-C", codeDir, "log", range, "--relative", "--name-only", "--format=%x01%cs"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
    .split("\x01")
    .filter((b) => b.trim())
    .map((b) => {
      const [date, ...files] = b.split("\n").map((s) => s.trim()).filter(Boolean);
      return { date, files };
    });

/** Commits since a day, newest first, with the files each touched. */
export const commitsSince = (codeDir: string, since: string): Commit[] => log(codeDir, `--since=${since}T00:00:00`);

/** What is different here from the code at a commit, or undefined when this repo doesn't have that commit. */
export function changedSince(codeDir: string, commit: string): Since | undefined {
  const git = (...args: string[]) => execFileSync("git", ["-C", codeDir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
  const works = (...args: string[]) => {
    try {
      git(...args);
      return true;
    } catch {
      return false;
    }
  };
  if (!works("cat-file", "-e", `${commit}^{commit}`)) return undefined;
  const files = git("diff", "--relative", "--name-only", "--no-renames", "-z", commit, "HEAD").split("\0").filter(Boolean);
  if (works("merge-base", "--is-ancestor", commit, "HEAD")) return { files, commits: files.length ? log(codeDir, `${commit}..HEAD`) : [] };
  const refs = git("for-each-ref", `--contains=${commit}`, "--format=%(refname:lstrip=2)", "refs/heads", "refs/remotes").split("\n").map((r) => r.trim());
  return { files, commits: [], elsewhere: [...new Set(refs.filter((r) => r && !r.endsWith("/HEAD")).map((r) => r.replace(/^origin\//, "")))] };
}

/** The same day or commit is asked about for many use cases, and each answer is a run of git. */
function once<T>(fn: (key: string) => T): (key: string) => T {
  const had = new Map<string, T>();
  return (key) => {
    if (!had.has(key)) had.set(key, fn(key));
    return had.get(key)!;
  };
}

export function drift(g: Graph, commitsIn: (since: string) => Commit[], repoName?: string, sinceIn: (commit: string) => Since | undefined = () => undefined): Drift {
  const commitsFor = once(commitsIn), sinceCommit = once(sinceIn);
  const dated: { node: KNode; since: string; at?: string; globs: string[] }[] = [];
  const undated: KNode[] = [];
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName) continue;
    const globs = fieldList(n, "paths");
    if (!globs.length) continue;
    const at = checkedAt(n);
    if (at) dated.push({ node: n, since: at.day, at: at.commit, globs });
    else undated.push(n);
  }
  const changed: DriftRow[] = [];
  const unknown: Drift["unknown"] = [];
  const row = (d: (typeof dated)[number], files: string[], hits: Commit[], elsewhere?: string[]) => {
    const rests = g
      .edgesOf(d.node.id)
      .filter((e) => e.from === d.node.id && e.status !== "contradicted")
      .map((e) => g.byId.get(e.to)!)
      .filter((n) => n.type !== "implementation" && n.type !== "integration");
    changed.push({ node: d.node, since: d.since, ...(d.at ? { at: d.at } : {}), ...(elsewhere ? { elsewhere } : {}), commits: hits.length, last: hits[0]?.date, files, rests, steps: stepsTouched(g, files, field(d.node, "repo") ?? repoName) });
  };
  const byDay = dated.filter((d) => !d.at);
  const commits = byDay.length ? commitsFor(byDay.map((d) => d.since).sort()[0]) : [];
  for (const d of byDay) {
    // Strictly after the day it was checked: a commit on that day is taken as the one that was checked.
    const hits = commits.filter((c) => c.date > d.since && c.files.some((f) => matchesAny(f, d.globs)));
    if (hits.length) row(d, [...new Set(hits.flatMap((c) => c.files.filter((f) => matchesAny(f, d.globs))))].sort(), hits);
  }
  for (const d of dated) {
    if (!d.at) continue;
    const since = sinceCommit(d.at);
    if (!since) unknown.push({ node: d.node, at: d.at });
    else {
      const files = since.files.filter((f) => matchesAny(f, d.globs)).sort();
      if (files.length) row(d, files, since.commits.filter((c) => c.files.some((f) => files.includes(f))), since.elsewhere);
    }
  }
  const again: ReadAgain[] = [];
  let readings = 0;
  for (const u of g.ofType("use_case")) {
    const r = u.reading;
    if (!r) continue;
    const places = stepsOf(u).filter((s) => s.read).flatMap((s) => s.code).map(refOf).filter((p) => !!p && (!repoName || p.repo === repoName));
    const files = [...new Set(places.map((p) => p!.path))];
    if (!files.length) continue;
    const repos = [...new Set(places.map((p) => p!.repo))], at = r.commits[repos[0]];
    const since = at ? sinceCommit(at) : undefined;
    if (at && !since) {
      unknown.push({ node: u, at });
      continue;
    }
    readings++;
    const moved = since ? since.files : r.on ? commitsFor(r.on).filter((c) => c.date > r.on).flatMap((c) => c.files) : [];
    const hit = files.filter((f) => moved.includes(f)).sort();
    if (hit.length) again.push({ useCase: u, on: r.on, ...(at ? { at } : {}), files: hit, steps: stepsTouched(g, hit, repoName).filter((s) => s.useCase === u) });
  }
  const first = (n: KNode) => (n.status === "confirmed" ? 0 : 1);
  changed.sort((a, b) => first(a.node) - first(b.node) || b.commits - a.commits || a.node.title.localeCompare(b.node.title));
  return { again: again.sort((a, b) => b.files.length - a.files.length || a.useCase.title.localeCompare(b.useCase.title)), readings, changed, undated: undated.sort((a, b) => first(a) - first(b) || a.title.localeCompare(b.title)), unknown, checked: dated.length - unknown.length };
}

export function driftText(g: Graph, d: Drift): string {
  const t = (n: KNode) => (g.trust(n.id) === "read" ? n.title : `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`);
  const some = (names: string[]) => `${names.slice(0, 10).join(", ")}${names.length > 10 ? `, and ${names.length - 10} more` : ""}`;
  const row = (r: DriftRow, how: string) =>
    [
      `${t(r.node)}  ${r.node.id}`,
      `  ${how}`,
      `  ${r.files.slice(0, 5).join(", ")}${r.files.length > 5 ? `, and ${r.files.length - 5} more` : ""}`,
      ...(r.rests.length ? [`  Re-check what rests on it: ${r.rests.map(t).join("; ")}`] : []),
      ...(r.steps.length ? [`  Steps in those files: ${r.steps.map(touchedLine).join("; ")}`] : []),
    ].join("\n");
  const elsewhere = d.changed.filter((r) => r.elsewhere);
  const since = d.changed.filter((r) => !r.elsewhere);
  const out: string[] = [];
  if (d.again.length) {
    out.push(`Read these again: the code isn't what it was when they were read (${d.again.length} of ${d.readings}):`);
    for (const r of d.again) out.push([`${r.useCase.title}  ${r.useCase.id}`, `  read ${r.on}${r.at ? ` at ${r.at}` : ""}; changed since: ${some(r.files)}`, ...r.steps.map((s) => `  ${s.app ? `${s.app.title}: ` : ""}${stepLabel(s.step)}`)].join("\n"));
  } else if (d.readings) out.push(`No use case has to be read again: none of the code behind them has changed (${d.readings} compared).`);
  if (!d.checked) {
    if (d.readings && !d.unknown.length) return out.join("\n\n");
    out.push(d.unknown.length
      ? "Nothing was compared."
      : d.undated.length
        ? "Nothing was compared: no code on the map says when it was last checked against the code (`review.verified_at`), so there is no day to look from. A survey writes that day on the code it reads."
        : "Nothing was compared: no code on the map with `paths` is in this repo.");
  } else if (!d.changed.length) out.push(`No code has changed since it was last checked (${d.checked} compared).`);
  if (since.length) {
    out.push(`Code changed since the map was last checked against it (${since.length} of ${d.checked}):`);
    for (const r of since) out.push(row(r, `checked ${r.since}${r.at ? ` at ${r.at}` : ""}${r.commits ? `; ${r.commits} commit${r.commits === 1 ? "" : "s"} since, latest ${r.last}` : ""}`));
  }
  if (elsewhere.length) {
    out.push(`Read from another copy of the code, and different in this one (${elsewhere.length} of ${d.checked}). What the map says about it may not hold here:`);
    for (const r of elsewhere) out.push(row(r, `read ${r.since} at ${r.at}${r.elsewhere!.length ? `, which is on ${r.elsewhere!.slice(0, 3).join(", ")}` : ""} and not in this copy`));
  }
  if (d.unknown.length) {
    out.push(`Not compared, read at a commit this repo doesn't have (${d.unknown.length}): ${some(d.unknown.map((u) => `${t(u.node)} at ${u.at}`))}\nFetch the whole history if this is a shallow clone, or the branch it was read from. If that branch was squashed when it was merged, write the merged commit instead. When the map covers several repos, \`--repo\` keeps it to this one.`);
  }
  if (d.undated.length) out.push(`Not compared, with no \`review.verified_at\` (${d.undated.length}): ${some(d.undated.map(t))}`);
  return out.join("\n\n");
}
