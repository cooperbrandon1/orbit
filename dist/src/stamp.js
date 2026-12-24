import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMap, isScalar, isSeq, parseDocument } from "yaml";
import { load } from "./load.js";
import { today } from "./today.js";
import { isInferred } from "./model.js";
import { stepsOf } from "./steps.js";
export class StampError extends Error {
}
/** Fields an override may set: the words of a claim. Code facts (`repo`, `paths`) are checked by CI, not by a call. */
export const OVERRIDABLE = ["title", "summary", "statement", "definition", "goal", "measure", "applies_when", "rationale"];
const FORMAT = { lineWidth: 0, flowCollectionPadding: false };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const parseLinkRef = (s) => {
    const cut = s.indexOf(">");
    if (cut <= 0)
        throw new StampError(`Name the link as <type>><to>, e.g. enforces>rule:late-orders; got "${s}".`);
    return { type: s.slice(0, cut), to: s.slice(cut + 1) };
};
const people = (...lists) => [...new Set(lists.flat().filter((p) => !!p))];
/**
 * Apply one person's call to one node file. Pure: `text` is the node's file, `node` the same file as loaded,
 * `on` the day (YYYY-MM-DD). Throws StampError with a plain sentence when the call can't be made.
 */
export function applyCall(text, node, call, on, config, link) {
    const by = call.by.trim();
    if (!by)
        throw new StampError("Say who is making this call: the person signed in.");
    if (!DAY.test(on))
        throw new StampError(`The day must look like 2026-11-25; got "${on}".`);
    if (call.kind !== "confirm" && !call.reason.trim()) {
        throw new StampError(call.kind === "override" ? "Say why your word is enough: the reason goes on the claim." : "Say why it is wrong: the reason goes on the claim, so nobody repeats it.");
    }
    const doc = parseDocument(text);
    const r = node.review;
    const stamp = { by, on };
    if (link)
        return applyToLink(doc, node, call, stamp, link);
    if (call.kind === "confirm" && call.steps) {
        if (node.status === "contradicted")
            throw new StampError(`${node.title} is recorded as known false, so its steps are too.`);
        if (isInferred(node))
            throw new StampError(`Nobody has said ${node.title} yet, so its steps can't be right on their own. Vouch for it with an override, and give --steps there to cover both.`);
        const ids = stampSteps(doc, node, call.steps, stamp);
        return { text: doc.toString(FORMAT), message: `Confirm steps of ${node.id}${where(call.steps)}\n\n${ids.join(", ")}\n\nReviewed-by: ${by}\n`, notify: [] };
    }
    switch (call.kind) {
        case "confirm": {
            if (node.status === "contradicted")
                throw new StampError(`${node.title} is recorded as known false. If it is right after all, override it with your reason.`);
            if (r.evidence === "inferred") {
                throw new StampError(`Nobody has said ${node.title} yet: it was read out of ${(r.sources ?? []).join(", ") || "code or documents"}. Say it in your own words with an override, or in an interview, so a person stands behind it before anyone confirms it.`);
            }
            if (r.author === by)
                throw new StampError(`You wrote ${node.title}, so someone else confirms it. To vouch for it on your own word, override it with your reason.`);
            if (node.status === "confirmed" && !r.bypass && r.reviewed_by?.includes(by))
                throw new StampError(`You already confirmed ${node.title}.`);
            if (config.review.require_source && !r.sources?.length) {
                throw new StampError(`Nothing says where ${node.title} came from, and a review needs a source. Add one, or override it to vouch for it on your own word.`);
            }
            doc.set("status", "confirmed");
            const rb = doc.getIn(["review", "reviewed_by"], true);
            if (isSeq(rb)) {
                if (!rb.items.some((it) => (isScalar(it) ? it.value : it) === by))
                    rb.add(doc.createNode(by));
            }
            else
                doc.setIn(["review", "reviewed_by"], doc.createNode([by]));
            // A peer's check on one person's call makes it Reviewed.
            doc.deleteIn(["review", "bypass"]);
            doc.deleteIn(["review", "stamp"]);
            return { text: doc.toString(FORMAT), message: `Confirm ${node.id}\n\nReviewed-by: ${by}\n`, notify: [] };
        }
        case "override": {
            const keys = Object.keys(call.set);
            const bad = keys.filter((k) => !OVERRIDABLE.includes(k));
            if (bad.length)
                throw new StampError(`An override changes the words of a claim (${OVERRIDABLE.join(", ")}); it cannot set ${bad.join(", ")}.`);
            const current = (k) => (k === "title" ? node.title : node.fields[k]);
            const changed = keys.filter((k) => current(k) !== call.set[k]);
            const reviewedAsIs = node.status === "confirmed" && !r.bypass && (r.reviewed_by ?? []).some((p) => p !== r.author);
            if (!changed.length && reviewedAsIs)
                throw new StampError(`${node.title} is already Reviewed. An override changes it, or vouches for something nobody else has checked.`);
            for (const k of changed)
                doc.set(k, call.set[k]);
            if (node.status === "contradicted") {
                doc.delete("notes");
                doc.delete("note");
            }
            doc.set("status", "confirmed");
            doc.setIn(["review", "author"], by);
            doc.deleteIn(["review", "reviewed_by"]);
            // An override is a person's own word, so what was inferred now has someone standing behind it.
            doc.deleteIn(["review", "evidence"]);
            doc.setIn(["review", "bypass"], call.reason.trim());
            doc.setIn(["review", "stamp"], doc.createNode(stamp, { flow: true }));
            if (call.steps)
                stampSteps(doc, node, call.steps, stamp);
            const what = `${changed.length ? `Override ${node.id}` : `Vouch for ${node.id}`}${call.steps ? ` and its steps${where(call.steps)}` : ""}`;
            return {
                text: doc.toString(FORMAT),
                message: `${what}\n\n${call.reason.trim()}\n\nOverridden-by: ${by}\n`,
                notify: people(r.author, r.reviewed_by, r.stamp?.by).filter((p) => p !== by),
            };
        }
        case "reject": {
            if (node.status === "contradicted")
                throw new StampError(`${node.title} is already recorded as known false.`);
            doc.set("status", "contradicted");
            doc.delete("note");
            doc.set("notes", call.reason.trim());
            // Who vouched for the wrong version stays in git; on the node it would read as if they still do.
            doc.deleteIn(["review", "reviewed_by"]);
            doc.deleteIn(["review", "bypass"]);
            doc.setIn(["review", "stamp"], doc.createNode(stamp, { flow: true }));
            return {
                text: doc.toString(FORMAT),
                message: `Reject ${node.id}\n\n${call.reason.trim()}\n\nRejected-by: ${by}\n`,
                notify: people(r.author, r.reviewed_by, r.stamp?.by).filter((p) => p !== by),
            };
        }
    }
}
const where = (steps) => (steps === "all" ? "" : ` in ${steps}`);
/** Stamp the steps nobody has said are right yet, in one app or all of them. Returns their ids. */
function stampSteps(doc, node, which, stamp) {
    const steps = stepsOf(node);
    if (!steps.length)
        throw new StampError(`${node.title} has no steps.`);
    const here = steps.filter((s) => which === "all" || s.app === which);
    if (!here.length)
        throw new StampError(`${node.title} has no steps in ${which}.`);
    const open = here.filter((s) => s.inferred);
    if (!open.length)
        throw new StampError(`Nothing to confirm: every step${where(which)} was described or confirmed by a person already.`);
    const seq = doc.get("steps", true);
    for (const s of open) {
        const item = isSeq(seq) ? seq.items[steps.indexOf(s)] : undefined;
        if (!isMap(item))
            throw new StampError(`Cannot find step ${s.id} in ${node.file}.`);
        item.set("stamp", doc.createNode(stamp, { flow: true }));
    }
    return open.map((s) => s.id);
}
function applyToLink(doc, node, call, stamp, ref) {
    const at = node.links.findIndex((l) => l.type === ref.type && l.to === ref.to);
    if (at < 0) {
        // Rejecting a link nobody drew yet records that it would be wrong (a call match someone said no to), so
        // nothing proposes it again. Confirming one that isn't there is a new claim, which goes through a change.
        if (call.kind !== "reject")
            throw new StampError(`${node.title} has no "${ref.type}" link to ${ref.to}.`);
        const items = doc.get("links", true);
        const link = doc.createNode({ to: ref.to, type: ref.type, status: "contradicted", note: call.reason.trim(), stamp }, { flow: false });
        const st = link.get("stamp", true);
        if (isMap(st))
            st.flow = true;
        if (isSeq(items))
            items.items.push(link);
        else
            doc.set("links", doc.createNode([link]));
        const name = `${node.id} ${ref.type} ${ref.to}`;
        return { text: doc.toString(FORMAT), message: `Reject link ${name}\n\n${call.reason.trim()}\n\nRejected-by: ${stamp.by}\n`, notify: [] };
    }
    const l = node.links[at];
    const seq = doc.get("links", true);
    const item = isSeq(seq) ? seq.items[at] : undefined;
    if (!isMap(item))
        throw new StampError(`Cannot find that link in ${node.file}.`);
    const m = item;
    const name = `${node.id} ${ref.type} ${ref.to}`;
    switch (call.kind) {
        case "confirm": {
            if (l.status === "contradicted")
                throw new StampError("That link is recorded as known false. Change it in a pull request if it is right after all.");
            if (l.status === "confirmed")
                throw new StampError("That link is already confirmed.");
            if (node.review.author === stamp.by)
                throw new StampError(`You wrote ${node.title}, so someone else confirms its links.`);
            if (node.status !== "confirmed" && node.status !== "stale")
                throw new StampError(`Confirm ${node.title} first: a link can only be confirmed on a node whose own review is recorded.`);
            m.set("status", "confirmed");
            m.set("stamp", doc.createNode(stamp, { flow: true }));
            return { text: doc.toString(FORMAT), message: `Confirm link ${name}\n\nReviewed-by: ${stamp.by}\n`, notify: [] };
        }
        case "reject": {
            if (l.status === "contradicted")
                throw new StampError("That link is already recorded as known false.");
            m.set("status", "contradicted");
            m.set("note", call.reason.trim());
            m.set("stamp", doc.createNode(stamp, { flow: true }));
            return {
                text: doc.toString(FORMAT),
                message: `Reject link ${name}\n\n${call.reason.trim()}\n\nRejected-by: ${stamp.by}\n`,
                notify: people(node.review.author, l.stamp?.by).filter((p) => p !== stamp.by),
            };
        }
        case "override":
            throw new StampError("A link is confirmed or rejected; to point it somewhere else, override the node it belongs to or change it in a pull request.");
    }
}
/** Read the node's file, apply the call, write it back. The caller commits with `message`. */
export function stampFile(root, id, call, opts = {}) {
    const repo = load(root);
    const node = repo.nodes.find((n) => n.id === id);
    if (!node)
        throw new StampError(`No node "${id}".`);
    if (opts.link && !node.links.some((l) => l.type === opts.link.type && l.to === opts.link.to)) {
        const target = repo.nodes.find((n) => n.id === opts.link.to);
        const def = repo.config.links.find((l) => l.id === opts.link.type);
        if (!target)
            throw new StampError(`No node "${opts.link.to}".`);
        if (!def || !def.from.includes(node.type) || !def.to.includes(target.type))
            throw new StampError(`A ${node.type} cannot "${opts.link.type}" a ${target.type}, so there is nothing to reject.`);
    }
    const path = join(root, node.file);
    const on = opts.on ?? today();
    const r = applyCall(readFileSync(path, "utf8"), node, call, on, repo.config, opts.link);
    writeFileSync(path, r.text);
    return { ...r, file: node.file };
}
export function stampText(r) {
    const out = [`changed  ${r.file}`, "", "Commit with:", ...r.message.trimEnd().split("\n").map((l) => (l ? `  ${l}` : ""))];
    if (r.notify.length)
        out.push("", `Tell: ${r.notify.join(", ")}`);
    return out.join("\n");
}
