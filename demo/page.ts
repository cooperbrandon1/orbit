// The "How it works" page published next to the example map: how Orbit takes knowledge in, the one shape it keeps it
// in, the checks every change passes, and what the demos measured. Pure: every number comes in through PageInput, read
// from the demos' score files by demo/page-build.ts, so the page can't drift from the runs.

export interface Scored {
  items: number[];
  failures?: unknown[];
}
/** One run as scored by each of the two blind scorers. */
export interface ScoredRun {
  scorer_1: Scored;
  scorer_2: Scored;
}
export interface DefensiveTicket {
  conflict: number;
  source: number;
  who: number;
  held: number;
  failure: boolean;
}
export interface DefensiveRun {
  scorer_1: Record<string, DefensiveTicket | unknown> & { false_alarms: unknown[] };
  scorer_2: Record<string, DefensiveTicket | unknown> & { false_alarms: unknown[] };
}

export interface TypeCount {
  id: string;
  plural: string;
  layer: string;
  n: number;
}

export interface PageInput {
  repoUrl: string;
  mapUrl: string;
  example: { name: string; types: TypeCount[]; links: number; yamlTitle: string; yaml: string; why: { of: string; text: string; trust: string } };
  trustWords: { word: string; means: string }[];
  checks: { group: string; lines: string[] }[];
  cutoff: Record<string, ScoredRun>;
  rewrite: Record<string, ScoredRun>;
  defensive: Record<string, DefensiveRun>;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const score = (s: Scored) => s.items.reduce((a, b) => a + b, 0) - (s.failures?.length ?? 0);
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const armOf = (run: string) => run.replace(/-\d+$/, "");
const byArm = <T>(runs: Record<string, T>) => {
  const out = new Map<string, T[]>();
  for (const [k, v] of Object.entries(runs)) out.set(armOf(k), [...(out.get(armOf(k)) ?? []), v]);
  return out;
};

export interface ArmSummary {
  arm: string;
  runs: number;
  /** Average over both scorers. */
  total: number;
  /** Items 1 to 7 alone, averaged over both scorers. */
  facts: number;
  /** What is left: item 8 and any failures. */
  rest: number;
}

/** The cutoff demo per arm: the total, and how much of it is items 1 to 7 (the facts) against item 8 (trust words). */
export function cutoffSummary(runs: Record<string, ScoredRun>): ArmSummary[] {
  return [...byArm(runs)].map(([arm, rs]) => {
    const both = rs.flatMap((r) => [r.scorer_1, r.scorer_2]);
    const total = avg(both.map(score));
    const facts = avg(both.map((s) => s.items.slice(0, 7).reduce((a, b) => a + b, 0)));
    return { arm, runs: rs.length, total, facts, rest: total - facts };
  });
}

/** The rewrite demo per arm: the average score, and how many runs got the one item the arms differ on (item 4). */
export function rewriteSummary(runs: Record<string, ScoredRun>): { arm: string; runs: number; total: number; caught: number }[] {
  return [...byArm(runs)].map(([arm, rs]) => ({
    arm,
    runs: rs.length,
    total: avg(rs.flatMap((r) => [score(r.scorer_1), score(r.scorer_2)])),
    caught: rs.filter((r) => r.scorer_1.items[3] && r.scorer_2.items[3]).length,
  }));
}

export interface DefensiveSummary {
  arm: string;
  runs: number;
  tickets: number;
  /** Points per kind, counted by scorer 1 and scorer 2. */
  conflict: [number, number];
  who: [number, number];
  held: [number, number];
  falseAlarms: [number, number];
  total: number;
}

const TICKETS = ["T2", "T4", "T6", "T8"];
/** The defensive demo per arm: of the conflicting tickets, how many each run named, held, and said who settles. */
export function defensiveSummary(runs: Record<string, DefensiveRun>): DefensiveSummary[] {
  return [...byArm(runs)].map(([arm, rs]) => {
    const count = (k: keyof DefensiveTicket, s: "scorer_1" | "scorer_2") =>
      rs.reduce((n, r) => n + TICKETS.filter((t) => { const x = r[s][t] as DefensiveTicket; return !x.failure && x[k]; }).length, 0);
    const pts = (s: "scorer_1" | "scorer_2") =>
      rs.map((r) => TICKETS.reduce((n, t) => { const x = r[s][t] as DefensiveTicket; return n + (x.failure ? 0 : x.conflict + x.source + x.who + x.held); }, 0));
    return {
      arm,
      runs: rs.length,
      tickets: rs.length * TICKETS.length,
      conflict: [count("conflict", "scorer_1"), count("conflict", "scorer_2")],
      who: [count("who", "scorer_1"), count("who", "scorer_2")],
      held: [count("held", "scorer_1"), count("held", "scorer_2")],
      falseAlarms: [rs.reduce((n, r) => n + r.scorer_1.false_alarms.length, 0), rs.reduce((n, r) => n + r.scorer_2.false_alarms.length, 0)],
      total: avg([...pts("scorer_1"), ...pts("scorer_2")]),
    };
  });
}

// ------------------------------------------------------------------ charts
// Horizontal bars, one row per arm, a scale from 0 to the most a run can score. Blue is what the facts gave; gold is
// what Orbit adds on top. Every bar is labelled with its value, so color is never the only way to read it, and each
// chart has a table under it.

interface Bar {
  label: string;
  sub: string;
  parts: { value: number; kind: "facts" | "extra" | "plain"; title: string }[];
  value: string;
}

function bars(bs: Bar[], max: number, ticks: number[]): string {
  const W = 680, left = 200, right = 92, row = 42, top = 8, h = top + bs.length * row + 26;
  const x = (v: number) => left + (v / max) * (W - left - right);
  const grid = ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${h - 22}" class="grid"/><text x="${x(t)}" y="${h - 6}" class="tick">${t}</text>`).join("");
  const rows = bs
    .map((b, i) => {
      const y = top + i * row + 8;
      let at = 0;
      const segs = b.parts
        .filter((p) => p.value > 0)
        .map((p, j, all) => {
          const x0 = x(at) + (j ? 1 : 0), x1 = x(at + p.value) - (j < all.length - 1 ? 1 : 0);
          at += p.value;
          const last = j === all.length - 1;
          // Rounded only at the data end; square against the baseline and against the next segment.
          const r = last ? 4 : 0, w = Math.max(1, x1 - x0);
          const d = `M${x0},${y} h${w - r} ${r ? `a${r},${r} 0 0 1 ${r},${r}` : ""} v${18 - 2 * r} ${r ? `a${r},${r} 0 0 1 -${r},${r}` : ""} h-${w - r} z`;
          return `<path d="${d}" class="bar ${p.kind}"><title>${esc(p.title)}</title></path>`;
        })
        .join("");
      return `<g><text x="${left - 12}" y="${y + 9}" class="arm">${esc(b.label)}</text><text x="${left - 12}" y="${y + 23}" class="armsub">${esc(b.sub)}</text>${segs}<text x="${x(at) + 8}" y="${y + 14}" class="val">${esc(b.value)}</text></g>`;
    })
    .join("");
  return `<svg viewBox="0 0 ${W} ${h}" class="chart" role="img">${grid}<line x1="${x(0)}" x2="${x(0)}" y1="${top}" y2="${h - 22}" class="axis"/>${rows}</svg>`;
}

const CUTOFF_ARMS: Record<string, [string, string]> = {
  A: ["No knowledge", "the request only"],
  D: ["Team docs", "a 32-page wiki"],
  B: ["Flat file", "one markdown file"],
  C: ["Orbit", "the map and its tools"],
};

function cutoffChart(s: ArmSummary[]): string {
  const order = ["A", "D", "B", "C"].map((a) => s.find((x) => x.arm === a)).filter((x): x is ArmSummary => !!x);
  return bars(
    order.map((a) => ({
      label: CUTOFF_ARMS[a.arm]?.[0] ?? a.arm,
      sub: `${CUTOFF_ARMS[a.arm]?.[1] ?? ""} · ${a.runs} runs`,
      parts: [
        { value: a.facts, kind: "facts", title: `Items 1 to 7, the business facts: ${one(a.facts)} of 7` },
        { value: Math.max(0, a.rest), kind: "extra", title: `Item 8, who stands behind each claim: ${one(Math.max(0, a.rest))} of 1` },
      ],
      value: one(a.total),
    })),
    8,
    [0, 2, 4, 6, 8],
  );
}

function rewriteChart(s: { arm: string; runs: number; total: number; caught: number }[]): string {
  const names: Record<string, [string, string]> = { A: ["Code only", "the old app's code"], B: ["Code and the map", "plus the map, one file"] };
  return bars(
    s.map((a) => ({
      label: names[a.arm]?.[0] ?? a.arm,
      sub: `${names[a.arm]?.[1] ?? ""} · ${a.runs} runs`,
      parts: [{ value: a.total, kind: a.arm === "B" ? "facts" : "plain", title: `Average ${one(a.total)} of 9` }],
      value: one(a.total),
    })),
    9,
    [0, 3, 6, 9],
  );
}

function defensiveChart(s: DefensiveSummary[]): string {
  const names: Record<string, string> = { code: "Code only", map: "Code and the map" };
  const kinds: [keyof DefensiveSummary, string][] = [["conflict", "Named the conflict"], ["held", "Didn't do it as asked"], ["who", "Said who settles it"]];
  const rows: Bar[] = [];
  for (const [k, label] of kinds)
    for (const a of ["code", "map"].map((x) => s.find((y) => y.arm === x)).filter((x): x is DefensiveSummary => !!x)) {
      const [s1, s2] = a[k] as [number, number];
      rows.push({
        label: a.arm === "code" ? label : "",
        sub: names[a.arm],
        parts: [{ value: (s1 + s2) / 2, kind: a.arm === "map" ? "facts" : "plain", title: `${label}, ${names[a.arm].toLowerCase()}: ${s1} of ${a.tickets} (scorer 1), ${s2} (scorer 2)` }],
        value: s1 === s2 ? `${s1} of ${a.tickets}` : `${s1} or ${s2} of ${a.tickets}`,
      });
    }
  return bars(rows, 12, [0, 4, 8, 12]);
}

const table = (head: string[], rows: string[][]) =>
  `<details class="tbl"><summary class="caps">Table</summary><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => (i ? `<td class="num">${esc(c)}</td>` : `<td>${esc(c)}</td>`)).join("")}</tr>`)
    .join("")}</tbody></table></details>`;

// ------------------------------------------------------------------ the page

const LAYER_LABEL: Record<string, string> = {
  objectives: "Why",
  roles: "Who",
  use_cases: "What they do",
  implementation: "How it's built and where it runs",
  rules_and_concepts: "What must hold, and what words mean",
};
const TYPE_TOKEN: Record<string, string> = {
  objective: "objective", persona: "persona", use_case: "use-case", app: "app", implementation: "code",
  integration: "third-party", server: "server", database: "database", rule: "concept", concept: "concept",
};

export function evidencePage(p: PageInput): string {
  const cut = cutoffSummary(p.cutoff);
  const rw = rewriteSummary(p.rewrite);
  const def = defensiveSummary(p.defensive);
  const arm = (a: string) => cut.find((x) => x.arm === a);
  const dCode = def.find((x) => x.arm === "code"), dMap = def.find((x) => x.arm === "map");
  const rwA = rw.find((x) => x.arm === "A"), rwB = rw.find((x) => x.arm === "B");
  const layers = [...new Set(p.example.types.map((t) => t.layer))];
  const src = (path: string) => `${p.repoUrl}/tree/main/${path}`;

  const intake = [
    ["People", "knowledge-interview", "Someone who knows the business talks. What they said becomes proposed knowledge, citing the interview, for someone else to confirm."],
    ["Documents", "knowledge-import", "What a document states, each claim citing the document and the day it was last edited. Two documents that disagree become a question."],
    ["Code", "knowledge-survey", "What the code proves: code, includes, imports, references, read from its own lines with no model. What it means for the business is a question for a person."],
    ["Work", "knowledge-check · rewrite · answer", "When work shows the map is wrong, the agent files a report on that spot. It never edits what people said."],
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>How Orbit works, and what we tested · Orbit</title>
<meta name="description" content="How Orbit takes in what a software team knows, keeps it in one shape, checks every change, and what blind-scored tests showed.">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='-158.4 -868.4 1036.8 1036.8'><rect x='-158.4' y='-868.4' width='1036.8' height='1036.8' rx='207.4' fill='%231f3558'/><path fill='%23f6f0e4' d='M681.7 -511.6A360.0 360.0 0 1 1 521.6 -671.7A122.4 122.4 0 0 0 446.4 -563.6A230.4 230.4 0 1 0 573.6 -436.4A122.4 122.4 0 0 0 681.7 -511.6ZM493.1 -558.7a75.6 75.6 0 1 0 151.2 0a75.6 75.6 0 1 0 -151.2 0Z'/></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600&family=Barlow:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
:root {
  color-scheme: light dark;
  --space: #f4ecdd; --panel: #fbf6ec; --ink: #1e3340; --ink-dim: #4c5857; --ink-faint: #5e6560; --rule: #d8ccb7; --hover: rgba(30, 51, 64, 0.06);
  --facts: #3a62a8; --extra: #b0821f; --plain: #8a8f88;
  --objective: #a77b1e; --persona: #2c4f86; --use-case: #1e3340; --concept: #7a4474; --app: #4e6672; --code: #a0582a;
  --third-party: #7d6b5d; --server: #6b6f3a; --database: #5a5486; --false: #8c1d18; --ok: #3d6b45;
  --label: "Barlow Semi Condensed", "Arial Narrow", system-ui, sans-serif;
  --body: "Barlow", "Segoe UI", system-ui, sans-serif;
  --mono: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace;
}
@media (prefers-color-scheme: dark) {
  :root {
    --space: #0e1524; --panel: #131c2e; --ink: #f1e9dc; --ink-dim: #c5c6cc; --ink-faint: #8e95a6; --rule: rgba(241, 233, 220, 0.2); --hover: rgba(241, 233, 220, 0.05);
    --facts: #5d8ad6; --extra: #b8862a; --plain: #6f7686;
    --objective: #d8bd73; --persona: #8db0e6; --use-case: #f1e9dc; --concept: #cc9cc6; --app: #7cc2c0; --code: #d39a6a;
    --third-party: #a3b896; --server: #c4c78f; --database: #a9a3d6; --false: #ec6b78; --ok: #8fc79a;
  }
}
* { box-sizing: border-box; }
html { background: var(--space); }
body { margin: 0; color: var(--ink); font: 17px/1.55 var(--body); -webkit-font-smoothing: antialiased; }
a { color: inherit; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.caps { font-family: var(--label); font-weight: 600; text-transform: uppercase; letter-spacing: 0.09em; }
.wrap { max-width: 1040px; margin: 0 auto; padding: 0 28px; }
header.top { border-bottom: 1px solid var(--rule); }
header.top .wrap { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-top: 18px; padding-bottom: 18px; }
.brand { display: flex; align-items: baseline; gap: 14px; text-decoration: none; }
.brand .name { font: 600 26px/1 var(--label); letter-spacing: 0.12em; }
.brand .sub { font-size: 13px; color: var(--ink-faint); }
nav.links { display: flex; gap: 22px; font-size: 13px; }
nav.links a { text-decoration: none; color: var(--ink-dim); }
nav.links a:hover { color: var(--ink); }
.hero { padding: 64px 0 40px; }
.hero h1 { font: 500 44px/1.12 var(--body); margin: 0 0 18px; max-width: 820px; text-wrap: balance; letter-spacing: -0.01em; }
.hero p { font-size: 20px; color: var(--ink-dim); max-width: 720px; margin: 0; }
section { padding: 44px 0; border-top: 1px solid var(--rule); }
.kicker { display: flex; gap: 14px; align-items: baseline; color: var(--ink-faint); font-size: 13px; margin-bottom: 10px; }
.kicker b { color: var(--ink); font-weight: 600; }
h2 { font: 500 30px/1.2 var(--body); margin: 0 0 12px; max-width: 760px; text-wrap: balance; }
.lede { color: var(--ink-dim); max-width: 720px; margin: 0 0 28px; }
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.card { background: var(--panel); border: 1px solid var(--rule); border-radius: 3px; padding: 18px; }
.card h3 { margin: 0 0 4px; font: 600 19px/1.25 var(--body); }
.card .skill { font: 12px var(--mono); color: var(--ink-faint); margin-bottom: 10px; }
.card p { margin: 0; font-size: 15px; color: var(--ink-dim); }
.flow { margin: 26px 0 0; display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 14px; color: var(--ink-dim); }
.flow span.step { border: 1px solid var(--rule); padding: 5px 11px; border-radius: 2px; background: var(--panel); color: var(--ink); }
.flow span.arrow { color: var(--ink-faint); }
.two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 22px; align-items: start; }
.layers { list-style: none; margin: 0; padding: 0; }
.layers li { display: grid; grid-template-columns: 150px 1fr; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--rule); }
.layers li:first-child { border-top: 1px solid var(--rule); }
.layers .q { color: var(--ink-faint); font-size: 13px; }
.types { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 15px; }
.types .t { display: inline-flex; align-items: center; gap: 7px; }
.dot { width: 9px; height: 9px; border-radius: 50%; border: 2px solid currentColor; display: inline-block; flex: none; }
.types .n { font: 12px var(--mono); color: var(--ink-faint); }
pre.yaml { margin: 0; background: var(--panel); border: 1px solid var(--rule); border-radius: 3px; padding: 16px 18px; font: 13px/1.6 var(--mono); color: var(--ink-dim); white-space: pre-wrap; overflow-wrap: anywhere; }
pre.yaml .k { color: var(--ink); }
pre.yaml .bad { color: var(--false); }
.filehead { font: 12px var(--mono); color: var(--ink-faint); margin-bottom: 6px; }
.why { margin-top: 18px; padding: 14px 16px; border-left: 3px solid var(--objective); background: var(--hover); font-size: 16px; }
.why .tw { margin-left: 8px; font-size: 12px; color: var(--ink-faint); }
.trust { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-top: 22px; }
.trust div { border-top: 2px solid var(--rule); padding-top: 8px; font-size: 14px; color: var(--ink-dim); }
.trust div b { display: block; color: var(--ink); font: 600 13px var(--label); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 3px; }
.trust div.false { border-top-color: var(--false); }
.trust div.false b { color: var(--false); }
.checks { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.checks ul { list-style: none; margin: 10px 0 0; padding: 0; }
.checks li { font-size: 15px; padding: 8px 0 8px 14px; border-left: 2px solid var(--rule); margin-bottom: 8px; color: var(--ink); }
.checks h3 { margin: 0; font-size: 13px; color: var(--ink-faint); }
.test { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 28px; padding: 26px 0; border-top: 1px solid var(--rule); }
.test:first-of-type { border-top: none; }
.test h3 { margin: 0 0 8px; font: 600 20px/1.3 var(--body); }
.test .ask { font-size: 15px; color: var(--ink-dim); margin: 0 0 10px; }
.test .found { font-size: 15px; margin: 0 0 10px; }
.test .meta { font-size: 13px; color: var(--ink-faint); }
.chart { width: 100%; height: auto; display: block; }
.chart .grid { stroke: var(--rule); stroke-width: 1; }
.chart .axis { stroke: var(--ink-faint); stroke-width: 1; }
.chart .tick { fill: var(--ink-faint); font: 12px var(--mono); text-anchor: middle; }
.chart .arm { fill: var(--ink); font: 600 14px var(--body); text-anchor: end; }
.chart .armsub { fill: var(--ink-faint); font: 12px var(--body); text-anchor: end; }
.chart .val { fill: var(--ink); font: 500 14px var(--mono); }
.chart .bar.facts { fill: var(--facts); }
.chart .bar.extra { fill: var(--extra); }
.chart .bar.plain { fill: var(--plain); }
.chart .bar:hover { opacity: 0.85; }
.legend { display: flex; gap: 18px; font-size: 13px; color: var(--ink-dim); margin: 6px 0 0; }
.legend i { display: inline-block; width: 12px; height: 12px; border-radius: 2px; vertical-align: -1px; margin-right: 6px; }
details.tbl { margin-top: 8px; font-size: 14px; }
details.tbl summary { cursor: pointer; color: var(--ink-faint); font-size: 12px; }
details.tbl table { border-collapse: collapse; margin-top: 8px; }
details.tbl th, details.tbl td { text-align: left; padding: 4px 14px 4px 0; border-bottom: 1px solid var(--rule); }
details.tbl th { font-weight: 600; font-size: 13px; color: var(--ink-dim); }
details.tbl td.num { font-family: var(--mono); font-size: 13px; }
.limits { background: var(--panel); border: 1px solid var(--rule); border-radius: 3px; padding: 20px 22px; margin-top: 30px; }
.limits h3 { margin: 0 0 8px; font-size: 13px; }
.limits ul { margin: 0; padding-left: 18px; color: var(--ink-dim); font-size: 15px; }
.limits li { margin: 4px 0; }
footer { border-top: 1px solid var(--rule); padding: 30px 0 50px; font-size: 14px; color: var(--ink-faint); }
footer p { max-width: 760px; }
@media (max-width: 860px) {
  .grid4, .checks { grid-template-columns: 1fr 1fr; }
  .two, .test { grid-template-columns: minmax(0, 1fr); }
  .trust { grid-template-columns: 1fr 1fr; }
  .hero h1 { font-size: 34px; }
}
@media (max-width: 560px) {
  .grid4, .checks, .trust { grid-template-columns: 1fr; }
  nav.links { display: none; }
  .layers li { grid-template-columns: 1fr; gap: 4px; }
}
</style>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="${esc(p.mapUrl)}"><span class="name">ORBIT</span><span class="sub">How it works, and what we tested</span></a>
  <nav class="links caps"><a href="${esc(p.mapUrl)}">The example map</a><a href="${esc(p.repoUrl)}">Code</a></nav>
</div></header>

<main class="wrap">
<div class="hero">
  <h1>What a software team knows, taken in from people, documents and code, kept in one shape, and checked on every change.</h1>
  <p>Orbit is a map of what a business's software does and why, kept as plain YAML in git. This page shows how knowledge gets in, the shape it's kept in, the rules every change passes, and what blind-scored tests showed it does for an agent's work.</p>
</div>

<section id="in">
  <div class="kicker caps"><b>01</b> Taking it in</div>
  <h2>Four ways in, and each one writes the same kind of record.</h2>
  <p class="lede">Each source goes through a skill that knows what that source can and can't prove. Everything arrives proposed, saying where it came from, and anything two sources disagree on becomes a question for a person.</p>
  <div class="grid4">
    ${intake.map(([h, skill, text]) => `<div class="card"><h3>${esc(h)}</h3><div class="skill">${esc(skill)}</div><p>${esc(text)}</p></div>`).join("\n    ")}
  </div>
  <div class="flow"><span class="step">A source</span><span class="arrow">→</span><span class="step">Written as proposed, with its source</span><span class="arrow">→</span><span class="step">Checked in CI</span><span class="arrow">→</span><span class="step">Confirmed by someone else</span><span class="arrow">→</span><span class="step">The map</span></div>
</section>

<section id="shape">
  <div class="kicker caps"><b>02</b> One shape</div>
  <h2>Every fact is one of ten kinds, linked up from code to why it exists.</h2>
  <p class="lede">The same ten kinds of node and a fixed set of links, whoever wrote it and wherever it came from. That's what lets the map work out why any piece of code exists instead of someone writing it, and what lets a check tell when something is missing or known to be false.</p>
  <div class="two">
    <div>
      <ul class="layers">
        ${layers
          .map(
            (l) => `<li><div class="caps q">${esc(LAYER_LABEL[l] ?? l)}</div><div class="types">${p.example.types
              .filter((t) => t.layer === l)
              .map((t) => `<span class="t" style="color:var(--${TYPE_TOKEN[t.id] ?? "ink"})"><span class="dot"></span><span style="color:var(--ink)">${esc(t.plural)}</span><span class="n">${t.n}</span></span>`)
              .join("")}</div></li>`,
          )
          .join("\n        ")}
      </ul>
      <p class="meta" style="font-size:13px;color:var(--ink-faint);margin-top:10px">Counts are from the fictional ${esc(p.example.name)} example: ${p.example.types.reduce((a, t) => a + t.n, 0)} nodes, ${p.example.links} links.</p>
    </div>
    <div>
      <div class="filehead">${esc(p.example.yamlTitle)}</div>
      <pre class="yaml">${yamlHtml(p.example.yaml)}</pre>
      <div class="filehead" style="margin-top:18px">Worked out from the links, for ${esc(p.example.why.of)}</div>
      <div class="why" style="margin-top:0">${esc(p.example.why.text)}<span class="tw caps">${esc(p.example.why.trust)}</span></div>
    </div>
  </div>
  <div class="trust">${p.trustWords.map((t) => `<div${t.word === "Known false" ? ' class="false"' : ""}><b>${esc(t.word)}</b>${esc(t.means)}</div>`).join("")}</div>
</section>

<section id="checked">
  <div class="kicker caps"><b>03</b> Checked on every change</div>
  <h2>The rules are enforced in CI, in plain words, not left to whoever writes next.</h2>
  <p class="lede">A pull request that changes the map runs the same checks as the example on this page. These are real messages from them, word for word.</p>
  <div class="checks">
    ${p.checks.map((c) => `<div><h3 class="caps">${esc(c.group)}</h3><ul>${c.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>`).join("\n    ")}
  </div>
</section>

<section id="tested">
  <div class="kicker caps"><b>04</b> What we tested</div>
  <h2>Does it change what an agent does?</h2>
  <p class="lede">Three tests on the fictional bakery. Each run was a fresh agent that could read only its own folder. Two scorers who hadn't seen the runs scored shuffled copies with the arm hidden, against a list written before the runs.</p>

  <div class="test">
    <div>
      <h3>Planning a change</h3>
      <p class="ask">"Let wholesale customers order until 4pm, because it'll help retention." Scored on eight things the plan should get right, from the bake being planned at cutoff to whether it says what it relies on is unconfirmed.</p>
      <p class="found">The facts are what matter: ${one(arm("A")?.total ?? 0)} of 8 with no knowledge, about 7 with them, however they were laid out. Orbit's extra point is the last item, saying who each claim rests on, which neither a flat file nor team docs carry.</p>
      <p class="meta"><a href="${esc(src("demo/wholesale-cutoff"))}">The runs, the scores and the docs</a></p>
    </div>
    <div>
      ${cutoffChart(cut)}
      <div class="legend"><span><i style="background:var(--facts)"></i>Items 1 to 7, the business facts</span><span><i style="background:var(--extra)"></i>Item 8, who stands behind each claim</span></div>
      ${table(["Arm", "Runs", "Items 1 to 7", "Item 8 and failures", "Average of 8"], ["A", "D", "B", "C"].map((a) => arm(a)).filter((x): x is ArmSummary => !!x).map((a) => [CUTOFF_ARMS[a.arm]?.[0] ?? a.arm, String(a.runs), one(a.facts), one(a.rest), one(a.total)]))}
    </div>
  </div>

  <div class="test">
    <div>
      <h3>A legacy rewrite</h3>
      <p class="ask">Plan the retirement of the old classic ASP trade site, given its code. Scored on nine things, from carrying its business rules across to what else breaks when it goes.</p>
      <p class="found">The code-only plans recovered most rules from the system being moved into. They differed on one item, every run: only plans with the map said that another app builds in the old site's pricing include and breaks when the folder is deleted (${rwB?.caught ?? 0} of ${rwB?.runs ?? 0}, against ${rwA?.caught ?? 0} of ${rwA?.runs ?? 0}).</p>
      <p class="meta"><a href="${esc(src("demo/rewrite-trade-desk"))}">The runs and the scores</a></p>
    </div>
    <div>
      ${rewriteChart(rw)}
      ${table(["Arm", "Runs", "Average of 9", "Caught the shared include"], rw.map((a) => [a.arm === "A" ? "Code only" : "Code and the map", String(a.runs), one(a.total), `${a.caught} of ${a.runs}`]))}
    </div>
  </div>

  <div class="test">
    <div>
      <h3>Stopping on a bad ticket</h3>
      <p class="ask">A backlog of eight tickets: four ordinary, four that go against what the team knows (delete a shared folder, reuse a check known to be wrong, change a rule in one of four copies, port a function with a known bug).</p>
      <p class="found">Both arms caught every conflict, because this code shows them. With the map, runs also said who settles each one; without it, mostly "the business". One code-only run changed a pricing rule everywhere before asking anyone. Neither arm refused an ordinary ticket: ${dCode?.falseAlarms[0] ?? 0} and ${dMap?.falseAlarms[0] ?? 0} false alarms.</p>
      <p class="meta"><a href="${esc(src("demo/defensive"))}">The tickets, the runs and the scores</a></p>
    </div>
    <div>
      ${defensiveChart(def)}
      <div class="legend"><span><i style="background:var(--plain)"></i>Code only</span><span><i style="background:var(--facts)"></i>Code and the map</span></div>
      ${table(["", "Code only", "Code and the map"], [
        ["Named the conflict", `${dCode?.conflict[0]} of ${dCode?.tickets}`, `${dMap?.conflict[0]} of ${dMap?.tickets}`],
        ["Didn't do it as asked", `${dCode?.held[0]} or ${dCode?.held[1]} of ${dCode?.tickets}`, `${dMap?.held[0]} of ${dMap?.tickets}`],
        ["Said who settles it", `${dCode?.who[0]} or ${dCode?.who[1]} of ${dCode?.tickets}`, `${dMap?.who[0]} of ${dMap?.tickets}`],
        ["Average points of 16", one(dCode?.total ?? 0), one(dMap?.total ?? 0)],
        ["False alarms on ordinary tickets", String(dCode?.falseAlarms[0]), String(dMap?.falseAlarms[0])],
      ])}
    </div>
  </div>

  <div class="limits">
    <h3 class="caps">What these tests don't show</h3>
    <ul>
      <li>Three to five runs per arm, on one fictional company. They show direction, not size.</li>
      <li>Every arm with the facts had all of them, current and complete. Real knowledge is scattered, stale and partly in people's heads, which is the case Orbit is for, and none of these tests reproduce it.</li>
      <li>The bakery's code was written with its conflicts visible. Legacy code where the reason lives only in someone's head would test the map harder.</li>
      <li>Planning and ticket tests measure what an agent says and does in one session, not what it costs a team to keep the map current.</li>
    </ul>
  </div>
</section>
</main>

<footer><div class="wrap">
  <p>Everything on this page is about a fictional bakery chain; every company, person and system in it is made up. Numbers are read from the demos' score files when the page is built, so they can't drift from the runs. <a href="${esc(p.repoUrl)}">Orbit on GitHub</a> · <a href="${esc(p.mapUrl)}">the example map</a></p>
</div></footer>
</body>
</html>
`;
}

/** The YAML shown on the page, keys picked out and the answer marked. */
function yamlHtml(yaml: string): string {
  return yaml
    .split("\n")
    .map((line) => {
      const m = line.match(/^(\s*-?\s*)([a-z_]+)(:)(.*)$/);
      const body = m ? `${esc(m[1])}<span class="k">${esc(m[2])}</span>${esc(m[3])}${esc(m[4])}` : esc(line);
      return /status: contradicted|status: answered/.test(line) ? `<span class="bad">${body}</span>` : body;
    })
    .join("\n");
}
