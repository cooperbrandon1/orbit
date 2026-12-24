import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, cpSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { stringify, parse } from "yaml";
import { fixtureGraph, fixture, memRepo, persona, FIXTURE, EXAMPLE } from "./helpers.js";
import { coverage } from "../src/coverage.js";
import { scopeOf } from "../src/scope.js";
import { agendaMarkdown, contextMarkdown, questions } from "../src/commands.js";
import { search } from "../src/search.js";
import { affected, affectedMarkdown } from "../src/affected.js";
import { diffAgainst, diffRepos } from "../src/diff.js";
import { pagesData } from "../src/pages.js";
import { renderMap } from "../src/viz.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { validate } from "../src/validate.js";
import { survey, surveyText } from "../src/survey.js";
import { parity, parityText } from "../src/parity.js";
import { drift, driftText } from "../src/drift.js";
import { today } from "../src/today.js";

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));

test("coverage finds dark code, orphans, unenforced rules and known false", () => {
  const c = coverage(fixtureGraph());
  assert.deepEqual(c.darkCode, ["implementation:old-tax"]);
  assert.deepEqual(c.orphanedUseCases, ["use_case:gift-wrap"]);
  assert.deepEqual(c.orphanedObjectives, ["objective:open-abroad"]);
  assert.deepEqual(c.unenforcedRules, ["rule:wrap-fee"]);
  assert.equal(c.codeToPersona.percent, 67);
  assert.equal(c.contradictions.length, 1);
  assert.equal(c.contradictions[0].note, "Uses the billing address.");
});

test("the bakery example keeps its known numbers", () => {
  const c = coverage(new Graph(load(EXAMPLE)));
  assert.equal(c.codeToPersona.percent, 97);
  assert.deepEqual(c.darkCode, ["implementation:nightly-cleanup"]);
  assert.deepEqual([c.read.hit, c.read.total], [27, 28], "the weekly box isn't built, so there is nothing to read");
  assert.deepEqual([c.decided.hit, c.decided.total], [3, 11]);
  assert.deepEqual(c.orphanedUseCases, ["use_case:subscribe-weekly-box"]);
  assert.deepEqual(c.orphanedObjectives, ["objective:open-a-third-store"]);
  assert.deepEqual(c.unenforcedRules, []);
  // Known false is what is left of a side nobody picked.
  assert.equal(c.contradictions.length, 0);
  assert.deepEqual([...new Set(c.wrong.map((w) => w.code.id))].sort(), ["implementation:classic-dates", "implementation:legacy-cutoff-check", "implementation:legacy-points-calc", "implementation:month-end-export", "implementation:price-book-pages", "implementation:report-mailer", "implementation:trade-desk-invoices"]);
});

test("scope gathers the rules, terms, people and objectives around code", () => {
  const s = scopeOf(fixtureGraph(), ["implementation:checkout-api"]);
  assert.deepEqual(s.rules.map((r) => r.id), ["rule:tax-at-checkout"]);
  assert.deepEqual(s.concepts.map((c) => c.id), ["concept:delivery-address"]);
  assert.deepEqual(s.personas.map((p) => p.id), ["persona:shopper"]);
  assert.deepEqual(s.objectives.map((o) => o.id), ["objective:sell-more"]);
  assert.equal(s.contradictions.length, 1, "the old helper's false claim touches the rule in scope");
});

test("context puts known-false claims before the rules an agent must follow", () => {
  const md = contextMarkdown(fixtureGraph(), ["implementation:checkout-api"]);
  const f = md.indexOf("## Known false"), r = md.indexOf("## Rules that apply");
  assert.ok(f > 0 && r > f);
  assert.match(md, /Old tax helper does not enforce Tax is added at checkout/);
  assert.match(md, /\*\*Single source\*\*.* Tax is added at checkout/);
});

test("context gives what the code is tied to in full and only names what it reaches through dependents", () => {
  const md = contextMarkdown(new Graph(load(EXAMPLE)), ["implementation:preorder-api"]);
  const rules = md.slice(md.indexOf("## Rules that apply"), md.indexOf("## Concepts"));
  assert.match(rules, /Late orders move to the next bake day/);
  assert.doesNotMatch(rules, /two-hour delivery windows/, "a rule on another feature is not handed over as if it applied here");
  assert.match(md.slice(md.indexOf("## Also reached")), /use_case:plan-daily-bake/);
  // A shared library is tied to nothing itself, so everything it reaches still comes in full.
  assert.match(contextMarkdown(fixtureGraph(), ["implementation:price-lib"]), /## Rules that apply[\s\S]*Tax is added at checkout/);
});

test("code shared by many use cases gets the rules it has a part in, and is told who follows the others", () => {
  const g = new Graph(load(EXAMPLE));
  const md = contextMarkdown(g, ["implementation:preorder-api"]);
  const others = md.slice(md.indexOf("## Rules other code follows here"), md.indexOf("## Also reached"));
  assert.match(others, /- Promise two-hour delivery windows \(`rule:promise-two-hour-windows`\): Order tracking page, Route planner/);
  assert.doesNotMatch(md, /How long is a delivery window/, "it takes no side in this, so it needn't wait for the answer");
  // Asked about the use case, every rule on it comes in full, and so does everything to decide on it.
  const use = contextMarkdown(g, ["use_case:track-order"]);
  assert.match(use, /Promise two-hour delivery windows: Deliveries are promised as a two-hour window/);
  assert.match(use, /How long is a delivery window/);
  // A pull request is told the same way.
  const a = affected(g, ["src/Orders/Data/OrderRepository.cs"], "bakery-orders").governedBy.map((r) => r.id);
  assert.ok(a.includes("rule:late-orders-move-to-next-bake") && !a.includes("rule:promise-two-hour-windows"), a.join(" "));
  // What a library does is what the code that builds it in does.
  assert.ok(scopeOf(g, ["implementation:price-book-pages"]).direct.rules.some((r) => r.id === "rule:tier-from-eight-week-volume"));
});

test("trace lists the shortest paths first", () => {
  const paths = new Graph(load(EXAMPLE)).pathsUp("implementation:preorder-api");
  assert.ok(paths.some((p) => p.join() === "implementation:preorder-api,use_case:place-preorder,persona:online-customer"));
  assert.equal(paths[0].length, 3);
  for (let i = 1; i < paths.length; i++) assert.ok(paths[i].length >= paths[i - 1].length);
});

test("coverage separates what the map claims from what it can vouch for", () => {
  const c = coverage(fixtureGraph());
  assert.equal(c.codeToPersona.hit, 2, "the checkout API, and the price library through a proposed link");
  assert.deepEqual([c.reviewed.hit, c.reviewed.total], [3, 8], "what was read from code or is a third party needs nobody to vouch for it");
});

test("affected separates what code delivers from what it reaches through dependents", () => {
  const g = fixtureGraph();
  const a = affected(g, ["src/Price/format.ts", "docs/readme.md"]);
  assert.deepEqual(a.code.map((c) => c.node.id), ["implementation:price-lib"]);
  assert.deepEqual(a.delivered, []);
  assert.deepEqual(a.reached.map((n) => n.id), ["use_case:check-out"]);
  assert.deepEqual(a.unmapped, ["docs/readme.md"]);
  const b = affected(g, ["src/Checkout/Pay.ts"]);
  assert.deepEqual(b.delivered.map((n) => n.id), ["use_case:check-out"]);
  assert.deepEqual(b.governedBy.map((n) => n.id), ["rule:tax-at-checkout"]);
  assert.deepEqual(affected(g, ["src/Checkout/Pay.ts"], "other-repo").code, []);
});

test("the pull request comment leads with known false, then delivered, then governing rules", () => {
  const md = affectedMarkdown(fixtureGraph(), affected(fixtureGraph(), ["src/Legacy/Tax.cs", "src/Checkout/Pay.ts"]));
  const warn = md.indexOf("[!WARNING]"), del = md.indexOf("#### Directly delivered"), gov = md.indexOf("#### Governed by");
  assert.ok(warn > 0 && del > warn && gov > del, md);
});

test("context gives a rule's condition and the definition of every term it is handed, linked or not", () => {
  const said = { author: "ana", sources: ["interview:one"] };
  const g = new Graph(memRepo([
    { id: "use_case:order", type: "use_case", title: "Order a cake", status: "proposed", summary: "Someone picks a tier cake and a bake-day.", review: said },
    { id: "rule:notice", type: "rule", title: "Two days of notice", status: "proposed", statement: "Cakes are ordered two days ahead.", applies_when: "It has fondant.", review: said, links: [{ to: "use_case:order", type: "constrains", status: "proposed" }] },
    { id: "concept:tier-cake", type: "concept", title: "Tier cake", status: "proposed", definition: "A cake of two or more layers on stands.", review: said },
    { id: "concept:bake-day", type: "concept", title: "Bake day", status: "proposed", definition: "A day the ovens run.", review: said },
    { id: "concept:fondant", type: "concept", title: "Sugar paste", also_called: ["fondant"], status: "proposed", definition: "Icing rolled out in a sheet.", review: said },
    { id: "concept:cake", type: "concept", title: "Order a cake box", status: "proposed", definition: "Packaging.", review: said },
    { id: "concept:old", type: "concept", title: "Notice", status: "contradicted", definition: "Wrong.", notes: "Nobody says this.", review: said },
  ]));
  const md = contextMarkdown(g, ["use_case:order"]);
  assert.match(md, /Two days of notice: Cakes are ordered two days ahead\.\n {2}- Applies when: It has fondant\./);
  const terms = md.slice(md.indexOf("## Concepts"), md.indexOf("## Who and why"));
  assert.deepEqual([...terms.matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]), ["Bake day", "Sugar paste", "Tier cake"]);
  const warned = validate(g.repo).filter((p) => p.message.startsWith("No rule or code links to this concept")).map((p) => p.id);
  assert.deepEqual(warned, ["concept:cake", "concept:old"], "a term used by name is in use");
});

test("search ranks title matches first", () => {
  const hits = search(fixtureGraph(), "tax");
  assert.equal(hits[0].node.title.toLowerCase().startsWith("tax"), true);
  assert.ok(hits.some((h) => h.node.id === "integration:taxly"));
  assert.deepEqual(search(fixtureGraph(), "nothing-like-this"), []);
});

test("questions include recorded gaps and the ones the map's shape raises", () => {
  const qs = questions(fixtureGraph());
  const kinds = new Set<string>(qs.map((q) => q.kind));
  for (const k of ["Open question", "Single source", "Dark code", "Nothing implements", "Nothing advances", "Unenforced rule"]) assert.ok(kinds.has(k), k);
  assert.ok(qs.some((q) => q.routeTo === "cy" && q.text.includes("gift wrap")));
});

test("an agenda on a topic stays on that topic and can be filtered by person", () => {
  const md = agendaMarkdown(fixtureGraph(), "gift wrap", "cy");
  assert.match(md, /gift wrap offered on orders sent abroad/);
  assert.doesNotMatch(md, /Old tax helper/);
  assert.match(agendaMarkdown(fixtureGraph(), "zzz-no-match"), /Nothing on the map matches/);
});

// ------------------------------------------------------------ a code repo against the map

test("a survey starts from what the map expects, then lists what is gone and what the map does not know", () => {
  const g = fixtureGraph();
  const s = survey(g, ["README.md", "src/Checkout/Pay.ts", "src/Price/format.ts", "src/Reports/Daily.cs", "src/Reports/Monthly.cs"], "shop");
  assert.deepEqual(s.wanting.useCases.map((n) => n.id), ["use_case:gift-wrap"]);
  assert.deepEqual(s.wanting.rules.map((n) => n.id), ["rule:wrap-fee"]);
  assert.deepEqual(s.gone.map((x) => x.node.id), ["implementation:old-tax"]);
  assert.deepEqual(s.mapped.map((x) => [x.node.id, x.traces]), [["implementation:checkout-api", true], ["implementation:price-lib", true]]);
  assert.deepEqual(s.unmapped.map((u) => [u.dir, u.files]), [["src/Reports/", 2], ["(top level)", 1]]);
  const text = surveyText(g, s);
  assert.ok(text.indexOf("Start here") < text.indexOf("Not on the map"), "the business comes before the code");
  assert.deepEqual(survey(g, ["src/Checkout/Pay.ts"], "other-repo").gone, [], "code named for another repo is not called gone");
  const empty = new Graph(memRepo([]));
  assert.match(surveyText(empty, survey(empty, ["src/a.ts"])), /Nothing is on the map yet about what people do here\. Read it out of the code/);
});

const code = (slug: string, repo: string, links: Record<string, unknown>[] = [], more: Record<string, unknown> = {}) => ({
  id: `implementation:${slug}`,
  type: "implementation",
  title: slug,
  status: "proposed",
  summary: "Code.",
  repo,
  paths: [`${slug}/**`],
  review: { author: "dev" },
  links,
  ...more,
});

test("parity counts business knowledge carried from one system to another, not files", () => {
  const rule = (slug: string) => ({ id: `rule:${slug}`, type: "rule", title: slug, status: "proposed", statement: "It holds.", review: { author: "ana" } });
  const g = new Graph(memRepo([
    persona(),
    { id: "use_case:pay", type: "use_case", title: "pay", status: "proposed", summary: "Pay.", review: { author: "ana" } },
    rule("tax"),
    rule("rounding"),
    { id: "integration:bank", type: "integration", title: "bank", status: "proposed", summary: "A bank.", review: { author: "dev" } },
    { id: "app:till", type: "app", title: "Till", status: "proposed", summary: "The old till.", review: { author: "ana" } },
    { id: "database:till", type: "database", title: "Till database", status: "proposed", summary: "Its sales.", review: { author: "ana" } },
    code("old-pay", "old", [
      { to: "app:till", type: "part_of", status: "proposed" },
      { to: "database:till", type: "uses", status: "proposed" },
      { to: "use_case:pay", type: "realizes", status: "proposed" },
      { to: "rule:tax", type: "enforces", status: "proposed" },
      { to: "integration:bank", type: "depends_on", status: "proposed" },
    ]),
    code("old-round", "old", [{ to: "rule:rounding", type: "enforces", status: "contradicted", note: "Rounds down." }]),
    code("new-pay", "new", [{ to: "use_case:pay", type: "realizes", status: "proposed" }]),
  ]));
  const p = parity(g, "old", "new");
  assert.deepEqual(p.carried.map((r) => r.node.id), ["use_case:pay"]);
  assert.deepEqual(p.missing.map((r) => r.node.id), ["rule:tax"], "the old app and its database aren't knowledge to carry over");
  assert.deepEqual(p.knownFalse.map((k) => k.node.id), ["rule:rounding"]);
  assert.deepEqual(p.thirdParties.map((n) => n.id), ["integration:bank"]);
  const text = parityText(g, p);
  assert.match(text, /old → new: 1 of 2 carried over/);
  assert.ok(text.indexOf("Known false in old") < text.indexOf("Not carried over yet"));
  assert.match(text, /Carried over \(1\):\n {2}pay \(Use case, Unreviewed\): old-pay → new-pay/);
  assert.match(parityText(g, parity(g, "nowhere", "new")), /^No code on the map has `repo: nowhere`\. Repos on the map: new, old\.$/);
  const start = parityText(g, parity(g, "old", "newer"));
  assert.match(start, /^old → newer: 0 of 2 carried over\nNo code on the map has `repo: newer` yet\. If it should, check the spelling\. Repos on the map: new, old\.\n/);
  assert.match(start, /Not carried over yet \(2\):\n {2}tax \(Rule, Unreviewed\): in old by old-pay\n {2}pay \(Use case, Unreviewed\)/, "the first use case of a rewrite is picked from this list");
});

test("drift reports code changed after the day its knowledge was checked, and what rests on it", () => {
  const rule = { id: "rule:tax", type: "rule", title: "tax", status: "proposed", statement: "It holds.", review: { author: "ana" } };
  const checked = (at?: string) => ({ status: "confirmed", review: { author: "dev", reviewed_by: ["ben"], sources: ["code:shop"], verified_at: at } });
  const g = new Graph(memRepo([
    rule,
    code("pay", "shop", [{ to: "rule:tax", type: "enforces", status: "proposed" }], checked("2026-03-01")),
    code("ship", "shop", [], checked("2026-03-01")),
    code("mail", "shop", [], checked()),
  ]));
  const commits = [
    { date: "2026-04-02", files: ["pay/Tax.cs", "docs/x.md"] },
    { date: "2026-03-01", files: ["ship/Label.cs"] }, // the day it was checked: taken as the commit that was checked
    { date: "2026-02-01", files: ["ship/Label.cs"] },
  ];
  const d = drift(g, () => commits);
  assert.deepEqual(d.changed.map((r) => [r.node.id, r.commits, r.last, r.files]), [["implementation:pay", 1, "2026-04-02", ["pay/Tax.cs"]]]);
  assert.deepEqual(d.changed[0].rests.map((n) => n.id), ["rule:tax"]);
  assert.deepEqual(d.undated.map((n) => n.id), ["implementation:mail"]);
  assert.match(driftText(g, d), /Re-check what rests on it: tax \(Unreviewed\)/);
});

test("code read at a commit is compared exactly, and code read from another copy is told apart", () => {
  const at = (slug: string, verified_at: string, status = "proposed") => code(slug, "shop", [{ to: "use_case:order", type: "realizes", status: "proposed" }], { status, review: { author: "sam", ...(status === "confirmed" ? { reviewed_by: ["ben"], sources: ["code:shop"] } : {}), verified_at } });
  const steps = [{ id: "pay", title: "Pay", evidence: "inferred", code: ["code:shop/pay/Card.cs"] }];
  const g = new Graph(memRepo([
    { id: "use_case:order", type: "use_case", title: "Order a cake", status: "proposed", summary: "s", review: { author: "ana" }, steps },
    at("pay", "2026-03-01@aaaaaaa"), at("ship", "2026-03-01@aaaaaaa"), at("mail", "2026-03-05@BBBBBBB"), at("print", "2026-03-05@bbbbbbb"), at("scan", "2026-03-09@ccccccc"), at("till", "2026-03-01"),
  ]));
  const asked: string[] = [];
  const copies: Record<string, { files: string[]; commits: { date: string; files: string[] }[]; elsewhere?: string[] }> = {
    // Same day as it was read, and the ship change was undone again: only the content counts.
    aaaaaaa: { files: ["pay/Card.cs", "pay/Tax.cs"], commits: [{ date: "2026-03-02", files: ["pay/Card.cs", "ship/Label.cs"] }, { date: "2026-03-01", files: ["pay/Tax.cs", "ship/Label.cs"] }] },
    bbbbbbb: { files: ["mail/Send.cs"], commits: [], elsewhere: ["staging"] },
  };
  const d = drift(g, () => [{ date: "2026-03-01", files: ["till/Open.cs"] }], "shop", (c) => (asked.push(c), copies[c]));
  assert.deepEqual(asked.sort(), ["aaaaaaa", "bbbbbbb", "ccccccc"], "each commit is looked up once");
  assert.deepEqual(d.changed.map((r) => [r.node.id, r.at, r.commits, r.last, r.elsewhere]), [["implementation:pay", "aaaaaaa", 2, "2026-03-02", undefined], ["implementation:mail", "bbbbbbb", 0, undefined, ["staging"]]]);
  assert.deepEqual([d.checked, d.unknown.map((u) => u.at)], [5, ["ccccccc"]]);
  const text = driftText(g, d);
  assert.match(text, /^Code changed since the map was last checked against it \(1 of 5\):\n\npay .*\n {2}checked 2026-03-01 at aaaaaaa; 2 commits since, latest 2026-03-02\n {2}pay\/Card\.cs, pay\/Tax\.cs\n.*\n {2}Steps in those files: Order a cake: 1\. Pay\n\n/);
  assert.match(text, /Read from another copy of the code, and different in this one \(1 of 5\)\. .*\n\nmail .*\n {2}read 2026-03-05 at bbbbbbb, which is on staging and not in this copy\n {2}mail\/Send\.cs/);
  assert.match(text, /Not compared, read at a commit this repo doesn't have \(1\): scan at ccccccc\n/);
});

test("validate says when the day code was read isn't one drift can use", () => {
  const said = (verified_at: string) => validate(memRepo([code("pay", "shop", [], { review: { author: "sam", verified_at } })])).filter((p) => /verified_at/.test(p.message)).map((p) => p.level);
  assert.deepEqual([said("2026-12-20"), said("2026-12-20@3f2a9c1"), said("2026-12-20@staging"), said("last week")], [[], [], ["warning"], ["warning"]]);
});

test("drift says when it compared nothing, instead of that nothing changed", () => {
  const g = new Graph(memRepo([code("pay", "shop"), code("mail", "shop", [], { status: "confirmed", review: { author: "dev", reviewed_by: ["ben"], sources: ["code:shop"] } })]));
  const text = driftText(g, drift(g, () => [{ date: "2026-04-02", files: ["pay/Tax.cs"] }]));
  assert.match(text, /^Nothing was compared: no code on the map says when it was last checked/);
  assert.match(text, /Not compared, with no `review\.verified_at` \(2\): mail, pay/);
  assert.doesNotMatch(text, /No code has changed/);
  assert.match(driftText(g, drift(g, () => [], "elsewhere")), /^Nothing was compared: no code on the map with `paths` is in this repo\./);
});

test("drift names the steps that run in the files that changed", () => {
  const steps = [{ id: "pick", title: "Pick a cake", code: ["code:shop/pay/Pick.cs"] }, { id: "pay", title: "Pay", evidence: "inferred", code: ["code:shop/pay/Card.cs#Charge"] }];
  const g = new Graph(memRepo([
    code("pay", "shop", [{ to: "use_case:order", type: "realizes", status: "proposed" }], { review: { author: "sam", verified_at: "2026-03-01" } }),
    { id: "use_case:order", type: "use_case", title: "Order a cake", status: "proposed", summary: "s", review: { author: "ana" }, steps },
  ]));
  assert.match(driftText(g, drift(g, () => [{ date: "2026-04-02", files: ["pay/Card.cs"] }])), /Steps in those files: Order a cake: 2\. Pay/);
});

test("a use case is read again when a file its steps run in has changed, and only then", () => {
  const order = (reading: string) => ({ "read/order.yaml": reading });
  const docs = [code("pay", "shop"), { id: "use_case:order", type: "use_case", title: "Order a cake", status: "proposed", summary: "s", review: { author: "ana" } }];
  const steps = "steps:\n  - id: pick\n    title: Pick a cake\n    code: [code:shop/pay/Pick.cs]\n  - id: pay\n    title: Pay\n    code: ['code:shop/pay/Card.cs#Charge', code:other/x.cs]\n";
  const byDay = new Graph(memRepo(docs, order(`of: use_case:order\nread: 2026-03-01\n${steps}`)));
  const asked: string[] = [];
  const d = drift(byDay, (day) => (asked.push(day), [{ date: "2026-04-02", files: ["pay/Card.cs"] }, { date: "2026-03-01", files: ["pay/Pick.cs"] }]), "shop");
  assert.deepEqual(d.again.map((r) => [r.useCase.id, r.on, r.files, r.steps.map((s) => s.step.id)]), [["use_case:order", "2026-03-01", ["pay/Card.cs"], ["pay"]]]);
  assert.deepEqual(asked, ["2026-03-01"]);
  assert.match(driftText(byDay, d), /^Read these again: the code isn't what it was when they were read \(1 of 1\):\n\nOrder a cake {2}use_case:order\n {2}read 2026-03-01; changed since: pay\/Card\.cs\n {2}2\. Pay/);
  const at = new Graph(memRepo(docs, order(`of: use_case:order\nread: 2026-03-01\ncommits: {shop: "1234567"}\n${steps}`)));
  assert.deepEqual(drift(at, () => [], "shop", () => ({ files: ["pay/Tax.cs"], commits: [] })).again, [], "another file changed");
  assert.deepEqual(drift(at, () => [], "shop", () => undefined).unknown.map((u) => u.at), ["1234567"]);
  assert.equal(drift(at, () => [], "elsewhere").readings, 0);
});

test("unreviewed knowledge from documents is flagged for a double-check with the document's date, oldest first", () => {
  const rule = (slug: string, sources: string[], more: Record<string, unknown> = {}) => ({ id: `rule:${slug}`, type: "rule", title: slug, status: "proposed", statement: "It holds.", review: { author: "ana", sources }, ...more });
  const g = new Graph(memRepo([
    rule("newer", ["doc:wiki/fees#late@2026-05-01"]),
    rule("older", ["doc:handbook.docx#3@2019-03-12", "doc:wiki/old#x@2018-01-01"]),
    rule("undated", ["doc:notes.md"]),
    rule("said-too", ["doc:wiki/fees#late@2019-01-01", "interview:2026-11-01-ana"]),
    rule("checked", ["doc:wiki/fees#late@2019-01-01"], { status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["doc:wiki/fees#late@2019-01-01"] } }),
  ]));
  const qs = questions(g);
  assert.deepEqual(qs.filter((q) => q.kind === "From a document").map((q) => q.about), ["rule:undated", "rule:older", "rule:newer"]);
  assert.ok(qs.some((q) => q.text.includes("older") && q.text.includes("from a document last edited 2019-03-12")), "several documents: the latest edit counts");
  assert.ok(qs.some((q) => q.kind === "Unreviewed" && q.about === "rule:said-too"), "said in an interview as well: a person's claim, not a document's");
  assert.match(contextMarkdown(g, ["rule:older"]), /\*\*Unreviewed\*\* \(from a document last edited 2019-03-12\)/);
  assert.match(contextMarkdown(g, ["rule:undated"]), /from an undated document/);
  assert.match(agendaMarkdown(g, undefined), /## Double-check what came from documents, oldest first/);
});

test("a question raised from code says where it was seen", () => {
  const repo = memRepo([persona()], { "gaps/odd-fee.yaml": stringify({ id: "gap:odd-fee", question: "Is the 3% fee a rule?", status: "open", about: ["persona:shopper"], sources: ["code:shop/src/Fees.cs#Apply"] }) });
  assert.ok(questions(new Graph(repo)).some((q) => q.text === "Is the 3% fee a rule? Seen in code:shop/src/Fees.cs#Apply."));
});

// ------------------------------------------------------------ review rules across a change

const confirmedPersona = (more: Record<string, unknown> = {}) =>
  persona("a", { status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["s"] }, ...more });

test("nobody confirms their own knowledge", () => {
  const base = memRepo([persona("a")]);
  const head = memRepo([persona("a", { status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["s"] } })]);
  assert.ok(diffRepos(base, head, "ana").problems.some((p) => p.level === "error" && p.message.includes("cannot confirm their own")));
  assert.deepEqual(diffRepos(base, head, "ben").problems.filter((p) => p.level === "error"), [], "ben confirms ana's claim in a change that does nothing else: the change is the review");
  assert.deepEqual(diffRepos(base, head, "cy").problems.filter((p) => p.level === "error"), []);
  const edited = memRepo([persona("a", { status: "confirmed", summary: "Someone new.", review: { author: "ana", reviewed_by: ["ben"], sources: ["s"] } })]);
  assert.ok(diffRepos(base, edited, "ben").problems.some((p) => p.message.includes("added themselves as a reviewer while changing it")));
});

test("a named reviewer must have approved the pull request, when approvals are known", () => {
  const base = memRepo([persona("a")]);
  const head = memRepo([persona("a", { status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["s"] } })]);
  const errors = (approved?: string[]) => diffRepos(base, head, "cy", approved).problems.filter((p) => p.level === "error");
  assert.deepEqual(errors(), [], "no approvals passed: the check is off, as on a laptop");
  assert.ok(errors([]).some((p) => p.message.includes("ben is named as a reviewer but has not approved")));
  assert.ok(errors(["dee"]).some((p) => p.message.includes("has not approved")));
  assert.deepEqual(errors(["Ben"]), [], "git host usernames compare without case");
});

test("a substantive edit to confirmed knowledge needs a new independent review", () => {
  const base = memRepo([confirmedPersona()]);
  const edited = memRepo([confirmedPersona({ summary: "Someone else entirely." })]);
  const r = diffRepos(base, edited, "dev");
  assert.ok(r.problems.some((p) => p.level === "error" && p.message.includes("Substantive edit")));
  assert.deepEqual(r.changes[0].substantive, ["summary"]);
  // A rule's reason and its exceptions are read out beside its trust word, so they are part of what was reviewed.
  for (const more of [{ rationale: "Because." }, { caveats: ["Not on Sundays."] }]) {
    const said = (extra: Record<string, unknown>) => memRepo([{ id: "rule:tax", type: "rule", title: "tax", status: "confirmed", statement: "It holds.", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:one"] }, ...extra }]);
    const [p] = diffRepos(said({}), said(more), "cam").problems.filter((x) => x.level === "error");
    assert.match(p?.message ?? "", new RegExp(`Substantive edit to confirmed knowledge \\(${Object.keys(more)[0]}\\)`));
  }
  const rereviewed = memRepo([confirmedPersona({ summary: "Someone else entirely.", review: { author: "ana", reviewed_by: ["ben", "cy"], sources: ["s"] } })]);
  assert.deepEqual(diffRepos(base, rereviewed, "dev").problems.filter((p) => p.level === "error"), []);
  const backToProposed = memRepo([persona("a", { summary: "Someone else entirely.", review: { author: "ana" } })]);
  assert.deepEqual(diffRepos(base, backToProposed, "dev").problems.filter((p) => p.level === "error"), []);
});

test("deleting confirmed knowledge is flagged", () => {
  const r = diffRepos(memRepo([confirmedPersona()]), memRepo([]), "dev");
  assert.equal(r.changes[0].kind, "removed");
  assert.ok(r.problems.some((p) => p.level === "warning" && p.message.includes("record it as contradicted")));
});

test("diff --base reads the knowledge repo from git history", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-"));
  const kb = join(dir, "knowledge");
  cpSync(FIXTURE, kb, { recursive: true });
  const git = (...a: string[]) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8" });
  git("init", "-q");
  git("-c", "user.email=t@t", "-c", "user.name=t", "add", ".");
  git("-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "base");
  const file = join(kb, "nodes/persona/shopper.yaml");
  const doc = parse(readFileSync(file, "utf8"));
  doc.summary = "Buys things in the app.";
  writeFileSync(file, stringify(doc));
  const r = diffAgainst(kb, "HEAD", "dev");
  assert.equal(r.changes.length, 1);
  assert.ok(r.problems.some((p) => p.level === "error" && p.id === "persona:shopper"));
});

// ------------------------------------------------------------ the map

test("the pages say who stands behind what people said, and nothing of the kind about code", () => {
  const d = pagesData(fixtureGraph(), "");
  assert.equal(d.pages.length, 12);
  assert.deepEqual(d.pages.find((n) => n.id === "rule:tax-at-checkout")!.backers.map((b) => b.by), ["cy"]);
  const code = d.pages.find((n) => n.id === "implementation:checkout-api")!;
  assert.deepEqual([code.backers, code.state], [[], null]);
});

test("the map is one file with the data embedded safely", () => {
  const repo = memRepo([persona("x", { title: "Bad </script> title" })]);
  const html = renderMap(new Graph(repo));
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(!/__ORBIT_[A-Z_]+__/.test(html));
  // The theme before anything is drawn, then System's data and script, then the pages' data and script.
  assert.equal(html.match(/<\/script>/g)!.length, 5);
  assert.match(html, /Bad \\u003c\/script> title/);
});

// ------------------------------------------------------------ the command line

const run = (...args: string[]) => {
  try {
    return { code: 0, out: execFileSync("node", [CLI, ...args], { encoding: "utf8" }) };
  } catch (e) {
    const err = e as { status: number; stdout: string };
    return { code: err.status, out: err.stdout };
  }
};

test("the CLI validates, exits non-zero on errors, and takes the knowledge dir first", () => {
  assert.equal(run("validate", FIXTURE).code, 0);
  assert.match(run("trace", FIXTURE, "implementation:checkout-api").out, /Checkout API {2}→ {2}Check out {2}→ {2}Shopper/);
  assert.match(run("affected", FIXTURE, "src/Checkout/Pay.ts", "--markdown").out, /Directly delivered/);
  const broken = mkdtempSync(join(tmpdir(), "orbit-bad-"));
  cpSync(FIXTURE, broken, { recursive: true });
  writeFileSync(join(broken, "nodes/persona/shopper.yaml"), "id: persona:shopper\ntype: persona\ntitle: Shopper\nstatus: confirmed\nsummary: s\n");
  assert.equal(run("validate", broken).code, 1);
});

test("survey and drift read a real code repo", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-code-"));
  const kb = join(dir, "knowledge"), shop = join(dir, "shop");
  cpSync(FIXTURE, kb, { recursive: true });
  const api = join(kb, "nodes/implementation/checkout-api.yaml");
  const doc = parse(readFileSync(api, "utf8"));
  doc.review.verified_at = "2026-01-10";
  writeFileSync(api, stringify(doc));
  const git = (date: string, ...a: string[]) =>
    execFileSync("git", ["-C", shop, "-c", "user.email=t@t", "-c", "user.name=t", ...a], { encoding: "utf8", env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
  execFileSync("mkdir", ["-p", join(shop, "src/Checkout"), join(shop, "src/Reports")]);
  execFileSync("git", ["-C", shop, "init", "-q"]);
  writeFileSync(join(shop, "src/Checkout/Pay.ts"), "one");
  writeFileSync(join(shop, "src/Reports/Daily.cs"), "r");
  git("2026-01-05T12:00:00", "add", ".");
  git("2026-01-05T12:00:00", "commit", "-qm", "first");
  writeFileSync(join(shop, "src/Checkout/Pay.ts"), "two");
  git("2026-02-20T12:00:00", "commit", "-qam", "change pay");

  const s = run("survey", kb, "--code-dir", shop, "--repo", "shop");
  assert.match(s.out, /Old tax helper: src\/Legacy\/Tax\.cs matches no file/);
  assert.match(s.out, /src\/Reports\/\s+1 {2}e\.g\. Daily\.cs/);
  assert.equal(s.code, 0);
  assert.equal(run("survey", kb, "--code-dir", shop, "--repo", "shop", "--strict").code, 1);
  const d = run("drift", kb, "--code-dir", shop);
  assert.match(d.out, /Checkout API {2}implementation:checkout-api/);
  assert.match(d.out, /checked 2026-01-10; 1 commit since, latest 2026-02-20/);
  assert.match(d.out, /Re-check what rests on it: Check out .*Tax is added at checkout \(Single source\)/);
  // Two copies of one app, the old way they come: production first, then staging on a branch from it.
  const read = JSON.parse(run("survey", kb, "--code-dir", shop, "--repo", "shop", "--json").out).copy;
  assert.match(read.verified_at, /^\d{4}-\d{2}-\d{2}@[0-9a-f]{10}$/);
  assert.match(s.out, new RegExp(`This copy is at ${read.commit} \\(${read.branch}\\)\\. On code you read here, write \`verified_at: `));
  git("2026-02-21T12:00:00", "checkout", "-qb", "staging");
  writeFileSync(join(shop, "src/Checkout/Pay.ts"), "three");
  assert.match(run("survey", kb, "--code-dir", shop, "--repo", "shop").out, /\(staging\), with changes nobody has committed\. Commit them before you read it/);
  git("2026-02-21T12:00:00", "commit", "-qam", "staging");
  const staging = JSON.parse(run("survey", kb, "--code-dir", shop, "--repo", "shop", "--json").out).copy.verified_at;
  writeFileSync(api, readFileSync(api, "utf8").replace("2026-01-10", staging));
  assert.match(run("drift", kb, "--code-dir", shop).out, /^No code has changed since it was last checked \(1 compared\)/);
  git("2026-02-22T12:00:00", "checkout", "-q", read.branch);
  assert.match(run("drift", kb, "--code-dir", shop).out, /^Read from another copy .*\n\nCheckout API .*\n.*which is on staging and not in this copy\n {2}src\/Checkout\/Pay\.ts/);
  // One folder of a bigger repo is read as if it were the repo: its paths start at the folder.
  const both = join(dir, "both");
  execFileSync("mkdir", ["-p", both]);
  cpSync(shop, join(both, "shop"), { recursive: true, filter: (f) => !f.endsWith(".git") });
  const outer = (...a: string[]) => execFileSync("git", ["-C", both, "-c", "user.email=t@t", "-c", "user.name=t", ...a], { encoding: "utf8" });
  outer("init", "-q");
  outer("add", ".");
  outer("commit", "-qm", "all of it");
  const from = outer("rev-parse", "HEAD").trim();
  writeFileSync(api, readFileSync(api, "utf8").replace(staging, `2026-02-22@${from}`));
  writeFileSync(join(both, "shop/src/Checkout/Pay.ts"), "four");
  outer("commit", "-qam", "change pay");
  assert.match(run("drift", kb, "--code-dir", join(both, "shop"), "--repo", "shop").out, /1 commit since, .*\n {2}src\/Checkout\/Pay\.ts/);
  assert.match(run("affected", kb, "--from-git", from, "--code-dir", join(both, "shop"), "--repo", "shop").out, /Checkout API: src\/Checkout\/Pay\.ts/);
  const loose = join(dir, "loose");
  execFileSync("mkdir", ["-p", loose]);
  assert.equal(run("drift", kb, "--code-dir", loose).code, 2, "a folder with no git history has nothing to compare with");
});

test("today is the day where this runs, not the day in UTC", () => {
  assert.equal(today(new Date(2026, 11, 24, 23, 59)), "2026-12-24");
  assert.equal(today(new Date(2026, 0, 3, 0, 1)), "2026-01-03");
});

test("init lays out a knowledge repo and never overwrites", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "orbit-init-")), "knowledge");
  const first = execFileSync("node", [CLI, "init", dir, "--name", "Test Co"], { encoding: "utf8" });
  assert.match(first, /Created:/);
  assert.equal(readFileSync(join(dir, "orbit.config.yaml"), "utf8"), 'name: "Test Co"\n');
  writeFileSync(join(dir, "README.md"), "mine");
  const second = execFileSync("node", [CLI, "init", dir], { encoding: "utf8" });
  assert.match(second, /Nothing to do/);
  assert.equal(readFileSync(join(dir, "README.md"), "utf8"), "mine");
  assert.match(execFileSync("node", [CLI, "validate", dir], { encoding: "utf8" }), /0 nodes/);
});

test("a folder that is not a knowledge repo is an error, not an empty map", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-empty-"));
  for (const args of [["validate", dir], ["agenda", dir, "cutoff"]]) {
    let failed: { status: number; stderr: string } | undefined;
    try { execFileSync("node", [CLI, ...args], { encoding: "utf8", stdio: "pipe" }); }
    catch (e) { failed = e as { status: number; stderr: string }; }
    assert.equal(failed?.status, 2);
    assert.match(failed!.stderr, /is not an Orbit knowledge repo.*\n.*orbit init/);
  }
});
