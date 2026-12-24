import type { Graph } from "./graph.js";
import { appsOf } from "./apps.js";
import { appsBuilding, isLibrary } from "./shared.js";
import { docOrigin, sourceView, spokenOn } from "./sources.js";
import { nodeAt, refOf, sameCode, stepsOf } from "./steps.js";
import { isRead, isWhy, type Answer, type Gap, type KNode, type Option } from "./model.js";

// What people decide. The code says what happens; where it goes against what somebody said, or two places do the same
// thing differently, one question holds both sides, with who says it and what does it, and a person picks. Code on a
// side that wasn't picked has it wrong, so a new version doesn't copy it. Everything nobody asks about stays as it is.
// Pure: reads the graph, writes nothing.

/** A piece of code a side names, and the node that holds it. */
export interface Place {
  /** `code:<repo>/<path>#<symbol>`, as written. */
  ref: string;
  /** `<repo>/<path>` */
  path: string;
  node: KNode | null;
}

/** Somebody who said a side is how it should be. */
export interface Backer {
  by?: string;
  on?: string;
  /** A document, read for people: its name, its section and the day it was last edited. */
  doc?: { label: string; section?: string; date?: string; href?: string };
}

export type Standing = "open" | "picked" | "lost";

export interface Side {
  option: Option;
  /** It is what the rule already says. */
  current: boolean;
  backers: Backer[];
  code: Place[];
  /** What people call the code that does it: its app, or its own name when it is in none. */
  names: string[];
  standing: Standing;
}

export interface Decision {
  gap: Gap;
  /** The rule it is about, when somebody has said one. */
  rule: KNode | null;
  sides: Side[];
  /** The side somebody picked, counting from 0. */
  picked: number | null;
}

const unique = <T>(xs: T[]): T[] => [...new Set(xs)];
const docBacker = (ref: string): Backer => {
  const { label, section, date, href } = sourceView(ref);
  return { doc: { label, ...(section ? { section } : {}), ...(date ? { date } : {}), ...(href ? { href } : {}) } };
};

/** Who said something, from the review on its node: its author, whoever agreed, or the document it came from. */
export function backersOf(n: KNode): Backer[] {
  const doc = docOrigin(n);
  if (doc) return doc.refs.map(docBacker);
  if (n.review.evidence === "inferred" || !n.review.author) return [];
  const on = spokenOn(n);
  return [{ by: n.review.author, ...(on ? { on } : {}) }, ...(n.review.reviewed_by ?? []).filter((p) => p !== n.review.author).map((by) => ({ by }))];
}

const backerFrom = (s: string): Backer => {
  if (s.startsWith("doc:")) return docBacker(s);
  const m = s.match(/^(.*?)(?:@(\d{4}-\d{2}-\d{2}))?$/)!;
  return { by: m[1], ...(m[2] ? { on: m[2] } : {}) };
};

const placeOf = (g: Graph, ref: string): Place => {
  const r = refOf(ref);
  return { ref, path: r ? `${r.repo}/${r.path}` : ref, node: nodeAt(g, ref) };
};

/** What people call some code. A library is somebody else's code running inside theirs, so it is only named when nothing else is. */
export function namesOf(g: Graph, places: Place[]): string[] {
  const nodes = unique(places.map((p) => p.node).filter((n): n is KNode => !!n));
  const own = nodes.filter((n) => !isLibrary(n));
  return unique((own.length ? own : nodes).flatMap((n) => {
    const apps = isLibrary(n) ? appsBuilding(g, n.id) : appsOf(g, n.id);
    return apps.length ? apps.map((a) => a.title) : [n.title];
  }));
}

function decisionOf(g: Graph, gap: Gap): Decision {
  const rule = gap.about.map((id) => g.byId.get(id)).find((n) => n?.type === "rule") ?? null;
  const picked = gap.status === "answered" && gap.answer?.option ? gap.answer.option - 1 : null;
  const sides = gap.options.map((option, i): Side => {
    const code = option.code.map((c) => placeOf(g, c));
    // Leans on the rule: it is what the rule says now, so whoever said the rule said this.
    const current = !!rule && option.rule === undefined;
    return {
      option,
      current,
      backers: option.said_by.length ? option.said_by.map(backerFrom) : current ? backersOf(rule!) : [],
      code,
      names: namesOf(g, code),
      standing: picked === null ? "open" : i === picked ? "picked" : "lost",
    };
  });
  return { gap, rule, sides, picked };
}

const cache = new WeakMap<Graph, Decision[]>();
/** Every question with sides to it, open and answered. */
export function decisions(g: Graph): Decision[] {
  let had = cache.get(g);
  if (!had) cache.set(g, (had = g.repo.gaps.filter((x) => x.options.length).map((x) => decisionOf(g, x))));
  return had;
}
export const isOpen = (d: Decision): boolean => d.picked === null && d.gap.status === "open";

/**
 * The code that makes it a question: what goes against somebody's word, or every side when nobody has said. The code
 * that already does what was said raises nothing.
 */
export function questioned(d: Decision): Place[] {
  const backed = d.sides.some((s) => s.backers.length);
  return d.sides.filter((s) => !backed || !s.backers.length).flatMap((s) => s.code);
}

/** Where a decision comes up: a use case, the app it is done in, and the step that runs the code it is about. */
export interface ComesUp {
  useCase: string;
  app: string | null;
  step: string | null;
}

/**
 * Where people meet a decision: the steps that run the code in question, and any use case it names. An app among the
 * things it is about keeps it to that app.
 */
export function comesUp(g: Graph, d: Decision): ComesUp[] {
  const apps = d.gap.about.filter((id) => g.byId.get(id)?.type === "app"), refs = questioned(d).map((p) => p.ref);
  const out: ComesUp[] = [];
  for (const u of g.ofType("use_case")) {
    if (u.status === "contradicted") continue;
    const inApps = appsOf(g, u.id).map((a) => a.id);
    const steps = stepsOf(u).filter((s) => {
      const app = s.app ?? (inApps.length === 1 ? inApps[0] : undefined);
      return (!apps.length || !app || apps.includes(app)) && s.code.some((c) => refs.some((r) => sameCode(c, r)));
    });
    for (const s of steps) out.push({ useCase: u.id, app: s.app ?? null, step: s.id });
    if (!steps.length && d.gap.about.includes(u.id)) for (const app of apps.length ? apps.filter((a) => inApps.includes(a)) : [null]) out.push({ useCase: u.id, app, step: null });
  }
  return out;
}

/** Code that does something other than what somebody decided or said. A new version shouldn't copy it. */
export interface Wrong {
  code: KNode;
  /** `code:…`, when it is known which file. */
  ref?: string;
  /** What it does instead, in words. */
  does: string;
  /** What it should do: the rule, or the side somebody picked, and what they were asked. */
  rule: KNode | null;
  should: string;
  asked?: string;
  /** Who decided, and when. */
  by?: string;
  on?: string;
}

/** Every piece of code on the wrong side of a decision, and what was recorded as known false before there were any. */
export function wrongs(g: Graph): Wrong[] {
  const out: Wrong[] = [];
  for (const d of decisions(g)) {
    if (d.picked === null) continue;
    const won = d.sides[d.picked];
    for (const s of d.sides.filter((x) => x.standing === "lost"))
      for (const p of s.code)
        if (p.node && !won.code.some((w) => sameCode(w.ref, p.ref)))
          out.push({ code: p.node, ref: p.ref, does: s.option.says, rule: d.rule, should: won.option.says, asked: d.gap.question, ...(d.gap.answer?.by ? { by: d.gap.answer.by } : {}), ...(d.gap.answer?.on ? { on: d.gap.answer.on } : {}) });
  }
  for (const e of g.edges)
    if (e.status === "contradicted" && e.type === "enforces") {
      const code = g.byId.get(e.from)!, rule = g.byId.get(e.to)!;
      out.push({ code, does: e.note ?? "", rule, should: rule.title, ...(e.stamp ? { by: e.stamp.by, on: e.stamp.on } : {}) });
    }
  return out;
}

/** What some code does about a rule, and whether that is what the rule says. */
export interface Doing {
  code: KNode;
  path: string | null;
  /** What it does, in words. */
  words: string;
  /** `differs`: nobody has decided yet. */
  state: "same" | "differs" | "wrong";
  /** The decision it is one side of, and which side. */
  on?: { decision: string; side: number };
}

/** What the code does about a rule: the code that enforces it, and both sides of anything to decide about it. */
export function doingAbout(g: Graph, rule: KNode): Doing[] {
  const out = new Map<string, Doing>();
  for (const e of g.edgesOf(rule.id)) {
    if (e.type !== "enforces" || e.to !== rule.id) continue;
    const code = g.byId.get(e.from)!, repo = code.fields.repo;
    out.set(code.id, { code, path: e.at?.[0] && typeof repo === "string" ? `${repo}/${e.at[0].split("#")[0]}` : null, words: e.note ?? "", state: g.live(e) ? "same" : "wrong" });
  }
  for (const d of decisions(g).filter((x) => x.rule?.id === rule.id)) {
    const backed = d.sides.some((s) => s.backers.length);
    for (const [side, s] of d.sides.entries())
      for (const p of s.code) {
        if (!p.node) continue;
        const state = s.standing === "open" ? (backed && s.backers.length ? "same" : "differs") : s.standing === "picked" ? "same" : "wrong";
        // The code that builds the library in speaks for it, so the library can't be left saying it follows the rule.
        if (isLibraryBeside(p, s.code)) {
          if (state !== "same") out.delete(p.node.id);
          continue;
        }
        const had = out.get(p.node.id);
        out.set(p.node.id, { code: p.node, path: p.path, words: state === "same" && had?.words ? had.words : `${s.option.says}.${s.option.more ? ` ${s.option.more}` : ""}`.replace(/\.\.$/, "."), state, on: { decision: d.gap.id, side } });
      }
  }
  return [...out.values()].sort((a, b) => a.code.title.localeCompare(b.code.title));
}

/** A library named beside the code that uses it: the code is what people know, so the library needs no line of its own. */
const isLibraryBeside = (p: Place, all: Place[]): boolean => isLibrary(p.node!) && all.some((x) => x.node && !isLibrary(x.node));

// ---------------------------------------------------------------- why

/** Why the business wants a use case, where that isn't an objective on the map. */
export interface Reason {
  gap: Gap;
  /** The guess, or what somebody said when they were asked. */
  says: string;
  /** What it was guessed from. */
  from?: string;
  answer?: Answer;
}

/** The guess at why a use case is wanted, or what a person said. */
export const reasonsFor = (g: Graph, id: string): Reason[] =>
  g.repo.gaps
    .filter((x) => isWhy(x) && (x.answer?.says || x.guess) && x.about.includes(id))
    .map((gap) => ({ gap, says: gap.answer?.says ?? gap.guess!, ...(gap.notes ? { from: gap.notes } : {}), ...(gap.status === "answered" && gap.answer ? { answer: gap.answer } : {}) }));

/** Who stands behind some node, in a few words: "Priya said so on 2026-10-16, and Jon agreed". Empty for what was read. */
export function saidBy(n: KNode): string {
  if (isRead(n.type)) return "";
  const [first, ...others] = backersOf(n);
  if (!first) return "";
  const name = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (first.doc) return `${first.doc.label}${first.doc.section ? `, ${first.doc.section}` : ""}${first.doc.date ? `, last edited ${first.doc.date}` : ", undated"}`;
  const agreed = others.map((x) => name(x.by!));
  return `${name(first.by!)} said so${first.on ? ` on ${first.on}` : ""}${agreed.length ? `, and ${agreed.join(" and ")} agreed` : ""}`;
}
