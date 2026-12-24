import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { thirdPerson, whySentences } from "../src/why.js";

const bakery = () => new Graph(load(EXAMPLE));

test("link verbs read in the third person", () => {
  assert.equal(thirdPerson("advance"), "advances");
  assert.equal(thirdPerson("depend on"), "depends on");
  assert.equal(thirdPerson("relate to"), "relates to");
  assert.equal(thirdPerson("finish"), "finishes");
  assert.equal(thirdPerson("apply"), "applies");
});

test("why reads each path up as a sentence, objectives first, with the weakest trust word on the path", () => {
  const { whys, more } = whySentences(bakery(), "implementation:bake-calendar");
  assert.equal(whys.length, 3);
  assert.equal(whys[0].text, "Bake calendar delivers Mark an item sold out, which advances Bake what sells.");
  assert.ok(more > 0);
  assert.deepEqual(
    whys[0].parts.filter((p) => typeof p !== "string"),
    [{ id: "implementation:bake-calendar" }, { id: "use_case:mark-item-sold-out" }, { id: "objective:bake-what-sells" }],
  );
  assert.equal(whys[0].trust, "unreviewed");
});

test("jargon verbs read as the page headings do; others keep their verb", () => {
  const texts = whySentences(bakery(), "implementation:bake-calendar", 50).whys.map((w) => w.text).join(" ");
  assert.doesNotMatch(texts, / realizes | constrains | refines /);
  assert.match(texts, / delivers /);
});

test("a link that points down reads from the lower end", () => {
  const g = bakery();
  assert.ok(whySentences(g, "concept:bake-day").whys[0].text.startsWith("Bake day is the subject of "));
  assert.match(whySentences(g, g.ofType("integration")[0].id).whys[0].text, / is used by /);
});

test("the top of the tree has no sentence", () => {
  assert.deepEqual(whySentences(new Graph(memRepo([persona("shopper")])), "persona:shopper").whys, []);
});
