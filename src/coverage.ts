import { Graph } from "./graph.js";
import { isInferred } from "./model.js";

export interface Ratio {
  total: number;
  hit: number;
  percent: number;
}

export interface Contradiction {
  from: string;
  to: string;
  type: string;
  note: string;
}

export interface Coverage {
  /**
   * Code with a path up to a persona that passes through no inferred knowledge. A use case read out of the code it
   * explains would make the map agree with the code by construction, so it doesn't count here.
   */
  codeToPersona: Ratio;
  /** Code with a path up to a persona that uses confirmed links only: what the map can vouch for, not just claim. */
  codeToPersonaReviewed: Ratio;
  /** Code with a path up to an objective. */
  codeToObjective: Ratio;
  /** Rules that some code enforces. */
  rulesEnforced: Ratio;
  /** Use cases that advance an objective (directly or through a use case they refine). */
  useCasesWithObjective: Ratio;
  /** Nodes whose trust is Reviewed or Single source. */
  reviewed: Ratio;
  /** Code with no path up to a persona at all. */
  darkCode: string[];
  /** Code that reaches a persona only through inferred knowledge: explained by a guess nobody has said yet. */
  inferredOnly: string[];
  orphanedUseCases: string[];
  orphanedObjectives: string[];
  unenforcedRules: string[];
  contradictions: Contradiction[];
}

const ratio = (hit: number, total: number): Ratio => ({ total, hit, percent: total ? Math.round((hit / total) * 100) : 100 });

export function coverage(g: Graph): Coverage {
  const code = g.ofType("implementation");
  const said = (e: { from: string; to: string }) => ![e.from, e.to].some((id) => isInferred(g.byId.get(id)!));
  const traced = code.filter((n) => g.reachesType(n.id, "persona", said));
  const guessed = code.filter((n) => !traced.includes(n) && g.reachesType(n.id, "persona"));
  const vouched = code.filter((n) => g.reachesType(n.id, "persona", (e) => e.status === "confirmed"));
  const toObjective = code.filter((n) => g.reachesType(n.id, "objective"));
  const rules = g.ofType("rule");
  const enforced = rules.filter((r) => g.edgesOf(r.id).some((e) => e.type === "enforces" && e.to === r.id && g.follows(e, r.id)));
  const useCases = g.ofType("use_case");
  const withObjective = useCases.filter((u) => g.reachesType(u.id, "objective"));
  // A use case is orphaned when no code realizes it, directly or through a use case that refines it.
  const realized = (id: string) => {
    for (const d of [id, ...g.reach(id, "down")]) {
      if (g.edgesOf(d).some((e) => e.type === "realizes" && e.to === d && g.follows(e, d))) return true;
    }
    return false;
  };
  const objectives = g.ofType("objective");
  const reviewedNodes = g.nodes.filter((n) => ["reviewed", "single-source"].includes(g.trust(n.id)));
  return {
    codeToPersona: ratio(traced.length, code.length),
    codeToPersonaReviewed: ratio(vouched.length, code.length),
    codeToObjective: ratio(toObjective.length, code.length),
    rulesEnforced: ratio(enforced.length, rules.length),
    useCasesWithObjective: ratio(withObjective.length, useCases.length),
    reviewed: ratio(reviewedNodes.length, g.nodes.length),
    darkCode: code.filter((n) => !traced.includes(n) && !guessed.includes(n)).map((n) => n.id),
    inferredOnly: guessed.map((n) => n.id),
    orphanedUseCases: useCases.filter((u) => !realized(u.id)).map((u) => u.id),
    orphanedObjectives: objectives.filter((o) => !g.neighbors(o.id, "down").length).map((o) => o.id),
    unenforcedRules: rules.filter((r) => !enforced.includes(r)).map((r) => r.id),
    contradictions: g.edges
      .filter((e) => e.status === "contradicted")
      .map((e) => ({ from: e.from, to: e.to, type: e.type, note: e.note ?? "" })),
  };
}
