// Gathers what the "How it works" page shows from the example, docs/model.md and the demos' scores. Pure: everything
// comes in as values; demo/page-build.ts reads the files.

import type { Graph } from "../src/graph.js";
import type { NodeTypeDef } from "../src/model.js";
import { TRUST_WORDS } from "../src/model.js";
import type { Why } from "../src/why.js";
import type { DefensiveRun, PageInput, ScoredRun } from "./page.js";

/**
 * Messages the checks print, quoted word for word on the page. A test fails when any of them is no longer in src/, so
 * the page never quotes a message the checks have stopped giving.
 */
export const CHECKS: PageInput["checks"] = [
  {
    group: "Who stands behind it",
    lines: [
      "New knowledge arrives as proposed. Someone other than its author confirms it in a later change.",
      "Confirming needs a new reviewer in `review.reviewed_by` who is neither the author nor the person making this change.",
      "Confirmed knowledge was deleted. If it is wrong, record it as contradicted with a note instead.",
    ],
  },
  {
    group: "Nothing left loose",
    lines: [
      "Nothing says where this came from. Add a `review.sources` entry: the interview, or the document with its web address or path.",
      "This use case serves no persona.",
      "Known-false knowledge needs `notes` saying why it is wrong.",
    ],
  },
  {
    group: "The code still matches",
    lines: [
      "On the map, not in the code",
      "Sources that point at nothing",
      "A library runs inside the code that builds it in, so it has no server of its own. Link the server to that code instead.",
    ],
  },
];

export interface Gathered {
  graph: Graph;
  types: NodeTypeDef[];
  why: (g: Graph, id: string, limit?: number) => { whys: Why[] };
  yaml: string;
  modelDoc: string;
  cutoff: Record<string, ScoredRun>;
  rewrite: Record<string, ScoredRun>;
  defensive: Record<string, DefensiveRun>;
  checks: PageInput["checks"];
}

/** The trust table in docs/model.md: | `status` | Word | Means |. */
export function trustTable(doc: string): { word: string; means: string }[] {
  const words = new Set(Object.values(TRUST_WORDS));
  return doc
    .split("\n")
    .map((l) => l.split("|").map((c) => c.trim()))
    .filter((c) => c.length >= 4 && words.has(c[2]))
    .map((c) => ({ word: c[2], means: c[3].replace(/\. With `review\.stamp`, an override$/, "") + "." }));
}

export function pageInput(x: Gathered): PageInput {
  const g = x.graph;
  const why = x.why(g, "implementation:trade-desk-orders", 1).whys[0];
  return {
    repoUrl: "https://github.com/cooperbrandon1/orbit",
    mapUrl: "./",
    example: {
      name: g.repo.config.name,
      types: x.types.map((t) => ({ id: t.id, plural: t.plural, layer: t.layer, n: g.nodes.filter((n) => n.type === t.id).length })),
      links: g.edges.length,
      yamlTitle: "examples/bakery/nodes/implementation/legacy-cutoff-check.yaml",
      yaml: x.yaml.trimEnd(),
      why: { of: g.byId.get("implementation:trade-desk-orders")?.title ?? "", text: why?.text ?? "", trust: why ? TRUST_WORDS[why.trust] : "" },
    },
    trustWords: trustTable(x.modelDoc),
    checks: x.checks,
    cutoff: x.cutoff,
    rewrite: x.rewrite,
    defensive: x.defensive,
  };
}
