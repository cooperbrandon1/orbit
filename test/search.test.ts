import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXAMPLE, fixtureGraph } from "./helpers.js";
import { agendaMarkdown } from "../src/commands.js";
import { Graph } from "../src/graph.js";
import { pagesData } from "../src/pages.js";
import { load } from "../src/load.js";
import { rank, search, searchText, type Entry, type Ranked } from "../src/search.js";
import { templatePath } from "../src/viz.js";

const bakery = () => new Graph(load(EXAMPLE));
const ids = (q: string) => search(bakery(), q).map((h) => h.node.id);

test("a question typed as a sentence finds what it is about", () => {
  assert.deepEqual(ids("how does a wholesale buyer change an order after the cutoff"), ["use_case:place-standing-order", "rule:standing-changes-after-cutoff"]);
  assert.equal(ids("what happens when an order is late")[0], "rule:late-orders-move-to-next-bake");
  assert.equal(ids("who gets the Monday spreadsheet")[0], "implementation:report-mailer");
});

test("endings, accents and the name of a file don't get in the way", () => {
  const e = (id: string, title: string, body = ""): Entry => ({ id, title, names: [], body });
  const first = (entries: Entry[], q: string) => rank(entries, q)[0]?.id;
  assert.equal(first([e("a", "Charge the card"), e("b", "Bake bread")], "charging cards"), "a");
  assert.equal(first([e("a", "Cancel an order"), e("b", "Bake bread")], "cancelled"), "a");
  assert.equal(first([e("a", "Pricing policies"), e("b", "Bake bread")], "price policy"), "a");
  assert.equal(first([e("a", "Café accounts"), e("b", "Bake bread")], "cafe"), "a");
  assert.equal(first([e("a", "x", "see inc_dates.asp"), e("b", "Bake bread")], "inc_dates.asp"), "a");
  assert.equal(first([e("a", "x", "GetBusinessDay()"), e("b", "Bake bread")], "business"), "a");
});

test("a near miss says what it lacks, and everything with every word comes before it", () => {
  const g = bakery();
  const near = search(g, "wholesale cutoff penalties");
  assert.ok(near.length && near.every((h) => h.missing.length), "nothing on the map has all three");
  assert.match(searchText(g, "wholesale cutoff penalties"), /^Nothing has every word of "wholesale cutoff penalties"\. The closest/);
  assert.match(searchText(g, "wholesale cutoff penalties"), /Doesn't mention: .*penalties/);
  const mixed = search(g, "how does a wholesale buyer change an order after the cutoff").map((h) => h.missing);
  assert.deepEqual(mixed, [[], ["wholesale"]]);
  assert.equal(searchText(g, "zeppelin"), 'Nothing matches "zeppelin".');
});

test("a word everything shares doesn't bring in everything", () => {
  const entries = [...Array(20)].map((_, i): Entry => ({ id: `o${i}`, title: `Order ${i}`, names: [], body: "" }));
  const hits = rank([...entries, { id: "tax", title: "Tax on gift wrap", names: [], body: "" }], "order gift wrap tax");
  assert.deepEqual(hits.map((h) => h.id), ["tax"]);
});

test("an agenda is only written for a topic the map has; otherwise it offers the closest", () => {
  const md = agendaMarkdown(bakery(), "late order penalties");
  assert.match(md, /^Nothing on the map matches "late order penalties"\. The closest: Late orders move to the next bake day \(`rule:late-orders-move-to-next-bake`\)/);
  assert.match(agendaMarkdown(fixtureGraph(), "zeppelin"), /^Nothing on the map matches "zeppelin"\. Otherwise start the interview from scratch/);
});

test("the search box ranks the way orbit search does", () => {
  // The page can't import TypeScript, so it keeps its own copy of these lines. This runs that copy against rank.
  const html = readFileSync(templatePath("pages.html"), "utf8");
  const page = new Function(`${html.slice(html.indexOf("// ---- rank"), html.indexOf("// ---- end of rank"))}\nreturn rank;`)() as (e: Entry[], q: string, limit?: number) => Ranked[];
  const entries = pagesData(bakery(), "2026-12-24").pages.map((p): Entry => ({ id: p.id, title: p.title, names: p.names, body: `${p.lead} ${p.summary ?? ""}` }));
  for (const q of ["cutoff", "how does a wholesale buyer change an order after the cutoff", "charging cards", "POS", "café prices", "inc_dates.asp", "who is it for", "zeppelin", ""])
    assert.deepEqual(page(entries, q, 25), rank(entries, q, 25), q);
});
