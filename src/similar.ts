import { Graph } from "./graph.js";
import type { Repo } from "./load.js";
import { TRUST_WORDS, type KNode } from "./model.js";
import { gist } from "./scope.js";
import { saidDistinct } from "./merge.js";

// Finds things on the map that may be the same thing written twice, and rules that sit on the same use
// case or concept and should be read together. It gives reasons, not a score: a person decides whether
// two nodes are the same, and the reasons are what they need to decide quickly.

export interface Candidate {
  /** The node that is new or changed, when the check is against a base. */
  a: string;
  b: string;
  type: string;
  reasons: string[];
  /** For ordering only; never shown. */
  rank: number;
}

export interface RulePair {
  a: string;
  b: string;
  /** Use cases and concepts both rules are on. */
  shared: string[];
}

export interface Similar {
  duplicates: Candidate[];
  rules: RulePair[];
}

const STOP = new Set(
  "a an the of to for and or in on at by with is are be been from as it its that this these those their they them who what when where which can may must not no do does per via into than then so if".split(" "),
);

/**
 * Words in code names that say what language or kind of file something is, not what it does: every include in a
 * classic ASP site is `inc_….asp`, and every .NET project ends in a few of the same words.
 */
const CODE_NOISE = new Set("asp aspx ascx asa asmx inc vb vbs vbproj cs csproj js ts dll exe config sql cls bas frm fn tbl lib".split(" "));

function stem(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

export const words = (s: string): Set<string> =>
  new Set(
    s
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w && !STOP.has(w) && !CODE_NOISE.has(w))
      .map(stem),
  );

const overlap = (a: Set<string>, b: Set<string>) => {
  const shared = [...a].filter((w) => b.has(w));
  const union = new Set([...a, ...b]).size;
  return { shared, j: union ? shared.length / union : 0 };
};

/** Types whose duplicates often share no words, only the things around them. */
const BY_SURROUNDINGS = new Set(["persona", "objective", "concept"]);

/** "Earn loyalty points" and "Redeem loyalty points" are two use cases: the first word is what the person does. */
const differentAction = (a: KNode, b: KNode) => {
  if (a.type !== "use_case") return false;
  const first = (n: KNode) => [...words(n.title)][0];
  return first(a) !== first(b);
};

const list = (xs: string[]) => (xs.length <= 2 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * `limit`: at most this many of each kind, 0 for all.
 * `touched`: only report pairs where at least one side is in this set (what a change added or edited).
 * Pairs someone has said are different are never reported.
 */
export function similar(g: Graph, touched?: Set<string>, limit = 10): Similar {
  const name = (id: string) => g.byId.get(id)?.title ?? id;
  const neighbors = new Map<string, Set<string>>();
  for (const n of g.nodes) {
    neighbors.set(n.id, new Set(g.edgesOf(n.id).filter((e) => e.status !== "contradicted").map((e) => (e.from === n.id ? e.to : e.from))));
  }
  const byType = new Map<string, KNode[]>();
  for (const n of g.nodes) {
    if (n.status === "contradicted") continue;
    byType.set(n.type, [...(byType.get(n.type) ?? []), n]);
  }

  const duplicates: Candidate[] = [];
  const rules: RulePair[] = [];
  for (const [type, ns] of byType) {
    for (let i = 0; i < ns.length; i++) {
      for (let k = i + 1; k < ns.length; k++) {
        let [a, b] = [ns[i], ns[k]];
        if (touched && !touched.has(a.id) && !touched.has(b.id)) continue;
        if (touched && !touched.has(a.id)) [a, b] = [b, a];
        if (saidDistinct(a, b)) continue;

        const reasons: string[] = [];
        let rank = 0;
        const ta = words(a.title), tb = words(b.title);
        const t = overlap(ta, tb);
        const same = [...ta].sort().join(" ") === [...tb].sort().join(" ") && ta.size > 0;
        if (same) {
          reasons.push("They have the same title.");
          rank += 5;
        } else if (t.shared.length && t.j >= 0.5 && !differentAction(a, b)) {
          reasons.push(`Their titles share ${list(t.shared.map((w) => `"${w}"`))}.`);
          rank += 3 * t.j;
        }
        const x = overlap(words(`${a.title} ${gist(a)}`), words(`${b.title} ${gist(b)}`));
        if (x.shared.length >= 3 && x.j >= 0.4) {
          reasons.push(`Their descriptions share ${x.shared.length} words (${x.shared.slice(0, 5).join(", ")}).`);
          rank += 2 * x.j;
        }
        const na = new Set([...neighbors.get(a.id)!].filter((id) => id !== b.id));
        const nb = new Set([...neighbors.get(b.id)!].filter((id) => id !== a.id));
        const nbh = overlap(na, nb);
        const wordy = reasons.length > 0;
        const surroundings = nbh.shared.length >= 2 && nbh.j >= (wordy ? 0.34 : 0.67);
        if (surroundings && (wordy || BY_SURROUNDINGS.has(type))) {
          const shown = nbh.shared.slice(0, 3).map(name);
          reasons.push(`Both are linked to ${list(shown)}${nbh.shared.length > 3 ? ` and ${nbh.shared.length - 3} more` : ""}.`);
          rank += 2 * nbh.j;
        }
        if (surroundings && !wordy && t.shared.length && !differentAction(a, b)) reasons.unshift(`Their titles share ${list(t.shared.map((w) => `"${w}"`))}.`);
        if (reasons.length) duplicates.push({ a: a.id, b: b.id, type, reasons, rank });
        else if (type === "rule") {
          const shared = nbh.shared.filter((id) => ["use_case", "concept"].includes(g.byId.get(id)?.type ?? ""));
          if (shared.length) rules.push({ a: a.id, b: b.id, shared });
        }
      }
    }
  }
  duplicates.sort((p, q) => q.rank - p.rank || p.a.localeCompare(q.a));
  rules.sort((p, q) => q.shared.length - p.shared.length || p.a.localeCompare(q.a));
  const cap = <T>(xs: T[]) => (limit > 0 ? xs.slice(0, limit) : xs);
  return { duplicates: cap(duplicates), rules: cap(rules) };
}

/** Ids of nodes added or edited between two snapshots. */
export function touchedBetween(base: Repo, head: Repo): Set<string> {
  const key = (n: KNode) => JSON.stringify({ t: n.title, s: n.status, f: n.fields, l: n.links, r: n.review });
  const before = new Map(base.nodes.map((n) => [n.id, key(n)]));
  return new Set(head.nodes.filter((n) => before.get(n.id) !== key(n)).map((n) => n.id));
}

const label = (g: Graph, id: string) => {
  const n = g.byId.get(id)!;
  return `${n.title} (${g.label(n.type).toLowerCase()}, ${TRUST_WORDS[g.trust(id)]})`;
};

export function similarText(g: Graph, s: Similar): string {
  if (!s.duplicates.length && !s.rules.length) return "Nothing on the map looks written twice.";
  const out: string[] = [];
  if (s.duplicates.length) {
    out.push(`Possibly the same thing (${s.duplicates.length})`);
    for (const d of s.duplicates) out.push(`  ${d.a}  ${label(g, d.a)}`, `  ${d.b}  ${label(g, d.b)}`, `    ${d.reasons.join(" ")}`, "");
  }
  if (s.rules.length) {
    out.push(`Rules to read together (${s.rules.length})`);
    for (const r of s.rules) {
      out.push(`  ${r.a}  ${g.byId.get(r.a)!.title}`, `  ${r.b}  ${g.byId.get(r.b)!.title}`, `    Both are on ${list(r.shared.map((id) => g.byId.get(id)!.title))}.`, "");
    }
  }
  return out.join("\n").trimEnd();
}

/** Marks the pull request comment so CI edits it instead of adding another. */
export const COMMENT_MARKER = "<!-- orbit-similar -->";

/** A pull request comment a business person can answer without knowing any commands. Empty when there is nothing to ask. */
export function similarMarkdown(g: Graph, s: Similar, replyTo = "@claude"): string {
  if (!s.duplicates.length) return "";
  const out = [COMMENT_MARKER, "### Possibly already on the map", ""];
  for (const d of s.duplicates) {
    out.push(`- **${label(g, d.a)}** may be the same as **${label(g, d.b)}**. ${d.reasons.join(" ")}`);
  }
  out.push(
    "",
    s.duplicates.length === 1 ? "Is it the same thing?" : "Are these the same things?",
    `Reply on this pull request starting with \`${replyTo}\`: say "same", or say how they differ in a sentence. The change is made for you, and nothing is decided until someone answers.`,
  );
  return out.join("\n");
}
