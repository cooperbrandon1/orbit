import { Graph, field, fieldList } from "./graph.js";
import { isInferred, type KNode, type Stamp } from "./model.js";
import { asStamp } from "./load.js";
import { matchesAny } from "./glob.js";
import { databasesReached } from "./data.js";
import { isLibrary } from "./shared.js";
import { unreadIn } from "./fields.js";

// How a use case is done, step by step, and how often people were seen doing it. Steps live on the use case: a step
// means nothing without its journey. One use case can be done in two apps (an old one and its replacement), so a step
// can say which app it is in, and each app's steps read as their own journey. Traffic is a dated observation: a count
// always carries the days it covers and where it was counted. Pure: reads the graph, writes nothing.

export interface Step {
  id: string;
  title: string;
  /** What the person does, from their side. */
  person?: string;
  /** What the system does in answer. */
  system?: string;
  /** The app it happens in, when the use case happens in more than one. */
  app?: string;
  /** Off the main way through: something people may do from the step before it. */
  sideTrip: boolean;
  /** Read out of code or logs by an agent, and nobody has said it is right yet. */
  inferred: boolean;
  /** Who said a step read out of code or logs is right, and when. Its `evidence: inferred` stays: that is where it came from. */
  stamp?: Stamp;
  /** `code:<repo>/<path>#<symbol>`, the way `review.sources` writes it. */
  code: string[];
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

/** A stamp with no name or no day settles nothing; validate says what it lacks. */
const signed = (v: unknown): boolean => {
  const stamp = asStamp(v);
  return !!stamp?.by && /^\d{4}-\d{2}-\d{2}$/.test(stamp.on);
};

export const stepsOf = (n: KNode): Step[] =>
  maps(n.fields.steps).map((s) => ({
    id: str(s.id) ?? "",
    title: str(s.title) ?? "",
    person: str(s.person),
    system: str(s.system),
    app: str(s.app),
    sideTrip: s.side_trip === true,
    inferred: s.evidence === "inferred" && !signed(s.stamp),
    ...(signed(s.stamp) ? { stamp: asStamp(s.stamp)! } : {}),
    code: list(s.code),
    at: list(s.at),
  }));

export const trafficOf = (n: KNode): Traffic[] =>
  maps(n.fields.traffic).map((t) => ({
    source: str(t.source) ?? "",
    from: str(t.from) ?? "",
    to: str(t.to) ?? "",
    counted: str(t.counted) ?? "",
    app: str(t.app),
    steps: counts(t.steps),
    arrivesFrom: counts(t.arrives_from),
  }));

/** What a person vouches for in a step: its words. Where the code is can move freely. */
const saidOf = ({ id, title, person, system, app, sideTrip }: Step) => ({ id, title, person, system, app, sideTrip });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The words and order of the steps a person stands behind, leaving out any whose id is in `except`. */
export const statedSteps = (n: KNode, except: string[] = []) => stepsOf(n).filter((s) => !s.inferred && !except.includes(s.id)).map(saidOf);

/** What a change did to who stands behind the steps. */
export function stampChanges(a: KNode, b: KNode): { stamped: Step[]; confirmed: string[]; edited: Step[]; deleted: Step[]; drafted: string[] } {
  const before = new Map(stepsOf(a).map((s) => [s.id, s]));
  const steps = stepsOf(b).filter((s) => s.stamp);
  const was = (s: Step) => before.get(s.id);
  const stamped = steps.filter((s) => !same(was(s)?.stamp, s.stamp));
  const kept = (s: Step) => !!was(s) && same(saidOf(was(s)!), saidOf(s));
  return {
    stamped,
    // Said to be right as they stood: a review of the step, not an edit.
    confirmed: stamped.filter(kept).map((s) => s.id),
    // Reworded under a call somebody made on the old words.
    edited: steps.filter((s) => !stamped.includes(s) && !kept(s)),
    deleted: [...before.values()].filter((s) => s.stamp && !stepsOf(b).some((x) => x.id === s.id)),
    // New or reworded, read out of code or logs, and nobody has said yes to it yet.
    drafted: stepsOf(b).filter((s) => s.inferred && !s.stamp && !kept(s)).map((s) => s.id),
  };
}

// ---------------------------------------------------------------- validate

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const STEP_KEYS = ["id", "title", "person", "system", "app", "side_trip", "evidence", "stamp", "code", "at"];
const TRAFFIC_KEYS = ["source", "from", "to", "counted", "app", "steps", "arrives_from"];
const listOfText = (v: unknown) => v == null || (Array.isArray(v) && v.every((x) => typeof x === "string"));

export interface StepProblem {
  level: "error" | "warning";
  message: string;
}

/** What is wrong with the steps and traffic on one node. `typeOf` gives the type of another node, or undefined. */
export function stepProblems(n: KNode, typeOf: (id: string) => string | undefined): StepProblem[] {
  const out: StepProblem[] = [];
  const err = (message: string) => out.push({ level: "error", message });
  const warn = (message: string) => out.push({ level: "warning", message });
  const { steps, traffic } = n.fields;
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
      for (const k of ["person", "system"]) if (s[k] != null && typeof s[k] !== "string") err(`${where}: \`${k}\` is text.`);
      if (s.side_trip != null && typeof s.side_trip !== "boolean") err(`${where}: \`side_trip\` is true or false.`);
      if (s.evidence != null && s.evidence !== "inferred") err(`${where}: \`evidence\` is only \`inferred\`. Leave it out when a person said it.`);
      if (s.stamp != null) {
        if (!signed(s.stamp)) err(`${where}: a stamp needs \`by\` and \`on\` (the day, like 2026-11-25).`);
        if (s.evidence !== "inferred") err(`${where}: a stamp says who confirmed a step that was read out of code or logs. This one was described by a person, so take the stamp off.`);
        else if (isInferred(n)) err(`${where} is confirmed, but nobody has said the use case itself yet. Vouch for that first.`);
      }
      if (isInferred(n) && s.evidence !== "inferred") err(`${where}: nobody has said this use case yet, so its steps are \`evidence: inferred\` too.`);
      if (!listOfText(s.code) || list(s.code).some((c) => !/^code:[^/\s]+\/\S/.test(c))) err(`${where}: \`code\` is a list like [code:shop/src/Cart.cs#AddLine].`);
      if (s.evidence === "inferred" && !list(s.code).length && !list(s.at).length) err(`${where} was inferred, so it needs \`code\` or \`at\`: what it was read from.`);
      if (!listOfText(s.at) || list(s.at).some((a) => !a.startsWith("/"))) err(`${where}: \`at\` is a list of addresses that start with /, without the site's name.`);
      else if (list(s.at).some((a) => /[?#]/.test(a))) err(`${where}: leave out everything from the \`?\` in \`at\`. What follows it is often about a person.`);
      appProblem(where, s.app);
      if (s.app == null && apps.length > 1) warn(`${where} doesn't say which app it is in, and this use case happens in ${apps.length}. Add \`app\`.`);
      const app = str(s.app) ?? "";
      if (s.side_trip === true && !begun.has(app)) err(`${where} is a side trip, so it comes after the step people take it from.`);
      begun.add(app);
      // A misspelled `evidence` would pass a guess off as a step somebody described.
      for (const u of unreadIn(Object.keys(s), STEP_KEYS, "steps[].")) {
        const [name, meant] = [u.path, u.meant ?? ""].map((p) => p.replace("steps[].", ""));
        if (u.holdsBack) err(`${where}: Orbit doesn't read \`${name}\`. Did you mean \`${meant}\`? Without it this step reads as something a person described.`);
        else warn(`${where}: Orbit doesn't read \`${name}\`. ${meant ? `Did you mean \`${meant}\`?` : `A step has ${STEP_KEYS.join(", ")}; start a field of your own with \`x-\`.`}`);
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
  /** Code nodes its files belong to. */
  nodes: KNode[];
}

/** One thing the code behind the steps uses, and which steps' code uses it. */
export interface Behind {
  node: KNode;
  steps: string[];
  /** Data only: the code changes it, not just reads it. */
  writes?: boolean;
}

export interface Journey {
  app: KNode | null;
  steps: JourneyStep[];
  /** The most recent count for this app. */
  traffic: Traffic | null;
  /** Code the steps run and what that code builds in and calls. */
  needs: Behind[];
  /** Business data that code reads and writes, and the databases it keeps data in. */
  data: Behind[];
}

const REF = /^code:([^/]+)\/([^#]+)/;
const refOf = (code: string) => {
  const m = code.match(REF);
  return m ? { repo: m[1], path: m[2] } : null;
};

/** The code nodes a step's files belong to. */
function nodesBehind(g: Graph, s: Step): KNode[] {
  const refs = s.code.map(refOf).filter((r) => !!r);
  return g.ofType("implementation").filter((n) => n.status !== "contradicted" && refs.some((r) => field(n, "repo") === r.repo && matchesAny(r.path, fieldList(n, "paths"))));
}

/** What a piece of code builds in and calls, going on through libraries, which run inside it. */
function needsOf(g: Graph, code: KNode): KNode[] {
  const seen = new Map([[code.id, code]]);
  const queue = [code];
  for (let at = queue.shift(); at; at = queue.shift())
    for (const e of g.edgesOf(at.id)) {
      const to = g.byId.get(e.to);
      if (e.type !== "depends_on" || e.from !== at.id || !to || seen.has(to.id) || !g.live(e)) continue;
      seen.set(to.id, to);
      if (isLibrary(to)) queue.push(to);
    }
  return [...seen.values()];
}

/** How a use case is done, one journey per app, in the order the steps are written. */
export function journeysOf(g: Graph, useCase: KNode): Journey[] {
  const steps = stepsOf(useCase);
  return [...new Set(steps.map((s) => s.app))].map((appId) => {
    const traffic = trafficOf(useCase).filter((t) => t.app === appId).sort((a, b) => b.to.localeCompare(a.to))[0] ?? null;
    let n = 0;
    const here = steps
      .filter((s) => s.app === appId)
      .map((s): JourneyStep => ({ ...s, n: s.sideTrip ? null : ++n, count: traffic?.steps.get(s.id) ?? null, nodes: nodesBehind(g, s) }));
    const needs = new Map<string, Behind>(), data = new Map<string, Behind>();
    const add = (to: Map<string, Behind>, node: KNode, step: string, writes = false) => {
      const had = to.get(node.id) ?? { node, steps: [] };
      if (!had.steps.includes(step)) had.steps.push(step);
      if (writes) had.writes = true;
      to.set(node.id, had);
    };
    for (const s of here)
      for (const code of s.nodes)
        for (const x of needsOf(g, code)) {
          add(needs, x, s.id);
          // What the code itself and its libraries touch. Other code it calls keeps its own data.
          if (x.id !== code.id && !isLibrary(x)) continue;
          for (const e of g.edgesOf(x.id)) if ((e.type === "reads" || e.type === "writes") && e.from === x.id && g.live(e)) add(data, g.byId.get(e.to)!, s.id, e.type === "writes");
          if (x.id === code.id) for (const d of databasesReached(g, code)) add(data, d, s.id);
        }
    return { app: (appId && g.byId.get(appId)) || null, steps: here, traffic, needs: [...needs.values()], data: [...data.values()] };
  });
}

/** "2. Check it was saved", or "Side trip: Change or pause it". */
export const stepLabel = (s: Pick<JourneyStep, "n" | "title">): string => (s.n === null ? `Side trip: ${s.title}` : `${s.n}. ${s.title}`);

/** "Sessions counted from Web server logs, 2026-11-01 to 2026-11-30": what a count needs beside it. */
export const trafficNote = (t: Traffic): string => `${t.counted.charAt(0).toUpperCase()}${t.counted.slice(1)} counted from ${t.source}, ${t.from} to ${t.to}`;

/** The steps for an agent or a terminal, as markdown list lines. */
export function journeyLines(j: Journey): string[] {
  const out: string[] = [];
  for (const s of j.steps) {
    const words = [s.person, s.system ? `The system: ${s.system}` : ""].filter(Boolean).join(" ");
    const facts = [s.inferred ? "Inferred" : s.stamp ? `${s.stamp.by} confirmed it ${s.stamp.on}` : "", s.count !== null && j.traffic ? `${s.count} ${j.traffic.counted}` : "", s.code.length ? s.code.map((c) => `\`${c.slice(5)}\``).join(", ") : ""].filter(Boolean);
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
  const hit = (s: Step) => s.code.map(refOf).some((r) => r && (!repoName || r.repo === repoName) && changed.has(r.path));
  return g
    .ofType("use_case")
    .filter((u) => u.status !== "contradicted" && stepsOf(u).some(hit))
    .sort((a, b) => a.title.localeCompare(b.title))
    .flatMap((useCase) => journeysOf(g, useCase).flatMap((j) => j.steps.filter(hit).map((step) => ({ useCase, app: j.app, step }))));
}

/** "Place a standing order, in Trade desk: 1. Set up the order" */
export const touchedLine = (t: StepTouched): string => `${t.useCase.title}${t.app ? `, in ${t.app.title}` : ""}: ${stepLabel(t.step)}${t.step.inferred ? " (Inferred)" : ""}`;
