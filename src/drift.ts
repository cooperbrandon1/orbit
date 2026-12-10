import { execFileSync } from "node:child_process";
import { Graph, field, fieldList } from "./graph.js";
import { matchesAny } from "./glob.js";
import { TRUST_WORDS, type KNode } from "./model.js";

/**
 * Code that has changed since the knowledge about it was last checked. Derived from the code repo's git
 * history every time it is asked for; nothing is written to the knowledge repo.
 */
export interface DriftRow {
  node: KNode;
  since: string;
  commits: number;
  last: string;
  files: string[];
  /** What rests on this code: the use cases it realizes and the rules and concepts it claims to enforce or implement. */
  rests: KNode[];
}

export interface Drift {
  changed: DriftRow[];
  /** Confirmed code with paths and no `review.verified_at`: there is no date to compare against. */
  undated: KNode[];
  checked: number;
}

interface Commit {
  date: string;
  files: string[];
}

/** Commits since a day, newest first, with the files each touched. */
export function commitsSince(codeDir: string, since: string): Commit[] {
  const out = execFileSync("git", ["-C", codeDir, "log", `--since=${since}T00:00:00`, "--name-only", "--format=%x01%cs"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  return out
    .split("\x01")
    .filter((b) => b.trim())
    .map((b) => {
      const [date, ...files] = b.split("\n").map((s) => s.trim()).filter(Boolean);
      return { date, files };
    });
}

const DAY = /^\d{4}-\d{2}-\d{2}/;

export function drift(g: Graph, commitsFor: (since: string) => Commit[], repoName?: string): Drift {
  const dated: { node: KNode; since: string; globs: string[] }[] = [];
  const undated: KNode[] = [];
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName) continue;
    const globs = fieldList(n, "paths");
    if (!globs.length) continue;
    const at = n.review.verified_at?.match(DAY)?.[0];
    if (at) dated.push({ node: n, since: at, globs });
    else if (n.status === "confirmed") undated.push(n);
  }
  const changed: DriftRow[] = [];
  if (dated.length) {
    const earliest = dated.map((d) => d.since).sort()[0];
    const commits = commitsFor(earliest);
    for (const d of dated) {
      // Strictly after the day it was checked: a commit on that day is taken as the one that was checked.
      const hits = commits.filter((c) => c.date > d.since && c.files.some((f) => matchesAny(f, d.globs)));
      if (!hits.length) continue;
      const files = [...new Set(hits.flatMap((c) => c.files.filter((f) => matchesAny(f, d.globs))))].sort();
      const rests = g
        .edgesOf(d.node.id)
        .filter((e) => e.from === d.node.id && e.status !== "contradicted")
        .map((e) => g.byId.get(e.to)!)
        .filter((n) => n.type !== "implementation" && n.type !== "integration");
      changed.push({ node: d.node, since: d.since, commits: hits.length, last: hits[0].date, files, rests });
    }
  }
  const weight = (r: DriftRow) => (r.node.status === "confirmed" ? 0 : 1);
  changed.sort((a, b) => weight(a) - weight(b) || b.commits - a.commits || a.node.title.localeCompare(b.node.title));
  return { changed, undated: undated.sort((a, b) => a.title.localeCompare(b.title)), checked: dated.length };
}

export function driftText(g: Graph, d: Drift): string {
  const t = (n: KNode) => `${n.title} (${TRUST_WORDS[g.trust(n.id)]})`;
  const out: string[] = [];
  if (!d.changed.length) out.push(`No code has changed since it was last checked (${d.checked} dated code node${d.checked === 1 ? "" : "s"}).`);
  else {
    out.push(`Code changed since the map was last checked against it (${d.changed.length} of ${d.checked}):`, "");
    for (const r of d.changed) {
      out.push(`${t(r.node)}  ${r.node.id}`);
      out.push(`  checked ${r.since}; ${r.commits} commit${r.commits === 1 ? "" : "s"} since, latest ${r.last}`);
      out.push(`  ${r.files.slice(0, 5).join(", ")}${r.files.length > 5 ? `, and ${r.files.length - 5} more` : ""}`);
      if (r.rests.length) out.push(`  Re-check what rests on it: ${r.rests.map(t).join("; ")}`);
      out.push("");
    }
  }
  if (d.undated.length) {
    out.push("", `Confirmed with no \`review.verified_at\`, so there is nothing to compare (${d.undated.length}): ${d.undated.map((n) => n.title).join(", ")}`);
  }
  return out.join("\n").trimEnd();
}
