import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMap, isScalar, isSeq, parseDocument, type Document, YAMLMap, YAMLSeq } from "yaml";
import { load, type Repo } from "./load.js";
import { today } from "./today.js";
import { gist } from "./scope.js";
import { TRUST_WORDS, isInferred, trustOf, type KNode } from "./model.js";

// Two records a person's answer leaves behind, both kept on the nodes themselves:
//
//   replaces:        on the node that was kept after a merge. Old ids still resolve, and nothing is lost.
//     - id: persona:wholesale-buyer
//       title: Wholesale buyer
//       text: Orders bread by the tray for a restaurant.
//       by: rosa
//       on: 2026-11-21
//
//   distinct_from:   on both nodes, when someone said two similar things are different. Never asked again.
//     - id: persona:wholesale-customer
//       reason: Buyers are restaurants on account; customers are cafés on a standing order.
//       by: rosa

export interface Replaced {
  id: string;
  title?: string;
  text?: string;
  by?: string;
  on?: string;
}

export interface Distinct {
  id: string;
  reason?: string;
  by?: string;
}

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? undefined : String(v));

const entries = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? { id: x } : ((x ?? {}) as Record<string, unknown>))) : [];

export const replacesOf = (n: KNode): Replaced[] =>
  entries(n.fields.replaces).map((e) => ({ id: str(e.id) ?? "", title: str(e.title), text: str(e.text), by: str(e.by), on: str(e.on) }));

export const distinctOf = (n: KNode): Distinct[] =>
  entries(n.fields.distinct_from).map((e) => ({ id: str(e.id) ?? "", reason: str(e.reason), by: str(e.by) }));

/** Old id -> the id of the node it was merged into. */
export function mergedInto(repo: Repo): Map<string, string> {
  const m = new Map<string, string>();
  for (const n of repo.nodes) for (const r of replacesOf(n)) if (r.id) m.set(r.id, n.id);
  return m;
}

/** True when someone has said these two are different things. */
export const saidDistinct = (a: KNode, b: KNode) => distinctOf(a).some((d) => d.id === b.id) || distinctOf(b).some((d) => d.id === a.id);

// ---------------------------------------------------------------- writing

export class MergeError extends Error {}

export interface WriteResult {
  changed: string[];
  removed: string[];
  notes: string[];
}

/** Keep long lines and flow lists the way people wrote them, so a merge's diff shows only what changed. */
const FORMAT = { lineWidth: 0, flowCollectionPadding: false } as const;


function readDoc(root: string, file: string): Document {
  return parseDocument(readFileSync(join(root, file), "utf8"));
}

function seqAt(doc: Document, key: string): YAMLSeq {
  const v = doc.get(key, true);
  if (isSeq(v)) return v as YAMLSeq;
  const seq = doc.createNode([]) as YAMLSeq;
  doc.set(key, seq);
  return seq;
}

const itemGet = (item: unknown, key: string): string | undefined => {
  if (!isMap(item)) return undefined;
  const v = (item as YAMLMap).get(key);
  return isScalar(v) ? str(v.value) : str(v);
};

/**
 * Merge one node into another of the same type, after a person has said they are the same thing.
 * The kept node records what it replaces, takes over the other's links and sources, and every link or
 * question that pointed at the old id points at the kept one. Nothing is confirmed by a merge.
 */
export function merge(root: string, fromId: string, intoId: string, opts: { by?: string; on?: string } = {}): WriteResult {
  const repo = load(root);
  const byId = new Map(repo.nodes.map((n) => [n.id, n]));
  const from = byId.get(fromId);
  const into = byId.get(intoId);
  if (fromId === intoId) throw new MergeError("Those are the same id; there is nothing to merge.");
  if (!from) throw new MergeError(`No node "${fromId}".${mergedInto(repo).has(fromId) ? ` It was already merged into ${mergedInto(repo).get(fromId)}.` : ""}`);
  if (!into) throw new MergeError(`No node "${intoId}".`);
  if (from.type !== into.type) throw new MergeError(`${fromId} is a ${from.type} and ${intoId} is a ${into.type}. Only things of the same type can be the same thing.`);
  if (from.status === "contradicted") throw new MergeError(`${fromId} is recorded as known false. Merging it would lose that; link the two instead, or record the other one as known false too.`);
  const reviewed = (n: KNode) => n.status === "confirmed";
  if (reviewed(from) && !reviewed(into)) {
    throw new MergeError(`${fromId} is ${TRUST_WORDS[trustOf(from)]} and ${intoId} is ${TRUST_WORDS[trustOf(into)]}. Keep the reviewed one: merge ${intoId} into ${fromId}.`);
  }
  if (!isInferred(from) && isInferred(into)) {
    throw new MergeError(`${intoId} was inferred and ${fromId} is what a person stated. Keep the stated one: merge ${intoId} into ${fromId}.`);
  }
  if (saidDistinct(from, into)) {
    const d = [...distinctOf(from), ...distinctOf(into)].find((x) => x.id === fromId || x.id === intoId);
    throw new MergeError(`${d?.by ?? "Someone"} already said these are different${d?.reason ? `: ${d.reason}` : "."} Take that record off both nodes first if it was wrong.`);
  }

  const result: WriteResult = { changed: [], removed: [], notes: [] };
  const keyOf = (type: string | undefined, to: string | undefined) => `${type}>${to}`;

  // The kept node.
  const doc = readDoc(root, into.file);
  const links = seqAt(doc, "links");
  const have = new Set(links.items.map((it) => keyOf(itemGet(it, "type"), itemGet(it, "to"))));
  // Its own links to the old node would now point at itself.
  links.items = links.items.filter((it) => itemGet(it, "to") !== fromId);
  const canHoldConfirmed = into.status === "confirmed" || into.status === "stale";
  for (const l of from.links) {
    if (l.to === intoId || have.has(keyOf(l.type, l.to))) continue;
    const copy: Record<string, unknown> = { to: l.to, type: l.type, status: l.status === "confirmed" && !canHoldConfirmed ? "proposed" : l.status };
    if (l.note) copy.note = l.note;
    if (l.evidence) copy.evidence = l.evidence;
    if (l.at) copy.at = l.at;
    links.add(doc.createNode(copy));
    have.add(keyOf(l.type, l.to));
  }
  if (!links.items.length) doc.delete("links");

  const sources = from.review.sources ?? [];
  if (sources.length) {
    const existing = new Set(into.review.sources ?? []);
    const add = sources.filter((s) => !existing.has(s));
    if (add.length) {
      const cur = doc.getIn(["review", "sources"], true);
      if (isSeq(cur)) for (const s of add) (cur as YAMLSeq).add(doc.createNode(s));
      else doc.setIn(["review", "sources"], doc.createNode([...existing, ...add]));
    }
  }

  // How it is done comes along too, unless the kept node already says.
  for (const f of ["steps", "traffic"]) {
    if (from.fields[f] == null) continue;
    if (into.fields.steps == null) doc.set(f, doc.createNode(from.fields[f]));
    else if (f === "steps") result.notes.push(`${into.title} kept its own steps. ${from.title} had steps too, in ${from.file} before this change; bring over any that are missing.`);
  }

  const replaces = seqAt(doc, "replaces");
  const entry: Record<string, unknown> = { id: fromId, title: from.title };
  const text = gist(from);
  if (text) entry.text = text;
  if (opts.by) entry.by = opts.by;
  entry.on = opts.on ?? today();
  replaces.add(doc.createNode(entry));
  // Whatever the old node had replaced, the kept one now replaces.
  for (const r of replacesOf(from)) {
    const e: Record<string, unknown> = { id: r.id };
    for (const k of ["title", "text", "by", "on"] as const) if (r[k]) e[k] = r[k];
    replaces.add(doc.createNode(e));
  }
  const intoDistinct = new Set(distinctOf(into).map((d) => d.id));
  const carried = distinctOf(from).filter((d) => d.id !== intoId && !intoDistinct.has(d.id));
  if (carried.length) {
    const ds = seqAt(doc, "distinct_from");
    for (const d of carried) ds.add(doc.createNode(Object.fromEntries(Object.entries(d).filter(([, v]) => v))));
  }
  writeFileSync(join(root, into.file), doc.toString(FORMAT));
  result.changed.push(into.file);
  if (into.status === "confirmed" && from.links.some((l) => l.to !== intoId && l.status !== "confirmed")) {
    result.notes.push(`${into.title} is Reviewed; the links it took over from ${from.title} keep their own trust words.`);
  }

  // Everything that pointed at the old id.
  for (const n of repo.nodes) {
    if (n.id === fromId || n.id === intoId) continue;
    const pointsAt = n.links.some((l) => l.to === fromId);
    const saysDistinct = distinctOf(n).some((d) => d.id === fromId);
    if (!pointsAt && !saysDistinct) continue;
    const d = readDoc(root, n.file);
    if (pointsAt) {
      const ls = d.get("links", true) as YAMLSeq;
      const seen = new Set<string>();
      ls.items = ls.items.filter((it) => {
        if (itemGet(it, "to") === fromId) (it as YAMLMap).set("to", intoId);
        const k = keyOf(itemGet(it, "type"), itemGet(it, "to"));
        if (seen.has(k)) return false; // it already had the same link to the kept node
        seen.add(k);
        return true;
      });
    }
    if (saysDistinct) {
      const ds = d.get("distinct_from", true) as YAMLSeq;
      const seen = new Set<string>();
      ds.items = ds.items.filter((it) => {
        if (itemGet(it, "id") === fromId) (it as YAMLMap).set("id", intoId);
        const id = itemGet(it, "id")!;
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    }
    writeFileSync(join(root, n.file), d.toString(FORMAT));
    result.changed.push(n.file);
  }
  for (const g of repo.gaps) {
    if (!g.about.includes(fromId)) continue;
    const d = readDoc(root, g.file);
    const about = d.get("about", true);
    if (isSeq(about)) {
      const seen = new Set<string>();
      (about as YAMLSeq).items = (about as YAMLSeq).items.filter((it) => {
        const v = isScalar(it) ? str(it.value) : str(it);
        const id = v === fromId ? intoId : v!;
        if (seen.has(id)) return false;
        seen.add(id);
        if (v === fromId) (it as { value: unknown }).value = intoId;
        return true;
      });
    } else d.set("about", intoId);
    writeFileSync(join(root, g.file), d.toString(FORMAT));
    result.changed.push(g.file);
  }

  const old = join(root, from.file);
  if (existsSync(old)) unlinkSync(old);
  result.removed.push(from.file);
  return result;
}

/** Record on both nodes that a person said they are different things, so nobody asks again. */
export function distinct(root: string, aId: string, bId: string, reason: string, by?: string): WriteResult {
  const repo = load(root);
  const byId = new Map(repo.nodes.map((n) => [n.id, n]));
  const a = byId.get(aId);
  const b = byId.get(bId);
  if (aId === bId) throw new MergeError("Those are the same id.");
  if (!a) throw new MergeError(`No node "${aId}".`);
  if (!b) throw new MergeError(`No node "${bId}".`);
  if (!reason.trim()) throw new MergeError("Say how they differ, in the words of the person who answered. That reason is what stops the question coming back.");
  const result: WriteResult = { changed: [], removed: [], notes: [] };
  for (const [self, other] of [[a, b], [b, a]] as const) {
    const doc = readDoc(root, self.file);
    const ds = seqAt(doc, "distinct_from");
    ds.items = ds.items.filter((it) => itemGet(it, "id") !== other.id);
    const e: Record<string, unknown> = { id: other.id, reason: reason.trim() };
    if (by) e.by = by;
    ds.add(doc.createNode(e));
    writeFileSync(join(root, self.file), doc.toString(FORMAT));
    result.changed.push(self.file);
  }
  return result;
}

export function writeText(r: WriteResult): string {
  const out = [...r.changed.map((f) => `changed  ${f}`), ...r.removed.map((f) => `removed  ${f}`)];
  if (r.notes.length) out.push("", ...r.notes);
  return out.join("\n");
}
