/** Live links from a use case back to the ones right before it, or on to the ones right after it. */
const links = (g, id, back) => g.edgesOf(id).filter((e) => e.type === "comes_after" && (back ? e.from : e.to) === id && g.live(e));
function hops(g, id, back) {
    const out = [];
    const seen = new Set([id]);
    const queue = [id];
    for (let at = queue.shift(); at !== undefined; at = queue.shift())
        for (const link of links(g, at, back)) {
            const next = back ? link.to : link.from;
            if (seen.has(next))
                continue;
            seen.add(next);
            queue.push(next);
            out.push({ node: g.byId.get(next), beside: g.byId.get(at), link });
        }
    return out;
}
/** What starts from what this use case leaves, the next one first. */
export const laterThan = (g, id) => hops(g, id, false);
/** The use cases right before and right after this one. */
export const besides = (g, id) => ({
    before: links(g, id, true).map((e) => g.byId.get(e.to)),
    next: links(g, id, false).map((e) => g.byId.get(e.from)),
});
/** What comes before this use case, all the way back, in the order it happens. */
export function earlierThan(g, id) {
    const by = new Map(hops(g, id, true).map((h) => [h.node.id, h]));
    const out = [];
    const seen = new Set([id]);
    const visit = (at) => {
        for (const { to } of links(g, at, true)) {
            if (seen.has(to))
                continue;
            seen.add(to);
            visit(to);
            out.push(by.get(to));
        }
    };
    visit(id);
    return out;
}
/** Use cases that end up after themselves, each loop once. */
export function loops(g) {
    const out = [];
    const done = new Set();
    const visit = (id, path) => {
        const at = path.indexOf(id);
        if (at >= 0)
            out.push(path.slice(at).map((x) => g.byId.get(x)));
        if (at >= 0 || done.has(id))
            return;
        for (const { to } of links(g, id, true))
            visit(to, [...path, id]);
        done.add(id);
    };
    for (const u of g.ofType("use_case"))
        visit(u.id, []);
    return out;
}
