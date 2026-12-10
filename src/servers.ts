import { Graph } from "./graph.js";
import type { KNode } from "./model.js";
import { appsOf } from "./apps.js";

// What runs where. A server sits under the apps and code that `runs_on` it. Apps are counted whether they run on
// the server themselves or only through code that belongs to them, since people ask "which apps are on this box".

const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);
const live = (g: Graph, id: string) => g.edgesOf(id).filter((e) => e.type === "runs_on" && g.follows(e, id));

/** The servers an app or piece of code runs on. */
export function serversOf(g: Graph, id: string): KNode[] {
  return live(g, id)
    .filter((e) => e.from === id)
    .map((e) => g.byId.get(e.to)!)
    .filter(Boolean)
    .sort(byTitle);
}

/** What runs on a server: apps (directly, or through their code), code, and databases. */
export function runningOn(g: Graph, serverId: string): { apps: KNode[]; code: KNode[]; databases: KNode[] } {
  const here = live(g, serverId)
    .filter((e) => e.to === serverId)
    .map((e) => g.byId.get(e.from)!)
    .filter(Boolean);
  const code = here.filter((n) => n.type === "implementation").sort(byTitle);
  const apps = new Map<string, KNode>();
  for (const n of here) if (n.type === "app") apps.set(n.id, n);
  for (const c of code) for (const a of appsOf(g, c.id)) apps.set(a.id, a);
  return { apps: [...apps.values()].sort(byTitle), code, databases: here.filter((n) => n.type === "database").sort(byTitle) };
}
