import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { blastAll, picksAll, SHOW_DEFAULT, systemView } from "./system.js";
import { pagesData } from "./pages.js";
/** What System draws: its nodes and links, each node's blast radius and what picking it lights, worked out once here so the page only draws it. */
export function systemData(g) {
    const view = systemView(g);
    return {
        // A repo can rename a type for its people ("System" for "App"), and System uses its words.
        types: Object.fromEntries(g.repo.config.types.map((t) => [t.id, { label: t.label, plural: t.plural }])),
        nodes: view.nodes.map((n) => ({ ...n, type: g.byId.get(n.id).type, title: g.byId.get(n.id).title })),
        // What is there and what needs what. A link somebody said isn't real is left out rather than drawn as wrong.
        links: view.links.filter((l) => l.trust !== "known-false").map(({ trust: _, ...l }) => l),
        blast: Object.fromEntries(blastAll(g, view)),
        picks: Object.fromEntries(picksAll(g, view)),
        showDefault: SHOW_DEFAULT,
    };
}
export function templatePath(file = "map.html") {
    const here = dirname(fileURLToPath(import.meta.url));
    // dist/src/viz.js -> ../../viz/map.html
    return join(here, "..", "..", "viz", file);
}
const asScriptJson = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
const asText = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** The whole map as one HTML file: the pages, and System drawn from the same map. */
export function renderMap(g, { focus, ...options } = {}) {
    const fill = {
        __ORBIT_TITLE__: asText(`${g.repo.config.name} · Orbit`),
        __ORBIT_NAME__: asText(g.repo.config.name),
        __ORBIT_APPS__: asText(g.nodeTypes.get("app")?.plural ?? "Apps"),
        __ORBIT_SYSTEM_DATA__: asScriptJson(systemData(g)),
        __ORBIT_PAGES__: readFileSync(templatePath("pages.html"), "utf8").replace("__ORBIT_PAGES_DATA__", () => asScriptJson({ ...pagesData(g, new Date().toISOString(), options), focus: focus && g.byId.has(focus) ? focus : null })),
    };
    return readFileSync(templatePath(), "utf8").replace(/__ORBIT_[A-Z_]+__/g, (key) => fill[key] ?? key);
}
