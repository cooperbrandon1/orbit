import { Graph, field } from "./graph.js";
import type { Edge, KNode } from "./model.js";
import { decisions } from "./decisions.js";
import { isLibrary } from "./shared.js";

/** Everything that bears on a set of starting nodes: what they serve, what they are built on, and the rules in play. */
export interface Scope {
  start: KNode[];
  up: Set<string>;
  down: Set<string>;
  /** Rules that govern the starting nodes or the use cases they deliver. */
  rules: KNode[];
  /** Concepts those rules are about, plus concepts the code implements. */
  concepts: KNode[];
  useCases: KNode[];
  personas: KNode[];
  objectives: KNode[];
  /** Known-false links touching anything in scope. */
  contradictions: Edge[];
  /** Known-false nodes one link from anything in scope: what a naive plan would repeat. */
  falseNodes: KNode[];
  /**
   * The part of the scope the starting nodes are tied to themselves: the use cases the code realizes (or the
   * rule constrains), the rules on those, and who they serve. Everything else in scope is only reached through
   * other code that depends on the start. Empty `useCases` means nothing is tied directly (a shared library).
   */
  direct: { useCases: KNode[]; rules: KNode[]; concepts: KNode[]; personas: KNode[]; objectives: KNode[] };
  /** Rules on the same use cases that other code there follows, so they are only worth naming. */
  elsewhere: { rule: KNode; by: KNode[] }[];
}

/**
 * The rules that bear on some code: the ones it follows or takes a side on, and the ones on what it is run for that
 * nothing there is known to follow. Shared code runs in many use cases, and most of their rules are other code's work:
 * `elsewhere` holds those, with the code that follows each.
 */
export function rulesOn(g: Graph, code: Iterable<string>, useCases: Iterable<string>): { here: Set<string>; elsewhere: Map<string, Set<string>> } {
  const own = new Set(code), here = new Set<string>(), elsewhere = new Map<string, Set<string>>();
  // A library runs inside what builds it in, so what it does is what that code does.
  for (const id of [...own]) for (const x of g.reach(id, "down")) if (isLibrary(g.byId.get(x)!)) own.add(x);
  const followers = new Map<string, Set<string>>();
  const add = (rule: string, id: string) => followers.set(rule, (followers.get(rule) ?? new Set()).add(id));
  for (const e of g.edges) if (e.type === "enforces" && g.live(e)) add(e.to, e.from);
  for (const d of decisions(g)) if (d.rule) for (const s of d.sides) for (const p of s.code) if (p.node) add(d.rule.id, p.node.id);
  for (const [rule, ids] of followers) if ([...ids].some((id) => own.has(id))) here.add(rule);
  for (const u of useCases) {
    const runs = g.reach(u, "down");
    for (const e of g.edgesOf(u)) {
      if (e.type !== "constrains" || e.to !== u || !g.live(e) || here.has(e.from)) continue;
      const there = [...(followers.get(e.from) ?? [])].filter((id) => runs.has(id));
      if (there.length) elsewhere.set(e.from, new Set([...(elsewhere.get(e.from) ?? []), ...there]));
      else here.add(e.from);
    }
  }
  for (const id of here) elsewhere.delete(id);
  return { here, elsewhere };
}

const sortByTitle = (a: KNode, b: KNode) => a.title.localeCompare(b.title);

export function scopeOf(g: Graph, ids: string[]): Scope {
  const start = ids.map((id) => g.byId.get(id)).filter((n): n is KNode => !!n);
  const up = new Set<string>();
  const down = new Set<string>();
  for (const n of start) {
    for (const id of g.reach(n.id, "up")) up.add(id);
    for (const id of g.reach(n.id, "down")) down.add(id);
  }
  const nodesIn = (set: Iterable<string>, type: string) =>
    [...set].map((id) => g.byId.get(id)!).filter((n) => n && n.type === type).sort(sortByTitle);

  const startIds = new Set(start.map((n) => n.id));
  const all = new Set([...startIds, ...up, ...down]);
  const useCases = [...new Set([...start.filter((n) => n.type === "use_case"), ...nodesIn(up, "use_case")])];

  // Rules: a starting rule; rules the starting code enforces; rules that constrain any use case in reach.
  const rules = new Map<string, KNode>();
  const addRule = (id: string) => {
    const r = g.byId.get(id);
    if (r?.type === "rule") rules.set(id, r);
  };
  for (const n of start) if (n.type === "rule") addRule(n.id);
  for (const e of g.edges) {
    if (!g.live(e)) continue;
    if (e.type === "enforces" && startIds.has(e.from)) addRule(e.to);
    if (e.type === "constrains" && useCases.some((u) => u.id === e.to)) addRule(e.from);
    if (e.type === "about" && startIds.has(e.to)) addRule(e.from);
  }
  const concepts = new Map<string, KNode>();
  for (const e of g.edges) {
    if (!g.live(e)) continue;
    if (e.type === "about" && rules.has(e.from)) concepts.set(e.to, g.byId.get(e.to)!);
    if (e.type === "implements" && startIds.has(e.from)) concepts.set(e.to, g.byId.get(e.to)!);
  }
  for (const n of start) if (n.type === "concept") concepts.set(n.id, n);
  for (const r of rules.keys()) all.add(r);

  // Direct: one link from the start, not through code that depends on it.
  const live = g.edges.filter((e) => g.live(e));
  const dUse = new Set(start.filter((n) => n.type === "use_case").map((n) => n.id));
  for (const e of live) if (startIds.has(e.from) && g.byId.get(e.to)?.type === "use_case" && (e.type === "realizes" || e.type === "constrains")) dUse.add(e.to);
  for (const id of [...dUse]) for (const x of g.reach(id, "up")) if (g.byId.get(x)?.type === "use_case") dUse.add(x); // the broader use cases it refines
  const dRules = new Set(start.filter((n) => n.type === "rule").map((n) => n.id));
  const code = start.filter((n) => n.type === "implementation").map((n) => n.id);
  // Asked about a use case itself, every rule on it applies. Reached from code, only the ones that code has a part in.
  const asked = [...dUse].filter((id) => !code.length || startIds.has(id));
  for (const e of live) {
    if (e.type === "constrains" && asked.includes(e.to)) dRules.add(e.from);
    if (e.type === "about" && startIds.has(e.to)) dRules.add(e.from);
  }
  const on = rulesOn(g, code, code.length ? dUse : []);
  for (const id of on.here) dRules.add(id);
  const dConcepts = new Set(start.filter((n) => n.type === "concept").map((n) => n.id));
  for (const e of live) {
    if (e.type === "about" && dRules.has(e.from)) dConcepts.add(e.to);
    if (e.type === "implements" && startIds.has(e.from)) dConcepts.add(e.to);
  }
  const dUp = new Set<string>();
  for (const id of dUse) for (const x of g.reach(id, "up")) dUp.add(x);
  const pick = (ids: Iterable<string>) => [...ids].map((id) => g.byId.get(id)!).filter(Boolean).sort(sortByTitle);

  return {
    start,
    up,
    down,
    rules: [...rules.values()].sort(sortByTitle),
    concepts: [...concepts.values()].sort(sortByTitle),
    useCases: useCases.sort(sortByTitle),
    personas: nodesIn(up, "persona"),
    objectives: nodesIn(up, "objective"),
    contradictions: g.edges.filter((e) => e.status === "contradicted" && (all.has(e.from) || all.has(e.to))),
    falseNodes: [
      ...new Set(
        g.edges
          .filter((e) => e.status !== "contradicted" && (all.has(e.from) || all.has(e.to)))
          .flatMap((e) => [e.from, e.to])
          .filter((id) => g.byId.get(id)?.status === "contradicted" && !startIds.has(id)),
      ),
    ]
      .map((id) => g.byId.get(id)!)
      .sort(sortByTitle),
    direct: {
      useCases: pick(dUse),
      rules: pick(dRules).filter((n) => n.type === "rule"),
      concepts: pick(dConcepts).filter((n) => n.type === "concept"),
      personas: nodesIn(dUp, "persona"),
      objectives: nodesIn(dUp, "objective"),
    },
    elsewhere: [...on.elsewhere]
      .filter(([id]) => !dRules.has(id))
      .map(([id, by]) => ({ rule: g.byId.get(id)!, by: pick(by) }))
      .sort((a, b) => sortByTitle(a.rule, b.rule)),
  };
}

/** The one line a reader needs: a rule's statement, a concept's definition, a use case's goal, or the summary. */
export const gist = (n: KNode): string =>
  field(n, "statement") ?? field(n, "definition") ?? field(n, "goal") ?? field(n, "summary") ?? field(n, "measure") ?? "";
