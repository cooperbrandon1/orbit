import { Graph } from "./graph.js";
import type { KNode } from "./model.js";
import { appsOf } from "./apps.js";
import { serversOf } from "./servers.js";
import { appsBuilding, isLibrary } from "./shared.js";

// Who shares a database. A database sits under the apps and code that `uses` it. Apps are counted whether they use
// it themselves or only through code that belongs to them or a library they build in, since the question people ask is "which apps break if
// this database changes or goes down". Pure: reads the graph, writes nothing.

const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);
const live = (g: Graph, id: string) => g.edgesOf(id).filter((e) => e.type === "uses" && g.follows(e, id));

/** The databases an app or piece of code uses: its own links, and for an app, those of its code too. */
export function databasesOf(g: Graph, id: string): KNode[] {
  const out = new Map<string, KNode>();
  const own = (x: string) => live(g, x).filter((e) => e.from === x).map((e) => g.byId.get(e.to)).filter((n): n is KNode => !!n);
  for (const d of own(id)) out.set(d.id, d);
  if (g.byId.get(id)?.type === "app")
    for (const e of g.edgesOf(id)) if (e.type === "part_of" && e.to === id && g.follows(e, id)) for (const d of own(e.from)) out.set(d.id, d);
  return [...out.values()].sort(byTitle);
}

/** What uses a database: apps (directly, or through their code) and code, and the servers it runs on. */
export function usersOf(g: Graph, dbId: string): { apps: KNode[]; code: KNode[]; servers: KNode[] } {
  const here = live(g, dbId)
    .filter((e) => e.to === dbId)
    .map((e) => g.byId.get(e.from)!)
    .filter(Boolean);
  const code = here.filter((n) => n.type === "implementation").sort(byTitle);
  const apps = new Map<string, KNode>();
  for (const n of here) if (n.type === "app") apps.set(n.id, n);
  // A library runs inside the apps that build it in, so they use what it uses.
  for (const c of code) for (const a of isLibrary(c) ? appsBuilding(g, c.id) : appsOf(g, c.id)) apps.set(a.id, a);
  return { apps: [...apps.values()].sort(byTitle), code, servers: serversOf(g, dbId) };
}
