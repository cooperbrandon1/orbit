import { Graph } from "./graph.js";
import type { Edge, KNode } from "./model.js";
import { appsOf } from "./apps.js";
import { databasesOf } from "./databases.js";
import { falseSentence, trustWord, wrongSentence } from "./commands.js";
import { wrongs, type Wrong } from "./decisions.js";

// Shared code: a library (`library: true`) built into the code of two or more apps. A library never runs on its own:
// an include file, a class library, a COM component. It runs inside whatever depends on it, so the apps that build it
// in are the apps whose code reaches it through `depends_on`, passing only through other libraries. Code another app
// serves over a call is that app's, not built in. Pure: reads the graph, writes nothing.

export const isLibrary = (n: KNode | undefined): boolean => n?.type === "implementation" && n.fields.library === true;

const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);

export interface Shared {
  node: KNode;
  /** Apps that build it in. `direct`: the app's own code depends on it, not only through another library. */
  apps: { app: KNode; direct: boolean }[];
  /** Apps it belongs to (`part_of`). One that other apps build in too is code they reach into. */
  belongsTo: KNode[];
  /** Code that depends on it directly. */
  usedBy: KNode[];
  /** Libraries it builds in itself. */
  builds: KNode[];
  /** Third parties and other code it depends on that run on their own. */
  calls: KNode[];
  databases: KNode[];
  /** Links from it recorded as known false: what it looks like it does and doesn't. */
  knownFalse: Edge[];
  /** What it does that somebody decided is wrong. */
  wrong: Wrong[];
  /**
   * Port order: 1 builds in no other library, 2 builds in only libraries of order 1, and so on. Porting in this order
   * means nothing is moved before what it builds in. Libraries that build each other in share an order and `cycle`.
   */
  order: number;
  cycle: boolean;
}

/** Libraries each library builds in directly, following live `depends_on` links. */
function libraryDeps(g: Graph, id: string): string[] {
  return g
    .edgesOf(id)
    .filter((e) => e.type === "depends_on" && e.from === id && g.follows(e, id) && isLibrary(g.byId.get(e.to)))
    .map((e) => e.to);
}

/** For every library, the apps that build it in and whether directly. */
function appsBuildingIn(g: Graph): Map<string, Map<string, boolean>> {
  const out = new Map<string, Map<string, boolean>>();
  const note = (lib: string, app: string, direct: boolean) => {
    if (!out.has(lib)) out.set(lib, new Map());
    const m = out.get(lib)!;
    m.set(app, m.get(app) || direct);
  };
  for (const lib of g.nodes.filter(isLibrary)) for (const a of appsOf(g, lib.id)) note(lib.id, a.id, true);
  for (const code of g.ofType("implementation")) {
    const apps = appsOf(g, code.id).filter((a) => a.type === "app");
    if (!apps.length) continue;
    // Walk through libraries only: what a library builds in is built into everything that builds it in.
    const seen = new Set([code.id]);
    let frontier = libraryDeps(g, code.id).map((id) => ({ id, direct: !isLibrary(code) }));
    while (frontier.length) {
      const next: typeof frontier = [];
      for (const f of frontier) {
        if (seen.has(f.id)) continue;
        seen.add(f.id);
        for (const a of apps) note(f.id, a.id, f.direct);
        for (const d of libraryDeps(g, f.id)) next.push({ id: d, direct: false });
      }
      frontier = next;
    }
  }
  return out;
}

/** The apps that build a library in, directly or through other libraries, and the app it belongs to. */
export function appsBuilding(g: Graph, id: string): KNode[] {
  return [...(appsBuildingIn(g).get(id)?.keys() ?? [])].map((a) => g.byId.get(a)!).sort(byTitle);
}

/** The libraries an app builds in, directly or through other libraries, including ones that belong to it. */
export function librariesOf(g: Graph, appId: string): KNode[] {
  return [...appsBuildingIn(g)].filter(([, apps]) => apps.has(appId)).map(([lib]) => g.byId.get(lib)!).sort(byTitle);
}

/** The ids of libraries two or more apps build in: what System draws as shared code. */
export function sharedIds(g: Graph): Set<string> {
  const out = new Set<string>();
  for (const [lib, apps] of appsBuildingIn(g)) if (apps.size >= 2 && g.byId.get(lib)?.status !== "contradicted") out.add(lib);
  return out;
}

/** Port order for every library, worked out over the libraries each builds in. */
function portOrder(g: Graph): Map<string, { order: number; cycle: boolean }> {
  const out = new Map<string, { order: number; cycle: boolean }>();
  const libs = g.nodes.filter(isLibrary).map((n) => n.id);
  // Strongly connected groups (Tarjan), so libraries that build each other in are ported together.
  let index = 0;
  const idx = new Map<string, number>(), low = new Map<string, number>(), stack: string[] = [], on = new Set<string>();
  const groupOf = new Map<string, string[]>();
  const visit = (v: string) => {
    idx.set(v, index); low.set(v, index); index++;
    stack.push(v); on.add(v);
    for (const w of libraryDeps(g, v)) {
      if (!idx.has(w)) { visit(w); low.set(v, Math.min(low.get(v)!, low.get(w)!)); }
      else if (on.has(w)) low.set(v, Math.min(low.get(v)!, idx.get(w)!));
    }
    if (low.get(v) === idx.get(v)) {
      const group: string[] = [];
      let w: string;
      do { w = stack.pop()!; on.delete(w); group.push(w); } while (w !== v);
      for (const m of group) groupOf.set(m, group);
    }
  };
  for (const v of libs) if (!idx.has(v)) visit(v);
  const orderOf = (v: string, path = new Set<string>()): number => {
    if (out.has(v)) return out.get(v)!.order;
    const group = groupOf.get(v) ?? [v];
    const outside = new Set(group.flatMap((m) => libraryDeps(g, m)).filter((d) => !group.includes(d)));
    const order = 1 + Math.max(0, ...[...outside].map((d) => orderOf(d, path)));
    const cycle = group.length > 1 || libraryDeps(g, v).includes(v);
    for (const m of group) out.set(m, { order, cycle });
    return order;
  };
  for (const v of libs) orderOf(v);
  return out;
}

/** Every library two or more apps build in, most apps first. */
export function sharedCode(g: Graph): Shared[] {
  const building = appsBuildingIn(g);
  const orders = portOrder(g);
  const ids = sharedIds(g);
  const out: Shared[] = [];
  for (const id of ids) {
    const node = g.byId.get(id)!;
    const deps = g.edgesOf(id).filter((e) => e.type === "depends_on" && e.from === id && g.follows(e, id)).map((e) => g.byId.get(e.to)!).filter(Boolean);
    out.push({
      node,
      apps: [...building.get(id)!].map(([a, direct]) => ({ app: g.byId.get(a)!, direct })).sort((x, y) => byTitle(x.app, y.app)),
      belongsTo: appsOf(g, id),
      usedBy: g.edgesOf(id).filter((e) => e.type === "depends_on" && e.to === id && g.follows(e, id)).map((e) => g.byId.get(e.from)!).sort(byTitle),
      builds: deps.filter(isLibrary).sort(byTitle),
      calls: deps.filter((n) => !isLibrary(n)).sort(byTitle),
      databases: databasesOf(g, id),
      knownFalse: g.edgesOf(id).filter((e) => e.from === id && e.status === "contradicted"),
      wrong: wrongs(g).filter((w) => w.ref && w.code.id === id),
      ...orders.get(id)!,
    });
  }
  return out.sort((a, b) => b.apps.length - a.apps.length || byTitle(a.node, b.node));
}

/**
 * For the CLI: every piece of shared code, what builds it in and what it builds in, what it looks like it does and
 * doesn't, and the order to port it in. Facts, not a score: which of these is the risk is a person's call.
 */
export function sharedText(g: Graph): string {
  const all = sharedCode(g);
  if (!all.length)
    return g.nodes.some(isLibrary)
      ? "No library is built into more than one app yet. A library becomes shared code when code in two or more apps depends on it."
      : "No libraries on the map. Mark code that runs only inside what builds it in (an include file, a class library, a COM component) with `library: true`, and link the code that builds it in with `depends_on`.";
  const names = (xs: KNode[]) => xs.map((x) => x.title).join(", ");
  const out = [`${all.length} ${all.length === 1 ? "library is" : "libraries are"} built into more than one app.`, ""];
  for (const s of all) {
    out.push(`${s.node.title}  ${s.node.id}  [${trustWord(g, s.node.id)}]`);
    const direct = s.apps.filter((a) => a.direct).map((a) => a.app);
    const through = s.apps.filter((a) => !a.direct).map((a) => a.app);
    out.push(`  Built into ${s.apps.length} apps: ${[names(direct), through.length ? `through other libraries: ${names(through)}` : ""].filter(Boolean).join("; ")}`);
    const others = s.apps.map((a) => a.app).filter((a) => !s.belongsTo.some((b) => b.id === a.id));
    if (s.belongsTo.length && others.length) out.push(`  Belongs to ${names(s.belongsTo)}; ${names(others)} ${others.length === 1 ? "reaches" : "reach"} into it.`);
    if (s.builds.length) out.push(`  Builds in: ${names(s.builds)}`);
    if (s.calls.length) out.push(`  Calls: ${names(s.calls)}`);
    if (s.databases.length) out.push(`  Keeps data in: ${names(s.databases)}`);
    for (const w of s.wrong) out.push(`  Known false: ${wrongSentence(g, w).replace(/`/g, "")}`);
    for (const e of s.knownFalse) out.push(`  Known false: ${falseSentence(g, e).replace(/\.$/, "")}.${e.note ? ` ${e.note}` : ""}`);
    out.push("");
  }
  const orders = [...new Set(all.map((s) => s.order))].sort((a, b) => a - b);
  out.push("Port order (nothing moves before what it builds in):");
  for (const o of orders) {
    const here = all.filter((s) => s.order === o).map((s) => s.node).sort(byTitle);
    const cycle = all.some((s) => s.order === o && s.cycle);
    out.push(`  ${o}. ${names(here)}${cycle ? " (some of these build each other in: move them together)" : ""}`);
  }
  return out.join("\n");
}
