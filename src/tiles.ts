import { appsOf, membersOf } from "./apps.js";
import { coverage } from "./coverage.js";
import { databasesReached } from "./data.js";
import { databasesOf } from "./databases.js";
import { comesUp, decisions, doingAbout, isOpen, reasonsFor, type Backer, type ComesUp } from "./decisions.js";
import { Graph, field } from "./graph.js";
import { journeysByPerson, peopleOf, stopsOf, type Stop } from "./journeys.js";
import type { Answer, Edge, KNode } from "./model.js";
import type { Result } from "./results.js";
import { besides } from "./sequence.js";
import { runningOn, serversOf } from "./servers.js";
import { inUnreadApp, journeysOf, type Journey, type JourneyStep } from "./steps.js";

// What the pages show, one level at a time: a tile for each person and app, the journeys on a person's page, how a use
// case is done with what each step runs and touches, and what there is to decide on it. Everything is ids and plain
// words; the page about each node is in src/pages.ts. Pure: reads the graph, writes nothing.

// ---------------------------------------------------------------- journeys, laid out

/** A journey as columns: what comes right after each stop is one column on, the way that goes on longest first. */
export interface Row {
  /** What the person who starts it wants. */
  goal: string;
  /** `after`: the stop this one follows, when that isn't the first one in the column before. */
  cols: { id: string; after?: string }[][];
}

function rowOf(start: Stop): Row {
  const cols: Row["cols"] = [];
  const place = (s: Stop, k: number, from?: Stop) => {
    (cols[k] ??= []).push({ id: s.node.id, ...(from && from.node.id !== cols[k - 1][0].id ? { after: from.node.id } : {}) });
    for (const n of s.next) place(n, k + 1, s);
  };
  place(start, 0);
  return { goal: field(start.node, "goal") ?? start.node.title, cols };
}

// ---------------------------------------------------------------- how a use case is done

/** A table a step reads or changes. On a map from before readings named tables, the business data its code is linked to. */
export interface Touch {
  name: string;
  /** The database it is in. */
  db: string | null;
  /** The concept, when that is all the map knows. */
  concept: string | null;
}

export interface WayStep {
  id: string;
  /** Its place on the main way through. What only happens sometimes has none. */
  n: number | null;
  when: string | null;
  title: string;
  person: string | null;
  system: string | null;
  at: string[];
  count: number | null;
  /** How many steps share the page it is counted on, itself included. */
  sharing: number;
  /** The files it runs, `<repo>/<path>`, each with the code node that holds it. */
  files: { path: string; node: string | null }[];
  /** Third parties and other code it calls. No node: nobody knows what answers. */
  calls: { name: string; node: string | null }[];
  reads: Touch[];
  changes: Touch[];
}

/**
 * Why there are no steps. `no-code`: nobody has found the code. `not-here`: the app's code was read, and it doesn't do
 * this. `not-read`: the code is known and nobody has read it for this.
 */
export type Missing = "no-code" | "not-here" | "not-read";

/** How it is done in one app. A use case done in several has one for each. */
export interface Way {
  app: string | null;
  steps: WayStep[];
  none: Missing | null;
  /** The day it was read from the code, "" when nobody wrote the day down, or null when a person described it. */
  read: string | null;
  /** The latest count: what was counted, where, over which days, and where people came from. */
  traffic: { source: string; from: string; to: string; counted: string; arrivesFrom: [string, number][] } | null;
}

const once = <T>(xs: T[], key: (x: T) => string): T[] => [...new Map(xs.map((x) => [key(x), x])).values()];

function stepOf(g: Graph, j: Journey, s: JourneyStep): WayStep {
  const own = s.calls.length + s.reads.length + s.changes.length > 0;
  // From before readings: what the code behind the step is linked to stands in for what the step itself touches.
  const linked = (type: string) => (own ? [] : j.needs.filter((b) => b.node.type === type && b.steps.includes(s.id)));
  const data = own ? [] : j.data.filter((b) => b.node.type === "concept" && b.steps.includes(s.id));
  const concept = (n: KNode): Touch => ({ name: n.title, db: null, concept: n.id });
  return {
    id: s.id,
    n: s.n,
    when: s.when ?? null,
    title: s.title,
    person: s.person ?? null,
    system: s.system ?? null,
    at: s.at,
    count: s.count,
    sharing: s.sharing,
    files: once(s.code.map((c) => {
      const path = c.replace(/^code:/, "").replace(/#.*$/, "");
      return { path, node: s.nodes.find((n) => path.startsWith(`${field(n, "repo")}/`))?.id ?? null };
    }), (f) => f.path),
    calls: [...s.calls.map((c) => ({ name: g.byId.get(c)?.title ?? c, node: g.byId.has(c) ? c : null })), ...linked("integration").map((b) => ({ name: b.node.title, node: b.node.id }))],
    reads: [...s.reads.map((t) => ({ name: t.name, db: t.db, concept: null })), ...data.filter((b) => !b.writes?.includes(s.id)).map((b) => concept(b.node))],
    changes: [...s.changes.map((t) => ({ name: t.name, db: t.db, concept: null })), ...data.filter((b) => b.writes?.includes(s.id)).map((b) => concept(b.node))],
  };
}

function waysOf(g: Graph, u: KNode, apps: string[]): Way[] {
  const ways = journeysOf(g, u).map((j): Way => ({
    app: j.app?.id ?? null,
    steps: j.steps.map((s) => stepOf(g, j, s)),
    none: null,
    read: j.read,
    traffic: j.traffic ? { source: j.traffic.source, from: j.traffic.from, to: j.traffic.to, counted: j.traffic.counted, arrivesFrom: [...j.traffic.arrivesFrom].sort((a, b) => b[1] - a[1]) } : null,
  }));
  // Done in more than one app: the page has each, so nobody takes one app's steps for another's.
  const rest = ways.some((w) => !w.app) ? [] : ways.length || apps.length ? apps.filter((a) => !ways.some((w) => w.app === a)) : [null];
  const why = (app: string | null): Missing => {
    if (app && u.reading?.nothing_in.includes(app)) return "not-here";
    const code = app ? membersOf(g, app).code.length : g.edgesOf(u.id).filter((e) => e.type === "realizes" && g.live(e)).length;
    return code ? "not-read" : "no-code";
  };
  return [...ways, ...rest.map((app): Way => ({ app, steps: [], none: why(app), read: null, traffic: null }))];
}

export interface UseCase {
  id: string;
  /** The people it is for, in the order its file names them. */
  who: string[];
  /** Objectives it advances. */
  why: string[];
  apps: string[];
  results: Result[];
  /** Rules it has to follow: the ones on the map, and any that the code behind it goes against. */
  rules: string[];
  ways: Way[];
  before: string[];
  next: string[];
}

// ---------------------------------------------------------------- what there is to decide

export interface SideView {
  says: string;
  more: string | null;
  backers: Backer[];
  /** What people call the code that does it. */
  names: string[];
  code: { path: string; node: string | null }[];
  /** What the rule says once this is picked. Null when it says it already, or when there is no rule in it. */
  rule: string | null;
}

export interface DecisionView {
  id: string;
  ask: string;
  who: string | null;
  note: string | null;
  rule: string | null;
  sides: SideView[];
  /** Where people meet it. */
  on: ComesUp[];
  /** Code it is about that no step runs: a job nobody's work leads to. */
  about: string[];
  answer: { option: number; by: string | null; on: string; why: string | null } | null;
}

/** What some code does about a rule, for the rule's page and the tags beside it. */
export interface Does {
  code: string;
  path: string | null;
  words: string;
  state: "same" | "differs" | "wrong";
  /** The decision it is one side of. The page works its state out again when the reader picks one. */
  decision: string | null;
  side: number | null;
}

export interface ReasonView {
  id: string;
  on: string[];
  who: string | null;
  says: string;
  from: string | null;
  answer: { by: string | null; on: string; agreed: boolean } | null;
}

const answered = (a: Answer | undefined) => ({ by: a?.by ?? null, on: a?.on ?? "" });

// ---------------------------------------------------------------- people and apps

export interface Person {
  /** null: use cases nobody is named for. */
  id: string | null;
  starts: Row[];
  /** What they do that no journey joins to anything else. */
  alone: string[];
  /** Journeys somebody else starts, without the branches that don't lead to a stop of theirs, and which stops those are. */
  partOf: (Row & { whose: string | null; mine: string[] })[];
  /** Every use case that is theirs, once. */
  uses: string[];
  apps: string[];
}

export interface App {
  id: string;
  owner: string | null;
  uses: string[];
  people: string[];
  code: string[];
  servers: string[];
  databases: string[];
}

/** Somebody else's journey as it matters to one person: the way to their stops, and whatever comes after those. */
const toward = (s: Stop, mine: Set<string>): Stop =>
  mine.has(s.node.id) ? s : { ...s, next: s.next.filter((n) => stopsOf(n).some((x) => mine.has(x.node.id))).map((n) => toward(n, mine)) };

export interface Tiles {
  people: Person[];
  apps: App[];
  uses: UseCase[];
  decisions: DecisionView[];
  /** What the code does about each rule. */
  rules: Record<string, Does[]>;
  /** The guesses at why, and what people made of them. */
  reasons: ReasonView[];
  /** What runs, or is on the map, and nobody's work leads to. */
  loose: string[];
}

const unique = <T>(xs: T[]): T[] => [...new Set(xs)];
const from = (g: Graph, id: string, type: string): Edge[] => g.edgesOf(id).filter((e) => e.type === type && e.from === id && g.live(e));

/** Everything the People and Apps pages open into. */
export function tiles(g: Graph, results: Result[] = []): Tiles {
  const all = decisions(g).filter((d) => d.picked !== null || isOpen(d));
  const views = all.map((d): DecisionView => {
    const on = comesUp(g, d);
    return {
      id: d.gap.id,
      ask: d.gap.question,
      who: d.gap.route_to ?? null,
      note: d.gap.notes ?? null,
      rule: d.rule?.id ?? null,
      sides: d.sides.map((s) => ({ says: s.option.says, more: s.option.more ?? null, backers: s.backers, names: s.names, code: once(s.code.map((c) => ({ path: c.path, node: c.node?.id ?? null })), (c) => c.path), rule: s.option.rule ?? null })),
      on,
      about: on.length ? [] : unique([...d.gap.about.filter((id) => g.byId.get(id)?.type === "implementation"), ...d.sides.flatMap((s) => s.code.flatMap((c) => c.node?.id ?? []))]),
      answer: d.picked === null ? null : { option: d.picked, ...answered(d.gap.answer), why: d.gap.answer?.why ?? null },
    };
  });

  const uses = new Map<string, UseCase>();
  for (const u of g.ofType("use_case")) {
    if (u.status === "contradicted") continue;
    const rules = g.edgesOf(u.id).filter((e) => e.type === "constrains" && e.to === u.id && g.live(e)).map((e) => e.from);
    const { before, next } = besides(g, u.id);
    const apps = appsOf(g, u.id).map((a) => a.id);
    uses.set(u.id, {
      id: u.id,
      who: peopleOf(g, u.id).map((p) => p.id),
      why: from(g, u.id, "advances").map((e) => e.to),
      apps,
      results: results.filter((r) => r.useCase === u.id),
      rules: unique([...rules, ...views.filter((d) => d.rule && d.on.some((x) => x.useCase === u.id)).map((d) => d.rule!)]),
      ways: waysOf(g, u, apps),
      before: before.map((n) => n.id),
      next: next.map((n) => n.id),
    });
  }

  const everyone = journeysByPerson(g);
  const people = everyone.map(({ person, starts, alone, partOf }): Person => {
    const others = partOf.map((x) => {
      const start = everyone.flatMap((p) => p.starts).find((s) => s.node.id === x.start.id)!;
      return { ...rowOf(toward(start, new Set(x.stops.map((n) => n.id)))), whose: peopleOf(g, x.start.id)[0]?.id ?? null, mine: x.stops.map((n) => n.id) };
    });
    const own = unique([...starts.flatMap(stopsOf).map((s) => s.node.id), ...alone.map((n) => n.id), ...others.flatMap((x) => x.mine)]);
    return { id: person?.id ?? null, starts: starts.map(rowOf), alone: alone.map((n) => n.id), partOf: others, uses: own, apps: unique(own.flatMap((id) => uses.get(id)!.apps)) };
  });
  const byTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);
  // Named, and nobody has said what they do yet.
  for (const p of g.ofType("persona").sort(byTitle))
    if (p.status !== "contradicted" && !people.some((x) => x.id === p.id)) people.push({ id: p.id, starts: [], alone: [], partOf: [], uses: [], apps: [] });

  const apps = g.ofType("app").filter((a) => a.status !== "contradicted").sort(byTitle).map((a): App => {
    const m = membersOf(g, a.id);
    const own = m.useCases.filter((u) => uses.has(u.id)).map((u) => u.id);
    const code = m.code.filter((c) => c.status !== "contradicted").map((c) => c.id);
    return {
      id: a.id,
      owner: field(a, "owner") ?? null,
      uses: own,
      people: unique(own.flatMap((id) => uses.get(id)!.who)),
      code,
      servers: unique([a.id, ...code].flatMap((id) => serversOf(g, id).map((s) => s.id))),
      databases: unique([...databasesOf(g, a.id), ...code.flatMap((id) => databasesReached(g, g.byId.get(id)!))].map((d) => d.id)),
    };
  });

  const reasons = g.repo.gaps.flatMap((gap): ReasonView[] => {
    const on = gap.about.filter((id) => uses.has(id));
    const r = on.length ? reasonsFor(g, on[0]).find((x) => x.gap === gap) : undefined;
    return r ? [{ id: gap.id, on, who: gap.route_to ?? null, says: r.says, from: gap.notes ?? null, answer: r.answer ? { ...answered(r.answer), agreed: !!r.answer.agreed } : null }] : [];
  });

  const dark = new Set(coverage(g).darkCode);
  const empty = (s: KNode) => { const r = runningOn(g, s.id); return !r.apps.length && !r.code.length && !r.databases.length; };
  return {
    people,
    apps,
    uses: [...uses.values()],
    decisions: views,
    rules: Object.fromEntries(g.ofType("rule").filter((r) => r.status !== "contradicted").map((r) => [r.id, doingAbout(g, r).map((x): Does => ({ code: x.code.id, path: x.path, words: x.words, state: x.state, decision: x.on?.decision ?? null, side: x.on?.side ?? null }))])),
    reasons,
    // Code with a step that runs it leads to somebody, even when nobody is named for the use case.
    loose: [...g.ofType("implementation").filter((c) => dark.has(c.id) && c.status !== "contradicted" && !inUnreadApp(g, c.id)), ...g.ofType("server").filter((s) => s.status !== "contradicted" && empty(s))].sort(byTitle).map((n) => n.id),
  };
}

/** What tests last said about a use case, everywhere or in one app. One failing is enough to say it fails. The pages keep a copy of this. */
export type Tested = "passed" | "failed" | "none";
export function tested(results: Result[], app?: string): Tested {
  const here = results.filter((r) => !app || !r.app || r.app === app);
  return !here.length ? "none" : here.every((r) => r.passed) ? "passed" : "failed";
}
