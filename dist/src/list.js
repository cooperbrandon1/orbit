import { field, fieldList } from "./graph.js";
import { coverage } from "./coverage.js";
import { falseSentence, questions } from "./commands.js";
import { CATEGORIES, LAYERS, TRUST_WORDS, UNSORTED_LABEL } from "./model.js";
import { QUESTION_KINDS } from "./category.js";
import { gist } from "./scope.js";
import { whySentences } from "./why.js";
import { sourceView } from "./sources.js";
import { appsOf, membersOf } from "./apps.js";
import { runningOn } from "./servers.js";
import { usersOf } from "./databases.js";
import { storesOf, touchName } from "./data.js";
import { journeysOf, trafficNote } from "./steps.js";
import { appsBuilding, isLibrary, librariesOf, sharedIds } from "./shared.js";
import { systemView } from "./system.js";
import { besides } from "./sequence.js";
// The map's List view: the same knowledge as pages to read, one per node, with an overview and a
// "To confirm" page. Built here as plain data; viz/list.html draws it inside the map file.
/** Section headings for each link type, read from the node's end: [this node is the link's `from`, its `to`]. */
const HEADINGS = {
    comes_after: ["Comes after", "What comes next"],
    advances: ["Objectives it advances", "Use cases that advance it"],
    serves: ["Who it serves", "What they do"],
    refines: ["Part of", "Broken down into"],
    realizes: ["Delivers", "Built in"],
    constrains: ["Applies to", "Rules that apply"],
    enforces: ["Enforces", "Enforced in"],
    about: ["Concepts it uses", "Rules that use this concept"],
    implements: ["Implements", "Implemented in"],
    depends_on: ["Depends on", "Used by"],
    relates_to: ["Related", "Related"],
    happens_in: ["Happens in", "Used for"],
    part_of: ["Belongs to", "Built from"],
    runs_on: ["Runs on", "Runs here"],
    uses: ["Keeps data in", "Used by"],
    writes: ["Data it writes", "Written by"],
    reads: ["Data it reads", "Read by"],
};
const FIELD_LABELS = [
    ["also_called", "Also called"],
    ["goal", "Goal"],
    ["measure", "Measure"],
    ["rationale", "Why"],
    ["applies_when", "Applies when"],
    ["notes", "Notes"],
    ["owner", "Owner"],
    ["environment", "Environment"],
    ["hosts", "Hosts"],
    ["os", "Operating system"],
    ["platform", "Platform"],
    ["hosting", "Hosting"],
    ["engine", "Engine"],
    ["repo", "Repo"],
];
/** Where a page's opening line comes from, in order: the field a reader most needs for that type. */
function lead(n) {
    for (const key of ["statement", "definition", "goal", "summary"]) {
        const text = field(n, key);
        if (text)
            return { key, text, kind: key === "statement" ? "statement" : key === "definition" ? "definition" : "summary" };
    }
    return { key: "", text: "", kind: "summary" };
}
export function listData(g, generatedAt, calls) {
    const ref = (id) => {
        const n = g.byId.get(id);
        return { id, title: n.title, type: n.type, trust: g.trust(id), gist: gist(n) };
    };
    const sortRefs = (xs) => xs.sort((a, b) => a.title.localeCompare(b.title));
    const qs = questions(g);
    const shared = sharedIds(g);
    // What System draws: those pages link straight to their place there.
    const inSystem = new Set(systemView(g, shared).nodes.map((n) => n.id));
    const ofType = (ids, type) => sortRefs([...new Set(ids)].filter((x) => g.byId.get(x)?.type === type).map(ref));
    const page = (n) => {
        const l = lead(n);
        const live = g.edgesOf(n.id).filter((e) => e.status !== "contradicted");
        const groups = new Map();
        for (const e of live) {
            const out = e.from === n.id;
            const [asFrom, asTo] = HEADINGS[e.type] ?? [`${g.linkTypes.get(e.type)?.verb ?? e.type}`, `Linked from (${e.type.replace(/_/g, " ")})`];
            const heading = out ? asFrom : asTo;
            groups.set(heading, [...(groups.get(heading) ?? []), { e, other: out ? e.to : e.from }]);
        }
        // Headings follow the link types' order: what a node is for comes before what it is built on.
        const order = Object.keys(HEADINGS);
        const rank = (xs) => (order.indexOf(xs[0].e.type) + order.length + 1) % (order.length + 1);
        const sections = [...groups].sort((a, b) => rank(a[1]) - rank(b[1])).map(([heading, xs]) => ({
            heading,
            items: sortRefs(xs.map(({ e, other }) => ({ ...ref(other), linkStatus: e.status, evidence: e.evidence ?? null, note: e.note ?? null, link: { from: e.from, type: e.type, to: e.to } }))),
        }));
        // Pages for the top of the map also say who or what sits beside them, which the links alone don't show.
        const derived = [];
        if (n.type === "objective") {
            const ucs = [...g.reach(n.id, "down")].filter((x) => g.byId.get(x)?.type === "use_case");
            const people = ucs.flatMap((u) => g.neighbors(u, "up").filter((x) => g.byId.get(x)?.type === "persona"));
            if (people.length)
                derived.push({ heading: "People it serves", items: ofType(people, "persona") });
        }
        if (n.type === "persona") {
            const ucs = [...g.reach(n.id, "down")].filter((x) => g.byId.get(x)?.type === "use_case");
            const objectives = ucs.flatMap((u) => [...g.reach(u, "up")]);
            if (objectives.length)
                derived.push({ heading: "Objectives their work advances", items: ofType(objectives, "objective") });
        }
        if (n.type === "app") {
            // An app sits beside the why chain; who uses it and what for come through its use cases.
            const ucs = membersOf(g, n.id).useCases.map((u) => u.id);
            const people = ucs.flatMap((u) => g.neighbors(u, "up").filter((x) => g.byId.get(x)?.type === "persona"));
            const objectives = ucs.flatMap((u) => [...g.reach(u, "up")]);
            if (people.length)
                derived.push({ heading: "People who use it", items: ofType(people, "persona") });
            if (objectives.length)
                derived.push({ heading: "Objectives it serves", items: ofType(objectives, "objective") });
            // Code it doesn't own but runs: what a change elsewhere can break here, and what a rewrite has to bring along.
            const libs = librariesOf(g, n.id).filter((l) => !g.edgesOf(l.id).some((e) => e.type === "part_of" && e.from === l.id && e.to === n.id));
            if (libs.length)
                derived.push({ heading: "Libraries it builds in", items: libs.map((l) => ({ ...ref(l.id), ...(shared.has(l.id) ? { note: `also in ${appsBuilding(g, l.id).filter((a) => a.id !== n.id).map((a) => a.title).join(", ")}` } : {}) })) });
        }
        if (n.type === "server") {
            // Apps whose code runs here count too: "which apps are on this server" is the question people ask.
            const { apps } = runningOn(g, n.id);
            const viaCode = apps.filter((a) => !g.edgesOf(n.id).some((e) => e.type === "runs_on" && e.from === a.id));
            if (viaCode.length)
                derived.push({ heading: "Apps whose code runs here", items: viaCode.map((a) => ref(a.id)) });
            const ucs = apps.flatMap((a) => membersOf(g, a.id).useCases.map((u) => u.id));
            const people = [...g.reach(n.id, "up"), ...ucs].flatMap((x) => (g.byId.get(x)?.type === "persona" ? [x] : g.neighbors(x, "up").filter((y) => g.byId.get(y)?.type === "persona")));
            if (people.length)
                derived.push({ heading: "People who depend on it", items: ofType(people, "persona") });
        }
        if (n.type === "database") {
            // Apps whose code uses it count too: "which apps share this database" is the question people ask.
            const { apps } = usersOf(g, n.id);
            const viaCode = apps.filter((a) => !g.edgesOf(n.id).some((e) => e.type === "uses" && e.from === a.id));
            if (viaCode.length)
                derived.push({ heading: "Apps whose code uses it", items: viaCode.map((a) => ref(a.id)) });
            const ucs = apps.flatMap((a) => membersOf(g, a.id).useCases.map((u) => u.id));
            const people = [...g.reach(n.id, "up"), ...ucs].flatMap((x) => (g.byId.get(x)?.type === "persona" ? [x] : g.neighbors(x, "up").filter((y) => g.byId.get(y)?.type === "persona")));
            if (people.length)
                derived.push({ heading: "People who depend on it", items: ofType(people, "persona") });
        }
        if (n.type === "concept") {
            // Which database each side is in: two apps that write the same kind of data may each keep their own copy.
            const kept = storesOf(g, n.id).filter((s) => s.database);
            const side = (label, xs) => (xs.length ? `${label} ${xs.map(touchName).join(", ")}` : "");
            if (kept.length)
                derived.push({ heading: "Kept in", items: kept.map((s) => ({ ...ref(s.database.id), note: [side("written by", s.writers), side("read by", s.readers)].filter(Boolean).join("; ") })) });
        }
        if (isLibrary(n)) {
            // A library runs inside what builds it in: the apps that do are what a change to it reaches.
            const apps = appsBuilding(g, n.id);
            if (apps.length)
                derived.push({ heading: apps.length > 1 ? "Shared by these apps" : "Built into", items: apps.map((a) => ref(a.id)) });
        }
        const beside = (x) => ({ ...ref(x.id), where: appsOf(g, x.id).map((a) => a.title).join(", ") });
        const { before, next } = n.type === "use_case" ? besides(g, n.id) : { before: [], next: [] };
        const behind = (b) => ({ ...ref(b.node.id), steps: b.steps, writes: !!b.writes });
        const journeys = n.type !== "use_case" ? [] : journeysOf(g, n).map((j) => ({
            app: j.app ? ref(j.app.id) : null,
            steps: j.steps.map((s) => ({ id: s.id, n: s.n, title: s.title, person: s.person ?? null, system: s.system ?? null, inferred: s.inferred, stamp: s.stamp ?? null, count: s.count, code: s.code.map((c) => c.slice("code:".length)), at: s.at })),
            traffic: j.traffic ? { note: trafficNote(j.traffic), counted: j.traffic.counted, arrivesFrom: [...j.traffic.arrivesFrom].sort((a, b) => b[1] - a[1]) } : null,
            needs: j.needs.map(behind),
            data: j.data.map(behind),
            before: before.map(beside),
            next: next.map(beside),
        }));
        const top = n.type === "objective" || n.type === "persona" || n.type === "app";
        const { whys, more } = whySentences(g, n.id, 8);
        return {
            id: n.id,
            type: n.type,
            title: n.title,
            names: fieldList(n, "also_called"),
            trust: g.trust(n.id),
            inSystem: inSystem.has(n.id),
            lead: l.text,
            leadKind: l.kind,
            leadKey: l.key,
            summary: l.key !== "summary" ? field(n, "summary") ?? null : null,
            fields: FIELD_LABELS.filter(([k]) => k !== l.key && fieldList(n, k).length).map(([k, label]) => ({ label, value: fieldList(n, k).join(", ") })),
            caveats: fieldList(n, "caveats"),
            paths: fieldList(n, "paths"),
            review: n.review,
            sources: (n.review.sources ?? []).map(sourceView),
            file: n.file,
            falseLinks: g
                .edgesOf(n.id)
                .filter((e) => e.status === "contradicted")
                .map((e) => ({ sentence: falseSentence(g, e), note: e.note ?? null, other: e.from === n.id ? e.to : e.from })),
            journeys,
            sections,
            derived,
            // null: nothing sits above this type, so there is no "why" to read back.
            whys: top ? null : whys.map((w) => ({ parts: w.parts, trust: w.trust })),
            morePaths: more,
            questions: qs.filter((q) => q.about === n.id).map((q) => ({ kind: q.kind, category: q.category ?? null, text: q.text, routeTo: q.routeTo ?? null })),
        };
    };
    const c = coverage(g);
    return {
        name: g.repo.config.name,
        generatedAt,
        trustWords: TRUST_WORDS,
        // Who can answer, in the order Home lists them, and what each kind of question means.
        categories: [...CATEGORIES, { id: null, label: UNSORTED_LABEL }],
        questionKinds: Object.entries(QUESTION_KINDS).map(([kind, k]) => ({ kind, means: k.means })),
        linkVerbs: Object.fromEntries(g.repo.config.links.map((l) => [l.id, l.verb])),
        calls: calls ? { mode: calls.mode } : null,
        layers: LAYERS,
        types: g.repo.config.types.map((t) => ({ id: t.id, label: t.label, plural: t.plural, layer: t.layer, count: g.ofType(t.id).length })),
        pages: g.nodes.map(page),
        objectives: sortRefs(g.ofType("objective").map((o) => ref(o.id))).map((o) => ({
            ...o,
            useCases: sortRefs(g
                .edgesOf(o.id)
                .filter((e) => e.type === "advances" && e.to === o.id && g.live(e))
                .map((e) => ({ ...ref(e.from), personas: ofType(g.neighbors(e.from, "up"), "persona") }))),
        })),
        coverage: {
            codeToPersona: c.codeToPersona,
            codeToObjective: c.codeToObjective,
            rulesEnforced: c.rulesEnforced,
            useCasesWithObjective: c.useCasesWithObjective,
            reviewed: c.reviewed,
        },
        knownFalse: c.contradictions.map((x) => ({
            from: ref(x.from),
            to: ref(x.to),
            verb: g.linkTypes.get(x.type)?.verb ?? x.type.replace(/_/g, " "),
            sentence: falseSentence(g, x),
            note: x.note,
        })),
        questions: qs.map((q) => ({ kind: q.kind, category: q.category ?? null, text: q.text, about: q.about && g.byId.has(q.about) ? ref(q.about) : null, routeTo: q.routeTo ?? null })),
    };
}
