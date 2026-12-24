import { field, fieldList, type Graph } from "./graph.js";
import type { KNode } from "./model.js";
import { stepsOf } from "./steps.js";

const plain = (s: string) => s.trim().toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, " ");

/**
 * The nodes a person could mean: the one with that id, else every one whose title or another name
 * (`also_called`) is exactly that, so "back office PC" finds the Office server. Pure.
 */
export function named(g: Graph, text: string): KNode[] {
  const exact = g.byId.get(text.trim());
  if (exact) return [exact];
  const want = plain(text);
  return want ? g.nodes.filter((n) => [n.title, ...fieldList(n, "also_called")].some((s) => plain(s) === want)) : [];
}

/** What a node says in words, where the business's own terms turn up. */
const saidIn = (n: KNode): string =>
  [n.title, ...["summary", "goal", "measure", "statement", "rationale", "applies_when", "definition"].map((k) => field(n, k)), ...fieldList(n, "caveats"), ...stepsOf(n).flatMap((s) => [s.title, s.person, s.system])].filter(Boolean).join("\n");

/** A concept's names as a pattern: whole words, any case, one or many ("bake day" finds "bake days"). */
const spelled = (c: KNode): RegExp | null => {
  const names = [c.title, ...fieldList(c, "also_called")].map((s) => s.trim()).filter(Boolean);
  if (!names.length) return null;
  const any = names.map((s) => s.split(/[\s-]+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s-]+")).join("|");
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${any})(?:e?s)?(?![\\p{L}\\p{N}])`, "iu");
};

/**
 * The concepts these nodes use by name, so a term's definition comes along with whatever says it. Worked out from the
 * words each time: a link for every use of a term would be hundreds to keep in step with sentences people keep editing.
 */
export function conceptsNamed(g: Graph, nodes: KNode[]): KNode[] {
  const texts = nodes.map((n) => ({ id: n.id, text: saidIn(n) }));
  return g.ofType("concept").filter((c) => {
    if (c.status === "contradicted") return false;
    const re = spelled(c);
    return !!re && texts.some((x) => x.id !== c.id && re.test(x.text));
  });
}
