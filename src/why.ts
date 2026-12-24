import { Graph } from "./graph.js";
import { TRUST_ORDER, isRead, type Edge, type Trust } from "./model.js";

// Why a node exists, in words: each path up to an objective or persona read back as one sentence, carrying
// the weakest trust word along the way. Shown on each node's page.

const weakest = (ts: Trust[]) => ts.reduce((a, b) => (TRUST_ORDER.indexOf(b) < TRUST_ORDER.indexOf(a) ? b : a), "read" as Trust);

/** How far a link can be believed. One from code is read from the code, like the code itself. */
export const linkTrust = (g: Graph, e: Edge): Trust =>
  e.status === "contradicted" ? "known-false" : e.status === "stale" ? "needs-recheck" : isRead(g.byId.get(e.from)?.type) ? "read" : e.status === "confirmed" ? "reviewed" : "unreviewed";

/** "advance" -> "advances", "depend on" -> "depends on". */
export function thirdPerson(verb: string): string {
  const [first, ...rest] = verb.split(" ");
  const s = /(s|sh|ch|x|z)$/.test(first) ? `${first}es` : /[^aeiou]y$/.test(first) ? `${first.slice(0, -1)}ies` : `${first}s`;
  return [s, ...rest].join(" ");
}

export interface Why {
  /** "Cutoff policy enforces Late orders move to the next bake day, which applies to Place a preorder." */
  text: string;
  /** The same sentence in pieces: plain words, and node ids the page turns into links. */
  parts: (string | { id: string })[];
  trust: Trust;
}

/** How a link that points down reads from its lower end. Other link types fall back to "is what <x> <verb>s". */
const FROM_BELOW: Record<string, string> = { about: "is the subject of", depends_on: "is used by", runs_on: "runs", uses: "is used by" };

/**
 * Plain words for links whose model verb is jargon to a business reader, matching the page headings
 * ("Delivers", "Applies to", "Part of"). Link types not listed, including a knowledge repo's own, read with their verb.
 */
const SAID_AS: Record<string, string> = { realizes: "delivers", constrains: "applies to", refines: "is part of" };

/**
 * Why a node exists: each path up to a persona or objective, read back as one sentence. The sentence carries
 * the weakest trust word of any node or link along the way.
 */
export function whySentences(g: Graph, id: string, limit = 3): { whys: Why[]; more: number } {
  const name = (x: string) => g.byId.get(x)?.title ?? x;
  // Paths ending at an objective first: that is the answer an executive accepts. Then the people it serves.
  const endsAtObjective = (p: string[]) => (g.byId.get(p[p.length - 1])?.type === "objective" ? 0 : 1);
  const paths = g.pathsUp(id).map((p, i) => ({ p, i })).sort((a, b) => endsAtObjective(a.p) - endsAtObjective(b.p) || a.i - b.i).map((x) => x.p);
  const whys = paths.slice(0, limit).map((path) => {
    const parts: (string | { id: string })[] = [{ id: path[0] }];
    const trusts: Trust[] = [g.trust(path[0])];
    for (let i = 0; i + 1 < path.length; i++) {
      const [lo, hi] = [path[i], path[i + 1]];
      const e = g.edgesOf(lo).find((x) => x.status !== "contradicted" && Graph.upEnds(x)?.[0] === lo && Graph.upEnds(x)?.[1] === hi)!;
      const verb = SAID_AS[e.type] ?? thirdPerson(g.linkTypes.get(e.type)?.verb ?? e.type.replace(/_/g, " "));
      const lead = i === 0 ? " " : ", which ";
      // A forward link reads from the lower end: "Place a preorder advances Grow repeat online orders".
      if (e.from === lo) parts.push(`${lead}${verb} `, { id: hi });
      else if (FROM_BELOW[e.type]) parts.push(`${lead}${FROM_BELOW[e.type]} `, { id: hi });
      else parts.push(`${lead}is what `, { id: hi }, ` ${verb}`);
      trusts.push(linkTrust(g, e), g.trust(hi));
    }
    parts.push(".");
    const text = parts.map((p) => (typeof p === "string" ? p : name(p.id))).join("");
    return { text, parts, trust: weakest(trusts) };
  });
  return { whys, more: Math.max(0, paths.length - limit) };
}
