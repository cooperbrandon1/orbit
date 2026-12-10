import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { load } from "../src/load.js";
import { Graph } from "../src/graph.js";
import { CORE_NODE_TYPES } from "../src/model.js";
import { whySentences } from "../src/why.js";
import { CHECKS, pageInput, trustTable } from "../demo/page-input.js";
import { cutoffSummary, defensiveSummary, evidencePage, rewriteSummary } from "../demo/page.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(`${root}${p}`, "utf8");
const json = (p: string) => JSON.parse(read(p));

test("every message the page quotes is still in the code, word for word", () => {
  const src = readdirSync(`${root}src`).filter((f) => f.endsWith(".ts")).map((f) => read(`src/${f}`)).join("\n");
  for (const line of CHECKS.flatMap((c) => c.lines)) assert.ok(src.includes(line), `The page quotes a message no check gives any more: ${line}`);
});

test("the page's numbers are the demos' numbers", () => {
  const cut = cutoffSummary(json("demo/wholesale-cutoff/runs/scores-with-docs.json"));
  const by = (a: string) => cut.find((x) => x.arm === a)!;
  assert.deepEqual([by("A").total, by("B").total, by("C").total].map((n) => n.toFixed(1)), ["1.0", "7.0", "8.0"]);
  assert.equal(by("D").total.toFixed(2), "6.90");
  assert.equal(by("C").facts, 7);
  const rw = rewriteSummary(json("demo/rewrite-trade-desk/runs/scores.json"));
  assert.deepEqual(rw.map((a) => [a.arm, a.caught, a.runs]), [["A", 0, 3], ["B", 3, 3]]);
  const def = defensiveSummary(json("demo/defensive/runs/scores.json"));
  const d = (a: string) => def.find((x) => x.arm === a)!;
  assert.deepEqual(d("map").who, [9, 9]);
  assert.deepEqual(d("code").who, [5, 4]);
  assert.deepEqual([d("code").held[0], d("map").held[0]], [11, 12]);
  assert.deepEqual([d("code").total.toFixed(1), d("map").total.toFixed(1)], ["13.2", "15.0"]);
});

test("the page builds from the example with every trust word and no gaps", () => {
  const g = new Graph(load(`${root}examples/bakery`));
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
  assert.equal(trustTable(read("docs/model.md")).length, 5);
  assert.ok(!/undefined|NaN/.test(html), "Something on the page came out empty");
  assert.ok(html.includes("TradeDesk/orders delivers Place a standing order"));
});
