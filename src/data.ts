import { Graph, field } from "./graph.js";
import { TRUST_WORDS, type Edge, type KNode } from "./model.js";
import { appsOf } from "./apps.js";
import { databasesOf } from "./databases.js";
import { appsBuilding, isLibrary, librariesOf } from "./shared.js";
import { linkTrust } from "./why.js";

// Which code reads and writes the same business data. `reads` and `writes` go from an app or code to the concept the
// data is about ("Standing order"), not to a table. Two apps on one database may share nothing in it, and two apps
// that write the same kind of data may each keep their own copy, so everything here is grouped by the database the
// data is in, as far as the map knows it. Pure: reads the graph, writes nothing.

const DATA_LINKS = new Set(["reads", "writes"]);
const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);
const unique = (xs: KNode[]) => [...new Map(xs.map((x) => [x.id, x])).values()].sort(byTitle);

/** One app or piece of code that touches a concept's data. Code that reads and writes it counts as writing. */
export interface Touch {
  node: KNode;
  writes: boolean;
  link: Edge;
  /** The app itself, or the apps the code belongs to; for a library, every app that builds it in. */
  apps: KNode[];
  /** Databases it uses, itself or through the libraries it builds in. Empty when nobody has recorded one. */
  databases: KNode[];
}

/** The part of a concept's data kept in one database, or in no recorded one. */
export interface Store {
  database: KNode | null;
  writers: Touch[];
  readers: Touch[];
  /** Apps on either side. */
  apps: KNode[];
  writingApps: KNode[];
}

export interface SharedData {
  concept: KNode;
  stores: Store[];
  apps: KNode[];
}

/** The libraries a piece of code builds in, through other libraries too. */
function librariesIn(g: Graph, id: string): string[] {
  const seen = new Set<string>([id]);
  const queue = [id];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    for (const e of g.edgesOf(at)) {
      if (e.type !== "depends_on" || e.from !== at || seen.has(e.to) || !g.live(e) || !isLibrary(g.byId.get(e.to))) continue;
      seen.add(e.to);
      queue.push(e.to);
    }
  }
  seen.delete(id);
  return [...seen];
}

/** The databases an app or code uses, itself or through the libraries it builds in. */
export function databasesReached(g: Graph, n: KNode): KNode[] {
  const through = n.type === "app" ? librariesOf(g, n.id).map((l) => l.id) : librariesIn(g, n.id);
  return unique([n.id, ...through].flatMap((id) => databasesOf(g, id)));
}

/** Everything that reads or writes a concept's data. Known-false links and nodes are left out. */
export function touchesOf(g: Graph, conceptId: string): Touch[] {
  const links = new Map<string, Edge>();
  for (const e of g.edgesOf(conceptId)) {
    if (!DATA_LINKS.has(e.type) || e.to !== conceptId || !g.live(e)) continue;
    if (!links.has(e.from) || e.type === "writes") links.set(e.from, e);
  }
  return [...links.values()]
    .map((link) => {
      const node = g.byId.get(link.from)!;
      const apps = node.type === "app" ? [node] : isLibrary(node) ? appsBuilding(g, node.id) : appsOf(g, node.id);
      return { node, link, writes: link.type === "writes", apps: unique(apps), databases: databasesReached(g, node) };
    })
    .sort((a, b) => byTitle(a.node, b.node));
}

/** A concept's data, by the database it is kept in. What has no database recorded comes last. */
export function storesOf(g: Graph, conceptId: string): Store[] {
  const touches = touchesOf(g, conceptId);
  const databases: (KNode | null)[] = unique(touches.flatMap((t) => t.databases));
  if (touches.some((t) => !t.databases.length)) databases.push(null);
  return databases.map((database) => {
    const here = touches.filter((t) => (database ? t.databases.some((d) => d.id === database.id) : !t.databases.length));
    const writers = here.filter((t) => t.writes);
    return { database, writers, readers: here.filter((t) => !t.writes), apps: unique(here.flatMap((t) => t.apps)), writingApps: unique(writers.flatMap((t) => t.apps)) };
  });
}

const most = (d: SharedData, of: (s: Store) => number) => Math.max(0, ...d.stores.map(of));

/** Every concept whose data something reads or writes: the most apps writing one store first, then the most apps. */
export function sharedData(g: Graph): SharedData[] {
  return g
    .ofType("concept")
    .filter((c) => c.status !== "contradicted")
    .map((concept) => {
      const stores = storesOf(g, concept.id);
      return { concept, stores, apps: unique(stores.flatMap((s) => s.apps)) };
    })
    .filter((d) => d.stores.length)
    .sort((a, b) => most(b, (s) => s.writingApps.length) - most(a, (s) => s.writingApps.length) || most(b, (s) => s.apps.length) - most(a, (s) => s.apps.length) || byTitle(a.concept, b.concept));
}

/** Stores something reads and nothing on the map writes. Not raised while a writer's own database is unrecorded: it may be this one. */
export function unwritten(g: Graph, conceptId: string): Store[] {
  const stores = storesOf(g, conceptId);
  if (stores.some((s) => !s.database && s.writers.length)) return [];
  const anyWriter = stores.some((s) => s.writers.length);
  // Readers with no database recorded may be reading a store that is written, so they only count when none is.
  return stores.filter((s) => s.readers.length && !s.writers.length && (s.database || !anyWriter));
}

export interface DataReach {
  concept: KNode;
  /** The changed code that writes it. */
  by: KNode[];
  /** Everything else that reads or writes it in the same database, or in one nobody has recorded (`unsure`). */
  others: (Touch & { unsure: boolean })[];
}

/** What a change to some code reaches through the data it writes. Code that keeps its own copy elsewhere is left out. */
export function dataReach(g: Graph, ids: Set<string>): DataReach[] {
  const out: DataReach[] = [];
  for (const concept of g.ofType("concept").sort(byTitle)) {
    const touches = touchesOf(g, concept.id);
    const mine = touches.filter((t) => t.writes && ids.has(t.node.id));
    if (!mine.length) continue;
    const others = touches
      .filter((t) => !ids.has(t.node.id))
      .flatMap((t) => {
        const same = mine.some((m) => m.databases.some((d) => t.databases.some((x) => x.id === d.id)));
        const unsure = !same && mine.some((m) => !m.databases.length || !t.databases.length);
        return same || unsure ? [{ ...t, unsure }] : [];
      });
    if (others.length) out.push({ concept, by: mine.map((m) => m.node), others });
  }
  return out;
}

const names = (xs: KNode[]) => xs.map((x) => x.title).join(", ");

/** "TradeDesk/orders (Trade desk)": the code and whose it is. */
export const touchName = (t: Touch): string => (t.node.type === "app" || !t.apps.length || names(t.apps) === t.node.title ? t.node.title : `${t.node.title} (${names(t.apps)})`);

/** "Price book pages (Price book) reads Wholesale price tier. Unreviewed link, inferred." */
export function dataReachLine(d: DataReach, t: DataReach["others"][number]): string {
  const trust = `${TRUST_WORDS[linkTrust(t.link.status)]} link${t.link.evidence === "inferred" ? ", inferred" : ""}`;
  return `${touchName(t)} ${t.writes ? "also writes" : "reads"} ${d.concept.title}. ${trust}.${t.unsure ? " Whether it is the same database isn't recorded." : ""}`;
}

/** For the CLI: who reads and writes each kind of data, one concept or all of them. */
export function dataText(g: Graph, conceptId?: string): string {
  const all = sharedData(g).filter((d) => !conceptId || d.concept.id === conceptId);
  if (!all.length) {
    const c = conceptId ? g.byId.get(conceptId) : undefined;
    if (conceptId && !c) return `No node "${conceptId}".`;
    if (c && c.type !== "concept") return `${c.title} is not a concept. Data is recorded on the concept it is about, like "Standing order".`;
    return `Nothing is recorded reading or writing ${c ? c.title : "any data"} yet. Link the code to the concept the data is about with \`reads\` or \`writes\`.`;
  }
  const out: string[] = [];
  for (const { concept, stores } of all) {
    out.push(`${concept.title}  ${concept.id}  [${TRUST_WORDS[g.trust(concept.id)]}]`);
    if (field(concept, "definition")) out.push(`  ${field(concept, "definition")}`);
    const kept = stores.filter((s) => s.database);
    const written = kept.filter((s) => s.writers.length);
    if (written.length > 1) out.push(`  Written in ${written.length} databases: ${written.map((s) => s.database!.title).join(", ")}. These may be separate copies.`);
    const missing = new Set(unwritten(g, concept.id).map((s) => s.database?.id));
    for (const s of stores) {
      const shared = s.writingApps.length > 1 ? `: ${s.writingApps.length} apps write it` : s.apps.length > 1 ? `: ${s.apps.length} apps share it` : "";
      out.push(`  ${s.database?.title ?? "Database not recorded"}${s.database ? shared : ""}`);
      if (s.writers.length) out.push(`    Written by: ${s.writers.map(touchName).join(", ")}`);
      else if (missing.has(s.database?.id)) out.push("    Nothing on the map writes it here.");
      if (s.readers.length) out.push(`    Read by: ${s.readers.map(touchName).join(", ")}`);
    }
    out.push("");
  }
  return out.join("\n").trimEnd();
}
