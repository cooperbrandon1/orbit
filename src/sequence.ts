import type { Graph } from "./graph.js";
import type { Edge, KNode } from "./model.js";

// Use cases that come after one another. The later one starts from what the earlier one left, often in another app and
// done by somebody else: a buyer sets up an order, and a driver delivers it. The link (`comes_after`) is on the later
// one, since it needs the earlier one and the earlier one doesn't need it. Sideways on purpose: what happens next gives
// a use case no reason to exist, so these links change no coverage figure and no why sentence. Pure.

/** A use case before or after another, the one beside it on the way there, and the link between those two. */
export interface Hop {
  node: KNode;
  beside: KNode;
  link: Edge;
}

/** Live links from a use case back to the ones right before it, or on to the ones right after it. */
const links = (g: Graph, id: string, back: boolean): Edge[] => g.edgesOf(id).filter((e) => e.type === "comes_after" && (back ? e.from : e.to) === id && g.live(e));

function hops(g: Graph, id: string, back: boolean): Hop[] {
  const out: Hop[] = [];
  const seen = new Set([id]);
  const queue = [id];
  for (let at = queue.shift(); at !== undefined; at = queue.shift())
    for (const link of links(g, at, back)) {
      const next = back ? link.to : link.from;
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
      out.push({ node: g.byId.get(next)!, beside: g.byId.get(at)!, link });
    }
  return out;
}

/** What starts from what this use case leaves, the next one first. */
export const laterThan = (g: Graph, id: string): Hop[] => hops(g, id, false);

/** The use cases right before and right after this one. */
export const besides = (g: Graph, id: string): { before: KNode[]; next: KNode[] } => ({
  before: links(g, id, true).map((e) => g.byId.get(e.to)!),
  next: links(g, id, false).map((e) => g.byId.get(e.from)!),
});

/** What comes before this use case, all the way back, in the order it happens. */
export function earlierThan(g: Graph, id: string): Hop[] {
  const by = new Map(hops(g, id, true).map((h) => [h.node.id, h]));
  const out: Hop[] = [];
  const seen = new Set<string>([id]);
  const visit = (at: string) => {
    for (const { to } of links(g, at, true)) {
      if (seen.has(to)) continue;
      seen.add(to);
      visit(to);
      out.push(by.get(to)!);
    }
  };
  visit(id);
  return out;
}

/** Use cases that end up after themselves, each loop once. */
export function loops(g: Graph): KNode[][] {
  const out: KNode[][] = [];
  const done = new Set<string>();
  const visit = (id: string, path: string[]) => {
    const at = path.indexOf(id);
    if (at >= 0) out.push(path.slice(at).map((x) => g.byId.get(x)!));
    if (at >= 0 || done.has(id)) return;
    for (const { to } of links(g, id, true)) visit(to, [...path, id]);
    done.add(id);
  };
  for (const u of g.ofType("use_case")) visit(u.id, []);
  return out;
}
