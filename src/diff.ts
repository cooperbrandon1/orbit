import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { load, loadFrom, type FileSource, type Problem, type Repo } from "./load.js";
import { SUBSTANTIVE_FIELDS, isRead, type KNode, type Link } from "./model.js";
import { mergedInto } from "./merge.js";
import { isSpoken } from "./sources.js";
import { statedSteps } from "./steps.js";

const BIG = 512 * 1024 * 1024;
const git = (dir: string, args: string[]) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" });

/** Files of the knowledge root as they were at a git revision. `folder` says where they are in a bare repo, which has no folders to stand in. */
export function gitSource(root: string, ref: string, folder?: string): FileSource {
  const abs = resolve(root);
  // A bare repo is named outright: some people tell git never to use one it comes across.
  const run = (args: string[], input?: string) => execFileSync("git", [...(folder === undefined ? ["-C", abs] : ["--git-dir", abs]), ...args], { input, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "ignore"], maxBuffer: BIG, windowsHide: true });
  const prefix = folder ?? git(abs, ["rev-parse", "--show-prefix"]).trim();
  const blobs = new Map<string, string>();
  try {
    for (const line of run(["ls-tree", "-r", "-z", "--full-tree", `${ref}:${prefix.replace(/\/$/, "")}`]).toString("utf8").split("\0")) {
      const [, sha, path] = line.match(/^\d+ blob (\w+)\t([\s\S]+)$/) ?? [];
      if (path) blobs.set(path, sha);
    }
  } catch {
    // No such revision, or nothing in that folder then.
  }
  // One git for all of them: starting one for each file takes half a minute on Windows with a few hundred.
  let texts: Map<string, string> | undefined;
  const all = () => {
    const shas = [...new Set([...blobs].filter(([p]) => /\.ya?ml$/i.test(p)).map(([, sha]) => sha))], out = new Map<string, string>();
    const raw = shas.length ? run(["cat-file", "--batch"], shas.join("\n") + "\n") : Buffer.alloc(0);
    for (let at = 0; at < raw.length; ) {
      const end = raw.indexOf(10, at), [sha, , size] = raw.toString("latin1", at, end).split(" ");
      out.set(sha, raw.toString("utf8", end + 1, end + 1 + Number(size)));
      at = end + 2 + Number(size);
    }
    return out;
  };
  return {
    list: (dir) => [...blobs.keys()].filter((p) => p.startsWith(dir + "/")).sort(),
    read: (p) => (texts ??= all()).get(blobs.get(p) ?? "") ?? run(["show", `${ref}:${prefix}${p}`]).toString("utf8"),
    exists: (p) => blobs.has(p),
  };
}

export interface NodeChange {
  id: string;
  kind: "added" | "removed" | "changed" | "merged";
  /** For a merge: the node it was merged into. */
  into?: string;
  statusFrom?: string;
  statusTo?: string;
  substantive: string[];
  /** Links beside the chain that arrived on it, each with a mark of its own. */
  arrived?: string[];
}

export interface DiffResult {
  changes: NodeChange[];
  /** Use cases whose code was read again. A reading isn't anybody's word, so there is nothing in it to review. */
  read: string[];
  /** Questions that got an answer in this change. */
  answered: string[];
  problems: Problem[];
}

/**
 * What a merge in this change does to links, so that carrying it out is not mistaken for new claims:
 * a link to the old id that now points at the kept node, and links the kept node took over from the old one.
 */
interface Merges {
  /** Old id -> kept id, for merges this change makes. */
  retarget: Map<string, string>;
  /** Kept id -> "type>to" of the links the old nodes had. */
  takenOver: Map<string, Set<string>>;
}

/**
 * Links whose only change is a status set by a person's stamp in this change: confirmed or rejected by them,
 * or added already rejected. Those are reviews of the link, not edits. Keyed "type>to".
 */
const stampedLinks = (a: KNode, b: KNode): Map<string, Link> => {
  const out = new Map<string, Link>();
  for (const l of b.links) {
    const was = a.links.find((x) => x.type === l.type && x.to === l.to);
    // A link someone might draw, recorded as wrong before anyone drew it (a rejected call match), is a call too.
    if (!was && l.status === "contradicted" && l.stamp) {
      out.set(`${l.type}>${l.to}`, l);
      continue;
    }
    if (!was || was.status === l.status || !l.stamp || isDeepStrictEqual(was.stamp, l.stamp)) continue;
    if (l.status !== "confirmed" && l.status !== "contradicted") continue;
    out.set(`${l.type}>${l.to}`, l);
  }
  return out;
};

/** Proposed links beside the up/down chain that arrive on a node, like the new app a use case also happens in. None of them undoes the review of the node. */
const arrivedOn = (a: KNode, b: KNode, sideways: Set<string>): string[] =>
  b.links.filter((l) => l.status === "proposed" && sideways.has(l.type) && !a.links.some((x) => x.type === l.type && x.to === l.to)).map((l) => `${l.type}>${l.to}`);

const substantiveChanges = (a: KNode, b: KNode, m: Merges, arrived: string[]): string[] => {
  const out: string[] = [];
  if (a.title !== b.title) out.push("title");
  for (const f of SUBSTANTIVE_FIELDS) if (f !== "title" && !isDeepStrictEqual(a.fields[f], b.fields[f])) out.push(f);
  // Steps read out of the code aren't part of what a person reviewed.
  if (!isDeepStrictEqual(statedSteps(a), statedSteps(b))) out.push("steps");
  const to = (id: string) => m.retarget.get(id) ?? id;
  const stamped = stampedLinks(a, b);
  // A stamped status change reads as the status it had before, so it is not an edit.
  const was = (l: Link) => a.links.find((x) => x.type === l.type && x.to === l.to);
  const statusOf = (l: Link) => (stamped.has(`${l.type}>${l.to}`) ? was(l)?.status : l.status);
  const before = new Set(a.links.filter((l) => to(l.to) !== a.id).map((l) => `${l.type}>${to(l.to)}>${l.status}`));
  const after = new Set(b.links.map((l) => `${l.type}>${l.to}>${statusOf(l)}`));
  const taken = m.takenOver.get(b.id) ?? new Set<string>();
  const lost = [...before].some((k) => !after.has(k));
  const rejectedFresh = (l: Link) => stamped.has(`${l.type}>${l.to}`) && !was(l);
  const gained = b.links.some((l) => !rejectedFresh(l) && !before.has(`${l.type}>${l.to}>${statusOf(l)}`) && !taken.has(`${l.type}>${l.to}`) && !arrived.includes(`${l.type}>${l.to}`));
  if (lost || gained) out.push("links");
  return out;
};

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Review rules across a change. Nobody confirms their own knowledge, and a substantive edit to confirmed
 * knowledge needs a new review by someone other than the person making the change.
 *
 * A person may confirm someone else's knowledge in a change of their own (a click on the page) when the change
 * does nothing else to it. A stamp (an override or a rejection, on a node or a link) names the person who made
 * the call, and only that person can add it.
 *
 * `approvedBy` is the list of people who have approved the pull request on the git host. When it is given
 * (even empty), every newly named reviewer must be on it: the approval is the review, and the YAML records it.
 */
export function diffRepos(base: Repo, head: Repo, actor?: string, approvedBy?: string[]): DiffResult {
  const before = new Map(base.nodes.map((n) => [n.id, n]));
  const after = new Map(head.nodes.map((n) => [n.id, n]));
  const changes: NodeChange[] = [];
  const problems: Problem[] = [];
  const err = (n: KNode, message: string) => problems.push({ level: "error", file: n.file, id: n.id, message });
  const warn = (n: KNode, message: string) => problems.push({ level: "warning", file: n.file, id: n.id, message });

  const sideways = new Set(head.config.links.filter((l) => l.up === "none").map((l) => l.id));
  const merges: Merges = { retarget: new Map(), takenOver: new Map() };
  const alreadyMerged = mergedInto(base);
  for (const [old, kept] of mergedInto(head)) {
    if (alreadyMerged.get(old) === kept || !before.has(old) || after.has(old)) continue;
    merges.retarget.set(old, kept);
  }
  for (const [old, kept] of merges.retarget) {
    const set = merges.takenOver.get(kept) ?? new Set<string>();
    for (const l of before.get(old)!.links) set.add(`${l.type}>${merges.retarget.get(l.to) ?? l.to}`);
    merges.takenOver.set(kept, set);
  }

  for (const [id, b] of after) {
    const a = before.get(id);
    const newReviewers = (b.review.reviewed_by ?? []).filter((p) => !(a?.review.reviewed_by ?? []).includes(p));
    const fresh = a ? arrivedOn(a, b, sideways) : [];
    const substantive = a ? substantiveChanges(a, b, merges, fresh) : [];
    const arrived = fresh.filter((l) => !merges.takenOver.get(id)?.has(l)).map((l) => l.replace(">", " "));
    // Confirming someone else's knowledge and touching nothing else: the change is the review.
    const reviewOnly = !!a && !substantive.length && !arrived.length && a.review.author === b.review.author && b.review.author !== actor;
    if (actor && newReviewers.includes(actor) && !reviewOnly) {
      err(b, `${actor} added themselves as a reviewer while changing it. Confirm it in a change that does nothing else, or have someone else review it.`);
    }
    const newStamp = b.review.stamp && !isDeepStrictEqual(a?.review.stamp, b.review.stamp) ? b.review.stamp : undefined;
    if (actor && newStamp && !same(newStamp.by, actor)) err(b, `The stamp names ${newStamp.by}, but ${actor} made this change. Only the person who makes a call can stamp it.`);
    if (a) {
      for (const l of stampedLinks(a, b).values()) {
        const name = `${l.type} ${l.to}`;
        if (actor && !same(l.stamp!.by, actor)) err(b, `The stamp on ${name} names ${l.stamp!.by}, but ${actor} made this change. Only the person who makes a call can stamp it.`);
        if (l.status === "confirmed" && b.review.author && same(l.stamp!.by, b.review.author)) err(b, `${l.stamp!.by} wrote ${b.title}, so someone else confirms its links.`);
      }
    }
    if (approvedBy) {
      for (const p of newReviewers) {
        if (p === actor || approvedBy.some((a) => same(a, p))) continue;
        err(b, `${p} is named as a reviewer but has not approved this pull request. Ask ${p} to approve it, or take the name off.`);
      }
    }

    if (!a) {
      changes.push({ id, kind: "added", statusTo: b.status, substantive: [] });
      if (b.status === "confirmed" && !b.review.bypass) {
        if (actor && b.review.author === actor) err(b, "New knowledge arrives as proposed. Someone other than its author confirms it in a later change.");
      }
      if (b.status === "confirmed" && b.review.bypass) warn(b, `Added as single source: ${b.review.bypass}`);
      continue;
    }
    // Inferred knowledge becomes a person's word only when a person said it: their words as a source, or their call.
    if (a.review.evidence === "inferred" && b.review.evidence !== "inferred" && b.status !== "contradicted") {
      const spokenNow = (b.review.sources ?? []).some((s) => isSpoken(s) && !(a.review.sources ?? []).includes(s));
      if (!spokenNow && !newStamp) {
        err(b, "Taking `review.evidence: inferred` off says a person stands behind it now. Add their words as a source (`interview:…` or `session:…`), or have them override it.");
      }
    }
    // A step that loses the mark reads as one a person described.
    const own = (n: KNode, mark: boolean) => (Array.isArray(n.fields.steps) ? n.fields.steps : []).filter((s) => (s?.evidence === "inferred") === mark).map((s) => s?.id);
    const nowStated = own(b, false).filter((s) => own(a, true).includes(s));
    if (nowStated.length && !newStamp && !(b.review.sources ?? []).some((s) => isSpoken(s) && !(a.review.sources ?? []).includes(s))) {
      err(b, `Taking \`evidence: inferred\` off ${nowStated.join(", ")} says a person described it. Add their words as a source (\`interview:…\` or \`session:…\`), or leave it as read from the code.`);
    }
    const statusChanged = a.status !== b.status;
    if (!substantive.length && !statusChanged && !arrived.length && isDeepStrictEqual(a.review, b.review)) continue;
    changes.push({ id, kind: "changed", statusFrom: a.status, statusTo: b.status, substantive, ...(arrived.length ? { arrived } : {}) });

    // Code is read, so an edit to it asks nobody for a review: `orbit survey --strict` holds it against the code.
    if (b.status === "confirmed" && !isRead(b.type)) {
      const independent = newReviewers.filter((p) => p !== b.review.author && (p !== actor || reviewOnly));
      if (a.status !== "confirmed") {
        if (actor && actor === b.review.author && !b.review.bypass) err(b, `${actor} cannot confirm their own knowledge.`);
        if (!independent.length && !b.review.bypass) err(b, "Confirming needs a new reviewer in `review.reviewed_by` who is neither the author nor the person making this change.");
      } else if (substantive.length && !independent.length && !b.review.bypass) {
        err(b, `Substantive edit to confirmed knowledge (${substantive.join(", ")}). Set status back to proposed, or have someone other than the author and the person making this change re-review it.`);
      }
      if (substantive.length && b.review.stamp && !newStamp && !independent.length) {
        err(b, `Edited after ${b.review.stamp.by}'s call (${substantive.join(", ")}). Make a new call with the reason, set it back to proposed, or have someone else review it.`);
      }
      if (newStamp) warn(b, `${a.status === "contradicted" ? "Known false overturned" : "Overridden"} by ${newStamp.by}: ${b.review.bypass ?? ""}`);
      else if (b.review.bypass && !a.review.bypass) warn(b, `Confirmed on one person's word: ${b.review.bypass}`);
    }
    if (a.status === "confirmed" && b.status === "contradicted") warn(b, `Confirmed knowledge is now recorded as false${newStamp ? ` by ${newStamp.by}` : ""}. Check what depends on it.`);
  }
  for (const [id, a] of before) {
    if (after.has(id)) continue;
    const kept = merges.retarget.get(id);
    if (kept) {
      changes.push({ id, kind: "merged", into: kept, statusFrom: a.status, substantive: [] });
      if (a.status === "confirmed") {
        const approvers = approvedBy?.filter((p) => !actor || !same(p, actor));
        if (approvers && !approvers.length) {
          problems.push({ level: "error", file: a.file, id, message: `Reviewed knowledge is merged into ${kept}. Someone other than the person making this change approves the pull request: that approval is the decision that they are the same.` });
        } else problems.push({ level: "warning", file: a.file, id, message: `Reviewed knowledge is merged into ${kept}. Approving this pull request is the decision that they are the same thing.` });
      }
      continue;
    }
    changes.push({ id, kind: "removed", statusFrom: a.status, substantive: [] });
    if (a.status === "confirmed") problems.push({ level: "warning", file: a.file, id, message: "Confirmed knowledge was deleted. If it is wrong, record it as contradicted with a note instead." });
  }
  const readingOf = (n: KNode | undefined) => (n?.reading ? { ...n.reading, file: "" } : undefined);
  const read = [...after.values()].filter((n) => n.reading && !isDeepStrictEqual(readingOf(before.get(n.id)), readingOf(n))).map((n) => n.id);
  const wasOpen = new Map(base.gaps.map((x) => [x.id, x.status]));
  const answered = head.gaps.filter((x) => x.status === "answered" && wasOpen.get(x.id) !== "answered").map((x) => x.id);
  return { changes, read, answered, problems };
}

export function diffAgainst(root: string, ref: string, actor?: string, approvedBy?: string[]): DiffResult {
  return diffRepos(loadFrom(gitSource(root, ref), root), load(root), actor, approvedBy);
}

export function diffText(r: DiffResult): string {
  if (!r.changes.length && !r.problems.length && !r.read.length && !r.answered.length) return "No knowledge changed.";
  const out: string[] = [];
  for (const c of r.changes) {
    const status = c.kind === "merged" ? ` into ${c.into}` : c.kind === "changed" && c.statusFrom !== c.statusTo ? ` ${c.statusFrom} → ${c.statusTo}` : c.statusTo ? ` (${c.statusTo})` : "";
    out.push(`${c.kind.padEnd(8)} ${c.id}${status}${c.substantive.length ? `  [${c.substantive.join(", ")}]` : ""}${c.arrived ? `  new links: ${c.arrived.join(", ")}` : ""}`);
  }
  for (const id of r.answered) out.push(`${"answered".padEnd(8)} ${id}`);
  if (r.read.length) out.push(`${"read".padEnd(8)} ${r.read.join(", ")}  (from the code; nothing to review)`);
  if (r.problems.length) {
    out.push("");
    for (const p of r.problems) out.push(`${p.level === "error" ? "error  " : "warning"} ${p.id ?? p.file}: ${p.message}`);
  }
  return out.join("\n");
}
