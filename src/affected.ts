import { execFileSync } from "node:child_process";
import { Graph, field, fieldList } from "./graph.js";
import { matchesAny } from "./glob.js";
import type { KNode } from "./model.js";
import { falseSentence, sidesText, trustWord, wrongSentence } from "./commands.js";
import { callsBetween } from "./calls.js";
import { refOf, stepsTouched, touchedLine, type StepTouched } from "./steps.js";
import { decisions, isOpen, wrongs, type Decision, type Wrong } from "./decisions.js";
import { dataReach, dataReachLine, type DataReach } from "./data.js";
import { laterThan, type Hop } from "./sequence.js";
import { appsOf } from "./apps.js";
import { rulesOn } from "./scope.js";

export interface Affected {
  files: string[];
  /** Changed code on the map, with the changed files that matched it. */
  code: { node: KNode; files: string[] }[];
  /** Files no code node claims. */
  unmapped: string[];
  /** Use cases the changed code realizes directly. */
  delivered: KNode[];
  /**
   * Code that depends on the changed code, directly or through other code: the blast radius. Each with what it
   * depends on, and the requests it makes there when they are recorded.
   */
  dependents: { node: KNode; on: KNode; calls: string[] }[];
  /** Steps of a use case whose own files changed. */
  steps: StepTouched[];
  /** Use cases that start from what the changed ones leave, in any app. */
  later: Hop[];
  /** Other code that reads or writes the data the changed code writes. */
  data: DataReach[];
  /** Use cases reached only through other code that depends on the changed code. */
  reached: KNode[];
  personas: KNode[];
  objectives: KNode[];
  /** Rules the changed code follows or takes a side on, and the ones on what it delivers that no code is known to follow. */
  governedBy: KNode[];
  contradictions: { from: string; to: string; type: string; note?: string }[];
  /** Things nobody has decided that the changed files are one side of. */
  toDecide: Decision[];
  /** What the changed files do, that somebody decided is wrong. */
  wrong: Wrong[];
}

/** Files changed between a base ref and HEAD in a code repository, or in one folder of a bigger one. */
export function changedFiles(codeDir: string, base: string): string[] {
  const out = execFileSync("git", ["-C", codeDir, "diff", "--relative", "--name-only", `${base}...HEAD`], { encoding: "utf8" });
  return out.split("\n").map((s) => s.trim()).filter(Boolean);
}

export function affected(g: Graph, files: string[], repoName?: string): Affected {
  const code: Affected["code"] = [];
  const claimed = new Set<string>();
  for (const n of g.ofType("implementation")) {
    const repo = field(n, "repo");
    if (repoName && repo && repo !== repoName) continue;
    const globs = fieldList(n, "paths");
    if (!globs.length) continue;
    const hit = files.filter((f) => matchesAny(f, globs));
    if (hit.length) {
      code.push({ node: n, files: hit });
      hit.forEach((f) => claimed.add(f));
    }
  }
  const ids = new Set(code.map((c) => c.node.id));
  const up = new Set<string>();
  for (const id of ids) for (const x of g.reach(id, "up")) up.add(x);
  const nodes = (pred: (n: KNode) => boolean) => [...up].map((id) => g.byId.get(id)!).filter(pred).sort((a, b) => a.title.localeCompare(b.title));

  const dependents: Affected["dependents"] = [];
  const seen = new Set(ids);
  let frontier = [...ids];
  while (frontier.length) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const e of g.edgesOf(id)) {
        if (e.type !== "depends_on" || e.to !== id || !g.live(e) || seen.has(e.from)) continue;
        seen.add(e.from);
        next.push(e.from);
        const node = g.byId.get(e.from)!, on = g.byId.get(id)!;
        dependents.push({ node, on, calls: callsBetween(node, on).map((c) => c.call.route.text) });
      }
    }
    frontier = next;
  }

  const deliveredIds = new Set(
    g.edges.filter((e) => e.type === "realizes" && ids.has(e.from) && g.live(e)).map((e) => e.to),
  );
  const delivered = [...deliveredIds].map((id) => g.byId.get(id)!).sort((a, b) => a.title.localeCompare(b.title));
  const steps = stepsTouched(g, files, repoName);
  const changed = new Set([...deliveredIds, ...steps.map((s) => s.useCase.id)]);
  const later = [...new Map([...changed].flatMap((id) => laterThan(g, id)).filter((h) => !changed.has(h.node.id)).map((h) => [h.node.id, h])).values()];
  const reached = nodes((n) => n.type === "use_case" && !deliveredIds.has(n.id));
  const isChanged = (ref: string) => {
    const r = refOf(ref);
    return !!r && (!repoName || r.repo === repoName) && files.includes(r.path);
  };
  return {
    files,
    code,
    unmapped: files.filter((f) => !claimed.has(f)),
    delivered,
    dependents,
    steps,
    later,
    data: dataReach(g, ids),
    reached,
    personas: nodes((n) => n.type === "persona"),
    objectives: nodes((n) => n.type === "objective"),
    governedBy: [...rulesOn(g, ids, deliveredIds).here].map((id) => g.byId.get(id)!).sort((a, b) => a.title.localeCompare(b.title)),
    contradictions: g.edges.filter((e) => e.status === "contradicted" && (ids.has(e.from) || ids.has(e.to))),
    toDecide: decisions(g).filter((d) => isOpen(d) && d.sides.some((s) => s.code.some((c) => isChanged(c.ref)))),
    wrong: wrongs(g).filter((w) => !!w.ref && isChanged(w.ref)),
  };
}

/** "Order tracking page (shop-web) on Preorder API: GET /preorders/{id}/status." */
function dependentLine(d: Affected["dependents"][number]): string {
  const repo = field(d.node, "repo"), onRepo = field(d.on, "repo");
  const where = repo && repo !== onRepo ? ` (${repo})` : "";
  const calls = d.calls.length ? `: ${d.calls.join(", ")}` : "";
  return `${d.node.title}${where} on ${d.on.title}${calls}.`;
}

/** "When does a change start? After the next cutoff (Rosa said so on …), or straight away (the Trade desk does this)? Ask rosa." */
export const decideLine = (d: Decision): string =>
  `${d.gap.question} ${sidesText(d)}${d.gap.route_to ? ` Ask ${d.gap.route_to}.` : ""}`;

/** "Confirm a delivery (Unreviewed), in Driver app, after Follow a delivery route" */
function laterLine(g: Graph, h: Hop, trust: (n: KNode) => string): string {
  const where = appsOf(g, h.node.id).map((x) => x.title).join(", ");
  return `${trust(h.node)}${where ? `, in ${where}` : ""}, after ${h.beside.title}`;
}

export function affectedText(g: Graph, a: Affected): string {
  if (!a.code.length && !a.steps.length) return `None of the ${a.files.length} changed files is on the map.`;
  const out: string[] = [];
  const t = (n: KNode) => (g.trust(n.id) === "read" ? n.title : `${n.title} (${trustWord(g, n.id)})`);
  if (a.toDecide.length) out.push("NOBODY HAS DECIDED, ask before merging:", ...a.toDecide.map((d) => `  ${decideLine(d)}`), "");
  if (a.contradictions.length || a.wrong.length) {
    out.push("KNOWN FALSE, check before merging:");
    for (const w of a.wrong) out.push(`  ${wrongSentence(g, w).replace(/`/g, "")}`);
    for (const e of a.contradictions) out.push(`  ${falseSentence(g, e)}. ${e.note ?? ""}`);
    out.push("");
  }
  if (a.code.length) out.push("Changed code:");
  for (const c of a.code) out.push(`  ${t(c.node)}: ${c.files.join(", ")}`);
  if (a.delivered.length) out.push("", "Delivers:", ...a.delivered.map((n) => `  ${t(n)}`));
  if (a.steps.length) out.push("", "Steps it changes:", ...a.steps.map((s) => `  ${touchedLine(s)}`));
  if (a.later.length) out.push("", "Comes after it, and starts from what it leaves:", ...a.later.map((h) => `  ${laterLine(g, h, t)}`));
  if (a.dependents.length) out.push("", "Code that depends on it:", ...a.dependents.map((d) => `  ${dependentLine(d)}`));
  if (a.data.length) out.push("", "Shares the data it writes with:", ...a.data.flatMap((d) => d.others.map((t) => `  ${dataReachLine(d, t)}`)));
  if (a.reached.length) out.push("", "Also reaches, through code that depends on it:", ...a.reached.map((n) => `  ${t(n)}`));
  if (a.personas.length) out.push("", `People: ${a.personas.map((n) => n.title).join(", ")}`);
  if (a.objectives.length) out.push(`Objectives: ${a.objectives.map((n) => n.title).join(", ")}`);
  if (a.governedBy.length) {
    out.push("", "Rules to re-check:");
    for (const r of a.governedBy) out.push(`  ${t(r)}: ${field(r, "statement") ?? ""}`);
  }
  if (a.unmapped.length) out.push("", `${a.unmapped.length} changed file(s) are not on the map.`);
  return out.join("\n");
}

/** A pull request comment. Directly delivered use cases come first; rules that govern them come next. */
export function affectedMarkdown(g: Graph, a: Affected): string {
  const out = ["### Orbit: what this change touches", ""];
  if (!a.code.length && !a.steps.length) {
    out.push(`None of the ${a.files.length} changed files is on the knowledge map. If this code serves someone, add it with the knowledge-interview skill.`);
    return out.join("\n") + "\n";
  }
  const t = (n: KNode) => `${n.title} · _${trustWord(g, n.id)}_`;
  if (a.toDecide.length) out.push("> [!WARNING]", "> **Nobody has decided what this code should do.** Ask before merging:", ...a.toDecide.map((d) => `> - ${decideLine(d)}`), "");
  if (a.contradictions.length || a.wrong.length) {
    out.push("> [!WARNING]", "> **Known false claims touch this code.** Check these before merging:");
    for (const w of a.wrong) out.push(`> - ${wrongSentence(g, w)}`);
    for (const e of a.contradictions) out.push(`> - ${falseSentence(g, e)}. ${e.note ?? ""}`);
    out.push("");
  }
  if (a.code.length) out.push(`**Changed code:** ${a.code.map((c) => c.node.title).join(", ")}`, "");
  if (a.personas.length) out.push(`A change here reaches ${a.delivered.length + a.reached.length} use case(s) for **${a.personas.map((p) => p.title).join(", ")}**.`, "");
  if (a.delivered.length) out.push("#### Directly delivered", "", ...a.delivered.map((n) => `- ${t(n)}`), "");
  if (a.steps.length) out.push("#### Steps it changes", "", ...a.steps.map((s) => `- ${touchedLine(s)}`), "");
  if (a.later.length) out.push("#### Comes after it", "", "These start from what the use cases above leave, so check them too.", "", ...a.later.map((h) => `- ${laterLine(g, h, t)}`), "");
  if (a.governedBy.length) {
    out.push("#### Governed by", "", "| Rule | Trust | Statement |", "|---|---|---|");
    for (const r of a.governedBy) out.push(`| ${r.title} | ${trustWord(g, r.id)} | ${(field(r, "statement") ?? "").replace(/\|/g, "\\|")} |`);
    out.push("");
  }
  if (a.dependents.length) out.push("#### Code that depends on it", "", ...a.dependents.map((d) => `- ${dependentLine(d)}`), "");
  if (a.data.length) out.push("#### Shares the data it writes with", "", ...a.data.flatMap((d) => d.others.map((t) => `- ${dataReachLine(d, t)}`)), "");
  if (a.reached.length) {
    out.push("<details><summary>Also reaches, through code that depends on it</summary>", "", ...a.reached.map((n) => `- ${t(n)}`), "", "</details>", "");
  }
  if (a.objectives.length) out.push(`**Objectives:** ${a.objectives.map((o) => o.title).join(", ")}`, "");
  if (a.unmapped.length) out.push(`_${a.unmapped.length} changed file(s) are not on the map._`, "");
  return out.join("\n").trimEnd() + "\n";
}
