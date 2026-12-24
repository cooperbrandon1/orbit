import { librariesIn } from "./data.js";
import { earlierThan } from "./sequence.js";
import { journeysOf } from "./steps.js";
const byTitle = (a, b) => a.title.localeCompare(b.title);
const ends = (g, id, back) => g.edgesOf(id).filter((e) => e.type === "comes_after" && (back ? e.from : e.to) === id && g.live(e));
/** The people a use case is for, in the order its file names them. */
export const peopleOf = (g, id) => g.edgesOf(id).filter((e) => e.type === "serves" && e.from === id && g.live(e)).map((e) => g.byId.get(e.to));
export const stopsOf = (s) => [s, ...s.next.flatMap(stopsOf)];
/**
 * The use cases a journey from here gets to. Two journeys can share a stop: one day's bake takes the pickup orders and
 * the wholesale ones, and only the wholesale ones go out on a delivery. The delivery comes straight after the wholesale
 * order as well as after the bake, so a pickup order's journey ends at the bake.
 */
function reachedFrom(g, start) {
    const on = new Set([start.id]);
    for (const id of on)
        for (const e of ends(g, id, false))
            on.add(e.from);
    const before = new Map([...on].map((id) => [id, new Set(earlierThan(g, id).map((h) => h.node.id))]));
    for (let cut = true; cut;) {
        cut = false;
        for (const id of on) {
            if (id === start.id)
                continue;
            const needs = ends(g, id, true).map((e) => e.to);
            const here = needs.filter((x) => on.has(x));
            // It needs something this journey never does, even though a stop on the way here comes after that too.
            const elsewhere = needs.some((x) => !on.has(x) && here.some((h) => before.get(h).has(x)));
            if (here.length && !elsewhere)
                continue;
            on.delete(id);
            cut = true;
        }
    }
    return on;
}
/**
 * The journey from one use case. Each use case is on it once, after the last of the stops it needs: an invoice that
 * starts from both the order and the delivery comes after the delivery.
 */
export function journeyFrom(g, start) {
    const on = reachedFrom(g, start);
    // The longest way there from the start. A loop, which validate refuses, stops growing after one pass for each stop.
    const depth = new Map([...on].map((id) => [id, 0]));
    for (let pass = 0, moved = true; moved && pass < on.size; pass++) {
        moved = false;
        for (const id of on)
            for (const e of id === start.id ? [] : ends(g, id, true))
                if (on.has(e.to) && depth.get(id) < depth.get(e.to) + 1) {
                    depth.set(id, depth.get(e.to) + 1);
                    moved = true;
                }
    }
    const after = new Map();
    for (const id of on) {
        if (id === start.id)
            continue;
        const [last] = ends(g, id, true).filter((e) => on.has(e.to)).sort((a, b) => depth.get(b.to) - depth.get(a.to));
        after.set(last.to, [...(after.get(last.to) ?? []), last]);
    }
    const placed = new Set();
    const size = (s) => 1 + Math.max(0, ...s.next.map(size));
    const build = (id, link) => {
        placed.add(id);
        const next = (after.get(id) ?? []).filter((e) => !placed.has(e.from)).map((e) => build(e.from, e));
        // The branch that goes on longest is drawn straight on from here.
        return { node: g.byId.get(id), ...(link ? { link } : {}), next: next.sort((a, b) => size(b) - size(a) || byTitle(a.node, b.node)) };
    };
    return build(start.id);
}
/** Every use case on a journey or alone, by the person who starts it. People with the longest journeys come first. */
export function journeysByPerson(g) {
    const useCases = g.ofType("use_case").filter((u) => u.status !== "contradicted").sort(byTitle);
    const covered = new Set();
    const journeys = [];
    const add = (u) => {
        const j = journeyFrom(g, u);
        for (const s of stopsOf(j))
            covered.add(s.node.id);
        journeys.push(j);
    };
    for (const u of useCases)
        if (!ends(g, u.id, true).length)
            add(u);
    // Only a loop leaves any over, and validate says so. They still have to be somewhere a person can see them.
    for (const u of useCases)
        if (!covered.has(u.id))
            add(u);
    const out = new Map();
    const of = (person) => {
        const key = person?.id ?? null;
        if (!out.has(key))
            out.set(key, { person, starts: [], alone: [], partOf: [] });
        return out.get(key);
    };
    for (const j of journeys) {
        const people = peopleOf(g, j.node.id);
        if (!j.next.length) {
            for (const p of people.length ? people : [null])
                of(p).alone.push(j.node);
            continue;
        }
        const [whose = null] = people;
        of(whose).starts.push(j);
        const theirs = new Map();
        for (const s of stopsOf(j))
            for (const p of peopleOf(g, s.node.id))
                if (p !== whose)
                    theirs.set(p, [...(theirs.get(p) ?? []), s.node]);
        for (const [p, stops] of theirs)
            of(p).partOf.push({ start: j.node, stops });
    }
    const length = (p) => Math.max(0, ...p.starts.map((s) => stopsOf(s).length));
    for (const p of out.values())
        p.starts.sort((a, b) => stopsOf(b).length - stopsOf(a).length || byTitle(a.node, b.node));
    return [...out.values()].sort((a, b) => Number(!a.person) - Number(!b.person) || length(b) - length(a) || b.alone.length - a.alone.length || (a.person && b.person ? byTitle(a.person, b.person) : 0));
}
/** The code a use case runs in: what delivers it and what its steps run, with the libraries built into that. */
export function codeOf(g, useCase) {
    const own = [
        ...g.edgesOf(useCase.id).filter((e) => e.type === "realizes" && e.to === useCase.id && g.live(e)).map((e) => e.from),
        ...journeysOf(g, useCase).flatMap((j) => j.steps.flatMap((s) => s.nodes.map((n) => n.id))),
    ];
    return [...new Set(own.flatMap((id) => [id, ...librariesIn(g, id)]))].map((id) => g.byId.get(id)).sort(byTitle);
}
