// Writes the "How it works" page: reads the example, the trust table in docs/model.md and the demos' score files,
// and hands them to the pure evidencePage. The only I/O for the page. Usage: node dist/demo/page-build.js [out.html]

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "../src/load.js";
import { Graph } from "../src/graph.js";
import { CORE_NODE_TYPES } from "../src/model.js";
import { whySentences } from "../src/why.js";
import { CHECKS, pageInput } from "./page-input.js";
import { evidencePage } from "./page.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, "utf8");
const json = (p: string) => JSON.parse(read(p));

const g = new Graph(load(`${root}examples/bakery`));
const out = process.argv[2] ?? `${root}site/how-it-works.html`;
const html = evidencePage(
  pageInput({
    graph: g,
    types: CORE_NODE_TYPES,
    why: whySentences,
    yaml: read("examples/bakery/nodes/implementation/legacy-cutoff-check.yaml"),
    modelDoc: read("docs/model.md"),
    cutoff: json("demo/wholesale-cutoff/runs/scores-with-docs.json"),
    rewrite: json("demo/rewrite-trade-desk/runs/scores.json"),
    defensive: json("demo/defensive/runs/scores.json"),
    checks: CHECKS,
  }),
);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Wrote ${out}`);
