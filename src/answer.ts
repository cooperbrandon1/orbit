import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { isMap, isSeq, parse, parseDocument, stringify, type Document, type YAMLSeq } from "yaml";
import { backersOf } from "./decisions.js";
import { field } from "./graph.js";
import { load, type Repo } from "./load.js";
import type { Gap, KNode } from "./model.js";
import { docOrigin } from "./sources.js";
import { today } from "./today.js";

// Writing down what a person answered. A question can have sides to pick from, a guess to agree with, or neither; the
// answer goes on the question with their name and the day. When it settles what a rule says, the rule gets those words
// and the person becomes its author. Nothing here is a review: it records what somebody said, the way an interview
// does, so a skill may run it on an answer the person has just given and never on its own judgment. The core is pure:
// files in, files out. `answerFiles` is the shell that reads and writes.

export class AnswerError extends Error {}

/** One person's answer to one question. Exactly one of `option`, `yes` and `says`. */
export interface Given {
  by: string;
  on: string;
  /** Which side, counting from 1. */
  option?: number;
  /** Yes to the guess, as it is written. */
  yes?: boolean;
  /** In their own words. */
  says?: string;
  why?: string;
}

export interface Written {
  /** Files to write, whole, by path from the knowledge root. */
  files: Map<string, string>;
  /** What was answered, one line each. */
  lines: string[];
  /** Commit message, with a trailer naming who answered. */
  message: string;
  /** People whose words changed, so they can be told. Never the person who answered. */
  notify: string[];
}

const FORMAT = { lineWidth: 0, flowCollectionPadding: false } as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const tail = (id: string) => id.slice(id.indexOf(":") + 1);
const plain = (s: string) => s.toLowerCase().replace(/[“”"'‘’.]/g, "").replace(/\s+/g, " ").trim();
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
/** A rule's title: its words without the full stop, cut at a clause when they run long. */
const titleOf = (says: string) => {
  const line = says.split(/(?<=[.!?])\s/)[0].replace(/[.]$/, "");
  return line.length <= 80 ? line : line.slice(0, 80).replace(/[,;:]?\s+\S*$/, "");
};

/** Files as they are now: what this change has written already, else the disk. */
type Read = (path: string) => string;

const questionOf = (repo: Repo, id: string): Gap => {
  const g = repo.gaps.find((x) => x.id === id) ?? repo.gaps.find((x) => tail(x.id) === tail(id));
  if (!g) throw new AnswerError(`There is no question "${id}". \`orbit gaps\` lists them.`);
  return g;
};

function setRule(doc: Document, says: string, given: Given, source: string) {
  doc.set("title", titleOf(says));
  doc.set("statement", sentence(says));
  doc.set("status", "proposed");
  if (given.why) doc.set("rationale", sentence(given.why));
  doc.setIn(["review", "author"], given.by);
  for (const k of ["reviewed_by", "bypass", "stamp", "evidence"]) doc.deleteIn(["review", k]);
  doc.setIn(["review", "sources"], doc.createNode([source]));
}

/** What one answer changes. Pure. */
export function applyAnswer(repo: Repo, read: Read, id: string, given: Given): Written {
  const gap = questionOf(repo, id);
  const by = given.by.trim(), says = given.says?.trim(), why = given.why?.trim();
  if (!by) throw new AnswerError("Say who answered: --by <name>.");
  if (!DAY.test(given.on)) throw new AnswerError(`The day must look like 2026-12-24; got "${given.on}".`);
  if ([given.option != null, !!given.yes, !!says].filter(Boolean).length !== 1) {
    throw new AnswerError(gap.options.length ? "Give --option <n> to pick a side, or --says with what should happen instead." : gap.guess ? "Give --yes to agree with the guess, or --says with the reason in their own words." : "Give --says with the answer.");
  }
  if (given.option != null && !gap.options[given.option - 1]) throw new AnswerError(gap.options.length ? `${gap.id} has ${gap.options.length} options; there is no option ${given.option}.` : `${gap.id} has no options to pick from. Give --says with the answer.`);
  if (given.yes && !gap.guess) throw new AnswerError(`${gap.id} has no guess to agree with.`);

  const files = new Map<string, string>(), notify: string[] = [];
  const doc = parseDocument(read(gap.file));
  let option = given.option, words = says;
  if (gap.options.length) {
    if (says) {
      // Neither side was right, so what they said is a side of its own and all the code listed does something else.
      const rule = gap.about.some((x) => x.startsWith("rule:")) || gap.options.some((o) => o.rule);
      (doc.get("options", true) as YAMLSeq).add(doc.createNode({ says: says.replace(/\.$/, ""), said_by: [`${by}@${given.on}`], ...(rule ? { rule: sentence(says) } : {}) }));
      option = gap.options.length + 1;
    }
    words = says ?? gap.options[option! - 1].says;
  } else if (given.yes) words = gap.guess!;
  const answer = doc.createNode({ ...(gap.options.length ? { option } : { says: words, ...(given.yes ? { agreed: true } : {}) }), ...(why ? { why } : {}), by, on: given.on });
  doc.set("status", "answered");
  doc.set("answer", answer);
  if (gap.answer?.by && gap.answer.by !== by) notify.push(gap.answer.by);

  // A side with words of its own for the rule changes what the rule says, or makes one where there was none.
  const lines = [`${gap.question} ${words}`];
  const ruleSays = says && gap.options.length ? (gap.options.some((o) => o.rule) || gap.about.some((x) => x.startsWith("rule:")) ? sentence(says) : undefined) : gap.options[(option ?? 0) - 1]?.rule;
  const source = `answer:${tail(gap.id)}@${given.on}`;
  if (ruleSays) {
    const had = gap.about.map((x) => repo.nodes.find((n) => n.id === x)).find((n): n is KNode => n?.type === "rule");
    if (had) {
      const rule = parseDocument(read(had.file));
      setRule(rule, ruleSays, { ...given, by, why }, source);
      files.set(had.file, rule.toString(FORMAT));
      lines.push(`Changed ${had.id}: ${ruleSays}`);
      const kept = ["rationale", "applies_when", "caveats"].filter((k) => had.fields[k] != null && !(k === "rationale" && why));
      if (kept.length) lines.push(`Check that the rest of it still fits: ${kept.join(", ")}.`);
      notify.push(...[had.review.author, ...(had.review.reviewed_by ?? []), had.review.stamp?.by].filter((p): p is string => !!p));
    } else {
      const slug = tail(gap.id), file = `nodes/rule/${slug}.yaml`;
      if (repo.nodes.some((n) => n.id === `rule:${slug}`)) throw new AnswerError(`rule:${slug} is already on the map. Put it in \`about\` on ${gap.id}, so the answer changes that rule instead of making another.`);
      const uses = gap.about.filter((x) => x.startsWith("use_case:"));
      const node = {
        id: `rule:${slug}`, type: "rule", title: titleOf(ruleSays), status: "proposed", statement: sentence(ruleSays), ...(why ? { rationale: sentence(why) } : {}),
        review: { author: by, sources: [source] },
        ...(uses.length ? { links: uses.map((to) => ({ to, type: "constrains", status: "proposed" })) } : {}),
      };
      files.set(file, stringify(node, FORMAT));
      doc.setIn(["about"], doc.createNode([`rule:${slug}`, ...gap.about]));
      lines.push(`Added rule:${slug}: ${ruleSays}`);
    }
  }
  // The side that leaned on what the rule said keeps those words, and who said them, now that the rule says something else.
  const options = doc.get("options", true);
  if (isSeq(options) && ruleSays) for (const o of options.items) if (isMap(o) && o.get("rule") == null) keepOldWords(doc, o, repo, gap);
  files.set(gap.file, doc.toString(FORMAT));
  return {
    files,
    lines,
    message: `Answer ${tail(gap.id)}\n\n${gap.question} ${words}${why ? `\n${why}` : ""}\n\n${given.yes ? "Agreed-by" : "Answered-by"}: ${by}\n`,
    notify: [...new Set(notify)].filter((p) => p !== by),
  };
}

function keepOldWords(doc: Document, option: { get: (k: string) => unknown; set: (k: string, v: unknown) => void }, repo: Repo, gap: Gap) {
  const rule = gap.about.map((x) => repo.nodes.find((n) => n.id === x)).find((n) => n?.type === "rule");
  if (!rule) return;
  option.set("rule", field(rule, "statement") ?? rule.title);
  if (option.get("said_by") != null) return;
  const said = backersOf(rule).map((b) => (b.doc ? undefined : `${b.by}${b.on ? `@${b.on}` : ""}`)).filter((x): x is string => !!x);
  const docs = docOrigin(rule)?.refs ?? [];
  if (said.length || docs.length) option.set("said_by", doc.createNode(docs.length ? docs : said));
}

// ---------------------------------------------------------------- answers copied from the page

/** Something said about the map that no question asked: a rule that isn't right, a step that isn't what happens, or why something is wanted. */
interface Remark {
  about: string;
  /** What it should say. */
  says?: string;
  /** What happens instead. */
  happens?: string;
  /** Why the business wants it. */
  why?: string;
  app?: string;
}

const nameFor = (repo: Repo, who: string): string => {
  const handles = [...repo.nodes.flatMap((n) => [n.review.author, ...(n.review.reviewed_by ?? []), typeof n.fields.owner === "string" ? n.fields.owner : undefined]), ...repo.gaps.flatMap((x) => [x.route_to, x.raised_by, x.answer?.by])];
  return handles.find((h) => h?.toLowerCase() === who.trim().toLowerCase()) ?? who.trim();
};

/** What somebody said is wrong on the map. Their own rule gets their new words; anything else is a report to whoever stands behind it. */
function applyRemark(repo: Repo, read: Read, r: Remark, by: string, on: string, taken: Set<string>): Written {
  const node = repo.nodes.find((n) => n.id === r.about);
  const words = (r.why ?? r.says ?? r.happens ?? "").trim();
  if (!node) throw new AnswerError(`"${r.about}" isn't on the map.`);
  if (!words) throw new AnswerError(`Nothing is said about ${r.about}. Give \`says\`, \`happens\` or \`why\`.`);
  const free = (base: string) => {
    let slug = base;
    for (let i = 2; taken.has(`gap:${slug}`); i++) slug = `${base}-${i}`;
    taken.add(`gap:${slug}`);
    return slug;
  };
  if (r.why) {
    const slug = free(`why-${tail(node.id)}`), low = node.title.charAt(0).toLowerCase() + node.title.slice(1);
    const gap = { id: `gap:${slug}`, kind: "why", question: `Why do people ${low}?`, category: "business", status: "answered", about: [node.id], answer: { says: sentence(words), by, on } };
    return { files: new Map([[`gaps/${slug}.yaml`, stringify(gap, FORMAT)]]), lines: [`${node.title}, why: ${sentence(words)}`], message: `Say why: ${node.id}\n\n${sentence(words)}\n\nAnswered-by: ${by}\n`, notify: [] };
  }
  if (r.says && node.type === "rule" && [node.review.author, node.fields.owner].includes(by)) {
    const doc = parseDocument(read(node.file));
    setRule(doc, words, { by, on }, `session:${on}-from-the-page`);
    return { files: new Map([[node.file, doc.toString(FORMAT)]]), lines: [`Changed ${node.id}: ${sentence(words)}`], message: `Change ${node.id}\n\n${sentence(words)}\n\nAnswered-by: ${by}\n`, notify: (node.review.reviewed_by ?? []).filter((p) => p !== by) };
  }
  const slug = free(`${tail(node.id)}-${r.happens ? "not-what-happens" : "not-right"}`);
  const to = r.happens ? undefined : [node.fields.owner, node.review.author].find((p): p is string => typeof p === "string" && p !== by);
  const gap = {
    id: `gap:${slug}`, kind: "report", category: "business", status: "open",
    question: r.happens ? "What does the code do here, and which is right?" : "Is this right instead?",
    found: `${sentence(words)}`, about: [node.id, ...(r.app ? [r.app] : [])], raised_by: by, ...(to ? { route_to: to } : {}), sources: [`session:${on}-from-the-page`],
  };
  return { files: new Map([[`gaps/${slug}.yaml`, stringify(gap, FORMAT)]]), lines: [`${node.title}: ${sentence(words)}${to ? ` Ask ${to}.` : ""}`], message: `Report on ${node.id}\n\n${sentence(words)}\n\nReported-by: ${by}\n`, notify: to ? [to] : [] };
}

const isRaw = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v : v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === "number" || typeof v === "boolean" ? String(v) : "");

/** Everything in a block of answers copied from the page. An answer matches a side by its words, so it survives the sides being put in another order. */
export function applyAnswers(repo: Repo, read: Read, block: string, now: string): Written {
  let doc: unknown;
  try {
    // A chat or an email may wrap it in a code fence.
    doc = parse(block.replace(/^\s*```\w*\s*\n/, "").replace(/\n```\s*$/, ""));
  } catch {
    throw new AnswerError("That can't be read as answers. Copy the whole block from the page again.");
  }
  if (!isRaw(doc) || !Array.isArray(doc.answers)) throw new AnswerError("There are no `answers` in it. Copy the whole block from the page again.");
  const by = nameFor(repo, text(doc.by)), on = text(doc.on) || now;
  if (!by) throw new AnswerError("It doesn't say who answered. Put their name on the `by:` line.");
  const files = new Map<string, string>(), lines: string[] = [], notify: string[] = [];
  const readNow: Read = (p) => files.get(p) ?? read(p);
  const taken = new Set(repo.gaps.map((x) => x.id));
  for (const a of doc.answers) {
    if (!isRaw(a)) throw new AnswerError("Each answer has an `id` and an `answer`.");
    let w: Written;
    if (a.id == null) w = applyRemark(repo, readNow, { about: text(a.about), ...(a.says == null ? {} : { says: text(a.says) }), ...(a.happens == null ? {} : { happens: text(a.happens) }), ...(a.why == null ? {} : { why: text(a.why) }), ...(a.app == null ? {} : { app: text(a.app) }) }, by, on, taken);
    else {
      const gap = questionOf(repo, text(a.id)), said = text(a.answer).trim(), why = text(a.why).trim();
      if (!said) throw new AnswerError(`${gap.id} has no \`answer\`.`);
      const i = gap.options.findIndex((o) => plain(o.says) === plain(said));
      const yes = !!gap.guess && (plain(said) === plain(gap.guess) || plain(said) === "yes");
      w = applyAnswer(repo, readNow, gap.id, { by, on, ...(i >= 0 ? { option: i + 1 } : yes ? { yes: true } : { says: said }), ...(why ? { why } : {}) });
    }
    for (const [p, t] of w.files) files.set(p, t);
    lines.push(...w.lines);
    notify.push(...w.notify);
  }
  if (!files.size) throw new AnswerError("There are no answers in it.");
  const n = doc.answers.length;
  return { files, lines, message: `${n} answer${n === 1 ? "" : "s"} from ${by}\n\n${lines.join("\n")}\n\nAnswered-by: ${by}\n`, notify: [...new Set(notify)] };
}

// ---------------------------------------------------------------- shell

/** Work out what some answers change and write it. */
export function answerFiles(root: string, what: { id: string; given: Omit<Given, "on"> & { on?: string } } | { block: string }): Written {
  const repo = load(root), read: Read = (p) => readFileSync(join(root, p), "utf8");
  const w = "block" in what ? applyAnswers(repo, read, what.block, today()) : applyAnswer(repo, read, what.id, { ...what.given, on: what.given.on ?? today() });
  for (const [path, body] of w.files) {
    const at = join(root, path);
    if (!existsSync(dirname(at))) mkdirSync(dirname(at), { recursive: true });
    writeFileSync(at, body);
  }
  return w;
}

export function answerText(w: Written): string {
  const out = [...w.lines, "", ...[...w.files.keys()].map((f) => `wrote  ${f}`), "", "Commit with:", ...w.message.trimEnd().split("\n").map((l) => (l ? `  ${l}` : ""))];
  if (w.notify.length) out.push("", `Tell: ${w.notify.join(", ")}`);
  return out.join("\n");
}
