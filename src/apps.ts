import { Graph, field } from "./graph.js";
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

/** What to look through for the app of a claim that isn't in one itself. An objective is the business's call, not an app's. */
const THROUGH: Record<string, string[]> = {
  use_case: ["implementation"],
  rule: ["use_case", "implementation"],
  persona: ["use_case"],
  concept: ["app", "implementation", "rule"],
};

/** The apps a claim is about: its own, or those of the use cases, code and rules it is tied to. */
function appsNear(g: Graph, id: string): KNode[] {
  const n = g.byId.get(id);
  if (!n || n.type === "app") return n ? [n] : [];
  const own = appsOf(g, id);
  if (own.length) return own;
  return g
    .edgesOf(id)
    .filter((e) => e.status !== "contradicted")
    .map((e) => (e.from === id ? e.to : e.from))
    .filter((x) => THROUGH[n.type]?.includes(g.byId.get(x)?.type ?? ""))
    .flatMap((x) => appsNear(g, x));
}

/**
 * Who to ask when a claim names nobody: the person who knows the work in its app (`owner` on the app). Nobody when its
 * apps name two different people, since either could be the wrong one.
 */
export function appOwner(g: Graph, id: string): string | undefined {
  const owners = new Set(appsNear(g, id).map((a) => field(a, "owner")).filter((o): o is string => !!o));
  return owners.size === 1 ? [...owners][0] : undefined;
}
