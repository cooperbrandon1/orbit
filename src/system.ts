import { Graph } from "./graph.js";
import { TRUST_WORDS, type Edge, type KNode, type Trust } from "./model.js";
import { linkTrust } from "./why.js";
import { isLibrary, sharedIds } from "./shared.js";

// The system view: who uses what, what runs where, what calls what, and which databases and code apps share. Personas,
// use cases, apps, servers, databases, third parties and shared code (a library two or more apps build in), with the
// links between them worked out from the map. Other code, rules and concepts stay out; code is how most of these links
// are known (an app runs on a server when its code does), and it is named as the way a link was found. Everything here is read-only and pure: the map draws it, and the CLI can print it.

export type Row = "people" | "use_cases" | "apps" | "shared" | "hosting";
/** `builds_in`: an app or shared code builds a library into itself, so it runs inside it and adds no call. */
export type Kind = "uses" | "in" | "runs_on" | "calls" | "data" | "builds_in";

export interface SysNode {
  id: string;
  row: Row;
  /** For an app: the server most of its code runs on, which System draws it inside. */
  home?: string;
}

/**
 * `a` needs `b`: a persona needs its use cases, a use case the app it happens in, an app its servers, the databases it
 * keeps data in (`data`), the shared code it builds in (`builds_in`) and what it calls; shared code needs what it
 * builds in, calls and keeps data in; a database needs the server it runs on.
 */
export interface SysLink {
  a: string;
  b: string;
  kind: Kind;
  trust: Trust;
  /** The code a link was worked out through, when it isn't a link someone wrote between the two directly. */
  via?: string[];
}

export interface SystemView {
  nodes: SysNode[];
  links: SysLink[];
}

const ROW: Record<string, Row> = { persona: "people", use_case: "use_cases", app: "apps", server: "hosting", database: "hosting", integration: "hosting" };
/** Weakest first. */
const ORDER: Trust[] = ["known-false", "needs-recheck", "unreviewed", "single-source", "reviewed"];
const rank = (t: Trust) => ORDER.indexOf(t);
const weakest = (...ts: Trust[]) => ts.reduce((a, b) => (rank(b) < rank(a) ? b : a), "reviewed" as Trust);

const live = (e: Edge) => e.status !== "contradicted";

/** The row a node sits in, or none when the view leaves it out. Code is in the view only when it is shared. */
const rowOf = (g: Graph, shared: Set<string>, id: string): Row | undefined => (shared.has(id) ? "shared" : ROW[g.byId.get(id)?.type ?? ""]);

export function systemView(g: Graph, shared: Set<string> = sharedIds(g)): SystemView {
  const nodes = g.nodes.filter((n) => (ROW[n.type] || shared.has(n.id)) && n.status !== "contradicted").map((n) => ({ id: n.id, row: rowOf(g, shared, n.id)! }));
  const shown = new Set(nodes.map((n) => n.id));
  const out = new Map<string, SysLink>();
  const add = (l: SysLink) => {
    if (!shown.has(l.a) || !shown.has(l.b) || l.a === l.b) return;
    const key = `${l.a}|${l.b}|${l.kind}`;
    const had = out.get(key);
    // A live link beats a known-false one; between live ones the better trusted wins.
    if (!had || rank(l.trust) > rank(had.trust)) out.set(key, l);
  };
  const edges = (type: string) => g.edges.filter((e) => e.type === type);

  // Written directly between two things in the view. Known-false ones stay, to be drawn as such.
  for (const e of edges("serves")) add({ a: e.to, b: e.from, kind: "uses", trust: linkTrust(e.status) });
  for (const e of edges("happens_in")) add({ a: e.from, b: e.to, kind: "in", trust: linkTrust(e.status) });
  for (const e of edges("runs_on")) if (["app", "database"].includes(g.byId.get(e.from)?.type ?? "")) add({ a: e.from, b: e.to, kind: "runs_on", trust: linkTrust(e.status) });
  for (const e of edges("uses")) if (g.byId.get(e.from)?.type === "app") add({ a: e.from, b: e.to, kind: "data", trust: linkTrust(e.status) });

  // Worked out through code. Known-false links are never followed.
  const appOf = new Map<string, Edge[]>();
  for (const e of edges("part_of")) if (live(e)) appOf.set(e.from, [...(appOf.get(e.from) ?? []), e]);
  const step = (e: Edge) => weakest(linkTrust(e.status), g.trust(e.from));

  // Each app through its code, and each piece of shared code through itself.
  const starts: { code: string; owner: string; base: Trust; via: string[] }[] = [];
  for (const [code, parts] of appOf)
    for (const p of parts) if (!shared.has(code)) starts.push({ code, owner: p.to, base: weakest(linkTrust(p.status), g.trust(code)), via: [code] });
  for (const id of shared) {
    starts.push({ code: id, owner: id, base: g.trust(id), via: [] });
    // The app it belongs to builds it in, whether or not that app's own code is on the map.
    for (const p of appOf.get(id) ?? []) add({ a: p.to, b: id, kind: "builds_in", trust: step(p) });
  }
  for (const { code, owner, base, via } of starts) {
    const v = (xs: string[]) => (xs.length ? { via: xs } : {});
    // Where its code runs.
    for (const r of edges("runs_on")) if (r.from === code && live(r)) add({ a: owner, b: r.to, kind: "runs_on", trust: weakest(base, linkTrust(r.status)), ...v(via) });
    // The databases its code keeps data in.
    for (const u of edges("uses")) if (u.from === code && live(u)) add({ a: owner, b: u.to, kind: "data", trust: weakest(base, linkTrust(u.status)), ...v(via) });
    // What its code builds in and calls: shared code, another app's code, or a third party, through any code that is
    // neither (code that belongs to no app, and libraries only this owner builds in).
    const seen = new Set([code]);
    let frontier: { id: string; trust: Trust; via: string[] }[] = [{ id: code, trust: base, via }];
    while (frontier.length) {
      const next: typeof frontier = [];
      for (const f of frontier)
        for (const d of edges("depends_on")) {
          if (d.from !== f.id || !live(d) || seen.has(d.to)) continue;
          seen.add(d.to);
          const target = g.byId.get(d.to);
          if (!target) continue;
          const t = weakest(f.trust, linkTrust(d.status));
          if (target.type === "integration") add({ a: owner, b: target.id, kind: "calls", trust: t, ...v(f.via) });
          else if (shared.has(target.id)) add({ a: owner, b: target.id, kind: "builds_in", trust: weakest(t, g.trust(target.id)), ...v(f.via) });
          else if (appOf.has(target.id) && !isLibrary(target)) for (const q of appOf.get(target.id)!) add({ a: owner, b: q.to, kind: "calls", trust: weakest(t, step(q)), via: [...f.via, target.id] });
          else next.push({ id: target.id, trust: weakest(t, g.trust(target.id)), via: [...f.via, target.id] });
        }
      frontier = next;
    }
  }
  return { nodes: nodes.map((n) => (n.row === "apps" ? { ...n, ...homeOf(g, n.id) } : n)), links: [...out.values()] };
}

/**
 * The server an app is drawn inside: the one most of its code runs on. An app linked to a server itself counts as
 * one piece of code there, so an app with no mapped code still has a home. Ties go to the server whose title sorts first.
 */
function homeOf(g: Graph, app: string): { home?: string } {
  const count = new Map<string, number>();
  const bump = (server: string) => count.set(server, (count.get(server) ?? 0) + 1);
  for (const e of g.edges) {
    if (!live(e)) continue;
    if (e.type === "runs_on" && e.from === app) bump(e.to);
    if (e.type === "part_of" && e.to === app)
      for (const r of g.edges) if (r.type === "runs_on" && r.from === e.from && live(r)) bump(r.to);
  }
  const title = (id: string) => g.byId.get(id)?.title ?? id;
  const best = [...count].filter(([id]) => g.byId.get(id)?.status !== "contradicted").sort((a, b) => b[1] - a[1] || title(a[0]).localeCompare(title(b[0])))[0];
  return best ? { home: best[0] } : {};
}

export interface Reach {
  id: string;
  /** The weakest trust on the best path there, counting the links and every node after the start. */
  trust: Trust;
  /** An app only some of whose code is hit: it calls into what went down, but keeps running. */
  partly?: true;
  /**
   * How far away, counted in calls: 0 for the start's own footprint (the app a use case happens in, the server that
   * app runs on, the apps on a server that goes down), 1 for one call across, and so on. Where something runs, and
   * what happens in it, add no distance; a call to another app or a third party adds one.
   */
  calls: number;
}

export interface Blast {
  /** What stops working if this goes down. */
  affected: Reach[];
  /** What this needs to work: everything whose going down would reach it. */
  reliesOn: Reach[];
}

/**
 * What stops working if one thing goes down, worked out at the level of code so a caller isn't taken down whole:
 * - code on a server that is down, in an app that is down, using a database that is down, or depending on code or a
 *   third party that is down, is hit;
 * - a database is down when it is the start or runs on a server that is down;
 * - an app is down when it is the start, runs on a server that is down, or uses a database that is down itself (nobody
 *   has said which of its parts need it, so all of them do); an app with some code hit is partly hit;
 * - a use case is hit when it happens in an app that is down, or code that realizes it is hit;
 * - a persona is hit when a use case serving them is.
 * Known-false links are never followed.
 */
type Hit = Omit<Reach, "calls">;

function impact(g: Graph, start: string, shared: Set<string>): Map<string, Hit> {
  const hit = new Map<string, Hit & { whole?: boolean }>();
  const s = g.byId.get(start);
  if (!s) return hit;
  hit.set(start, { id: start, trust: "reviewed", whole: s.type === "app" });
  const down = (id: string) => hit.get(id)?.whole || (hit.has(id) && g.byId.get(id)?.type !== "app");
  const propose = (id: string, trust: Trust, whole = false) => {
    const had = hit.get(id);
    if (had && rank(had.trust) >= rank(trust) && (had.whole || !whole)) return false;
    hit.set(id, { id, trust: had ? (rank(trust) > rank(had.trust) ? trust : had.trust) : trust, whole: whole || had?.whole });
    return true;
  };
  const edges = g.edges.filter(live);
  for (let changed = true; changed; ) {
    changed = false;
    for (const e of edges) {
      const from = g.byId.get(e.from), to = g.byId.get(e.to);
      if (!from || !to) continue;
      const via = (id: string) => weakest(hit.get(id)!.trust, linkTrust(e.status));
      let ok = false;
      if (e.type === "runs_on" && hit.has(e.to)) ok = propose(e.from, weakest(via(e.to), g.trust(e.from)), from.type === "app");
      // A library runs inside what builds it in, so its app going down leaves the other apps' copies running.
      else if (e.type === "part_of" && down(e.to) && !isLibrary(from)) ok = propose(e.from, weakest(via(e.to), g.trust(e.from)));
      else if (e.type === "part_of" && hit.has(e.from)) ok = propose(e.to, weakest(via(e.from), g.trust(e.to)));
      else if (e.type === "depends_on" && hit.has(e.to) && down(e.to)) ok = propose(e.from, weakest(via(e.to), g.trust(e.from)));
      else if (e.type === "uses" && hit.has(e.to) && down(e.to)) ok = propose(e.from, weakest(via(e.to), g.trust(e.from)), from.type === "app");
      else if (e.type === "realizes" && hit.has(e.from)) ok = propose(e.to, weakest(via(e.from), g.trust(e.to)));
      else if (e.type === "happens_in" && down(e.to)) ok = propose(e.from, weakest(via(e.to), g.trust(e.from)));
      else if (e.type === "serves" && hit.has(e.from)) ok = propose(e.to, weakest(via(e.from), g.trust(e.to)));
      changed ||= ok;
    }
  }
  hit.delete(start);
  const out = new Map<string, Hit>();
  for (const [id, r] of hit) {
    const n = g.byId.get(id)!;
    if (!rowOf(g, shared, id)) continue;
    out.set(id, { id, trust: r.trust, ...(n.type === "app" && !r.whole ? { partly: true as const } : {}) });
  }
  return out;
}

const ROWS: Row[] = ["people", "use_cases", "apps", "shared", "hosting"];

/** Both directions for every node in the view, worked out once. */
/**
 * Calls from `start` to each of `ids`, walking the view's links (`a` needs `b`) forward for what the start relies on,
 * or backward for what needs it. Only nodes in `ids` are walked through. Something in `ids` no link path reaches
 * (it was reached through code alone) counts as one call further than the farthest that was.
 */
function callDistances(view: SystemView, start: string, ids: Set<string>, forward: boolean): Map<string, number> {
  const dist = new Map([[start, 0]]);
  const deque = [start];
  while (deque.length) {
    const at = deque.shift()!;
    for (const l of view.links) {
      if (l.trust === "known-false") continue;
      const [from, to] = forward ? [l.a, l.b] : [l.b, l.a];
      if (from !== at || !ids.has(to)) continue;
      const d = dist.get(at)! + (l.kind === "calls" ? 1 : 0);
      if (d < (dist.get(to) ?? Infinity)) {
        dist.set(to, d);
        // Free steps go first, so the first time a node is settled it is at its least distance.
        l.kind === "calls" ? deque.push(to) : deque.unshift(to);
      }
    }
  }
  const far = Math.max(0, ...[...dist.values()]) + 1;
  for (const id of ids) if (!dist.has(id)) dist.set(id, far);
  dist.delete(start);
  return dist;
}

export function blastAll(g: Graph, given?: SystemView): Map<string, Blast> {
  const shared = sharedIds(g);
  const view = given ?? systemView(g, shared);
  const hits = new Map(view.nodes.map((n) => [n.id, impact(g, n.id, shared)]));
  const affected = new Map<string, Reach[]>();
  for (const [src, m] of hits) {
    const d = callDistances(view, src, new Set(m.keys()), false);
    affected.set(src, [...m.values()].map((r) => ({ ...r, calls: d.get(r.id)! })));
  }
  const reliedOn = new Map<string, Hit[]>(view.nodes.map((n) => [n.id, []]));
  for (const [src, rs] of affected) for (const r of rs) reliedOn.get(r.id)?.push({ id: src, trust: r.trust });
  const relies = new Map<string, Reach[]>();
  for (const [id, rs] of reliedOn) {
    const d = callDistances(view, id, new Set(rs.map((r) => r.id)), true);
    relies.set(id, rs.map((r) => ({ ...r, calls: d.get(r.id)! })));
  }
  const order = (xs: Reach[]) =>
    xs.sort((a, b) => ROWS.indexOf(rowOf(g, shared, a.id)!) - ROWS.indexOf(rowOf(g, shared, b.id)!) || g.byId.get(a.id)!.title.localeCompare(g.byId.get(b.id)!.title));
  return new Map(view.nodes.map((n) => [n.id, { affected: order(affected.get(n.id)!), reliesOn: order(relies.get(n.id)!) }]));
}

export function blast(g: Graph, id: string): Blast {
  return blastAll(g).get(id) ?? { affected: [], reliesOn: [] };
}

/** For the CLI: one node's blast radius as plain text. */
export function blastText(g: Graph, id: string): string {
  const n: KNode | undefined = g.byId.get(id);
  if (!n) return `No node "${id}".`;
  if (!rowOf(g, sharedIds(g), id))
    return isLibrary(n)
      ? `${n.title} is built into only one app, so it isn't shared code. \`orbit affected\` gives the reach of a change to it.`
      : `${n.title} is not in the system view. Pick a persona, use case, app, shared code, server, database or third party.`;
  const b = blast(g, id);
  const breaks = rowOf(g, sharedIds(g), id) === "shared";
  const line = (r: Reach) => `    ${g.byId.get(r.id)!.title}${r.partly ? " (partly: some of its code needs it)" : ""}  [${TRUST_WORDS[r.trust]}]`;
  // Grouped by distance: its own footprint, one call across, and further.
  const tiers = (rs: Reach[]) =>
    (["Direct", "One call away", "Further"] as const).flatMap((label, i) => {
      const here = rs.filter((r) => Math.min(2, r.calls) === i);
      return here.length ? [`  ${label}:`, ...here.map(line)] : [];
    });
  const out = [n.title, ""];
  out.push(b.affected.length ? (breaks ? "Affected if it breaks:" : "Affected if it goes down:") : "Nothing recorded needs it.", ...tiers(b.affected));
  if (b.affected.length) out.push("");
  out.push(b.reliesOn.length ? "Relies on:" : "It relies on nothing recorded.", ...tiers(b.reliesOn));
  return out.join("\n");
}

// ------------------------------------------------------------------ picks
// What a pick lights in System. Its own footprint always; anything further out is the reader's choice, from a row of
// "Also show" boxes. Further out is reached from the pick's apps: a persona's are the apps its use cases happen in, a
// server's the apps on it, a database's the apps that use it, shared code's the apps that build it in. Worked out here,
// once per node, so the page only combines it with the boxes the reader has ticked.

/** The "Also show" boxes, in the order they are drawn. */
export const SHOW_KEYS = ["use_cases", "apps", "servers", "calls", "databases", "shared"] as const;
export type ShowKey = (typeof SHOW_KEYS)[number];
/** Ticked when a pick of that type is first made. */
export const SHOW_DEFAULT: Readonly<Record<string, readonly ShowKey[]>> = { app: ["servers", "calls", "shared"] };
/** The node type a box is about; calls can reach apps and third parties alike, so it has none. */
const KIND_TYPE: Partial<Record<ShowKey, string>> = { use_cases: "use_case", apps: "app", servers: "server", databases: "database", shared: "implementation" };

export interface ShowOption {
  key: ShowKey;
  /** Ticking it would light something new. */
  enabled: boolean;
  /** Not enabled because the pick already shows that kind (drawn ticked), rather than because there is none. */
  always: boolean;
}

export interface Pick {
  /** Always lit: the pick's own footprint. */
  base: string[];
  /** Shown faintly so the lines to what is lit can be drawn. */
  context: string[];
  /** What each box lights when ticked, and what then shows faintly to carry its lines. */
  add: Partial<Record<ShowKey, string[]>>;
  via: Partial<Record<ShowKey, string[]>>;
  options: ShowOption[];
}

/** Every node in the view, and what picking it lights. */
export function picksAll(g: Graph, view: SystemView): Map<string, Pick> {
  const links = view.links.filter((l) => l.trust !== "known-false");
  const outs = new Map<string, SysLink[]>(), ins = new Map<string, SysLink[]>();
  for (const l of links) {
    outs.set(l.a, [...(outs.get(l.a) ?? []), l]);
    ins.set(l.b, [...(ins.get(l.b) ?? []), l]);
  }
  const outOf = (id: string, kind: Kind) => (outs.get(id) ?? []).filter((l) => l.kind === kind).map((l) => l.b);
  const intoOf = (id: string, kind: Kind) => (ins.get(id) ?? []).filter((l) => l.kind === kind).map((l) => l.a);
  const typeOf = (id: string) => g.byId.get(id)?.type;
  const isType = (t: string) => (id: string) => typeOf(id) === t;

  /** Shared code an app or shared code builds in, through other shared code: code → the shared code passed through. */
  const builtIn = (from: string) => {
    const out = new Map<string, string[]>(), seen = new Set([from]);
    let frontier: [string, string[]][] = [[from, []]];
    while (frontier.length) {
      const next: [string, string[]][] = [];
      for (const [at, via] of frontier)
        for (const c of outOf(at, "builds_in"))
          if (!seen.has(c)) {
            seen.add(c);
            out.set(c, via);
            next.push([c, [...via, c]]);
          }
      frontier = next;
    }
    return out;
  };
  /** Apps that build shared code in, directly or through other shared code. */
  const buildersOf = (code: string) => {
    const apps = new Set<string>(), seen = new Set([code]);
    let frontier = [code];
    while (frontier.length) {
      const next: string[] = [];
      for (const at of frontier)
        for (const x of intoOf(at, "builds_in")) {
          if (seen.has(x)) continue;
          seen.add(x);
          isType("app")(x) ? apps.add(x) : next.push(x);
        }
      frontier = next;
    }
    return [...apps];
  };

  const footprint = (id: string) => {
    const base = new Set<string>(), context = new Set<string>();
    let apps: string[] = [];
    switch (typeOf(id)) {
      case "persona": {
        const ucs = outOf(id, "uses");
        ucs.forEach((u) => base.add(u));
        apps = [...new Set(ucs.flatMap((u) => outOf(u, "in")))];
        // Use cases are drawn around their apps, so those apps show faintly behind them.
        apps.forEach((a) => context.add(a));
        break;
      }
      case "use_case":
        [...outOf(id, "in"), ...intoOf(id, "uses")].forEach((x) => base.add(x));
        apps = outOf(id, "in");
        break;
      case "app":
        apps = [id];
        break;
      case "server":
        intoOf(id, "runs_on").forEach((x) => base.add(x));
        apps = intoOf(id, "runs_on").filter(isType("app"));
        break;
      case "database": {
        // Everything that keeps data in it, and the apps that build in shared code that does.
        const users = intoOf(id, "data");
        [...users, ...outOf(id, "runs_on")].forEach((x) => base.add(x));
        for (const c of users.filter(isType("implementation")))
          for (const a of buildersOf(c)) {
            base.add(a);
            (builtIn(a).get(c) ?? []).forEach((x) => base.add(x));
          }
        apps = [...base].filter(isType("app"));
        break;
      }
      case "implementation":
        [...intoOf(id, "builds_in"), ...outOf(id, "builds_in"), ...outOf(id, "calls"), ...outOf(id, "data")].forEach((x) => base.add(x));
        apps = buildersOf(id);
        apps.forEach((a) => base.add(a));
        break;
      case "integration": {
        const callers = intoOf(id, "calls");
        callers.forEach((x) => base.add(x));
        apps = [...new Set([...callers.filter(isType("app")), ...callers.filter(isType("implementation")).flatMap(buildersOf)])];
        apps.forEach((a) => base.add(a));
        break;
      }
    }
    return { base, context, apps };
  };

  const further = (apps: string[]) => {
    const add = Object.fromEntries(SHOW_KEYS.map((k) => [k, new Set<string>()])) as Record<ShowKey, Set<string>>;
    const via = Object.fromEntries(SHOW_KEYS.map((k) => [k, new Set<string>()])) as Record<ShowKey, Set<string>>;
    for (const a of apps) {
      add.apps.add(a);
      for (const u of intoOf(a, "in")) add.use_cases.add(u);
      for (const sv of outOf(a, "runs_on")) add.servers.add(sv);
      for (const c of [...outOf(a, "calls"), ...intoOf(a, "calls")]) add.calls.add(c);
      for (const d of outOf(a, "data")) add.databases.add(d);
      for (const [c, through] of builtIn(a)) {
        add.shared.add(c);
        through.forEach((x) => via.shared.add(x));
        // A database or a third party the app reaches only through shared code: that code shows faintly, carrying the line.
        for (const d of outOf(c, "data")) {
          add.databases.add(d);
          [...through, c].forEach((x) => via.databases.add(x));
        }
        for (const t of outOf(c, "calls")) {
          add.calls.add(t);
          [...through, c].forEach((x) => via.calls.add(x));
        }
      }
    }
    return { add, via };
  };

  const out = new Map<string, Pick>();
  for (const n of view.nodes) {
    const id = n.id;
    const { base, context, apps } = footprint(id);
    const { add, via } = further(apps);
    const t = typeOf(id);
    const has = (k: ShowKey) => [...base].some((x) => typeOf(x) === KIND_TYPE[k]);
    // Every box, always in the same place. One that would light nothing new is disabled: ticked when the pick already
    // shows that kind (a persona's use cases, a server's apps), unticked when there is none to show.
    const options = SHOW_KEYS.map((key) => {
      const fixed = t === "persona" && key === "use_cases";
      const enabled = !fixed && [...add[key]].some((x) => x !== id && !base.has(x));
      return { key, enabled, always: !enabled && (fixed || t === KIND_TYPE[key] || has(key)) };
    });
    const offered = (k: ShowKey) => options.find((o) => o.key === k)!.enabled;
    const keep = (m: Record<ShowKey, Set<string>>) => Object.fromEntries(SHOW_KEYS.filter((k) => offered(k) && m[k].size).map((k) => [k, [...m[k]]]));
    out.set(id, { base: [...base], context: [...context], add: keep(add), via: keep(via), options });
  }
  return out;
}

/** What one pick lights, given the boxes ticked for its type: lit, and shown faintly. */
export function lit(p: Pick, ticked: Iterable<ShowKey>): { near: Set<string>; context: Set<string> } {
  const near = new Set(p.base), context = new Set(p.context);
  for (const k of ticked) {
    p.add[k]?.forEach((x) => near.add(x));
    p.via[k]?.forEach((x) => context.add(x));
  }
  for (const x of near) context.delete(x);
  return { near, context };
}
