import { appsOf, membersOf } from "./apps.js";
import { coverage } from "./coverage.js";
import { databasesReached } from "./data.js";
import { databasesOf } from "./databases.js";
import { comesUp, decisions, doingAbout, isOpen, reasonsFor } from "./decisions.js";
import { field } from "./graph.js";
import { journeysByPerson, peopleOf, stopsOf } from "./journeys.js";
import { besides } from "./sequence.js";
import { runningOn, serversOf } from "./servers.js";
import { inUnreadApp, journeysOf } from "./steps.js";
function rowOf(start) {
    const cols = [];
    const place = (s, k, from) => {
        (cols[k] ??= []).push({ id: s.node.id, ...(from && from.node.id !== cols[k - 1][0].id ? { after: from.node.id } : {}) });
        for (const n of s.next)
            place(n, k + 1, s);
    };
    place(start, 0);
    return { goal: field(start.node, "goal") ?? start.node.title, cols };
}
const once = (xs, key) => [...new Map(xs.map((x) => [key(x), x])).values()];
function stepOf(g, j, s) {
    const own = s.calls.length + s.reads.length + s.changes.length > 0;
    // From before readings: what the code behind the step is linked to stands in for what the step itself touches.
    const linked = (type) => (own ? [] : j.needs.filter((b) => b.node.type === type && b.steps.includes(s.id)));
    const data = own ? [] : j.data.filter((b) => b.node.type === "concept" && b.steps.includes(s.id));
    const concept = (n) => ({ name: n.title, db: null, concept: n.id });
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
function waysOf(g, u, apps) {
    const ways = journeysOf(g, u).map((j) => ({
        app: j.app?.id ?? null,
        steps: j.steps.map((s) => stepOf(g, j, s)),
        none: null,
        read: j.read,
        traffic: j.traffic ? { source: j.traffic.source, from: j.traffic.from, to: j.traffic.to, counted: j.traffic.counted, arrivesFrom: [...j.traffic.arrivesFrom].sort((a, b) => b[1] - a[1]) } : null,
    }));
    // Done in more than one app: the page has each, so nobody takes one app's steps for another's.
    const rest = ways.some((w) => !w.app) ? [] : ways.length || apps.length ? apps.filter((a) => !ways.some((w) => w.app === a)) : [null];
    const why = (app) => {
        if (app && u.reading?.nothing_in.includes(app))
            return "not-here";
        const code = app ? membersOf(g, app).code.length : g.edgesOf(u.id).filter((e) => e.type === "realizes" && g.live(e)).length;
        return code ? "not-read" : "no-code";
    };
    return [...ways, ...rest.map((app) => ({ app, steps: [], none: why(app), read: null, traffic: null }))];
}
const answered = (a) => ({ by: a?.by ?? null, on: a?.on ?? "" });
/** Somebody else's journey as it matters to one person: the way to their stops, and whatever comes after those. */
const toward = (s, mine) => mine.has(s.node.id) ? s : { ...s, next: s.next.filter((n) => stopsOf(n).some((x) => mine.has(x.node.id))).map((n) => toward(n, mine)) };
const unique = (xs) => [...new Set(xs)];
const from = (g, id, type) => g.edgesOf(id).filter((e) => e.type === type && e.from === id && g.live(e));
/** Everything the People and Apps pages open into. */
export function tiles(g, results = []) {
    const all = decisions(g).filter((d) => d.picked !== null || isOpen(d));
    const views = all.map((d) => {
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
    const uses = new Map();
    for (const u of g.ofType("use_case")) {
        if (u.status === "contradicted")
            continue;
        const rules = g.edgesOf(u.id).filter((e) => e.type === "constrains" && e.to === u.id && g.live(e)).map((e) => e.from);
        const { before, next } = besides(g, u.id);
        const apps = appsOf(g, u.id).map((a) => a.id);
        uses.set(u.id, {
            id: u.id,
            who: peopleOf(g, u.id).map((p) => p.id),
            why: from(g, u.id, "advances").map((e) => e.to),
            apps,
            results: results.filter((r) => r.useCase === u.id),
            rules: unique([...rules, ...views.filter((d) => d.rule && d.on.some((x) => x.useCase === u.id)).map((d) => d.rule)]),
            ways: waysOf(g, u, apps),
            before: before.map((n) => n.id),
            next: next.map((n) => n.id),
        });
    }
    const everyone = journeysByPerson(g);
    const people = everyone.map(({ person, starts, alone, partOf }) => {
        const others = partOf.map((x) => {
            const start = everyone.flatMap((p) => p.starts).find((s) => s.node.id === x.start.id);
            return { ...rowOf(toward(start, new Set(x.stops.map((n) => n.id)))), whose: peopleOf(g, x.start.id)[0]?.id ?? null, mine: x.stops.map((n) => n.id) };
        });
        const own = unique([...starts.flatMap(stopsOf).map((s) => s.node.id), ...alone.map((n) => n.id), ...others.flatMap((x) => x.mine)]);
        return { id: person?.id ?? null, starts: starts.map(rowOf), alone: alone.map((n) => n.id), partOf: others, uses: own, apps: unique(own.flatMap((id) => uses.get(id).apps)) };
    });
    const byTitle = (a, b) => a.title.localeCompare(b.title);
    // Named, and nobody has said what they do yet.
    for (const p of g.ofType("persona").sort(byTitle))
        if (p.status !== "contradicted" && !people.some((x) => x.id === p.id))
            people.push({ id: p.id, starts: [], alone: [], partOf: [], uses: [], apps: [] });
    const apps = g.ofType("app").filter((a) => a.status !== "contradicted").sort(byTitle).map((a) => {
        const m = membersOf(g, a.id);
        const own = m.useCases.filter((u) => uses.has(u.id)).map((u) => u.id);
        const code = m.code.filter((c) => c.status !== "contradicted").map((c) => c.id);
        return {
            id: a.id,
            owner: field(a, "owner") ?? null,
            uses: own,
            people: unique(own.flatMap((id) => uses.get(id).who)),
            code,
            servers: unique([a.id, ...code].flatMap((id) => serversOf(g, id).map((s) => s.id))),
            databases: unique([...databasesOf(g, a.id), ...code.flatMap((id) => databasesReached(g, g.byId.get(id)))].map((d) => d.id)),
        };
    });
    const reasons = g.repo.gaps.flatMap((gap) => {
        const on = gap.about.filter((id) => uses.has(id));
        const r = on.length ? reasonsFor(g, on[0]).find((x) => x.gap === gap) : undefined;
        return r ? [{ id: gap.id, on, who: gap.route_to ?? null, says: r.says, from: gap.notes ?? null, answer: r.answer ? { ...answered(r.answer), agreed: !!r.answer.agreed } : null }] : [];
    });
    const dark = new Set(coverage(g).darkCode);
    const empty = (s) => { const r = runningOn(g, s.id); return !r.apps.length && !r.code.length && !r.databases.length; };
    return {
        people,
        apps,
        uses: [...uses.values()],
        decisions: views,
        rules: Object.fromEntries(g.ofType("rule").filter((r) => r.status !== "contradicted").map((r) => [r.id, doingAbout(g, r).map((x) => ({ code: x.code.id, path: x.path, words: x.words, state: x.state, decision: x.on?.decision ?? null, side: x.on?.side ?? null }))])),
        reasons,
        // Code with a step that runs it leads to somebody, even when nobody is named for the use case.
        loose: [...g.ofType("implementation").filter((c) => dark.has(c.id) && c.status !== "contradicted" && !inUnreadApp(g, c.id)), ...g.ofType("server").filter((s) => s.status !== "contradicted" && empty(s))].sort(byTitle).map((n) => n.id),
    };
}
export function tested(results, app) {
    const here = results.filter((r) => !app || !r.app || r.app === app);
    return !here.length ? "none" : here.every((r) => r.passed) ? "passed" : "failed";
}
