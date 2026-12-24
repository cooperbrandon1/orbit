import { decisions, reasonsFor, wrongs } from "./decisions.js";
import { isRead } from "./model.js";
import { stepsOf } from "./steps.js";
const ratio = (hit, total) => ({ total, hit, percent: total ? Math.round((hit / total) * 100) : 100 });
export function coverage(g) {
    const code = g.ofType("implementation");
    const traced = code.filter((n) => g.reachesType(n.id, "persona"));
    const toObjective = code.filter((n) => g.reachesType(n.id, "objective"));
    const rules = g.ofType("rule").filter((r) => r.status !== "contradicted");
    // Where a decision is open, the rule is followed when the side it already takes has code, or, when it takes no side,
    // when any of them does: the code follows it one way or another.
    const right = new Set(decisions(g).flatMap((d) => {
        if (!d.rule)
            return [];
        const says = d.picked !== null ? [d.sides[d.picked]] : d.sides.some((s) => s.current) ? d.sides.filter((s) => s.current) : d.sides;
        return says.some((s) => s.code.length) ? [d.rule.id] : [];
    }));
    const enforced = rules.filter((r) => right.has(r.id) || g.edgesOf(r.id).some((e) => e.type === "enforces" && e.to === r.id && g.follows(e, r.id)));
    const useCases = g.ofType("use_case").filter((u) => u.status !== "contradicted");
    const withWhy = useCases.filter((u) => g.reachesType(u.id, "objective") || reasonsFor(g, u.id).some((r) => r.answer));
    // A use case is orphaned when nobody has found its code: nothing delivers it, directly or through one that refines it.
    const realized = (id) => {
        for (const d of [id, ...g.reach(id, "down")]) {
            if (g.edgesOf(d).some((e) => e.type === "realizes" && e.to === d && g.follows(e, d)))
                return true;
            const n = g.byId.get(d);
            if (n?.type === "use_case" && stepsOf(n).some((s) => s.code.length))
                return true;
        }
        return false;
    };
    const objectives = g.ofType("objective");
    const said = g.nodes.filter((n) => !isRead(n.type));
    const all = decisions(g);
    return {
        read: ratio(useCases.filter((u) => stepsOf(u).some((s) => s.read) || u.reading?.nothing_in.length).length, useCases.length),
        codeToPersona: ratio(traced.length, code.length),
        codeToObjective: ratio(toObjective.length, code.length),
        rulesEnforced: ratio(enforced.length, rules.length),
        useCasesWithWhy: ratio(withWhy.length, useCases.length),
        decided: ratio(all.filter((d) => d.picked !== null).length, all.length),
        reviewed: ratio(said.filter((n) => ["reviewed", "single-source"].includes(g.trust(n.id))).length, said.length),
        darkCode: code.filter((n) => !traced.includes(n)).map((n) => n.id),
        orphanedUseCases: useCases.filter((u) => !realized(u.id)).map((u) => u.id),
        orphanedObjectives: objectives.filter((o) => !g.neighbors(o.id, "down").length).map((o) => o.id),
        unenforcedRules: rules.filter((r) => !enforced.includes(r)).map((r) => r.id),
        wrong: wrongs(g).filter((w) => w.ref),
        contradictions: g.edges
            .filter((e) => e.status === "contradicted")
            .map((e) => ({ from: e.from, to: e.to, type: e.type, note: e.note ?? "" })),
    };
}
