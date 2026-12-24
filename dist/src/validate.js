import { Graph, fieldList } from "./graph.js";
import { matchesAny } from "./glob.js";
import { DATABASE_FIELDS, EVIDENCE, SERVER_FIELDS, STATUSES } from "./model.js";
import { distinctOf, mergedInto, replacesOf } from "./merge.js";
import { NEEDS_SOURCE, VERIFIED_AT, isSpoken } from "./sources.js";
import { callFieldProblems } from "./calls.js";
import { gapCategory } from "./category.js";
import { stepProblems } from "./steps.js";
import { unreadMessage } from "./fields.js";
import { conceptsNamed } from "./names.js";
import { loops } from "./sequence.js";
import { gapLeaks, hasVersion, leakMessage, nodeLeaks, readingLeaks } from "./safety.js";
import { gapProblems } from "./gap-check.js";
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** Everything wrong with a repo. Errors fail CI; warnings point at knowledge worth adding. */
export function validate(repo) {
    const problems = [...repo.problems];
    const err = (file, id, message) => problems.push({ level: "error", file, id, message });
    const warn = (file, id, message) => problems.push({ level: "warning", file, id, message });
    const types = new Map(repo.config.types.map((t) => [t.id, t]));
    const linkTypes = new Map(repo.config.links.map((l) => [l.id, l]));
    const seen = new Map();
    const byId = new Map(repo.nodes.map((n) => [n.id, n]));
    const merged = mergedInto(repo);
    const missing = (to) => (merged.has(to) ? `"${to}", which was merged into ${merged.get(to)}. Point it there instead` : `"${to}", which does not exist`);
    for (const n of repo.nodes) {
        const { file, id } = n;
        if (seen.has(id))
            err(file, id, `Duplicate id; also in ${seen.get(id)}.`);
        else
            seen.set(id, file);
        const def = types.get(n.type);
        if (!def) {
            err(file, id, `Unknown type "${n.type}". Known types: ${[...types.keys()].join(", ")}.`);
            continue;
        }
        const [prefix, slug] = id.split(":");
        if (prefix !== n.type || !slug || !SLUG.test(slug)) {
            err(file, id, `Ids look like "${n.type}:lower-case-words"; got "${id}".`);
        }
        else {
            const base = file.split("/").pop().replace(/\.ya?ml$/i, "");
            if (base !== slug)
                err(file, id, `File name should be ${slug}.yaml to match the id.`);
        }
        if (!n.title.trim())
            err(file, id, "Missing `title`.");
        for (const f of def.required) {
            const v = n.fields[f];
            if (v == null || (typeof v === "string" && !v.trim()))
                err(file, id, `A ${def.label.toLowerCase()} needs \`${f}\`.`);
        }
        if (!STATUSES.includes(n.status))
            err(file, id, `Status must be one of ${STATUSES.join(", ")}; got "${n.status}".`);
        if (n.fields.paths != null && !Array.isArray(n.fields.paths))
            err(file, id, "`paths` must be a list of globs.");
        for (const m of callFieldProblems(n))
            err(file, id, m);
        const typeOf = (x) => byId.get(x)?.type;
        for (const p of stepProblems(n, typeOf))
            problems.push({ ...p, file, id });
        if (n.reading) {
            const read = n.reading.file;
            for (const p of stepProblems(n, typeOf, true))
                problems.push({ ...p, file: read, id });
            for (const l of readingLeaks(n.reading))
                err(read, id, leakMessage(l));
            if (read.split("/").pop().replace(/\.ya?ml$/i, "") !== id.split(":")[1])
                warn(read, id, `Name this file ${id.split(":")[1]}.yaml, after the use case, so the next reading replaces it.`);
        }
        for (const l of nodeLeaks(n))
            err(file, id, leakMessage(l));
        for (const f of ["os", "platform", "engine"]) {
            if (hasVersion(n.fields[f]))
                warn(file, id, `\`${f}\` gives a version, which tells an attacker what to try. The product's name is enough ("Windows", "PostgreSQL").`);
        }
        for (const f of SERVER_FIELDS) {
            const v = n.fields[f];
            if (v == null)
                continue;
            if (n.type !== "server")
                err(file, id, `Only servers have \`${f}\`.`);
            else if (f === "platform" ? !(typeof v === "string" || (Array.isArray(v) && v.every((x) => typeof x === "string"))) : typeof v !== "string")
                err(file, id, f === "platform" ? "`platform` is a line of text or a list, like [IIS 10, .NET Framework 4.8]." : `\`${f}\` is one line of text.`);
        }
        if (n.fields.library != null) {
            if (n.type !== "implementation")
                err(file, id, "Only code has `library`.");
            else if (typeof n.fields.library !== "boolean")
                err(file, id, "`library` is true or false: true for code that runs only inside what builds it in, like an include file or a class library.");
        }
        for (const f of DATABASE_FIELDS) {
            const v = n.fields[f];
            if (v == null)
                continue;
            if (n.type !== "database")
                err(file, id, `Only databases have \`${f}\`.`);
            else if (typeof v !== "string")
                err(file, id, `\`${f}\` is one line of text.`);
        }
        // Confirmation: someone other than the author, and a source — or a stated reason one person's word is enough.
        const r = n.review;
        // An override is a named, dated call on one person's word: the stamp says where it came from.
        const overridden = n.status === "confirmed" && !!r.bypass?.trim() && !!r.stamp;
        if (n.status === "confirmed") {
            if (!r.author)
                err(file, id, "Confirmed knowledge needs `review.author`.");
            if (repo.config.review.require_source && !r.sources?.length && !overridden)
                err(file, id, "Confirmed knowledge needs at least one `review.sources` entry.");
            const others = (r.reviewed_by ?? []).filter((p) => p && p !== r.author);
            if (repo.config.review.require_reviewer && !others.length && !r.bypass?.trim()) {
                err(file, id, "Confirmed knowledge needs a reviewer other than the author, or `review.bypass` with the reason one person's word is enough.");
            }
        }
        if (r.stamp) {
            if (!r.stamp.by)
                err(file, id, "`review.stamp` needs `by`: who made the call.");
            if (!DAY.test(r.stamp.on))
                err(file, id, "`review.stamp` needs `on`: the day of the call, like 2026-11-25.");
            if (n.status === "confirmed" && !r.bypass?.trim())
                err(file, id, "A stamp on confirmed knowledge is an override, so it needs `review.bypass` with the reason.");
            if (n.status === "confirmed" && r.stamp.by && r.author !== r.stamp.by)
                err(file, id, `Overridden by ${r.stamp.by}, so ${r.stamp.by} is its author now.`);
            if (n.status === "proposed")
                err(file, id, "A stamp records an override or a rejection; this is neither. Take `review.stamp` off.");
        }
        if (r.author && r.reviewed_by?.includes(r.author))
            err(file, id, `The author (${r.author}) cannot also be a reviewer.`);
        if (r.verified_at && !VERIFIED_AT.test(r.verified_at))
            warn(file, id, `\`review.verified_at\` is the day the code was read, with the commit that was read after an @: 2026-12-20@3f2a9c1. Got "${r.verified_at}", which \`orbit drift\` can't use as it is.`);
        // Inferred: read out of code or documents by an agent. It stays a guess until a person says it in their own words.
        if (r.evidence != null) {
            if (r.evidence !== "inferred")
                err(file, id, `On a node, \`review.evidence\` is only \`inferred\`: leave it out when a person stated the claim. Got "${r.evidence}".`);
            else {
                if (n.status === "confirmed" || n.status === "stale")
                    err(file, id, "Inferred knowledge can't be confirmed as it is. Someone who knows says it in their own words first (an interview, or an override); then take `review.evidence: inferred` off.");
                if (!r.sources?.length)
                    err(file, id, "Inferred knowledge needs `review.sources`: the code or documents it was read from, so a person can check the reading.");
                else if (n.type === "objective" && !r.sources.some((s) => s.startsWith("doc:")))
                    err(file, id, "An objective can't be read out of code: code says what the system does, not what the business wants. Cite the document it was inferred from, or ask someone.");
                if (r.sources?.some(isSpoken))
                    warn(file, id, "A person said this (an interview or session source), so it isn't inferred any more. Take `review.evidence: inferred` off.");
            }
        }
        if (n.status === "contradicted" && !n.fields.note && !n.fields.notes)
            err(file, id, "Known-false knowledge needs `notes` saying why it is wrong.");
        // What a person's answer about duplicates left behind.
        if (n.fields.replaces != null && !Array.isArray(n.fields.replaces))
            err(file, id, "`replaces` must be a list of the ids merged into this node.");
        for (const r of replacesOf(n)) {
            if (!r.id)
                err(file, id, "Each `replaces` entry needs the `id` that was merged in.");
            else if (byId.has(r.id))
                err(file, id, `Replaces ${r.id}, but that node still exists. Delete its file, or take it off \`replaces\` if they are not the same.`);
            else if (r.id.split(":")[0] !== n.type)
                err(file, id, `Replaces ${r.id}, which is not a ${n.type}. Only things of the same type can be the same thing.`);
            else if (merged.get(r.id) !== id)
                err(file, id, `${r.id} is listed as replaced by more than one node (${id} and ${merged.get(r.id)}).`);
        }
        if (n.fields.distinct_from != null && !Array.isArray(n.fields.distinct_from))
            err(file, id, "`distinct_from` must be a list.");
        for (const d of distinctOf(n)) {
            if (!d.id)
                err(file, id, "Each `distinct_from` entry needs the `id` it differs from.");
            else if (d.id === id)
                err(file, id, "A node cannot be distinct from itself.");
            else if (!byId.has(d.id))
                err(file, id, `distinct_from names ${missing(d.id)}.`);
            if (d.id && !d.reason?.trim())
                err(file, id, `distinct_from ${d.id} needs a \`reason\`: how the person who answered said they differ.`);
        }
        for (const [i, l] of n.links.entries()) {
            const where = `links[${i}]`;
            const lt = linkTypes.get(l.type);
            if (!lt) {
                err(file, id, `${where}: unknown link type "${l.type}". Known: ${[...linkTypes.keys()].join(", ")}.`);
                continue;
            }
            const target = byId.get(l.to);
            if (!target) {
                err(file, id, `${where}: links to ${missing(l.to)}.`);
                continue;
            }
            if (l.to === id)
                err(file, id, `${where}: a node cannot link to itself.`);
            if (lt.from.length && !lt.from.includes(n.type))
                err(file, id, `${where}: a ${n.type} cannot "${l.type}"; only ${lt.from.join(", ")} can.`);
            if (lt.to.length && !lt.to.includes(target.type))
                err(file, id, `${where}: "${l.type}" must point at ${lt.to.join(" or ")}, not ${target.type}.`);
            if (!STATUSES.includes(l.status))
                err(file, id, `${where}: status must be one of ${STATUSES.join(", ")}.`);
            if (l.stamp && (!l.stamp.by || !DAY.test(l.stamp.on)))
                err(file, id, `${where}: a stamp needs \`by\` and \`on\` (the day, like 2026-11-25).`);
            if (l.stamp && l.status !== "confirmed" && l.status !== "contradicted")
                err(file, id, `${where}: a stamp records who confirmed or rejected a link; this one is neither.`);
            if (l.status === "contradicted" && !l.note?.trim())
                err(file, id, `${where}: a known-false link needs a \`note\` saying why.`);
            if (l.evidence && !EVIDENCE.includes(l.evidence))
                err(file, id, `${where}: evidence must be one of ${EVIDENCE.join(", ")}.`);
            if (l.at && n.type !== "implementation")
                err(file, id, `${where}: only a link from code has \`at\`, the files it is true of.`);
            else if (l.at) {
                const globs = fieldList(n, "paths");
                for (const a of l.at.filter((x) => !globs.length || !matchesAny(x.split("#")[0], globs)))
                    err(file, id, globs.length ? `${where}: \`at\` names ${a}, which isn't in this code's \`paths\`. Write it from the top of the repo, like orders/standing.asp.` : `${where}: \`at\` names files, and this code has no \`paths\` yet. Add those first.`);
            }
            if (l.status === "confirmed" && n.status !== "confirmed" && n.status !== "stale") {
                err(file, id, `${where}: a link can only be confirmed on a node whose own review is recorded; confirm the node first.`);
            }
        }
    }
    // Names nothing reads, once each: a field of someone's own can be in every file of a type.
    const unread = new Map();
    for (const u of repo.unread)
        unread.set(`${u.type} ${u.path}`, [...(unread.get(`${u.type} ${u.path}`) ?? []), u]);
    for (const [first, ...rest] of unread.values())
        (first.holdsBack ? err : warn)(first.file, first.id, unreadMessage(first, new Set(rest.map((u) => u.file).filter((f) => f !== first.file)).size));
    // Knowledge worth adding: shapes that are legal but leave a question open.
    const g = new Graph(repo);
    for (const loop of loops(g)) {
        const [first] = loop;
        err(first.file, first.id, `Comes after itself: ${[...loop, first].map((n) => n.title).join(" after ")}. One of these \`comes_after\` links is wrong; it goes from the later use case to the one it starts from.`);
    }
    const named = new Set(conceptsNamed(g, g.nodes).map((c) => c.id));
    for (const n of g.nodes) {
        const outs = n.links.filter((l) => l.status !== "contradicted");
        const ins = g.edgesOf(n.id).filter((e) => e.to === n.id && e.status !== "contradicted");
        if (n.type === "rule" && !outs.some((l) => l.type === "constrains"))
            warn(n.file, n.id, "This rule constrains no use case yet.");
        // A rule read out of the code is there to be kept. What it is about can wait for somebody to say it.
        if (n.type === "rule" && n.review.evidence !== "inferred" && !outs.some((l) => l.type === "about"))
            warn(n.file, n.id, "This rule is not about any concept yet.");
        if (n.type === "concept" && !ins.some((e) => ["about", "implements", "reads", "writes"].includes(e.type)) && !g.edgesOf(n.id).some((e) => e.type === "relates_to") && !named.has(n.id)) {
            warn(n.file, n.id, "No rule or code links to this concept, and nothing on the map uses its name.");
        }
        if (n.type === "implementation" && !n.fields.paths)
            warn(n.file, n.id, "Code without `paths` cannot be matched by `orbit affected`.");
        if (n.fields.library === true && outs.some((l) => l.type === "runs_on"))
            warn(n.file, n.id, "A library runs inside the code that builds it in, so it has no server of its own. Link the server to that code instead.");
        if (n.type === "use_case" && !outs.some((l) => l.type === "serves" || l.type === "refines"))
            warn(n.file, n.id, "This use case serves no persona.");
        if (n.type === "app" && !ins.some((e) => e.type === "happens_in"))
            warn(n.file, n.id, "Nobody is recorded using this app. Link a use case to it with `happens_in`.");
        if (n.type === "server" && !ins.some((e) => e.type === "runs_on"))
            warn(n.file, n.id, "Nothing is recorded running on this server. Link an app or code to it with `runs_on`.");
        if (n.type === "database" && !ins.some((e) => e.type === "uses"))
            warn(n.file, n.id, "Nothing is recorded using this database. Link an app or code to it with `uses`.");
        if (NEEDS_SOURCE.has(n.type) && n.status === "proposed" && !n.review.sources?.length) {
            warn(n.file, n.id, "Nothing says where this came from. Add a `review.sources` entry: the interview, or the document with its web address or path.");
        }
    }
    for (const gap of repo.gaps) {
        for (const l of gapLeaks(gap))
            err(gap.file, gap.id, leakMessage(l));
        if (gap.status === "open" && !gapCategory(g, gap)) {
            warn(gap.file, gap.id, "Nothing says who can answer this. Add `category: business` (how people work) or `category: technical` (how it is built and where it runs).");
        }
        for (const a of gap.about)
            if (!byId.has(a))
                err(gap.file, gap.id, `Gap is about ${missing(a)}.`);
        if (gap.kind === "report") {
            if (!gap.found?.trim())
                err(gap.file, gap.id, "A report needs `found`: what was actually seen, in plain words.");
            if (!gap.about.length)
                err(gap.file, gap.id, "A report needs `about`: the node that doesn't match.");
            if (!gap.sources.length)
                err(gap.file, gap.id, "A report needs `sources`: where it was seen (`session:…`, `code:…`, `doc:…`).");
        }
        for (const p of gapProblems(g, gap))
            problems.push({ ...p, file: gap.file, id: gap.id });
    }
    return problems;
}
export const hasErrors = (ps) => ps.some((p) => p.level === "error");
