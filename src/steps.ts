import { Graph, field, fieldList } from "./graph.js";
import type { Edge, KNode } from "./model.js";
import { matchesAny } from "./glob.js";
import { isLibrary } from "./shared.js";
import { appsOf, membersOf } from "./apps.js";
import { unreadIn } from "./fields.js";

// How a use case is done, step by step, and how often people were seen doing it. A step means nothing without its use
// case, so it is no node of its own. Most steps are read from the code, the logs and the database: those are in the use
// case's file under `read/`, written again whenever the code is read. A person can still describe steps on the use case
// itself, for an app whose code nobody has. One use case can be done in two apps (an old one and its replacement), so a
// step can say which app it is in, and each app's steps read as their own journey. Traffic is a dated observation: a
// count always carries the days it covers and where it was counted. Pure: reads the graph, writes nothing.

/** A table in a database on the map, written `trade-desk-db.tblTiers`. */
export interface Table {
  /** `database:trade-desk-db` */
  db: string;
  name: string;
}

export interface Step {
  id: string;
  title: string;
  /** What the person does, from their side. */
  person?: string;
  /** What the system does in answer. */
  system?: string;
  /** The app it happens in, when the use case happens in more than one. */
  app?: string;
  /** Off the main way through: it only happens sometimes. */
  sideTrip: boolean;
  /** When it happens, if it only happens sometimes: the words after "When", like "the case didn't come back". */
  when?: string;
  /** Read from the code or the logs. False when a person described it. */
  read: boolean;
  /** `code:<repo>/<path>#<symbol>`, the way `review.sources` writes it. */
  code: string[];
  /** What its code calls: ids of third parties and code on the map, or a plain name for something that isn't on it. */
  calls: string[];
  reads: Table[];
  changes: Table[];
  /** Web addresses the step is at, as they appear in the logs: `/tradedesk/orders/standing.asp`. */
  at: string[];
}

export const COUNTED = ["sessions", "visits", "requests"] as const;

export interface Traffic {
  source: string;
  from: string;
  to: string;
  counted: string;
  app?: string;
  /** Step id → count. */
  steps: Map<string, number>;
  /** Where people came from → count. */
  arrivesFrom: Map<string, number>;
}

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((x): x is string => typeof x === "string");
const maps = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRaw) : []);
const counts = (v: unknown) => new Map(Object.entries(isRaw(v) ? v : {}).filter((e): e is [string, number] => typeof e[1] === "number"));

/** `trade-desk-db.tblTiers`: everything up to the first dot is the database, and the rest is the table. */
export const tableOf = (ref: string): Table => {
  const cut = ref.indexOf(".");
  return cut < 0 ? { db: "", name: ref } : { db: `database:${ref.slice(0, cut)}`, name: ref.slice(cut + 1) };
};
export const tableName = (t: Table): string => `${t.db.replace(/^database:/, "")}.${t.name}`;

const toStep = (s: Raw, read: boolean): Step => ({
  id: str(s.id) ?? "",
  title: str(s.title) ?? "",
  person: str(s.person),
  system: str(s.system),
  app: str(s.app),
  sideTrip: s.side_trip === true || !!str(s.when),
  ...(str(s.when) ? { when: str(s.when) } : {}),
  read,
  code: list(s.code),
  calls: list(s.calls),
  reads: list(s.reads).map(tableOf),
  changes: list(s.changes).map(tableOf),
  at: list(s.at),
});

/** What the use case's own file says that its reading doesn't cover: the ways through it in other apps. */
const besideReading = (own: { app?: string }[], read: { app?: string }[]) => (s: { app?: string }) => !read.length || (!!s.app && read.every((r) => r.app && r.app !== s.app));

/** Its steps: read from the code first, then any a person described for an app nobody has read. */
export function stepsOf(n: KNode): Step[] {
  const read = maps(n.reading?.steps).map((s) => toStep(s, true));
  // Before readings had a folder of their own, a step read out of code was on the use case, marked `evidence: inferred`.
  const own = maps(n.fields.steps).map((s) => toStep(s, s.evidence === "inferred"));
  return [...read, ...own.filter(besideReading(own, read))];
}

const toTraffic = (t: Raw): Traffic => ({
  source: str(t.source) ?? "",
  from: str(t.from) ?? "",
  to: str(t.to) ?? "",
  counted: str(t.counted) ?? "",
  app: str(t.app),
  steps: counts(t.steps),
  arrivesFrom: counts(t.arrives_from),
});

export function trafficOf(n: KNode): Traffic[] {
  const read = maps(n.reading?.traffic).map(toTraffic), own = maps(n.fields.traffic).map(toTraffic);
  return [...read, ...own.filter(besideReading(own, read))];
}

/** The words and order of the steps a person described: changing one of those is changing what they said. */
export const statedSteps = (n: KNode) => maps(n.fields.steps).map((s) => toStep(s, s.evidence === "inferred")).filter((s) => !s.read).map(({ id, title, person, system, app, sideTrip }) => ({ id, title, person, system, app, sideTrip }));

/** Every step on the map by the web address it is at, so a count for one page isn't taken for a count of one step. */
const byAddress = new WeakMap<Graph, Map<string, Set<string>>>();
function atAddress(g: Graph): Map<string, Set<string>> {
  let had = byAddress.get(g);
  if (!had) {
    had = new Map();
    for (const u of g.ofType("use_case")) for (const s of stepsOf(u)) for (const a of s.at) had.set(a.toLowerCase(), (had.get(a.toLowerCase()) ?? new Set()).add(`${u.id} ${s.id}`));
    byAddress.set(g, had);
  }
  return had;
}
/** How many steps share the busiest address a step is at, itself included. The web logs show the page, not the button. */
export const sharingPage = (g: Graph, s: Step): number => Math.max(1, ...s.at.map((a) => atAddress(g).get(a.toLowerCase())?.size ?? 1));

// ---------------------------------------------------------------- validate

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** `stamp` is from when people confirmed steps. It is still accepted and does nothing. */
const STEP_KEYS = ["id", "title", "person", "system", "app", "side_trip", "when", "evidence", "stamp", "code", "calls", "reads", "changes", "at"];
const TRAFFIC_KEYS = ["source", "from", "to", "counted", "app", "steps", "arrives_from"];
const CODE_REF = /^code:[^/\s]+\/\S/;
const listOfText = (v: unknown) => v == null || (Array.isArray(v) && v.every((x) => typeof x === "string"));

export interface StepProblem {
  level: "error" | "warning";
  message: string;
}

/**
 * What is wrong with the steps and traffic a person wrote on a use case, or with its reading when `reading` is set.
 * `typeOf` gives the type of another node, or undefined.
 */
export function stepProblems(n: KNode, typeOf: (id: string) => string | undefined, reading = false): StepProblem[] {
  const out: StepProblem[] = [];
  const err = (message: string) => out.push({ level: "error", message });
  const warn = (message: string) => out.push({ level: "warning", message });
  const { steps, traffic } = reading ? { steps: n.reading?.steps, traffic: n.reading?.traffic } : n.fields;
  if (reading && n.reading) {
    if (!DAY.test(n.reading.on)) err("A reading needs `read`: the day the code was read, like 2026-12-24.");
    for (const [repo, commit] of Object.entries(n.reading.commits)) if (!/^[0-9a-f]{7,40}$/i.test(commit)) err(`\`commits.${repo}\` is the commit that was read, in quotes, like "3f2a9c1".`);
    for (const a of n.reading.nothing_in) if (typeOf(a) !== "app") err(`\`nothing_in\` names ${a}, which isn't an app on the map.`);
    if (steps == null && !n.reading.nothing_in.length) err("A reading needs `steps`, or `nothing_in` with the apps whose code doesn't do this.");
  }
  if (steps == null && traffic == null) return out;
  if (n.type !== "use_case") {
    err(`Only use cases have \`${steps != null ? "steps" : "traffic"}\`.`);
    return out;
  }
  const apps = n.links.filter((l) => l.type === "happens_in" && l.status !== "contradicted").map((l) => l.to);
  const appProblem = (where: string, app: unknown) => {
    if (app == null) return;
    if (typeof app !== "string" || typeOf(app) !== "app") err(`${where}: \`app\` is the id of an app on the map, like app:online-shop.`);
    else if (!apps.includes(app)) warn(`${where} is in ${app}, but this use case has no \`happens_in\` link to it.`);
  };

  if (steps != null && (!Array.isArray(steps) || !steps.every(isRaw))) err("`steps` is a list, in order, and each step has an `id` and a `title`.");
  else if (steps != null) {
    const ids = new Set<string>();
    const begun = new Set<string>();
    for (const [i, s] of (steps as Raw[]).entries()) {
      const id = str(s.id);
      const where = `Step ${id ?? i + 1}`;
      if (!id || !SLUG.test(id)) err(`Step ${i + 1} needs an \`id\` in lower-case-words.`);
      else if (ids.has(id)) err(`Two steps have the id ${id}.`);
      else ids.add(id);
      if (!str(s.title)) err(`${where} needs a \`title\`: what the person is doing.`);
      for (const k of ["person", "system", "when"]) if (s[k] != null && typeof s[k] !== "string") err(`${where}: \`${k}\` is text.`);
      if (s.side_trip != null && typeof s.side_trip !== "boolean") err(`${where}: \`side_trip\` is true or false.`);
      const read = reading || s.evidence === "inferred";
      if (reading && s.evidence != null) err(`${where}: leave \`evidence\` out. Everything in a reading was read from the code.`);
      else if (s.evidence != null && s.evidence !== "inferred") err(`${where}: \`evidence\` is only \`inferred\`. Leave it out when a person said it.`);
      if (!listOfText(s.code) || list(s.code).some((c) => !CODE_REF.test(c))) err(`${where}: \`code\` is a list like [code:shop/src/Cart.cs#AddLine].`);
      if (read && !list(s.code).length && !list(s.at).length) err(`${where} needs \`code\` or \`at\`: what it was read from.`);
      if (!listOfText(s.at) || list(s.at).some((a) => !a.startsWith("/"))) err(`${where}: \`at\` is a list of addresses that start with /, without the site's name.`);
      else if (list(s.at).some((a) => /[?#]/.test(a))) err(`${where}: leave out everything from the \`?\` in \`at\`. What follows it is often about a person.`);
      for (const k of ["reads", "changes"]) {
        if (!listOfText(s[k])) err(`${where}: \`${k}\` is a list of tables, like [trade-desk-db.tblTiers].`);
        else for (const t of list(s[k])) {
          const table = tableOf(t);
          if (!table.db || !table.name) err(`${where}: \`${k}\` names ${t}. Write the database first: trade-desk-db.${t || "tblTiers"}.`);
          else if (typeOf(table.db) !== "database") err(`${where}: \`${k}\` names ${t}, and there is no ${table.db} on the map. Add the database first; a name for it is enough.`);
        }
      }
      if (!listOfText(s.calls)) err(`${where}: \`calls\` is a list, like [integration:paygate].`);
      else for (const c of list(s.calls)) {
        const type = typeOf(c);
        if (type && type !== "integration" && type !== "implementation") err(`${where} calls ${c}. \`calls\` is for third parties and other code.`);
        else if (!type && /^[a-z_]+:\S+$/.test(c)) err(`${where} calls ${c}, which isn't on the map. If nobody knows what it is yet, write its name in plain words.`);
      }
      appProblem(where, s.app);
      if (s.app == null && apps.length > 1) warn(`${where} doesn't say which app it is in, and this use case happens in ${apps.length}. Add \`app\`.`);
      const app = str(s.app) ?? "", sometimes = s.side_trip === true || !!str(s.when);
      if (sometimes && !begun.has(app)) err(`${where} only happens sometimes, so it comes after the step it happens from.`);
      begun.add(app);
      // A misspelled `evidence` would pass a guess off as a step somebody described.
      for (const u of unreadIn(Object.keys(s), STEP_KEYS, "steps[].")) {
        const [name, meant] = [u.path, u.meant ?? ""].map((p) => p.replace("steps[].", ""));
        if (u.holdsBack && !reading) err(`${where}: Orbit doesn't read \`${name}\`. Did you mean \`${meant}\`? Without it this step reads as something a person described.`);
        else warn(`${where}: Orbit doesn't read \`${name}\`. ${meant ? `Did you mean \`${meant}\`?` : `A step has ${STEP_KEYS.filter((k) => k !== "stamp").join(", ")}; start a field of your own with \`x-\`.`}`);
      }
    }
  }

  if (traffic != null && (!Array.isArray(traffic) || !traffic.every(isRaw))) err("`traffic` is a list, and each entry has `source`, `from`, `to`, `counted` and `steps`.");
  else if (traffic != null) {
    const known = new Map(stepsOf(n).map((s) => [s.id, s]));
    for (const [i, t] of (traffic as Raw[]).entries()) {
      const where = `traffic[${i}]`;
      if (!str(t.source)) err(`${where} needs a \`source\`: where it was counted, like "Web server logs".`);
      const from = str(t.from) ?? "", to = str(t.to) ?? "";
      if (!DAY.test(from) || !DAY.test(to)) err(`${where} needs \`from\` and \`to\`, the days it covers, like 2026-11-01. A count with no dates misleads whoever reads it later.`);
      else if (from > to) err(`${where}: \`from\` is after \`to\`.`);
      if (!(COUNTED as readonly unknown[]).includes(t.counted)) err(`${where}: \`counted\` is ${COUNTED.join(", ")}.`);
      appProblem(where, t.app);
      for (const k of ["steps", "arrives_from"]) {
        const v = t[k];
        if (v == null) {
          if (k === "steps") err(`${where} needs \`steps\`: a count for each step id.`);
          continue;
        }
        if (!isRaw(v) || !Object.values(v).every((x) => Number.isInteger(x) && (x as number) >= 0)) err(`${where}: \`${k}\` holds whole numbers by ${k === "steps" ? "step id" : "name"}.`);
      }
      for (const id of Object.keys(isRaw(t.steps) ? t.steps : {})) {
        const s = known.get(id);
        if (!s) err(`${where} counts ${id}, which is not a step here.`);
        else if (s.app && str(t.app) !== s.app) err(`${where} counts ${id}, which is in ${s.app}. Give the entry \`app: ${s.app}\`.`);
      }
      if (Object.keys(isRaw(t.arrives_from) ? t.arrives_from : {}).some((k) => /[?#]/.test(k))) err(`${where}: leave out everything from the \`?\` in \`arrives_from\`. What follows it is often about a person.`);
      for (const u of unreadIn(Object.keys(t), TRAFFIC_KEYS)) warn(`${where}: Orbit doesn't read \`${u.path}\`. An entry has ${TRAFFIC_KEYS.join(", ")}; start a field of your own with \`x-\`.`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- journeys

export interface JourneyStep extends Step {
  /** Its place on the main way through; a side trip has none. */
  n: number | null;
  count: number | null;
  /** How many steps share the page it is counted on. More than one, and the count is for all of them together. */
  sharing: number;
  /** Code nodes its files belong to. */
  nodes: KNode[];
}

/** One thing the code behind the steps uses, and which steps' code uses it. */
export interface Behind {
  node: KNode;
  steps: string[];
  /** Data only: the steps whose code changes it, not just reads it. */
  writes?: string[];
  /** Rules only: why the code doesn't enforce it, when that has been recorded as known false. */
  wrong?: string;
}

export interface Journey {
  app: KNode | null;
  /** The day its steps were read from the code, or null when a person described them. */
  read: string | null;
  steps: JourneyStep[];
  /** The most recent count for this app. */
  traffic: Traffic | null;
  /** Code the steps run and what that code builds in and calls. */
  needs: Behind[];
  /** Business data that code reads and writes, and the databases it keeps data in. */
  data: Behind[];
  /** Rules that code enforces, and any it looks like it enforces and doesn't. */
  rules: Behind[];
}

/** A file in a repo, and the function or class in it when the source names one. */
export interface Place {
  repo: string;
  path: string;
  symbol?: string;
}

const REF = /^code:([^/]+)\/([^#]+)(?:#(.+))?/;
export const refOf = (code: string): Place | null => {
  const m = code.match(REF);
  return m ? { repo: m[1], path: m[2], ...(m[3] ? { symbol: m[3] } : {}) } : null;
};
const refsOf = (s: Step): Place[] => s.code.map(refOf).filter((r) => !!r);
/** Whether two sources point at the same code. A symbol only tells two places apart when both sides name one. */
export function sameCode(a: string, b: string): boolean {
  const [x, y] = [refOf(a), refOf(b)];
  return !!x && !!y && x.repo === y.repo && x.path === y.path && (!x.symbol || !y.symbol || x.symbol === y.symbol);
}

/** Whether some files are one node's code. */
const holds = (n: KNode, r: Place) => field(n, "repo") === r.repo && matchesAny(r.path, fieldList(n, "paths"));
/** File → the code nodes that hold it. A map of twenty apps asks for the same few thousand files over and over. */
const holding = new WeakMap<Graph, { byRepo: Map<string, KNode[]>; found: Map<string, KNode[]> }>();
/** The code nodes that hold a file, the one whose paths are closest to it first. */
export function nodesHolding(g: Graph, place: Place): KNode[] {
  let had = holding.get(g);
  if (!had) {
    const byRepo = new Map<string, KNode[]>();
    for (const n of g.ofType("implementation")) {
      const repo = field(n, "repo");
      if (repo && n.status !== "contradicted") byRepo.set(repo, [...(byRepo.get(repo) ?? []), n]);
    }
    holding.set(g, (had = { byRepo, found: new Map() }));
  }
  const key = `${place.repo}/${place.path}`;
  const known = had.found.get(key);
  if (known) return known;
  const longest = (n: KNode) => Math.max(0, ...fieldList(n, "paths").filter((p) => matchesAny(place.path, [p])).map((p) => p.length));
  const found = (had.byRepo.get(place.repo) ?? []).filter((n) => holds(n, place)).sort((a, b) => longest(b) - longest(a) || a.id.localeCompare(b.id));
  had.found.set(key, found);
  return found;
}
/** The code node a source points into. */
export function nodeAt(g: Graph, code: string): KNode | null {
  const place = refOf(code);
  return (place && nodesHolding(g, place)[0]) ?? null;
}

/** The code nodes a step's files belong to. */
const nodesBehind = (g: Graph, s: Step): KNode[] => [...new Set(refsOf(s).flatMap((r) => nodesHolding(g, r)))].sort((a, b) => a.id.localeCompare(b.id));

/**
 * Whether a link of some code is true of the files a step runs. A link that names no files is true of all of it, and a
 * symbol only tells two places apart when both sides name one.
 */
const trueOf = (e: Edge, files: Place[]): boolean =>
  !e.at?.length || e.at.map((a) => a.split("#")).some(([path, symbol]) => files.some((f) => f.path === path && (!symbol || !f.symbol || f.symbol === symbol)));

/**
 * What a step's files in one piece of code build in and call, going on through libraries, which run inside it. Each
 * comes with its links that count for the step: a library runs whole, whichever of its files is needed.
 */
function needsOf(g: Graph, code: KNode, files: Place[]): { node: KNode; links: Edge[] }[] {
  const seen = new Set([code.id]);
  const out: { node: KNode; links: Edge[] }[] = [];
  const queue = [code];
  for (let at = queue.shift(); at; at = queue.shift()) {
    const inside = at === code || isLibrary(at);
    // Other code it calls keeps its own data and calls.
    const links = inside ? g.edgesOf(at.id).filter((e) => e.from === at.id && (at !== code || trueOf(e, files))) : [];
    out.push({ node: at, links });
    for (const e of links) {
      const to = g.byId.get(e.to);
      if (e.type !== "depends_on" || !to || seen.has(to.id) || !g.live(e)) continue;
      seen.add(to.id);
      queue.push(to);
    }
  }
  return out;
}

/** How a use case is done, one journey per app, in the order the steps are written. */
export function journeysOf(g: Graph, useCase: KNode): Journey[] {
  const steps = stepsOf(useCase);
  return [...new Set(steps.map((s) => s.app))].map((appId) => {
    const traffic = trafficOf(useCase).filter((t) => t.app === appId).sort((a, b) => b.to.localeCompare(a.to))[0] ?? null;
    let n = 0;
    const here = steps
      .filter((s) => s.app === appId)
      .map((s): JourneyStep => ({ ...s, n: s.sideTrip ? null : ++n, count: traffic?.steps.get(s.id) ?? null, sharing: sharingPage(g, s), nodes: nodesBehind(g, s) }));
    const needs = new Map<string, Behind>(), data = new Map<string, Behind>(), rules = new Map<string, Behind>();
    const add = (to: Map<string, Behind>, node: KNode, step: string, writes = false, wrong?: string) => {
      const key = node.id + (wrong === undefined ? "" : " known false");
      const had: Behind = to.get(key) ?? { node, steps: [], ...(wrong === undefined ? {} : { wrong }) };
      if (!had.steps.includes(step)) had.steps.push(step);
      if (writes && !had.writes?.includes(step)) had.writes = [...(had.writes ?? []), step];
      to.set(key, had);
    };
    for (const s of here)
      for (const code of s.nodes)
        for (const x of needsOf(g, code, refsOf(s).filter((r) => holds(code, r)))) {
          add(needs, x.node, s.id);
          for (const e of x.links) {
            const to = g.byId.get(e.to);
            if (!to) continue;
            if (e.type === "enforces" && e.status === "contradicted") add(rules, to, s.id, false, e.note ?? "Recorded as known false.");
            if (!g.live(e)) continue;
            if (e.type === "reads" || e.type === "writes") add(data, to, s.id, e.type === "writes");
            if (e.type === "uses") add(data, to, s.id);
            if (e.type === "enforces") add(rules, to, s.id);
          }
        }
    return { app: (appId && g.byId.get(appId)) || null, read: here.some((s) => s.read) ? useCase.reading?.on ?? "" : null, steps: here, traffic, needs: [...needs.values()], data: [...data.values()], rules: [...rules.values()] };
  });
}

/** The words after "When": a name at the start keeps its capital, and "The" doesn't. */
/**
 * Whether some code is in an app nobody has read yet: people do things there, and no use case has steps in it. That no
 * step runs the code says nothing about it until somebody looks.
 */
export const inUnreadApp = (g: Graph, id: string): boolean =>
  appsOf(g, id).some((a) => {
    const { useCases } = membersOf(g, a.id);
    return useCases.length > 0 && !useCases.some((u) => u.reading?.nothing_in.includes(a.id) || stepsOf(u).some((s) => s.app === a.id || (!s.app && appsOf(g, u.id).length === 1)));
  });

export const whenWords = (when: string): string => when.replace(/\.$/, "").replace(/^(The|A|An|They|Their|It|Its|There|This|That|No|Nobody|Nothing|Someone|Somebody|Any|More|Fewer|Less|Only)\b/, (w) => w.toLowerCase());

/** "2. Check it was saved", or "When the case didn't come back: Charge for it". */
export const stepLabel = (s: Pick<JourneyStep, "n" | "title" | "when">): string =>
  s.n !== null ? `${s.n}. ${s.title}` : s.when ? `When ${whenWords(s.when)}: ${s.title}` : `Sometimes: ${s.title}`;

/** "Sessions counted from Web server logs, 2026-11-01 to 2026-11-30": what a count needs beside it. */
export const trafficNote = (t: Traffic): string => `${t.counted.charAt(0).toUpperCase()}${t.counted.slice(1)} counted from ${t.source}, ${t.from} to ${t.to}`;

/** Where a journey's steps came from, in words. */
export const journeyFrom = (j: Pick<Journey, "read">): string => (j.read === null ? "a person described it" : j.read ? `read from the code on ${j.read}` : "read from the code");

/** The steps for an agent or a terminal, as markdown list lines. */
export function journeyLines(j: Journey, g?: Graph): string[] {
  const out: string[] = [];
  const name = (id: string) => g?.byId.get(id)?.title ?? id;
  for (const s of j.steps) {
    const words = [s.person, s.system ? `The system: ${s.system}` : ""].filter(Boolean).join(" ");
    const count = s.count !== null && j.traffic ? `${s.count} ${j.traffic.counted}${s.sharing > 1 ? `, for a page ${s.sharing} steps share` : ""}` : "";
    const facts = [
      count,
      s.code.length ? s.code.map((c) => `\`${c.slice(5)}\``).join(", ") : "",
      s.calls.length ? `calls ${s.calls.map(name).join(", ")}` : "",
      s.reads.length ? `reads ${s.reads.map(tableName).join(", ")}` : "",
      s.changes.length ? `changes ${s.changes.map(tableName).join(", ")}` : "",
    ].filter(Boolean);
    out.push(`- ${stepLabel(s)}${words ? `: ${words}` : ""}${facts.length ? ` (${facts.join("; ")})` : ""}`);
  }
  if (j.traffic) out.push(`- ${trafficNote(j.traffic)}.`);
  return out;
}

export interface StepTouched {
  useCase: KNode;
  app: KNode | null;
  step: JourneyStep;
}

/** Steps whose own files are among the changed ones. */
export function stepsTouched(g: Graph, files: string[], repoName?: string): StepTouched[] {
  const changed = new Set(files.map((f) => f.replace(/\\/g, "/").replace(/^\.\//, "")));
  const hit = (s: Step) => refsOf(s).some((r) => (!repoName || r.repo === repoName) && changed.has(r.path));
  return g
    .ofType("use_case")
    .filter((u) => u.status !== "contradicted" && stepsOf(u).some(hit))
    .sort((a, b) => a.title.localeCompare(b.title))
    .flatMap((useCase) => journeysOf(g, useCase).flatMap((j) => j.steps.filter(hit).map((step) => ({ useCase, app: j.app, step }))));
}

/** "Place a standing order, in Trade desk: 1. Set up the order" */
export const touchedLine = (t: StepTouched): string => `${t.useCase.title}${t.app ? `, in ${t.app.title}` : ""}: ${stepLabel(t.step)}`;
