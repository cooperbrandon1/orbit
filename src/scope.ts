import { Graph, field } from "./graph.js";
import type { Edge, KNode } from "./model.js";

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
  for (const e of live) {
    if (e.type === "enforces" && startIds.has(e.from)) dRules.add(e.to);
    if (e.type === "constrains" && dUse.has(e.to)) dRules.add(e.from);
    if (e.type === "about" && startIds.has(e.to)) dRules.add(e.from);
  }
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
  };
}

/** The one line a reader needs: a rule's statement, a concept's definition, a use case's goal, or the summary. */
export const gist = (n: KNode): string =>
  field(n, "statement") ?? field(n, "definition") ?? field(n, "goal") ?? field(n, "summary") ?? field(n, "measure") ?? "";
