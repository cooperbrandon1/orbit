import { field } from "./graph.js";
import { TRUST_WORDS } from "./model.js";
import { sidesText, wrongSentence } from "./commands.js";
import { decisions, isOpen, wrongs } from "./decisions.js";
export function parity(g, from, to) {
    // What a system is, runs on and keeps its data in isn't knowledge to carry over: the old app itself never moves.
    const isBuilt = (n) => g.nodeTypes.get(n.type)?.layer === "implementation";
    const repoOf = (id) => field(g.byId.get(id), "repo");
    const repos = [...new Set(g.ofType("implementation").map((n) => field(n, "repo")).filter((r) => !!r))].sort();
    const rows = new Map();
    const row = (id) => {
        if (!rows.has(id))
            rows.set(id, { node: g.byId.get(id), from: [], to: [] });
        return rows.get(id);
    };
    const knownFalse = [];
    const deps = { from: new Set(), to: new Set() };
    for (const e of g.edges) {
        const code = g.byId.get(e.from);
        if (code.type !== "implementation")
            continue;
        const repo = repoOf(e.from);
        if (repo !== from && repo !== to)
            continue;
        const target = g.byId.get(e.to);
        if (target.type === "integration") {
            if (e.status !== "contradicted")
                deps[repo === from ? "from" : "to"].add(e.to);
            continue;
        }
        if (isBuilt(target))
            continue;
        if (e.status === "contradicted") {
            if (repo === from)
                knownFalse.push({ edge: e, code, node: target });
            continue;
        }
        const r = row(e.to);
        if (repo === from && !r.from.includes(code))
            r.from.push(code);
        if (repo === to && !r.to.includes(code))
            r.to.push(code);
    }
    const order = (a, b) => a.node.type.localeCompare(b.node.type) || a.node.title.localeCompare(b.node.title);
    const all = [...rows.values()].sort(order);
    const inFrom = (ref) => !!ref?.startsWith(`code:${from}/`);
    return {
        from,
        to,
        repos,
        carried: all.filter((r) => r.from.length && r.to.length),
        missing: all.filter((r) => r.from.length && !r.to.length),
        added: all.filter((r) => !r.from.length && r.to.length),
        toDecide: decisions(g).filter((d) => isOpen(d) && d.sides.some((s) => s.option.code.some(inFrom))),
        wrong: wrongs(g).filter((w) => inFrom(w.ref)),
        knownFalse,
        thirdParties: [...deps.from].filter((id) => !deps.to.has(id)).map((id) => g.byId.get(id)).sort((a, b) => a.title.localeCompare(b.title)),
    };
}
export function parityText(g, p) {
    const repos = `Repos on the map: ${p.repos.join(", ") || "none"}.`;
    if (!p.repos.includes(p.from))
        return `No code on the map has \`repo: ${p.from}\`. ${repos}`;
    const t = (n) => `${n.title} (${g.label(n.type)}, ${TRUST_WORDS[g.trust(n.id)]})`;
    const names = (ns) => ns.map((n) => n.title).join(", ");
    const verb = (e) => g.linkTypes.get(e.type)?.verb ?? e.type.replace(/_/g, " ");
    const total = p.carried.length + p.missing.length;
    const out = [`${p.from} → ${p.to}: ${p.carried.length} of ${total} carried over`];
    // A rewrite starts here, before any of the new code is on the map. So does a misspelled name.
    if (!p.repos.includes(p.to))
        out.push(`No code on the map has \`repo: ${p.to}\` yet. If it should, check the spelling. ${repos}`);
    out.push("");
    if (p.toDecide.length) {
        out.push(`Nobody has decided (${p.toDecide.length}). Ask before you build the screen each one is on:`);
        for (const d of p.toDecide)
            out.push(`  ${d.gap.question} ${sidesText(d)}${d.gap.route_to ? `  [ask ${d.gap.route_to}]` : ""}`);
        out.push("");
    }
    if (p.wrong.length || p.knownFalse.length) {
        out.push(`Known false in ${p.from}. The new system shouldn't copy these:`);
        for (const w of p.wrong)
            out.push(`  ${wrongSentence(g, w).replace(/`/g, "")}`);
        for (const k of p.knownFalse)
            out.push(`  ${k.code.title} does not ${verb(k.edge)} ${k.node.title}. ${k.edge.note ?? ""}`);
        out.push("");
    }
    if (p.missing.length) {
        out.push(`Not carried over yet (${p.missing.length}):`);
        for (const r of p.missing)
            out.push(`  ${t(r.node)}: in ${p.from} by ${names(r.from)}`);
        out.push("");
    }
    if (p.thirdParties.length)
        out.push(`Third parties ${p.from} depends on and ${p.to} does not: ${names(p.thirdParties)}`, "");
    if (p.carried.length) {
        out.push(`Carried over (${p.carried.length}):`);
        for (const r of p.carried)
            out.push(`  ${t(r.node)}: ${names(r.from)} → ${names(r.to)}`);
        out.push("");
    }
    if (p.added.length) {
        out.push(`Only in ${p.to} (${p.added.length}):`);
        for (const r of p.added)
            out.push(`  ${t(r.node)}: ${names(r.to)}`);
        out.push("");
    }
    out.push(`This compares what the map records, not the two systems. A test that passes on both is what shows they do the same.`);
    return out.join("\n").trimEnd();
}
