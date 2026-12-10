import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXAMPLE } from "./helpers.js";
import { Graph, field } from "../src/graph.js";
import { load } from "../src/load.js";
import { brokenSources, listCodeFiles, sourceFiles, survey } from "../src/survey.js";

const CODE = fileURLToPath(new URL("../../examples/bakery-code", import.meta.url));

test("the bakery's code matches its map: every path matches a file, every source and call location resolves", () => {
  const g = new Graph(load(EXAMPLE));
  const repos = [...new Set(g.ofType("implementation").map((n) => field(n, "repo")).filter((r): r is string => !!r))].sort();
  assert.deepEqual(repos, ["Bakery.Common", "Includes", "PriceBook", "RecipeBook", "TradeDesk", "bakery-orders", "bakery-web"]);
  for (const repo of repos) {
    const dir = join(CODE, repo);
    const files = listCodeFiles(dir);
    assert.ok(files.length > 0, `${repo} has no files`);
    const s = survey(g, files, repo);
    assert.deepEqual(s.gone.map((x) => x.node.id), [], `${repo}: code on the map with no files`);
    const texts = new Map(sourceFiles(g, repo, files).map((f) => [f, readFileSync(join(dir, f), "utf8")]));
    assert.deepEqual(brokenSources(g, repo, files, (f) => texts.get(f)).map((b) => b.source), [], `${repo}: sources that point at nothing`);
  }
});
