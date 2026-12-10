import { test } from "node:test";
import assert from "node:assert/strict";
import { memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { brokenSources, sourceFiles } from "../src/survey.js";

const code = (slug: string, sources: string[], more: Record<string, unknown> = {}) => ({
  id: `implementation:${slug}`,
  type: "implementation",
  title: slug,
  status: "proposed",
  summary: "Code.",
  repo: "shop",
  paths: [`${slug}/**`],
  review: { author: "ana", sources },
  ...more,
});

test("a code source must name a file or folder the repo has, and a symbol that file contains", () => {
  const g = new Graph(
    memRepo([
      code("cart", ["code:shop/src/Cart.cs#AddLine", "code:shop/src/Cart.cs#RemoveLine", "code:shop/src/Gone.cs", "code:shop/src", "code:shop", "code:other/src/X.cs#Y"]),
      code("pages", ["code:shop/inc/dates.asp#getbusinessday"], { calls: [{ call: "GET /stock/{sku}", at: "web/Stock.ts#fetchStock" }] }),
    ]),
  );
  const files = ["src/Cart.cs", "inc/dates.asp", "web/Stock.ts"];
  const text = new Map([
    ["src/Cart.cs", "public class Cart { public void AddLine() {} }"],
    ["inc/dates.asp", "Function GetBusinessDay(dt)\nEnd Function"],
    ["web/Stock.ts", "export async function fetchStockLevel() {}"],
  ]);
  assert.deepEqual(sourceFiles(g, "shop", files).sort(), ["inc/dates.asp", "src/Cart.cs", "web/Stock.ts"]);
  const broken = brokenSources(g, "shop", files, (f) => text.get(f)).map((b) => `${b.source}: ${b.problem}`);
  assert.deepEqual(broken, [
    "code:shop/src/Cart.cs#RemoveLine: no symbol",
    "code:shop/src/Gone.cs: no file",
    // A whole word: fetchStockLevel is not fetchStock.
    "calls at web/Stock.ts#fetchStock: no symbol",
  ]);
});
