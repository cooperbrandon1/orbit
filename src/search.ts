import { Graph, field, fieldList } from "./graph.js";
import { TRUST_WORDS, type KNode } from "./model.js";
import { gist } from "./scope.js";
import { stepsOf } from "./steps.js";

// Finding things by the words people use. What has every word comes first. What has most of them follows, each with the
// words it lacks, so a question typed as a sentence finds something and a near miss never passes for a match. Pure.
// The pages' search box keeps its own copy of `rank`, and a test runs the two against each other.

/** What a search reads of one thing: the names it goes by, and everything else it says. */
export interface Entry {
  id: string;
  title: string;
  names: string[];
  body: string;
}

export interface Ranked {
  id: string;
  score: number;
  /** Words of the search this doesn't have. Empty when it has them all. */
  missing: string[];
}

/** Words that hold a sentence together and say nothing about what it is after. */
const FILLER = new Set(
  "a about an and any are as at be been but by can could did do does during for from get gets had happen happens has have how i if in into is it its me my no not of on or our should so than that the their them then there these they this those to us was we were what when where which who whom whose why will with would you your".split(" "),
);

/** The words of a text, without case or accents: "Café" is "cafe". */
const wordsIn = (text: string): string[] => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** The part of a word that stays when its ending changes: charge, charges, charged and charging are all "charg". */
function stem(w: string): string {
  const verb = w.replace(/([^aeiou])(ing|ed)$/, "$1"), noun = w.replace(/(ies|es|e|y)$/, "");
  const s = verb !== w && verb.length > 2 && /[aeiouy]/.test(verb) ? verb : noun.length > 3 ? noun : w;
  return s.length > 3 ? s.replace(/([^s])s$/, "$1") : s;
}

/** 1 when this word of a text is the one searched for, whatever its ending. Half when it is only inside another ("order" in "preorder"). */
const meets = (word: string, s: string): number =>
  word.startsWith(s) || (word.length > 3 && s.startsWith(word) && s.length - word.length < 3) ? 1 : s.length > 3 && word.includes(s) ? 0.5 : 0;

/**
 * The closest first. What has every word leads, then what has most of them. When nothing has them all, the best there is.
 * A word few things have says more about what is wanted than one that is everywhere.
 */
export function rank(entries: Entry[], query: string, limit = 10): Ranked[] {
  const typed = [...new Set(wordsIn(query))];
  const said = typed.filter((w) => !FILLER.has(w));
  const words = said.length ? said : typed;
  const stems = words.map(stem);
  const best = (text: string[], s: string) => Math.max(0, ...text.map((w) => meets(w, s)));
  // A name that starts with the word is worth 6, one that holds it 4, anywhere else 1.
  const rows = entries.map((e) => {
    const names = [e.title, ...e.names].map(wordsIn), body = wordsIn(e.body);
    return { e, got: stems.map((s) => Math.max(...names.map((n) => best(n, s) * (meets(n[0] ?? "", s) === 1 ? 6 : 4)), best(body, s))) };
  });
  const weight = stems.map((_, i) => Math.log(1 + rows.length / (1 + rows.filter((r) => r.got[i] > 0).length)));
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const hits = rows
    .map(({ e, got }) => {
      const share = sum(weight.filter((_, i) => got[i] > 0)) / sum(weight);
      return { id: e.id, title: e.title, share, score: Math.round(sum(got.map((x, i) => x * weight[i])) * share * 100) / 100, missing: words.filter((_, i) => !got[i]) };
    })
    .filter((h) => h.share > 0);
  // Sharing one everyday word with a long question is not a near miss.
  const top = Math.max(0, ...hits.map((h) => h.share));
  const enough = hits.some((h) => !h.missing.length) ? 2 / 3 : top / 2;
  return hits
    .filter((h) => h.share >= enough)
    .sort((a, b) => Number(a.missing.length > 0) - Number(b.missing.length > 0) || b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(({ id, score, missing }) => ({ id, score, missing }));
}

/** What a search reads of a node. Other names count as much as the title: people look for "the till" as often as "Store till". */
const entryOf = (n: KNode): Entry => ({
  id: n.id,
  title: n.title,
  names: fieldList(n, "also_called"),
  body: [n.id, gist(n), field(n, "summary"), field(n, "rationale"), field(n, "applies_when"), ...fieldList(n, "caveats"), ...stepsOf(n).flatMap((s) => [s.title, s.person, s.system, ...s.at])].filter(Boolean).join(" "),
});

export interface Hit {
  node: KNode;
  score: number;
  missing: string[];
}

export const search = (g: Graph, query: string, limit = 10): Hit[] =>
  rank(g.nodes.map(entryOf), query, limit).map(({ id, score, missing }) => ({ node: g.byId.get(id)!, score, missing }));

export function searchText(g: Graph, query: string): string {
  const hits = search(g, query);
  if (!hits.length) return `Nothing matches "${query}".`;
  const rows = hits.map(({ node: n, missing }) => [n.id, `  ${n.title} (${g.label(n.type)}, ${TRUST_WORDS[g.trust(n.id)]})`, `  ${gist(n)}`, ...(missing.length ? [`  Doesn't mention: ${missing.join(", ")}`] : [])].join("\n"));
  return [...(hits[0].missing.length ? [`Nothing has every word of "${query}". The closest, and what each one doesn't mention:`, ""] : []), ...rows].join("\n");
}
