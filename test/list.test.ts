import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { listData } from "../src/list.js";
import { renderMap } from "../src/viz.js";

const bakery = () => new Graph(load(EXAMPLE));
const page = (d: ReturnType<typeof listData>, id: string) => d.pages.find((p) => p.id === id)!;

test("the List view has a page for every node, and every item on a page is a real node", () => {
  const g = bakery();
  const d = listData(g, "2026-11-23T00:00:00Z");
  assert.equal(d.pages.length, g.nodes.length);
  for (const p of d.pages) for (const s of [...p.sections, ...p.derived]) for (const it of s.items) assert.ok(g.byId.has(it.id), `${p.id} lists ${it.id}`);
  assert.equal(d.generatedAt, "2026-11-23T00:00:00Z");
});

test("a page reads its links as headings from its own end, what it is for first", () => {
  const rule = page(listData(bakery(), ""), "rule:late-orders-move-to-next-bake");
  assert.equal(rule.leadKind, "statement");
  const headings = rule.sections.map((s) => s.heading);
  assert.ok(headings.indexOf("Applies to") < headings.indexOf("Enforced in"));
  assert.ok(rule.whys && rule.whys.length > 0);
});

test("a known-false link shows as known false on both ends and never as a working link", () => {
  const d = listData(bakery(), "");
  for (const id of ["implementation:legacy-cutoff-check", "rule:late-orders-move-to-next-bake"]) {
    const p = page(d, id);
    assert.equal(p.falseLinks.length, 1);
    const listed = p.sections.flatMap((s) => s.items.map((i) => i.id));
    assert.ok(!listed.includes(p.falseLinks[0].other), `${id} lists its known-false link as a working one`);
  }
  assert.equal(d.knownFalse.length, 3);
});

test("objectives and personas have no why; they say who or what sits beside them instead", () => {
  const d = listData(bakery(), "");
  const objective = page(d, "objective:bake-what-sells");
  assert.equal(objective.whys, null);
  assert.deepEqual(objective.derived.map((s) => s.heading), ["People it serves"]);
  const persona = d.pages.find((p) => p.type === "persona" && p.derived.length)!;
  assert.equal(persona.whys, null);
  assert.equal(persona.derived[0].heading, "Objectives their work advances");
});

test("a report that the map doesn't match shows on the node it is about", () => {
  const p = page(listData(bakery(), ""), "rule:promise-two-hour-windows");
  assert.ok(p.questions.some((q) => q.kind === "Doesn't match"));
});

test("the map file carries the List view, with #list links between the two", () => {
  const html = renderMap(bakery());
  assert.ok(html.includes('id="listview"'));
  assert.ok(html.includes('id="view-list"'));
  assert.ok(!html.includes('id="terms"'));
  assert.ok(html.includes(`class="aspage" href="#list/`));
  assert.ok(!/__ORBIT_[A-Z_]+__/.test(html));
});

test("the demo buttons are off unless asked for", () => {
  const g = bakery();
  assert.equal(listData(g, "2026-11-25T00:00:00Z").calls, null);
  const d = listData(g, "2026-11-25T00:00:00Z", { mode: "demo" });
  assert.equal(d.calls?.mode, "demo");
  const item = d.pages.flatMap((p) => p.sections.flatMap((s) => s.items))[0];
  assert.ok(item.link.from && item.link.type && item.link.to, "each linked item says which link it is, for its buttons");
  assert.match(renderMap(g, undefined, { mode: "demo" }), /"calls":\{"mode":"demo"/);
  assert.match(renderMap(g), /"calls":null/);
});
