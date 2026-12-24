import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse } from "yaml";
import { CORE_LINK_TYPES, CORE_NODE_TYPES, CATEGORIES, GAP_KINDS, LAYERS, RENAMED_LAYERS, } from "./model.js";
import { unreadInGap, unreadInNode, unreadInReading } from "./fields.js";
export const diskSource = (root) => ({
    list(dir) {
        const abs = join(root, dir);
        if (!existsSync(abs))
            return [];
        const out = [];
        const walk = (d) => {
            for (const name of readdirSync(d).sort()) {
                const p = join(d, name);
                if (statSync(p).isDirectory())
                    walk(p);
                else
                    out.push(relative(root, p).split(sep).join("/"));
            }
        };
        walk(abs);
        return out;
    },
    read: (p) => readFileSync(join(root, p), "utf8"),
    exists: (p) => existsSync(join(root, p)),
});
const isYaml = (p) => /\.ya?ml$/i.test(p);
const asString = (v) => (typeof v === "string" ? v : v == null ? undefined : String(v));
const asStrings = (v) => (Array.isArray(v) ? v.map(String) : v == null ? [] : [String(v)]);
const isRaw = (v) => !!v && typeof v === "object" && !Array.isArray(v);
/** A date YAML reads as a Date comes back as YYYY-MM-DD. */
const asDay = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : asString(v) ?? "");
/** `{ by, on }`. */
export const asStamp = (v) => (isRaw(v) ? { by: asString(v.by) ?? "", on: asDay(v.on) } : undefined);
const asOptions = (v) => (Array.isArray(v) ? v.filter(isRaw) : []).map((o) => ({
    says: asString(o.says) ?? "",
    ...(o.more == null ? {} : { more: asString(o.more) }),
    said_by: asStrings(o.said_by),
    code: asStrings(o.code),
    ...(o.rule == null ? {} : { rule: asString(o.rule) }),
}));
const asAnswer = (v) => isRaw(v)
    ? {
        ...(typeof v.option === "number" ? { option: v.option } : {}),
        ...(v.says == null ? {} : { says: asString(v.says) }),
        ...(v.agreed === true ? { agreed: true } : {}),
        ...(v.why == null ? {} : { why: asString(v.why) }),
        ...(v.by == null ? {} : { by: asString(v.by) }),
        on: asDay(v.on),
        code: asStrings(v.code),
    }
    : undefined;
const CONFIG = "orbit.config.yaml";
/** The layer a config's own type sits in. An old layer id still works, with a warning; an unknown one is an error. */
export function configLayer(type, named, problems) {
    if (named === undefined)
        return "use_cases";
    if (LAYERS.some((l) => l.id === named))
        return named;
    const now = RENAMED_LAYERS[named];
    if (now) {
        problems.push({ level: "warning", file: CONFIG, message: `Type \`${type}\` names layer \`${named}\`, which is now called \`${now}\`. Change it in the config; the old name still works for now.` });
        return now;
    }
    problems.push({ level: "error", file: CONFIG, message: `Type \`${type}\` names layer \`${named}\`, which isn't a layer. Use one of: ${LAYERS.map((l) => l.id).join(", ")}.` });
    return "use_cases";
}
function readConfig(src, problems) {
    let raw = {};
    for (const name of ["orbit.config.yaml", "orbit.config.yml"]) {
        if (src.exists(name)) {
            try {
                raw = parse(src.read(name)) ?? {};
            }
            catch (e) {
                problems.push({ level: "error", file: name, message: `Cannot parse config: ${e.message}` });
            }
            break;
        }
    }
    const types = [...CORE_NODE_TYPES];
    for (const t of raw.types ?? []) {
        const id = asString(t.id);
        if (!id)
            continue;
        const def = {
            id,
            layer: configLayer(id, asString(t.layer), problems),
            label: asString(t.label) ?? id,
            plural: asString(t.plural) ?? `${asString(t.label) ?? id}s`,
            required: asStrings(t.required),
        };
        const i = types.findIndex((x) => x.id === id);
        if (i >= 0)
            types[i] = def;
        else
            types.push(def);
    }
    const links = [...CORE_LINK_TYPES];
    for (const l of raw.links ?? []) {
        const id = asString(l.id);
        if (!id)
            continue;
        const def = {
            id,
            from: asStrings(l.from),
            to: asStrings(l.to),
            up: asString(l.up) ?? "none",
            verb: asString(l.verb) ?? id.replace(/_/g, " "),
        };
        const i = links.findIndex((x) => x.id === id);
        if (i >= 0)
            links[i] = def;
        else
            links.push(def);
    }
    const review = raw.review ?? {};
    const addresses = raw.web_addresses && typeof raw.web_addresses === "object" ? raw.web_addresses : {};
    const web_addresses = {};
    for (const [k, v] of Object.entries(addresses))
        if (typeof v === "string" && v.trim())
            web_addresses["/" + k.replace(/^\/+|\/+$/g, "")] = v.trim();
    return {
        web_addresses,
        name: asString(raw.name) ?? "Knowledge map",
        types,
        links,
        review: {
            require_source: review.require_source !== false,
            require_reviewer: review.require_reviewer !== false,
        },
    };
}
function toNode(file, doc, problems) {
    const id = asString(doc.id);
    const type = asString(doc.type);
    if (!id || !type) {
        problems.push({ level: "error", file, message: "Every node needs an `id` and a `type`." });
        return null;
    }
    const r = doc.review ?? {};
    const review = {
        author: asString(r.author),
        reviewed_by: asStrings(r.reviewed_by),
        sources: asStrings(r.sources),
        bypass: asString(r.bypass),
        verified_at: asString(r.verified_at),
        stamp: asStamp(r.stamp),
        evidence: asString(r.evidence),
    };
    const links = [];
    const rawLinks = doc.links;
    if (rawLinks != null && !Array.isArray(rawLinks)) {
        problems.push({ level: "error", file, id, message: "`links` must be a list." });
    }
    for (const l of Array.isArray(rawLinks) ? rawLinks : []) {
        links.push({
            to: asString(l?.to) ?? "",
            type: asString(l?.type) ?? "",
            status: asString(l?.status) ?? "proposed",
            note: asString(l?.note),
            evidence: asString(l?.evidence),
            stamp: asStamp(l?.stamp),
            ...(l?.at == null ? {} : { at: asStrings(l.at) }),
        });
    }
    const fields = {};
    for (const [k, v] of Object.entries(doc)) {
        if (!["id", "type", "title", "status", "review", "links"].includes(k))
            fields[k] = v;
    }
    return {
        id,
        type,
        title: asString(doc.title) ?? "",
        status: asString(doc.status) ?? "proposed",
        review,
        links,
        fields,
        file,
    };
}
/** What was read from the code, one file for each use case, laid beside what people said about it. */
function readReadings(src, nodes, unread, problems) {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const file of src.list("read").filter(isYaml)) {
        const err = (message, id) => problems.push({ level: "error", file, ...(id ? { id } : {}), message });
        let doc;
        try {
            doc = parse(src.read(file));
        }
        catch (e) {
            err(`Cannot parse YAML: ${e.message.split("\n")[0]}`);
            continue;
        }
        const of = isRaw(doc) ? asString(doc.of) : undefined;
        if (!isRaw(doc) || !of) {
            err("A reading needs `of`: the use case it is about, like `of: use_case:place-standing-order`.");
            continue;
        }
        const n = byId.get(of);
        if (n?.type !== "use_case") {
            err(n ? `This is about ${of}, which isn't a use case. Only a use case has a reading.` : `This is about "${of}", which isn't on the map. If the use case was renamed or merged, rename this file and its \`of\` too.`);
            continue;
        }
        if (n.reading) {
            err(`${of} is already read in ${n.reading.file}. Keep the later of the two.`, of);
            continue;
        }
        const commits = {};
        for (const [repo, commit] of Object.entries(isRaw(doc.commits) ? doc.commits : {}))
            commits[repo] = typeof commit === "string" ? commit : "";
        n.reading = { of, on: asDay(doc.read), commits, nothing_in: asStrings(doc.nothing_in), steps: doc.steps, traffic: doc.traffic, file };
        unread.push(...unreadInReading(doc).map((u) => ({ ...u, file, id: of, type: "reading" })));
    }
}
export function loadFrom(src, root) {
    const problems = [];
    const config = readConfig(src, problems);
    const nodes = [];
    const unread = [];
    const required = config.types.flatMap((t) => t.required);
    for (const file of src.list("nodes").filter(isYaml)) {
        let doc;
        try {
            doc = parse(src.read(file));
        }
        catch (e) {
            problems.push({ level: "error", file, message: `Cannot parse YAML: ${e.message.split("\n")[0]}` });
            continue;
        }
        if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
            problems.push({ level: "error", file, message: "A node file must hold one YAML mapping." });
            continue;
        }
        const n = toNode(file, doc, problems);
        if (!n)
            continue;
        nodes.push(n);
        unread.push(...unreadInNode(doc, required).map((u) => ({ ...u, file, id: n.id, type: n.type })));
    }
    readReadings(src, nodes, unread, problems);
    const gaps = [];
    for (const file of src.list("gaps").filter(isYaml)) {
        try {
            const g = parse(src.read(file));
            const id = asString(g?.id);
            const question = asString(g?.question);
            if (!id || !question) {
                problems.push({ level: "error", file, message: "A gap needs an `id` and a `question`." });
                continue;
            }
            const kind = asString(g.kind) ?? "question";
            if (!GAP_KINDS.includes(kind)) {
                problems.push({ level: "error", file, id, message: `A gap's \`kind\` is "question", "report" or "why"; got "${kind}".` });
            }
            const category = asString(g.category);
            if (category && !CATEGORIES.some((c) => c.id === category)) {
                problems.push({ level: "error", file, id, message: `A question's \`category\` is "business" (how people work) or "technical" (how it is built and where it runs); got "${category}".` });
            }
            gaps.push({
                id,
                kind: GAP_KINDS.includes(kind) ? kind : "question",
                category: CATEGORIES.find((c) => c.id === category)?.id,
                question,
                found: asString(g.found),
                options: asOptions(g.options),
                guess: asString(g.guess),
                answer: asAnswer(g.answer),
                route_to: asString(g.route_to),
                about: asStrings(g.about),
                raised_by: asString(g.raised_by),
                sources: asStrings(g.sources),
                notes: asString(g.notes),
                status: asString(g.status) === "answered" ? "answered" : "open",
                file,
            });
            unread.push(...unreadInGap(g).map((u) => ({ ...u, file, id, type: "gap" })));
        }
        catch (e) {
            problems.push({ level: "error", file, message: `Cannot parse YAML: ${e.message.split("\n")[0]}` });
        }
    }
    return { root, config, nodes, gaps, unread, problems };
}
export const load = (root) => loadFrom(diskSource(root), root);
