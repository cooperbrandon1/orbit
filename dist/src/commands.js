import { matchCalls } from "./calls.js";
import { Graph, field, fieldList } from "./graph.js";
import { search } from "./search.js";
import { conceptsNamed } from "./names.js";
import { earlierThan, laterThan } from "./sequence.js";
import { CATEGORIES, TRUST_WORDS, UNSORTED_LABEL, isInferred, isRead, isWhy } from "./model.js";
import { KIND_ORDER, QUESTION_KINDS, gapCategory, isWaiting, nodeCategory } from "./category.js";
import { coverage } from "./coverage.js";
import { gist, scopeOf } from "./scope.js";
import { checkedAt, corroboration, docNote, docOrigin, inferredNote } from "./sources.js";
import { appOwner, appsOf, membersOf } from "./apps.js";
import { runningOn, serversOf } from "./servers.js";
import { usersOf } from "./databases.js";
import { inUnreadApp, journeyFrom, journeyLines, journeysOf } from "./steps.js";
import { comesUp, decisions, isOpen, reasonsFor, saidBy, wrongs } from "./decisions.js";
import { storesOf, touchName, unwritten } from "./data.js";
export const trustWord = (g, id) => TRUST_WORDS[g.trust(id)];
const name = (g, id) => g.byId.get(id)?.title ?? id;
const line = (g, n) => `${n.title} (${g.label(n.type)}${g.trust(n.id) === "read" ? "" : `, ${trustWord(g, n.id)}`})`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** "Legacy cutoff check does not enforce Late orders move to the next bake day" */
export function falseSentence(g, e) {
    return `${name(g, e.from)} does not ${g.linkTypes.get(e.type)?.verb ?? e.type.replace(/_/g, " ")} ${name(g, e.to)}`;
}
const listed = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const low = (s) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const stop = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
const person = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Who says a side is how it should be, and what does it: "Rosa said so on 2026-10-14; the Wholesale portal does this". */
export function sideNote(s) {
    const said = s.backers.map((b) => (b.doc ? `${b.doc.label}${b.doc.section ? `, ${b.doc.section}` : ""}${b.doc.date ? `, last edited ${b.doc.date}` : ""}` : `${person(b.by)} said so${b.on ? ` on ${b.on}` : ""}`));
    return [...said, s.names.length ? `the ${listed(s.names)} ${s.names.length === 1 ? "does" : "do"} this` : ""].filter(Boolean).join("; ");
}
/** "After the next cutoff (Rosa said so on 2026-10-14), or straight away (the Trade desk does this)?" */
export const sidesText = (d) => `${d.sides.map((s, i) => `${i ? low(s.option.says) : s.option.says}${sideNote(s) ? ` (${sideNote(s)})` : ""}`).join(", or ")}?`;
/** "The Trade desk, in TradeDesk/orders/edit.asp: straight away. Rosa decided on 2026-12-24: after the next cutoff." */
export function wrongSentence(g, w) {
    if (!w.ref)
        return stop(`${w.code.title} does not ${g.linkTypes.get("enforces")?.verb ?? "enforce"} ${w.should}. ${w.does}`.replace(/\.\s*$/, ""));
    const who = w.by ? ` (${person(w.by)} decided${w.on ? `, ${w.on}` : ""})` : "";
    return `${w.asked} "${w.should}"${who}. ${w.code.title} (\`${w.ref.slice(5)}\`) does something else: "${w.does}".`;
}
/** "Late orders move to the next bake day (Single source): the orders table calls it cutoff_local. Which is right? Seen in session:… Reported by sam." */
export function reportSentence(g, r) {
    const what = r.about.map((id) => `${name(g, id)} (${g.byId.has(id) ? trustWord(g, id) : id})`).join(", ");
    const by = r.raised_by ? ` Reported by ${r.raised_by}.` : "";
    const seen = r.sources.length ? ` Seen in ${r.sources.join(", ")}.` : "";
    return `${what}: ${r.found ?? ""} ${r.question}${seen}${by}${r.route_to ? ` Ask ${r.route_to}.` : ""}`.replace(/\s+/g, " ").trim();
}
// ---------------------------------------------------------------- coverage
export function coverageText(g) {
    const c = coverage(g);
    const row = (label, r) => (r.total ? [`${`  ${label}`.padEnd(36)} ${`${r.percent}%`.padStart(4)}  (${r.hit} of ${r.total})`] : []);
    const part = (head, rows) => (rows.length ? ["", head, ...rows] : []);
    const out = [
        `${g.repo.config.name}`,
        ...part("What the code does", [...row("Use cases read from the code", c.read), ...row("Code somebody's work leads to", c.codeToPersona), ...row("Code that leads to an objective", c.codeToObjective)]),
        ...part("What it should do, and why", [...row("Rules the code follows", c.rulesEnforced), ...row("Use cases with a why", c.useCasesWithWhy), ...row("Decided, of what there was to", c.decided), ...row("Reviewed or single source", c.reviewed)]),
    ];
    const list = (title, ids) => {
        if (!ids.length)
            return;
        out.push("", `${title} (${ids.length})`, ...ids.map((id) => `  ${id}  ${name(g, id)}`));
    };
    if (c.wrong.length || c.contradictions.length) {
        out.push("", `Known false (${c.wrong.length + c.contradictions.length})`);
        for (const w of c.wrong)
            out.push(`  ${wrongSentence(g, w).replace(/`/g, "")}`);
        for (const x of c.contradictions)
            out.push(`  ${falseSentence(g, x)}`, `    ${x.note}`);
    }
    list("Dark code: nobody's work leads to it", c.darkCode);
    list("Use cases nobody has found the code for", c.orphanedUseCases);
    list("Objectives nothing advances", c.orphanedObjectives);
    list("Rules nothing in the code follows", c.unenforcedRules);
    return out.join("\n");
}
// ---------------------------------------------------------------- trace
export function traceText(g, id, down = false) {
    const n = g.byId.get(id);
    if (!n)
        return `No node "${id}".`;
    const out = [`${line(g, n)}`, `${id}`, ""];
    if (!down) {
        const paths = g.pathsUp(id);
        if (!paths.length)
            out.push("Nothing above this: no path to a persona or objective.");
        for (const p of paths)
            out.push(p.map((x) => name(g, x)).join("  →  "));
        if (paths.length === 50)
            out.push("", "Showing the 50 shortest paths.");
    }
    else {
        const layers = g.layers(id, "down");
        if (!layers.size)
            out.push("Nothing below this.");
        const byD = new Map();
        for (const [x, inf] of layers)
            byD.set(inf.d, [...(byD.get(inf.d) ?? []), x]);
        for (const d of [...byD.keys()].sort()) {
            out.push(`${"  ".repeat(d - 1)}${d}: ${byD.get(d).map((x) => `${name(g, x)} [${g.label(g.byId.get(x).type)}]`).join(", ")}`);
        }
    }
    const falseHere = g.edgesOf(id).filter((e) => e.status === "contradicted");
    if (falseHere.length) {
        out.push("", "Known false:");
        for (const e of falseHere)
            out.push(`  ${falseSentence(g, e)}. ${e.note ?? ""}`);
    }
    return out.join("\n");
}
// ---------------------------------------------------------------- context (for agents)
/** Something to decide or decided, as an agent reads it: the sides, who says each and what does it. */
function decisionLines(d) {
    return [
        `- ${d.gap.question}${d.gap.notes ? ` ${stop(d.gap.notes)}` : ""} (\`${d.gap.id}\`${d.gap.route_to ? `, ask ${d.gap.route_to}` : ""})`,
        ...d.sides.map((s, i) => `  - ${i + 1}. ${s.option.says}${s.option.more ? `. ${s.option.more.replace(/\.$/, "")}` : ""}${sideNote(s) ? ` (${sideNote(s)}${s.code.length ? `: ${s.code.map((c) => `\`${c.ref.slice(5)}\``).join(", ")}` : ""})` : ""}`),
    ];
}
/** Why the business wants a use case, when that is a guess or what somebody made of one. */
function reasonLine(g, u) {
    const [r] = reasonsFor(g, u.id);
    if (!r)
        return "";
    const who = r.answer?.by ? person(r.answer.by) : "";
    return `${stop(r.says)} (${!r.answer ? "a guess from the code; nobody has said" : r.answer.agreed ? `a guess ${who} agreed with on ${r.answer.on}` : `${who} said so on ${r.answer.on}`})`;
}
/** Markdown an agent reads before changing or designing something: what the code does, what it should do and why, and what nobody has decided. */
export function contextMarkdown(g, ids, openGaps = g.repo.gaps.filter((x) => x.status === "open")) {
    // An app is reached sideways, so its context is the context of what it is used for and built from.
    const apps = ids.map((id) => g.byId.get(id)).filter((n) => n?.type === "app");
    const expanded = ids.flatMap((id) => {
        if (g.byId.get(id)?.type !== "app")
            return [id];
        const m = membersOf(g, id);
        return [...m.useCases, ...m.code].map((n) => n.id);
    });
    const s = scopeOf(g, expanded);
    if (!s.start.length && !apps.length)
        return `No knowledge recorded for: ${ids.join(", ")}`;
    const out = [];
    const from = (n) => {
        const o = docOrigin(n);
        const i = inferredNote(n);
        return o ? ` (${docNote(o)})` : i ? ` (${i})` : saidBy(n) ? ` (${saidBy(n)})` : "";
    };
    const read = (n) => (checkedAt(n) ? ` on ${checkedAt(n).day}` : "");
    const t = (n) => (g.trust(n.id) === "read" ? `**${trustWord(g, n.id)}**${read(n)}` : `**${trustWord(g, n.id)}**${from(n)}`);
    // ", from a document last edited 2023-02-14" or ", read from code": where a claim nobody has checked came from.
    const origin = (n) => {
        const o = docOrigin(n);
        const i = inferredNote(n);
        return o ? `, ${docNote(o)}` : i ? `, ${i}` : "";
    };
    out.push(`# Orbit context: ${ids.map((id) => g.byId.get(id)).filter((n) => !!n).map((n) => n.title).join(", ")}`, "");
    out.push("What the code does is read from the code: true on the day it was read, and no sign that it is right. What it should do, and why, comes from people, with a word for how far to believe it: Reviewed (somebody other than its author agreed), Single source (one person vouches), Unreviewed (one person or a document says so), Needs re-check (may no longer be true), Inferred (worked out from code or documents; no person has said it), Known false. Treat Inferred as a guess and never repeat it to someone as how the business works. The older a document, the less likely it still holds. Whatever nobody has said anything about stays the way the code does it.", "");
    for (const a of apps) {
        const m = membersOf(g, a.id);
        const also = fieldList(a, "also_called");
        out.push(`## ${a.title}`, `${g.label(a.type)} · ${t(a)} · \`${a.id}\`${also.length ? ` · also called ${also.join(", ")}` : ""}`, "");
        if (gist(a))
            out.push(gist(a), "");
        if (m.useCases.length)
            out.push(`Used for: ${m.useCases.map((u) => `${u.title} (\`${u.id}\`)`).join(", ")}`, "");
        if (m.code.length)
            out.push(`Built from: ${m.code.map((c) => `${c.title} (\`${c.id}\`)`).join(", ")}`, "");
        if (!m.useCases.length && !m.code.length)
            out.push("Nothing is recorded as happening in it or belonging to it yet.", "");
    }
    for (const n of s.start.filter((x) => ids.includes(x.id))) {
        out.push(`## ${n.title}`, `${g.label(n.type)} · ${t(n)} · \`${n.id}\``, "");
        if (gist(n))
            out.push(gist(n), "");
        if (n.status === "contradicted")
            out.push(`Known false: ${field(n, "notes") ?? field(n, "note") ?? "recorded as wrong."} Do not build on it.`, "");
        const why = field(n, "rationale") ?? (n.type === "use_case" ? reasonLine(g, n) : undefined);
        if (why)
            out.push(`Why: ${why}`, "");
        const journeys = n.type === "use_case" ? journeysOf(g, n) : [];
        for (const j of journeys)
            out.push(`### How it is done${j.app ? ` in ${j.app.title}` : ""} (${journeyFrom(j)})`, "", ...journeyLines(j, g), "");
        for (const id of n.reading?.nothing_in ?? [])
            out.push(`${name(g, id)}: its code was read on ${n.reading.on}, and nothing in it does this.`, "");
        const paths = fieldList(n, "paths");
        if (paths.length)
            out.push(`Lives in: ${paths.map((p) => `\`${field(n, "repo") ? field(n, "repo") + "/" : ""}${p}\``).join(", ")}`, "");
    }
    // What this starts from and what starts from it, leaving out what the reader already asked about.
    const code = s.start.some((n) => n.type === "implementation");
    const doing = [...new Map([...s.start.filter((n) => n.type === "use_case"), ...(code ? s.direct.useCases : [])].map((n) => [n.id, n])).values()];
    const elsewhere = (hops) => [...new Map(hops.filter((h) => !doing.some((n) => n.id === h.node.id)).map((h) => [h.node.id, h])).values()];
    const hop = (h) => {
        const where = appsOf(g, h.node.id).map((a) => a.title).join(", ");
        return `${h.node.title}${where ? `, in ${where}` : ""} (\`${h.node.id}\`)${h.link.note ? `. ${h.link.note.replace(/\.$/, "")}` : ""}.`;
    };
    const first = elsewhere(doing.flatMap((n) => earlierThan(g, n.id)));
    const later = elsewhere(doing.flatMap((n) => laterThan(g, n.id)));
    if (first.length)
        out.push("## What comes before", "", "Each leaves something a later one starts from. To try this out from the start, go through them in this order.", "", ...first.map((h, i) => `${i + 1}. ${hop(h)}`), "");
    if (later.length)
        out.push("## What comes after", "", "These start from what is left here, so a change can break them even in an app that never calls this one.", "", ...later.map((h) => `- After ${h.beside.title}: ${hop(h)}`), "");
    const scopeIds = new Set([...s.start.map((n) => n.id), ...s.up, ...s.down, ...s.rules.map((r) => r.id)]);
    const startIds = new Set(s.start.map((n) => n.id));
    // A decision is in play when it is about what the reader asked for, comes up while people do it, or the code asked
    // about takes a side. Code that only runs beside it doesn't have to wait for the answer.
    const inPlay = (d) => d.gap.about.some((a) => startIds.has(a)) || comesUp(g, d).some((x) => startIds.has(x.useCase)) || d.sides.some((x) => x.code.some((c) => c.node && startIds.has(c.node.id))) || (!!d.rule && s.direct.rules.some((r) => r.id === d.rule.id));
    const toDecide = decisions(g).filter((d) => isOpen(d) && inPlay(d));
    if (toDecide.length)
        out.push("## Nobody has decided these yet", "", "Don't pick a side yourself, and don't copy whichever one the code you are reading happens to do. Ask before you build anything they touch.", "", ...toDecide.flatMap(decisionLines), "");
    const wrong = wrongs(g).filter((w) => w.ref && (scopeIds.has(w.code.id) || (w.rule && scopeIds.has(w.rule.id))));
    if (s.contradictions.length || s.falseNodes.length || wrong.length) {
        out.push("## Known false: do not repeat these", "");
        for (const w of wrong)
            out.push(`- ${wrongSentence(g, w)}`);
        for (const e of s.contradictions)
            out.push(`- ${falseSentence(g, e)}. ${e.note ?? ""}`);
        for (const n of s.falseNodes)
            out.push(`- ${g.label(n.type)} *${n.title}* (\`${n.id}\`) is known false. ${field(n, "notes") ?? field(n, "note") ?? ""}`.trimEnd());
        out.push("");
    }
    const inScope = openGaps.filter((x) => x.about.some((a) => scopeIds.has(a)));
    const reports = inScope.filter((x) => x.kind === "report");
    if (reports.length) {
        out.push("## Reported as not matching: check before relying on these", "", "Someone found, while working, that the map may be wrong here. Nobody has decided yet; the trust word has not changed.", "");
        for (const r of reports)
            out.push(`- ${reportSentence(g, r)}`);
        out.push("");
    }
    // What the start is tied to itself comes in full. What is only reached through code that depends on it is
    // named in one line each, so an agent is not handed another feature's rules as if they applied here.
    const tied = s.direct.useCases.length > 0;
    const rules = tied ? s.direct.rules : s.rules;
    // Terms the start, its apps and the rules on it use by name come with their definitions, linked or not.
    const linked = tied ? s.direct.concepts : s.concepts;
    const terms = conceptsNamed(g, [...apps, ...s.start, ...rules]);
    const concepts = [...linked, ...terms.filter((c) => !linked.some((x) => x.id === c.id))].sort((a, b) => a.title.localeCompare(b.title));
    const useCases = tied ? s.direct.useCases : s.useCases;
    const personas = tied ? s.direct.personas : s.personas;
    const objectives = tied ? s.direct.objectives : s.objectives;
    if (rules.length) {
        out.push("## Rules that apply", "");
        for (const r of rules) {
            out.push(`- ${t(r)} ${r.title}: ${field(r, "statement") ?? ""}${field(r, "rationale") ? ` _Why: ${field(r, "rationale")}_` : ""}`);
            if (field(r, "applies_when"))
                out.push(`  - Applies when: ${field(r, "applies_when")}`);
            for (const c of fieldList(r, "caveats"))
                out.push(`  - Caveat: ${c}`);
        }
        out.push("");
    }
    if (concepts.length) {
        out.push("## Concepts", "");
        for (const c of concepts)
            out.push(`- **${c.title}**: ${field(c, "definition") ?? field(c, "summary") ?? ""} (${trustWord(g, c.id)}${origin(c)})`);
        out.push("");
    }
    if (useCases.length || personas.length || objectives.length) {
        out.push("## Who and why", "");
        for (const u of useCases)
            out.push(`- Use case: ${u.title} (${trustWord(g, u.id)}${origin(u)}). ${field(u, "goal") ?? ""}${reasonLine(g, u) ? ` Why: ${reasonLine(g, u)}` : ""}`);
        // Personas and objectives carry no word unless they are guesses: a guess must never read as who the business serves.
        const guess = (n) => (isInferred(n) && n.status === "proposed" ? ` (Inferred${origin(n)})` : "");
        if (personas.length)
            out.push(`- Personas: ${personas.map((p) => `${p.title}${guess(p)}`).join(", ")}`);
        const inApps = [...new Map([...s.start, ...useCases].flatMap((n) => appsOf(g, n.id)).map((a) => [a.id, a])).values()];
        if (inApps.length && !apps.length)
            out.push(`- Apps: ${inApps.map((a) => a.title).join(", ")}`);
        for (const o of objectives)
            out.push(`- Objective: ${o.title}${guess(o)}. ${field(o, "measure") ? `Measured by: ${field(o, "measure")}` : ""}`);
        out.push("");
    }
    if (tied) {
        const has = (list, n) => list.some((x) => x.id === n.id);
        const farUse = s.useCases.filter((u) => !has(useCases, u));
        const farRules = s.rules.filter((r) => !has(rules, r) && !s.elsewhere.some((x) => x.rule.id === r.id));
        if (s.elsewhere.length)
            out.push("## Rules other code follows here", "", "They are on the use cases this code runs in, and these pieces of code follow them.", "", ...s.elsewhere.map((x) => `- ${x.rule.title} (\`${x.rule.id}\`): ${x.by.map((n) => n.title).join(", ")}`), "");
        if (farUse.length || farRules.length) {
            out.push("## Also reached, through code that depends on this", "", "A change here can break these. Ask for their context by id before touching them.", "");
            if (farUse.length)
                out.push(`- Use cases: ${farUse.map((u) => `${u.title} (\`${u.id}\`)`).join(", ")}`);
            if (farRules.length)
                out.push(`- Rules: ${farRules.map((r) => `${r.title} (\`${r.id}\`)`).join(", ")}`);
            out.push("");
        }
    }
    const built = [...s.down].map((id) => g.byId.get(id)).filter((n) => n.type === "implementation" || n.type === "integration");
    if (built.length) {
        out.push("## Built on", "", ...built.map((n) => `- ${line(g, n)}: ${field(n, "summary") ?? ""}`), "");
    }
    const data = [...new Map(s.start.flatMap((n) => (n.type === "concept" ? [n] : g.edgesOf(n.id).filter((e) => (e.type === "reads" || e.type === "writes") && e.from === n.id && g.live(e)).map((e) => g.byId.get(e.to)))).map((c) => [c.id, c])).values()].map((c) => ({ c, stores: storesOf(g, c.id) })).filter((d) => d.stores.length);
    if (data.length) {
        out.push("## Data it reads and writes", "", "Code that reads or writes the same data in the same database can break when its shape or meaning changes. Data under different databases may be separate copies.", "");
        for (const { c, stores } of data) {
            out.push(`- **${c.title}** (${trustWord(g, c.id)}${origin(c)}): ${gist(c)}`);
            for (const st of stores) {
                const sides = [st.writers.length ? `written by ${st.writers.map(touchName).join(", ")}` : "", st.readers.length ? `read by ${st.readers.map(touchName).join(", ")}` : ""].filter(Boolean);
                out.push(`  - ${st.database?.title ?? "Database not recorded"}: ${sides.join("; ")}`);
            }
        }
        out.push("");
    }
    // The ones with sides to pick from, and the guesses at why, are said above.
    const gaps = inScope.filter((x) => x.kind !== "report" && !x.options.length && !isWhy(x));
    if (gaps.length) {
        out.push("## Open questions nobody has answered", "", ...gaps.map((x) => `- ${x.question}${x.route_to ? ` (ask ${x.route_to})` : ""}`), "");
    }
    return out.join("\n").trimEnd() + "\n";
}
/** Recorded open questions plus the ones the map's shape raises, most pressing first. */
export function questions(g, within) {
    const inScope = (id) => !within || within.has(id);
    const sentence = (s) => `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
    const c = coverage(g);
    const qs = [];
    const sides = new Map(decisions(g).map((d) => [d.gap, d]));
    const met = (gap) => (sides.has(gap) ? comesUp(g, sides.get(gap)).map((x) => x.useCase) : []);
    const open = g.repo.gaps.filter((gap) => gap.status === "open" && !(within && gap.about.length && !gap.about.some(inScope) && !met(gap).some(inScope)));
    for (const gap of open) {
        const base = { category: gapCategory(g, gap), about: gap.about[0], routeTo: gap.route_to, gap: gap.id };
        const seen = gap.sources.length ? ` Seen in ${gap.sources.join(", ")}.` : "";
        const d = sides.get(gap);
        if (d)
            qs.push({ ...base, kind: "To decide", category: base.category ?? "business", about: d.rule?.id ?? base.about, text: `${gap.question} ${sidesText(d)}`, ask: gap.question, ...(gap.notes ? { because: gap.notes } : {}) });
        else if (isWhy(gap))
            qs.push({ ...base, kind: "Why", category: "business", text: `${gap.question}${gap.guess ? ` A guess: ${stop(gap.guess)}` : ""}${gap.notes ? ` ${stop(gap.notes)}` : ""}`, ask: gap.question, ...(gap.guess ? { because: gap.guess } : {}) });
        // Someone found the map wrong in real work, which beats anything the map's shape suggests.
        else if (gap.kind === "report")
            qs.push({ ...base, kind: "Doesn't match", text: reportSentence(g, gap).replace(/ Ask \S+\.$/, ""), ask: `${gap.found ?? ""} ${gap.question}`.trim(), ...(gap.raised_by ? { because: `${person(gap.raised_by)} found it.` } : {}) });
        else
            qs.push({ ...base, kind: "Open question", text: `${gap.question}${seen}`, ask: gap.question, ...(gap.notes ? { because: gap.notes } : {}) });
    }
    const fromDocs = [];
    const inferred = [];
    for (const n of g.nodes) {
        if (!inScope(n.id) || isRead(n.type))
            continue;
        const trust = g.trust(n.id);
        const owner = field(n, "owner") ?? n.review.author;
        if (trust === "needs-recheck")
            qs.push({ kind: "Needs re-check", category: nodeCategory(g, n.id), about: n.id, text: `Is this still true? ${n.title}: ${gist(n)}`, routeTo: owner });
        if (trust === "single-source")
            qs.push({ kind: "Single source", category: nodeCategory(g, n.id), about: n.id, text: `Who besides ${n.review.author ?? "the author"} can confirm "${n.title}"?` });
        const doc = docOrigin(n);
        if (trust === "inferred") {
            // Routed to the owner only: the author ran the reading, and can't be the one to say it's right.
            const why = inferredNote(n);
            inferred.push({ n: corroboration(n), q: { kind: "Inferred", category: "business", about: n.id, text: `Is this right, and why? ${n.title}. ${gist(n)} (${why}; ${(n.review.sources ?? []).join(", ")})`.replace(/\.\s*\(/, ". ("), routeTo: field(n, "owner"), ask: `Is this right, and why? ${n.title}. ${gist(n)}`, because: sentence(why) } });
        }
        else if (doc && ["rule", "objective", "use_case"].includes(n.type)) {
            fromDocs.push({ date: doc.date ?? "", q: { kind: "From a document", category: "business", about: n.id, text: `Double-check: ${n.title}. ${gist(n)} (${docNote(doc)})`, routeTo: owner, ask: `Double-check: ${n.title}. ${gist(n)}`, because: sentence(docNote(doc)) } });
        }
        else if (trust === "unreviewed" && (n.type === "rule" || n.type === "objective" || n.type === "app")) {
            qs.push({ kind: "Unreviewed", category: nodeCategory(g, n.id), about: n.id, text: `Confirm or correct: ${n.title}. ${gist(n)}`, routeTo: owner });
        }
    }
    // Oldest documents first, undated ones before all: they are the likeliest to be out of date.
    qs.push(...fromDocs.sort((a, b) => a.date.localeCompare(b.date)).map((x) => x.q));
    // Inferred knowledge with the most separate sources first: the cheapest to settle, and the likeliest to be right.
    qs.push(...inferred.sort((a, b) => b.n - a.n).map((x) => x.q));
    // What the code was read for and nobody disputes stays as it is, so a guess raises none of these about itself.
    const ask = (kind, category, ids, text, routeTo) => {
        for (const id of ids)
            if (inScope(id) && !isInferred(g.byId.get(id)))
                qs.push({ kind, category, about: id, text: text(g.byId.get(id)), ...(routeTo?.(g.byId.get(id)) ? { routeTo: routeTo(g.byId.get(id)) } : {}) });
    };
    // Nobody can say what code is for before somebody has read what the app around it does.
    ask("Dark code", "technical", c.darkCode.filter((id) => !inUnreadApp(g, id)), (n) => `What is ${n.title} for, and who would notice if it stopped?`);
    ask("Nothing implements", "technical", c.orphanedUseCases, (n) => `Where is the code for "${n.title}", or isn't it built yet?`);
    ask("Nothing advances", "business", c.orphanedObjectives, (n) => `What would people do to advance "${n.title}"?`);
    const decidedAbout = new Set(decisions(g).filter(isOpen).map((d) => d.rule?.id));
    ask("Unenforced rule", "business", c.unenforcedRules.filter((id) => !decidedAbout.has(id)), (n) => `Nothing in the code follows "${n.title}". Is it done by hand, or not at all?`, (n) => field(n, "owner") ?? n.review.author);
    for (const u of g.ofType("use_case")) {
        if (!inScope(u.id) || isInferred(u))
            continue;
        if (!g.edgesOf(u.id).some((e) => e.type === "constrains" && e.to === u.id && g.live(e))) {
            qs.push({ kind: "No rules", category: "business", about: u.id, text: `What rules apply when someone wants to ${low(u.title)}?` });
        }
        if (!g.reachesType(u.id, "objective") && !reasonsFor(g, u.id).length)
            qs.push({ kind: "No objective", category: "business", about: u.id, text: `Why does the business want people to ${low(u.title)}?` });
    }
    // Calls between code: a match is an inference, so it is a question for whoever wrote the calling code.
    const calls = matchCalls(g, 0);
    const callOwner = (id) => {
        const n = g.byId.get(id);
        return field(n, "owner") ?? n.review.author;
    };
    for (const c of calls.candidates) {
        if (!inScope(c.from) && !inScope(c.to))
            continue;
        const from = g.byId.get(c.from).title, to = g.byId.get(c.to).title;
        qs.push({ kind: "Possible connection", category: "technical", about: c.from, text: `Does ${from} call ${to}? ${from} makes ${c.call.route.text}${c.call.at ? ` at ${c.call.at}` : ""}. ${c.reasons.join(" ")}`, routeTo: callOwner(c.from), ask: `Does ${from} call ${to}?`, because: `${from} makes ${c.call.route.text}. ${c.reasons.join(" ")}` });
    }
    for (const u of calls.unknown) {
        if (!inScope(u.from))
            continue;
        const n = g.byId.get(u.from);
        qs.push({ kind: "Unknown dependency", category: "technical", about: u.from, text: `What serves ${u.call.route.text}, which ${n.title} calls${u.call.host ? ` at ${u.call.host}` : ""}${u.call.at ? ` (${u.call.at})` : ""}?`, routeTo: callOwner(u.from), ask: `What serves ${u.call.route.text}, which ${n.title} calls?`, ...(u.call.host ? { because: `It goes to ${u.call.host}.` } : {}) });
    }
    // Apps are optional, so only an app that is on the map raises questions: who uses it, and what it is built from.
    for (const a of g.ofType("app")) {
        if (!inScope(a.id))
            continue;
        const m = membersOf(g, a.id);
        if (!m.useCases.length)
            qs.push({ kind: "Nobody uses", category: "business", about: a.id, text: `Who uses ${a.title}, and what do they do in it?` });
        if (!m.code.length && g.ofType("implementation").length)
            qs.push({ kind: "Nothing built", category: "technical", about: a.id, text: `Where is the code for ${a.title}?` });
    }
    // Servers are optional too. Once a map has any, an app with nowhere to run is a question, and so is an empty server.
    const servers = g.ofType("server");
    for (const s of servers) {
        if (!inScope(s.id))
            continue;
        const r = runningOn(g, s.id);
        if (!r.apps.length && !r.code.length && !r.databases.length)
            qs.push({ kind: "Nothing runs here", category: "technical", about: s.id, text: `What runs on ${s.title}?` });
    }
    if (servers.length) {
        for (const a of g.ofType("app")) {
            if (!inScope(a.id) || serversOf(g, a.id).length)
                continue;
            if (membersOf(g, a.id).code.some((c) => serversOf(g, c.id).length))
                continue;
            qs.push({ kind: "Where it runs", category: "technical", about: a.id, text: `Which servers does ${a.title} run on?` });
        }
    }
    // Databases are optional the same way. Not every app has one, so only a database on the map raises questions:
    // what uses it, and, once the map has servers, where it lives.
    for (const d of g.ofType("database")) {
        if (!inScope(d.id))
            continue;
        const u = usersOf(g, d.id);
        if (!u.apps.length && !u.code.length)
            qs.push({ kind: "Nothing uses it", category: "technical", about: d.id, text: `Which apps or code use ${d.title}?` });
        if (servers.length && !u.servers.length)
            qs.push({ kind: "Where it runs", category: "technical", about: d.id, text: `Which server does ${d.title} run on?` });
    }
    // Data that is read has to come from somewhere: often a component or stored procedure the survey couldn't see into.
    for (const c of g.ofType("concept")) {
        if (!inScope(c.id) || isInferred(c))
            continue;
        for (const s of unwritten(g, c.id))
            qs.push({ kind: "Nothing writes it", category: "technical", about: c.id, text: `What writes ${c.title}${s.database ? ` in ${s.database.title}` : ""}? ${s.readers.map(touchName).join(", ")} ${s.readers.length > 1 ? "read" : "reads"} it.` });
    }
    // Nobody named on the claim itself: a question about how people work goes to whoever knows that app. Never to the
    // claim's own author, who can't settle a guess they had read out, or be the second person on their own word.
    return qs
        .map((q) => {
        const to = !q.routeTo && q.category === "business" && q.about ? appOwner(g, q.about) : undefined;
        const own = (q.kind === "Inferred" || q.kind === "Single source") && to === g.byId.get(q.about)?.review.author;
        return to && !own ? { ...q, routeTo: to } : q;
    })
        .map((q, i) => ({ q, i }))
        .sort((a, b) => KIND_ORDER.indexOf(a.q.kind) - KIND_ORDER.indexOf(b.q.kind) || a.i - b.i)
        .map((x) => x.q);
}
/** The questions somebody is waiting on. The rest are worth asking a person who is sitting down to talk anyway. */
export const waiting = (g, within) => questions(g, within).filter((q) => isWaiting(q.kind));
/** Every server and what runs on it: the answer to "which apps are on which servers". */
export function serversText(g) {
    const servers = [...g.ofType("server")].sort((a, b) => a.title.localeCompare(b.title));
    if (!servers.length)
        return "No servers on the map. Add one as a `server` node and link apps or code to it with `runs_on`.";
    const out = [];
    for (const s of servers) {
        const env = typeof s.fields.environment === "string" ? ` (${s.fields.environment})` : "";
        out.push(`${s.title}${env}  ${s.id}  [${trustWord(g, s.id)}]`);
        const about = [field(s, "os"), fieldList(s, "platform").join(", "), field(s, "hosting")].filter(Boolean);
        if (about.length)
            out.push(`  ${about.join(" · ")}`);
        if (fieldList(s, "hosts").length)
            out.push(`  Hosts: ${fieldList(s, "hosts").join(", ")}`);
        if (fieldList(s, "also_called").length)
            out.push(`  Also called: ${fieldList(s, "also_called").join(", ")}`);
        const r = runningOn(g, s.id);
        if (!r.apps.length && !r.code.length && !r.databases.length)
            out.push("  Nothing recorded runs here.");
        if (r.apps.length)
            out.push(`  Apps: ${r.apps.map((a) => a.title).join(", ")}`);
        if (r.code.length)
            out.push(`  Code: ${r.code.map((c) => c.title).join(", ")}`);
        if (r.databases.length)
            out.push(`  Databases: ${r.databases.map((d) => d.title).join(", ")}`);
        out.push("");
    }
    const homeless = g.ofType("app").filter((a) => !serversOf(g, a.id).length && !membersOf(g, a.id).code.some((c) => serversOf(g, c.id).length));
    if (homeless.length)
        out.push(`Apps with no server recorded: ${homeless.map((a) => a.title).sort().join(", ")}`);
    return out.join("\n").trimEnd();
}
/** Every database and what uses it: the answer to "which apps depend on this database". */
export function databasesText(g) {
    const dbs = [...g.ofType("database")].sort((a, b) => a.title.localeCompare(b.title));
    if (!dbs.length)
        return "No databases on the map. Add one as a `database` node and link the apps or code that use it with `uses`.";
    const out = [];
    for (const d of dbs) {
        const env = typeof d.fields.environment === "string" ? ` (${d.fields.environment})` : "";
        out.push(`${d.title}${env}  ${d.id}  [${trustWord(g, d.id)}]`);
        const u = usersOf(g, d.id);
        const about = [field(d, "engine"), u.servers.length ? `on ${u.servers.map((s) => s.title).join(", ")}` : ""].filter(Boolean);
        if (about.length)
            out.push(`  ${about.join(" · ")}`);
        if (!u.apps.length && !u.code.length)
            out.push("  Nothing recorded uses it.");
        if (u.apps.length)
            out.push(`  ${u.apps.length > 1 ? `Shared by ${u.apps.length} apps` : "Apps"}: ${u.apps.map((a) => a.title).join(", ")}`);
        if (u.code.length)
            out.push(`  Code: ${u.code.map((c) => c.title).join(", ")}`);
        out.push("");
    }
    return out.join("\n").trimEnd();
}
/** Lists stay short by default so a big map doesn't fill an agent's context; 0 means no cap. */
export const DEFAULT_LIMIT = 10;
const capped = (list, limit) => limit > 0 && list.length > limit ? { shown: list.slice(0, limit), more: list.length - limit } : { shown: list, more: 0 };
/** The questions to put to one person or one side. A question routed to the person is theirs whichever side it is on. */
export function askedOf(qs, { forPerson, category }) {
    return qs.filter((q) => {
        if (forPerson && q.routeTo)
            return q.routeTo.toLowerCase() === forPerson.toLowerCase();
        return !category || q.category === category;
    });
}
/** Questions by who can answer them, then by kind. Sides and kinds with nothing in them are left out. */
export function bySide(qs) {
    return [...CATEGORIES, { id: undefined, label: UNSORTED_LABEL }]
        .map((c) => ({ label: c.label, questions: qs.filter((q) => q.category === c.id) }))
        .filter((s) => s.questions.length)
        .map((s) => ({ ...s, kinds: KIND_ORDER.map((kind) => ({ kind, questions: s.questions.filter((q) => q.kind === kind) })).filter((k) => k.questions.length) }));
}
/** "rosa 12, priya 4, nobody named 9": who a side's questions go to, most first. */
export function whoToAsk(qs) {
    const n = new Map();
    for (const q of qs)
        if (q.routeTo)
            n.set(q.routeTo, (n.get(q.routeTo) ?? 0) + 1);
    const people = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([who, k]) => `${who} ${k}`);
    const open = qs.filter((q) => !q.routeTo).length;
    return [...people, ...(open ? [`nobody named ${open}`] : [])].join(", ");
}
const UNSORTED_HELP = "Give each one `category: business` or `category: technical` in its file.";
/** Said when a side was asked for and some questions have none, so they aren't dropped in silence. */
const leftOut = (all, category) => {
    const n = category ? all.filter((q) => !q.category).length : 0;
    return n ? `${plural(n, "question isn't", "questions aren't")} sorted yet. ${UNSORTED_HELP}` : "";
};
export function gapsText(g, limit = DEFAULT_LIMIT, asking = {}) {
    const every = questions(g), all = every.filter((q) => isWaiting(q.kind));
    const qs = askedOf(all, asking);
    const note = leftOut(all, asking.category);
    const rest = askedOf(every, asking).length - qs.length;
    const talk = rest ? `${plural(rest, "more thing is", "more things are")} worth asking somebody who is sitting down to talk: \`orbit agenda\`.` : "";
    if (!qs.length)
        return ["No open questions.", note, talk].filter(Boolean).join(" ");
    const out = [];
    for (const side of bySide(qs)) {
        out.push(`${side.label.toUpperCase()} (${side.questions.length})`, `Ask: ${whoToAsk(side.questions)}`);
        if (side.label === UNSORTED_LABEL)
            out.push(UNSORTED_HELP);
        out.push("");
        for (const { kind, questions: list } of side.kinds) {
            out.push(`${kind} (${list.length})`);
            const { shown, more } = capped(list, limit);
            for (const q of shown)
                out.push(`  ${q.text}${q.routeTo ? `  [ask ${q.routeTo}]` : ""}${q.gap ? `  ${q.gap}` : ""}`);
            if (more)
                out.push(`  …and ${more} more. --limit 0 shows all; --json lists every one.`);
            out.push("");
        }
    }
    if (note)
        out.push(note);
    if (talk)
        out.push(talk);
    return out.join("\n").trimEnd();
}
/** An interview agenda on a topic: what to confirm, what to correct, and what nobody has written down. */
export function agendaMarkdown(g, topic, forPerson, limit = DEFAULT_LIMIT, category) {
    let within;
    let heading = `Interview agenda: ${g.repo.config.name}`;
    if (topic) {
        const hits = g.byId.has(topic) ? [] : search(g, topic, 6);
        const found = g.byId.has(topic) ? [topic] : hits.filter((h) => !h.missing.length).map((h) => h.node.id);
        // An app is reached sideways, so a topic that names one covers what it is used for and built from.
        const start = [...new Set(found.flatMap((id) => {
                if (g.byId.get(id)?.type !== "app")
                    return [id];
                const m = membersOf(g, id);
                return [id, ...m.useCases.map((n) => n.id), ...m.code.map((n) => n.id)];
            }))];
        if (!start.length) {
            const near = hits.slice(0, 3).map((h) => `${h.node.title} (\`${h.node.id}\`)`);
            return `Nothing on the map matches "${topic}".${near.length ? ` The closest: ${near.join(", ")}. If one of those is it, ask for the agenda by its id.` : ""} Otherwise start the interview from scratch: ask for the people involved, what they do, and the rules they follow.`;
        }
        within = new Set(start);
        for (const id of start) {
            for (const x of g.reach(id, "up"))
                within.add(x);
            for (const x of g.reach(id, "down"))
                within.add(x);
            for (const e of g.edgesOf(id))
                within.add(e.from === id ? e.to : e.from);
        }
        const s = scopeOf(g, start);
        for (const r of s.rules)
            within.add(r.id);
        heading = `Interview agenda: ${topic}`;
    }
    const all = questions(g, within);
    const qs = askedOf(all, { forPerson, category });
    const out = [`# ${heading}`, ""];
    if (forPerson)
        out.push(`For: ${forPerson}`, "");
    out.push(`${plural(qs.length, "question", "questions")}. Start at the top: the first ones hold up work, the last ones are only worth asking because the person is here.`, "");
    for (const side of bySide(qs)) {
        out.push(`## ${side.label}`, "", `Ask: ${whoToAsk(side.questions)}`, "");
        for (const { kind, questions: list } of side.kinds) {
            out.push(`### ${QUESTION_KINDS[kind].ask}`, "");
            const { shown, more } = capped(list, limit);
            for (const q of shown)
                out.push(`- [ ] ${q.text}${q.routeTo ? ` _(ask ${q.routeTo})_` : ""}${q.gap ?? q.about ? ` \`${q.gap ?? q.about}\`` : ""}`);
            if (more)
                out.push(`- …and ${more} more. Work through these first; --limit 0 shows all.`);
            out.push("");
        }
    }
    const note = leftOut(all, category);
    if (note)
        out.push(note);
    return out.join("\n").trimEnd() + "\n";
}
export const loadGraph = (repo) => new Graph(repo);
