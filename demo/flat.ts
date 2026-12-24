// The baseline for the demo: the same knowledge as one plain markdown file, the way a careful person would
// write it up for an agent. Every fact is kept, known-false notes and open questions included. What is left
// out is everything Orbit adds on top: trust words, who vouched for what, sources, and tools to trace it.
// Pure: takes a loaded repo, returns text.

import type { Repo } from "../src/load.js";
import type { KNode } from "../src/model.js";
import { stepsOf, tableName } from "../src/steps.js";
import { decisions, wrongs } from "../src/decisions.js";
import { Graph } from "../src/graph.js";
import { isWhy } from "../src/model.js";

const FIELDS: [string, string][] = [
  ["summary", ""],
  ["goal", "Goal"],
  ["statement", ""],
  ["definition", ""],
  ["rationale", "Why"],
  ["applies_when", "Applies when"],
  ["measure", "Measured by"],
  ["caveats", "Caveat"],
  ["owner", "Owner"],
  ["repo", "Repo"],
  ["paths", "Lives in"],
  ["endpoints", "Serves"],
  ["hosts", "Reached at"],
  ["calls", "Calls"],
  ["notes", "Note"],
];

const SECTIONS: [string, string][] = [
  ["objective", "Objectives"],
  ["persona", "People"],
  ["use_case", "What they do"],
  ["rule", "Rules"],
  ["concept", "Concepts"],
  ["implementation", "Code"],
  ["integration", "Third parties"],
];

/** A call is written as text or as `{ call, at, host }`. */
const item = (x: unknown): string => {
  if (x == null || typeof x !== "object") return String(x);
  const r = x as Record<string, unknown>;
  return [r.call, r.at ? `at ${r.at}` : "", r.host ? `to ${r.host}` : ""].filter(Boolean).join(" ");
};
const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(item) : v == null || v === "" ? [] : [String(v)]);

function nodeText(n: KNode, title: (id: string) => string, verb: (type: string) => string): string[] {
  const out = [`### ${n.title}`, ""];
  for (const [f, label] of FIELDS) {
    for (const v of asList(n.fields[f])) out.push(label ? `${label}: ${v}` : v);
  }
  for (const s of stepsOf(n)) {
    const list = (word: string, xs: string[]) => (xs.length ? `${word}: ${xs.join(", ")}.` : "");
    const what = [s.person, s.system ? `The system: ${s.system}` : "", list("Code", s.code.map((c) => c.slice(5))), list("Calls", s.calls.map(title)), list("Reads", s.reads.map(tableName)), list("Changes", s.changes.map(tableName))].filter(Boolean).join(" ");
    out.push(`${s.sideTrip ? `Sometimes${s.when ? `, when ${s.when}` : ""}` : "Step"}${s.app ? ` in ${title(s.app)}` : ""}: ${s.title}.${what ? ` ${what}` : ""}`);
  }
  const links = n.links.map((l) =>
    l.status === "contradicted"
      ? `Does not actually ${verb(l.type)} ${title(l.to)}${l.note ? `: ${l.note}` : "."}`
      : `${third(verb(l.type))} ${title(l.to)}.`,
  );
  if (links.length) out.push(...links);
  out.push("");
  return out;
}

/** "depend on" → "Depends on" */
const third = (v: string) => {
  const [head, ...rest] = v.split(" ");
  return [head.charAt(0).toUpperCase() + head.slice(1) + "s", ...rest].join(" ");
};

export function flatMarkdown(repo: Repo): string {
  const byId = new Map(repo.nodes.map((n) => [n.id, n]));
  const title = (id: string) => byId.get(id)?.title ?? id;
  const verbs = new Map(repo.config.links.map((l) => [l.id, l.verb]));
  const verb = (type: string) => verbs.get(type) ?? type.replace(/_/g, " ");
  const out = [`# ${repo.config.name}: how the business works`, ""];
  const known = new Set(SECTIONS.map(([t]) => t));
  const extra = [...new Set(repo.nodes.map((n) => n.type))].filter((t) => !known.has(t)).sort();
  const labels = new Map(repo.config.types.map((t) => [t.id, t.plural]));
  for (const [type, heading] of [...SECTIONS, ...extra.map((t): [string, string] => [t, labels.get(t) ?? t])]) {
    const nodes = repo.nodes.filter((n) => n.type === type).sort((a, b) => a.title.localeCompare(b.title));
    if (!nodes.length) continue;
    out.push(`## ${heading}`, "");
    for (const n of nodes) out.push(...nodeText(n, title, verb));
  }
  // Both sides of everything there was to decide, and which of them somebody picked.
  const g = new Graph(repo), all = decisions(g), code = (cs: { ref: string }[]) => (cs.length ? ` (${cs.map((c) => c.ref.slice(5)).join(", ")})` : "");
  const picked = all.filter((d) => d.picked !== null), waiting = all.filter((d) => d.picked === null);
  if (picked.length) {
    out.push("## Decided", "");
    for (const d of picked) out.push(`- ${d.gap.question} ${d.sides[d.picked!].option.says}.${d.gap.answer?.why ? ` ${d.gap.answer.why}` : ""}${d.gap.notes ? ` ${d.gap.notes}` : ""}${wrongs(g).filter((w) => w.ref && w.asked === d.gap.question).map((w) => ` Wrong in ${w.ref!.slice(5)}: ${w.does}.`).join("")}`);
    out.push("");
  }
  if (waiting.length) out.push("## Not decided", "", ...waiting.map((d) => `- ${d.gap.question}${d.gap.notes ? ` ${d.gap.notes}` : ""} ${d.sides.map((s) => `${s.option.says}${code(s.code)}`).join(", or ")}.`), "");
  const read = repo.gaps.filter((x) => x.status === "answered" && x.answer?.says && !isWhy(x)), whys = repo.gaps.filter(isWhy);
  if (read.length) out.push("## Answered", "", ...read.map((x) => `- ${x.question} ${x.answer!.says}`), "");
  if (whys.length) out.push("## Why", "", ...whys.map((x) => `- ${x.question} ${x.answer?.says ?? (x.guess ? `A guess: ${x.guess}` : "Nobody has said.")}`), "");
  const open = repo.gaps.filter((x) => x.status === "open" && !x.options.length && !isWhy(x)).sort((a, b) => a.id.localeCompare(b.id));
  if (open.length) {
    out.push("## Open questions", "");
    for (const x of open) {
      const about = x.about.map(title).join(", ");
      out.push(x.kind === "report" ? `- Possibly out of date (${about}): ${x.found ?? ""} ${x.question}` : `- ${x.question}${about ? ` (${about})` : ""}`);
    }
    out.push("");
  }
  return out.join("\n").trimEnd() + "\n";
}
