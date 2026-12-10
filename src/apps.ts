import { Graph } from "./graph.js";
import type { KNode } from "./model.js";

// Apps group use cases and code sideways (`happens_in`, `part_of`), so the up/down traversal never reaches them.
// These helpers answer the two questions an app is for: what people use it for, and what it is built from.

export const APP_LINKS = new Set(["happens_in", "part_of"]);

const live = (g: Graph, id: string) => g.edgesOf(id).filter((e) => APP_LINKS.has(e.type) && e.status !== "contradicted");
const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);

/** The apps a use case happens in or a piece of code belongs to. */
export function appsOf(g: Graph, id: string): KNode[] {
  return live(g, id)
    .filter((e) => e.from === id)
    .map((e) => g.byId.get(e.to)!)
    .filter(Boolean)
    .sort(byTitle);
}

/** What an app is used for (use cases) and built from (code). */
export function membersOf(g: Graph, appId: string): { useCases: KNode[]; code: KNode[] } {
  const ends = live(g, appId)
    .filter((e) => e.to === appId)
    .map((e) => g.byId.get(e.from)!)
    .filter(Boolean)
    .sort(byTitle);
  return { useCases: ends.filter((n) => n.type === "use_case"), code: ends.filter((n) => n.type !== "use_case") };
}

