// Which names Orbit reads in a file, and what to say about one it doesn't. Without this a misspelled name is dropped
// without a word, and some of them change how far a claim is trusted: `evidense: inferred` reads as something a
// person said. Names that start with `x-` belong to whoever writes them, at any level; Orbit keeps them and never
// uses one itself. Pure.

/** Every field a node can have, whatever its type. A field on the wrong type is checked in validate.ts, not here. */
export const NODE_FIELDS = [
  "id", "type", "title", "status", "review", "links", "owner", "notes", "note", "also_called",
  "summary", "goal", "measure", "statement", "rationale", "applies_when", "caveats", "definition",
  "steps", "traffic", "repo", "paths", "library", "endpoints", "calls", "hosts",
  "environment", "os", "platform", "hosting", "engine", "replaces", "distinct_from",
];
export const REVIEW_FIELDS = ["author", "reviewed_by", "sources", "bypass", "verified_at", "stamp", "evidence"];
export const LINK_FIELDS = ["to", "type", "status", "note", "evidence", "stamp", "at"];
export const GAP_FIELDS = ["id", "kind", "category", "question", "found", "options", "guess", "answer", "route_to", "about", "raised_by", "sources", "notes", "status"];
export const OPTION_FIELDS = ["says", "more", "said_by", "code", "rule"];
export const ANSWER_FIELDS = ["option", "says", "agreed", "why", "by", "on", "code"];
export const READING_FIELDS = ["of", "read", "commits", "nothing_in", "steps", "traffic"];

/** Fields that hold a claim back. Lose one to a typo and the claim looks more trusted than it is. */
const HOLDS_BACK = new Set(["status", "review", "links", "review.evidence", "links[].status", "links[].evidence", "steps[].evidence"]);

/** One name in a file that nothing reads. */
export interface Unread {
  /** Where it is: `sumary`, `review.evidense`, `links[].noet`. */
  path: string;
  /** What was probably meant, written the same way. Absent when it looks like someone's own field. */
  meant?: string;
  /** The field it stands in for holds a claim back, so losing it is an error. */
  holdsBack: boolean;
}

/** `reviewedBy` and `reviewed-by` are `reviewed_by` to whoever wrote them. */
const plain = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/-/g, "_").toLowerCase();

/** How many single-letter slips apart two words are. Two neighbors swapped count as one. */
function slips(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const swap = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + swap);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** The known name this one is a slip away from: one letter for a short name, two for a longer one. */
function nearest(name: string, known: string[]): string | undefined {
  const p = plain(name);
  const close = known.map((k) => ({ k, n: slips(p, k) })).sort((a, b) => a.n - b.n)[0];
  return close && close.n <= (p.length > 5 ? 2 : 1) ? close.k : undefined;
}

/**
 * The names under one mapping that nothing reads. `at` is where the mapping sits: "", `review.`, `links[].`. A name is
 * only taken for a slip when the one it looks like isn't there as well. `inReview`: what the node's `review` holds, to
 * catch `sources` or `evidence` written beside the title instead of under it.
 */
export function unreadIn(keys: string[], known: string[], at = "", inReview?: string[]): Unread[] {
  const open = known.filter((k) => !keys.includes(k));
  return keys
    .filter((k) => !known.includes(k) && !k.startsWith("x-"))
    .map((k) => {
      const near = nearest(k, open), p = plain(k);
      const moved = !near && inReview && REVIEW_FIELDS.includes(p) && !inReview.includes(p) ? `review.${p}` : undefined;
      const meant = near ? at + near : moved;
      return { path: at + k, ...(meant ? { meant } : {}), holdsBack: !!meant && HOLDS_BACK.has(meant) };
    });
}

const keysOf = (v: unknown): string[] => (v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v) : []);

/** Every name in a node's file that nothing reads. `extra`: fields a config's own types require. */
export function unreadInNode(doc: Record<string, unknown>, extra: string[] = []): Unread[] {
  const links = Array.isArray(doc.links) ? doc.links : [];
  return [
    ...unreadIn(keysOf(doc), [...NODE_FIELDS, ...extra], "", keysOf(doc.review)),
    ...unreadIn(keysOf(doc.review), REVIEW_FIELDS, "review."),
    ...links.flatMap((l) => unreadIn(keysOf(l), LINK_FIELDS, "links[].")),
  ];
}

export const unreadInGap = (doc: Record<string, unknown>): Unread[] =>
  [
    ...unreadIn(keysOf(doc), GAP_FIELDS),
    ...(Array.isArray(doc.options) ? doc.options : []).flatMap((o) => unreadIn(keysOf(o), OPTION_FIELDS, "options[].")),
    ...unreadIn(keysOf(doc.answer), ANSWER_FIELDS, "answer."),
  ].map((u) => ({ ...u, holdsBack: false }));

export const unreadInReading = (doc: Record<string, unknown>): Unread[] => unreadIn(keysOf(doc), READING_FIELDS).map((u) => ({ ...u, holdsBack: false }));

/** What to say about one name, and how many other files it is in. */
export function unreadMessage(u: Unread, others: number): string {
  const also = others ? ` It is in ${others} other file${others === 1 ? "" : "s"} too.` : "";
  if (u.holdsBack) return `Orbit doesn't read \`${u.path}\`. Did you mean \`${u.meant}\`? Without it this looks more trusted than it is.${also}`;
  if (u.meant) return `Orbit doesn't read \`${u.path}\`. Did you mean \`${u.meant}\`?${also}`;
  const own = u.path.replace(/[^.]*$/, (name) => `x-${name}`);
  return `Orbit doesn't read \`${u.path}\`, so agents never see it and changing it asks for no review. If it is a field of your own, call it \`${own}\`.${also}`;
}
