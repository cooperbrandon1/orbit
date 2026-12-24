// The baseline for the demo: the same knowledge as one plain markdown file, the way a careful person would
// write it up for an agent. Every fact is kept, known-false notes and open questions included. What is left
// out is everything Orbit adds on top: trust words, who vouched for what, sources, and tools to trace it.
// Pure: takes a loaded repo, returns text.

import type { Repo } from "../src/load.js";
import type { KNode } from "../src/model.js";
import { stepsOf } from "../src/steps.js";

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
    const what = [s.person, s.system ? `The system: ${s.system}` : "", s.code.length ? `Code: ${s.code.map((c) => c.slice(5)).join(", ")}.` : ""].filter(Boolean).join(" ");
    out.push(`${s.sideTrip ? "Side trip" : "Step"}${s.app ? ` in ${title(s.app)}` : ""}: ${s.title}.${what ? ` ${what}` : ""}`);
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
  const open = repo.gaps.filter((x) => x.status === "open").sort((a, b) => a.id.localeCompare(b.id));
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
