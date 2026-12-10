import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtureGraph, EXAMPLE } from "./helpers.js";
import { survey, surveyText } from "../src/survey.js";
import { agendaMarkdown, gapsText, questions } from "../src/commands.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";

const files = ["README.md", "src/Checkout/Pay.ts", "src/Price/format.ts", "src/Reports/Daily.cs", "src/Reports/Monthly.cs", "src/Reports/Jobs/Nightly.cs"];

test("a survey narrowed to one folder lists only that folder, and calls nothing gone because it lies outside", () => {
  const g = fixtureGraph();
  const s = survey(g, files, "shop", "src/Reports");
  assert.equal(s.under, "src/Reports/");
  assert.equal(s.files, 3);
  assert.deepEqual(s.mapped, [], "code outside the slice is left out");
  assert.deepEqual(s.unmapped.map((u) => [u.dir, u.files]), [["src/Reports/", 2], ["src/Reports/Jobs/", 1]]);
  assert.deepEqual(s.gone, [], "a node pointing elsewhere is not gone just because the slice is narrow");
  assert.match(surveyText(g, s), /^shop src\/Reports\/ against/);
  assert.deepEqual(survey(g, files, "shop", "src/Checkout/").mapped.map((x) => x.node.id), ["implementation:checkout-api"]);
  assert.deepEqual(survey(g, files, "shop").gone.map((x) => x.node.id), ["implementation:old-tax"], "without a slice, nothing changes");
});

test("long lists are capped by default and say how many are left", () => {
  const g = new Graph(load(EXAMPLE));
  const all = questions(g);
  const biggest = Math.max(...[...new Set(all.map((q) => q.kind))].map((k) => all.filter((q) => q.kind === k).length));
  assert.ok(biggest > 3, "the example has a list long enough to cap");
  assert.match(gapsText(g, 3), /…and \d+ more\. --limit 0 shows all/);
  assert.doesNotMatch(gapsText(g, 0), /…and \d+ more/);
  assert.ok(gapsText(g, 3).length < gapsText(g, 0).length);
  assert.match(agendaMarkdown(g, undefined, undefined, 3), /- …and \d+ more\./);
  assert.doesNotMatch(agendaMarkdown(g, undefined, undefined, 0), /…and \d+ more/);
});
