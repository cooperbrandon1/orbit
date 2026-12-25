import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { EXAMPLE, memRepo } from "./helpers.js";
import { applyAnswer, applyAnswers } from "../src/answer.js";
import { doingAbout } from "../src/decisions.js";
import { Graph } from "../src/graph.js";
import { load, type Repo } from "../src/load.js";
import { pagesData, sentences } from "../src/pages.js";
import { validate } from "../src/validate.js";
import { renderMap, templatePath } from "../src/viz.js";
import { parse } from "yaml";
import { join } from "node:path";

const bakery = () => new Graph(load(EXAMPLE));
const page = (d: ReturnType<typeof pagesData>, id: string) => d.pages.find((p) => p.id === id)!;
const HTML = readFileSync(templatePath("pages.html"), "utf8");
/** Lines the page keeps between two marks, because it can't import TypeScript. */
const between = (from: string, to: string) => HTML.slice(HTML.indexOf(from), HTML.indexOf(to));
const disk = (p: string) => readFileSync(join(EXAMPLE, p), "utf8");
/** The example with some files changed, as a commit would leave it. */
const changed = (files: Map<string, string>): Repo => {
  const repo = load(EXAMPLE), docs = new Map(repo.nodes.map((n) => [n.file, parse(disk(n.file))]));
  const extra = Object.fromEntries([...repo.gaps.map((x) => x.file), ...repo.nodes.flatMap((n) => (n.reading ? [n.reading.file] : [])), "orbit.config.yaml"].map((f) => [f, disk(f)]));
  for (const [f, t] of files) if (f.startsWith("nodes/")) docs.set(f, parse(t)); else extra[f] = t;
  return memRepo([...docs.values()], extra);
};

test("there is a page for every node, and every item on a page is a real node", () => {
  const g = bakery();
  const d = pagesData(g, "2026-11-23T00:00:00Z");
  assert.equal(d.pages.length, g.nodes.length);
  for (const p of d.pages) for (const s of p.sections) for (const it of s.items) assert.ok(g.byId.has(it.id), `${p.id} lists ${it.id}`);
  assert.equal(d.generatedAt, "2026-11-23T00:00:00Z");
});

test("a page reads its links as headings from its own end, what it is for first", () => {
  const rule = page(pagesData(bakery(), ""), "rule:late-orders-move-to-next-bake");
  assert.equal(rule.leadKey, "statement");
  const headings = rule.sections.map((s) => s.heading);
  assert.ok(headings.indexOf("Applies to") >= 0 && headings.indexOf("Applies to") < headings.indexOf("Followed in"));
  const objective = page(pagesData(bakery(), ""), "objective:bake-what-sells");
  assert.equal(objective.sections.at(-1)!.heading, "People it serves");
});

test("what was read from the code has no name on it, and what people said does", () => {
  const d = pagesData(bakery(), "");
  for (const p of d.pages.filter((p) => ["implementation", "integration"].includes(p.type))) assert.deepEqual([p.id, p.backers, p.state], [p.id, [], null]);
  const code = page(d, "implementation:classic-dates");
  assert.equal(code.read, "2026-12-24");
  assert.equal(code.does!.length, 4, "a line for each thing it does");
  assert.deepEqual(page(d, "rule:refund-before-bake").backers.map((b) => b.by), ["priya", "jon"]);
  // Read out of the code, and nobody has said it: a rule to keep as it is.
  assert.deepEqual([page(d, "rule:big-preorders-need-a-manager").state, page(d, "rule:big-preorders-need-a-manager").backers], ["guess", []]);
  assert.equal(page(d, "rule:points-expire-after-inactivity").state, "old");
});

test("a summary reads as a line for each thing the code does", () => {
  assert.deepEqual(sentences("Prints labels. Takes the allergens from the recipe (Recipe.cs). Closes at 3 a.m. store time."), ["Prints labels.", "Takes the allergens from the recipe (Recipe.cs).", "Closes at 3 a.m. store time."]);
});

test("what the code doesn't say is on the page about it, in words that stand alone", () => {
  const d = pagesData(bakery(), "");
  assert.ok(d.asks.some((q) => q.kind === "Doesn't match" && q.about.includes("use_case:plan-daily-bake")));
  for (const q of d.asks) assert.doesNotMatch(q.ask, /Seen in|code:/, q.ask);
  assert.ok(d.settled.some((q) => /holidays/.test(q.ask) && q.says.startsWith("No.")));
});

test("the map is one file: the pages, the System view, one bar over both, and scripts that parse", () => {
  const html = renderMap(bakery());
  assert.ok(!/__ORBIT_[A-Z_]+__/.test(html));
  assert.deepEqual([...html.matchAll(/data-nav="([a-z]+)">([^<]+)</g)].map((m) => m.slice(1)), [["people", "People"], ["apps", "Apps"], ["questions", "Questions"], ["system", "System"]]);
  assert.ok(html.includes('id="pages"') && html.includes('id="sky"'));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 3);
  for (const s of scripts) assert.doesNotThrow(() => new Script(s));
});

test("without test results the pages say nothing about tests", () => {
  const g = bakery();
  assert.equal(pagesData(g, "").tests, false);
  const d = pagesData(g, "", { results: [{ useCase: "use_case:close-month", passed: true, on: "2026-12-23" }] });
  assert.equal(d.tests, true);
  assert.deepEqual(d.uses.filter((u) => u.results.length).map((u) => u.id), ["use_case:close-month"]);
  assert.equal(pagesData(g, "", { results: [] }).tests, true, "tests ran, and none of them covers anything here");
});

test("--focus opens the file on one node, and the words on the page aren't the model's", () => {
  const g = bakery();
  assert.match(renderMap(g, { focus: "rule:late-orders-move-to-next-bake" }), /"focus":"rule:late-orders-move-to-next-bake"/);
  // What the page writes itself, without the scripts' own names: "code", "third party", "person", never the YAML's words.
  const words = HTML.match(/(?<=>)[A-Z][^<>`${}]+(?=<)/g) ?? [];
  assert.ok(words.length > 20);
  assert.deepEqual(words.filter((w) => /\b(implementation|integration|contradicted|persona|node|gap|inferred|realizes)\b/i.test(w)), []);
});

test("every rule in the pages' styles is for the pages, so none of it touches System", () => {
  const css = HTML.slice(HTML.indexOf("<style>") + 7, HTML.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith("@") && !/^(from|to|\d+%)/.test(s));
  assert.ok(selectors.length > 150);
  assert.deepEqual(selectors.flatMap((s) => s.split(/,(?![^(]*\))/)).map((s) => s.trim()).filter((s) => !/^(\.pages|\.toast|(\[data-going="(back|left|right)"\])?::view-transition)/.test(s)), []);
});

// ------------------------------------------------------------ what the reader picks, on the page and once it is written down

test("what the code does about a rule changes with a pick the same way on the page as on the map", () => {
  const g = bakery(), d = pagesData(g, "");
  const state = (mine: unknown) => new Function("decisions", "pickOf", `${between("// ---- what the code does about a rule", "// ---- end of what the code does")}\nreturn doing;`)(d.decisions, (x: { id: string; answer: { option: number } | null }) => (mine as Record<string, unknown>)[x.id] ?? (x.answer ? { side: x.answer.option } : null)) as (x: unknown) => string;
  const now = state({});
  for (const [rule, xs] of Object.entries(d.rules)) for (const x of xs) assert.equal(now(x), x.state, `${rule} ${x.code}`);
  let tried = 0;
  for (const q of d.decisions.filter((x) => x.rule && !x.answer))
    q.sides.forEach((_, side) => {
      const after = new Graph(changed(applyAnswer(g.repo, disk, q.id, { by: "rosa", on: "2026-12-24", option: side + 1 }).files));
      const want = new Map(doingAbout(after, after.byId.get(q.rule!)!).map((x) => [x.code.id, x.state])), picked = state({ [q.id]: { side } });
      for (const x of d.rules[q.rule!].filter((x) => x.decision === q.id)) assert.equal(picked(x), want.get(x.code), `${q.id}, side ${side + 1}, ${x.code}`);
      tried++;
    });
  assert.ok(tried >= 6);
});

test("answers copied from the page can be written down as they are, and leave the map without errors", () => {
  const g = bakery(), d = pagesData(g, "");
  const mine = {
    name: "Rosa",
    picks: { "gap:standing-change-starts": { side: 0 }, "gap:delivery-window": { side: 1, why: "Drivers can't hold two hours: \"too long\", they say." }, "gap:price-reaches": { side: -1, says: "Every invoice, and orders from the next day" } },
    whys: { "gap:why-set-store-cutoff": {}, "gap:why-schedule-staff": { says: "Bakers cost the most, so we only bring them in when there's a bake." } },
    remarks: [{ about: "use_case:plan-daily-bake", app: "app:recipe-book", happens: "They read the recipe off a card." }, { about: "use_case:pay-at-counter", why: "People still walk in." }, { about: "rule:top-up-to-par", says: "Four bake days, not three." }],
  };
  const block = new Function("D", "mine", "decisions", "reasons", "today", `${between("// ---- what gets copied", "// ---- end of what gets copied")}\nreturn block();`)(d, mine, d.decisions, d.reasons, () => "2026-12-24") as string;
  const w = applyAnswers(g.repo, disk, block, "2026-12-25");
  const after = changed(w.files), gap = (id: string) => after.gaps.find((x) => x.id === id)!;
  assert.deepEqual(validate(after).filter((p) => p.level === "error"), []);
  assert.deepEqual([gap("gap:standing-change-starts").answer, gap("gap:delivery-window").answer].map((a) => [a!.option, a!.by, a!.on]), [[1, "rosa", "2026-12-24"], [2, "rosa", "2026-12-24"]]);
  assert.equal(gap("gap:delivery-window").answer!.why, mine.picks["gap:delivery-window"].why);
  assert.equal(after.nodes.find((n) => n.id === "rule:promise-two-hour-windows")!.fields.statement, "Deliveries are promised as a 90-minute window, never an exact time.");
  assert.equal(after.nodes.find((n) => n.id === "rule:price-reaches")!.fields.statement, "Every invoice, and orders from the next day.");
  assert.deepEqual([gap("gap:why-set-store-cutoff").answer!.agreed, gap("gap:why-schedule-staff").answer!.agreed], [true, undefined], "a yes to a guess is written down as that");
  assert.equal(gap("gap:plan-daily-bake-not-what-happens").kind, "report");
  assert.equal(gap("gap:why-pay-at-counter").answer!.says, "People still walk in.");
  // The same block pasted twice changes nothing more.
  assert.match(w.message, /^8 answers from rosa\n/);
});
