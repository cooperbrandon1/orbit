import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fieldList } from "./graph.js";
import { coverage } from "./coverage.js";
import { CATEGORIES, LAYERS, UNSORTED_LABEL } from "./model.js";
import { gapCategory } from "./category.js";
import { whySentences } from "./why.js";
import { blastAll, picksAll, SHOW_DEFAULT, systemView } from "./system.js";
import { sourceView } from "./sources.js";
import { listData } from "./list.js";
const TEXT_FIELDS = ["summary", "statement", "definition", "goal", "measure", "rationale", "applies_when", "notes", "owner", "repo"];
/** Everything the map needs, as one JSON document. */
export function mapData(g, focus) {
    const layerRank = new Map(LAYERS.map((l, i) => [l.id, i]));
    return {
        name: g.repo.config.name,
        generatedAt: new Date().toISOString(),
        focus: focus ?? null,
        types: Object.fromEntries(g.repo.config.types.map((t) => [t.id, { label: t.label, plural: t.plural, layer: t.layer, layerRank: layerRank.get(t.layer) ?? 9 }])),
        links: Object.fromEntries(g.repo.config.links.map((l) => [l.id, { up: l.up, verb: l.verb }])),
        nodes: g.nodes.map((n) => {
            const out = { id: n.id, type: n.type, title: n.title, trust: g.trust(n.id) };
            for (const f of TEXT_FIELDS)
                if (typeof n.fields[f] === "string")
                    out[f] = n.fields[f];
            for (const f of ["paths", "caveats", "also_called"]) {
                const v = fieldList(n, f);
                if (v.length)
                    out[f] = v;
            }
            const sources = (n.review.sources ?? []).map(sourceView);
            if (sources.length)
                out.sources = sources;
            if (n.review.author)
                out.author = n.review.author;
            const { whys, more } = whySentences(g, n.id);
            if (whys.length) {
                out.why = whys.map((w) => ({ parts: w.parts, trust: w.trust }));
                if (more)
                    out.morePaths = more;
            }
            return out;
        }),
        edges: g.edges.map((e) => ({ from: e.from, to: e.to, type: e.type, status: e.status, ...(e.note ? { note: e.note } : {}), ...(e.evidence ? { evidence: e.evidence } : {}) })),
        gaps: g.repo.gaps.filter((x) => x.status === "open").map((x) => ({ id: x.id, kind: x.kind, category: gapCategory(g, x) ?? null, question: x.question, ...(x.found ? { found: x.found } : {}), route_to: x.route_to, about: x.about })),
        categories: [...CATEGORIES, { id: null, label: UNSORTED_LABEL }],
        coverage: coverage(g),
        system: systemData(g),
    };
}
/** Map's view of the system, each node's blast radius and what picking it lights, worked out once here so the page only draws it. */
function systemData(g) {
    const view = systemView(g);
    return { nodes: view.nodes, links: view.links, blast: Object.fromEntries(blastAll(g, view)), picks: Object.fromEntries(picksAll(g, view)), showDefault: SHOW_DEFAULT };
}
export function templatePath(file = "map.html") {
    const here = dirname(fileURLToPath(import.meta.url));
    // dist/src/viz.js -> ../../viz/map.html
    return join(here, "..", "..", "viz", file);
}
const asScriptJson = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
export function renderMap(g, focus, calls) {
    const template = readFileSync(templatePath(), "utf8");
    const data = mapData(g, focus);
    const json = asScriptJson(data);
    // The List view reads the same map as pages; it lives in the same file so there is one thing to open.
    const list = readFileSync(templatePath("list.html"), "utf8").replace("__ORBIT_LIST_DATA__", () => asScriptJson(listData(g, data.generatedAt, calls)));
    const title = `${g.repo.config.name} · Orbit`.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    return template.replace("__ORBIT_TITLE__", title).replace("__ORBIT_DATA__", () => json).replace("__ORBIT_LIST__", () => list);
}
