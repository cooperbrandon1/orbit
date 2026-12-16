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
import { agendaMarkdown, contextMarkdown, questions, search } from "../src/commands.js";
import { affected, affectedMarkdown } from "../src/affected.js";
import { diffAgainst, diffRepos } from "../src/diff.js";
import { mapData, renderMap } from "../src/viz.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { survey, surveyText } from "../src/survey.js";
import { parity, parityText } from "../src/parity.js";
import { drift, driftText } from "../src/drift.js";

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
  assert.equal(c.codeToPersona.percent, 92);
  assert.deepEqual(c.darkCode.sort(), ["implementation:legacy-cutoff-check", "implementation:nightly-cleanup"]);
  // The report mailer is explained only by a use case read out of its code, which nobody has said yet.
  assert.deepEqual(c.inferredOnly, ["implementation:report-mailer"]);
  assert.deepEqual(c.orphanedUseCases, ["use_case:subscribe-weekly-box"]);
  assert.deepEqual(c.orphanedObjectives, ["objective:open-a-third-store"]);
  assert.equal(c.contradictions.length, 3);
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
  assert.match(md, /\*\*Single source\*\* Tax is added at checkout/);
});

test("context gives what the code is tied to in full and only names what it reaches through dependents", () => {
  const md = contextMarkdown(new Graph(load(EXAMPLE)), ["implementation:preorder-api"]);
  const rules = md.slice(md.indexOf("## Rules that apply"), md.indexOf("## Concepts"));
  assert.match(rules, /Late orders move to the next bake day/);
  assert.doesNotMatch(rules, /two-hour delivery windows/, "a rule on another feature is not handed over as if it applied here");
  const far = md.slice(md.indexOf("## Also reached"));
  assert.match(far, /rule:promise-two-hour-windows/);
  assert.match(far, /use_case:cancel-order/);
  // A shared library is tied to nothing itself, so everything it reaches still comes in full.
  assert.match(contextMarkdown(fixtureGraph(), ["implementation:price-lib"]), /## Rules that apply[\s\S]*Tax is added at checkout/);
});

test("trace lists the shortest paths first", () => {
  const paths = new Graph(load(EXAMPLE)).pathsUp("implementation:preorder-api");
  assert.deepEqual(paths[0], ["implementation:preorder-api", "use_case:place-preorder", "persona:online-customer"]);
  for (let i = 1; i < paths.length; i++) assert.ok(paths[i].length >= paths[i - 1].length);
});

test("coverage separates what the map claims from what it can vouch for", () => {
  const c = coverage(fixtureGraph());
  assert.equal(c.codeToPersona.hit, 2, "the checkout API, and the price library through a proposed link");
  assert.equal(c.codeToPersonaReviewed.hit, 1, "only the checkout API gets there on confirmed links");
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

test("search ranks title matches first", () => {
  const hits = search(fixtureGraph(), "tax");
  assert.equal(hits[0].node.title.toLowerCase().startsWith("tax"), true);
  assert.ok(hits.some((h) => h.node.id === "integration:taxly"));
  assert.deepEqual(search(fixtureGraph(), "nothing-like-this"), []);
});

test("questions include recorded gaps and the ones the map's shape raises", () => {
  const qs = questions(fixtureGraph());
  const kinds = new Set<string>(qs.map((q) => q.kind));
  for (const k of ["Open question", "Known false", "Single source", "Dark code", "Nothing implements", "Nothing advances", "Unenforced rule"]) assert.ok(kinds.has(k), k);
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
  assert.deepEqual(s.mapped.map((x) => [x.node.id, x.traces]), [["implementation:checkout-api", "reviewed"], ["implementation:price-lib", "unreviewed"]]);
  assert.deepEqual(s.unmapped.map((u) => [u.dir, u.files]), [["src/Reports/", 2], ["(top level)", 1]]);
  const text = surveyText(g, s);
  assert.ok(text.indexOf("Start here") < text.indexOf("Not on the map"), "the business comes before the code");
  assert.deepEqual(survey(g, ["src/Checkout/Pay.ts"], "other-repo").gone, [], "code named for another repo is not called gone");
  const empty = new Graph(memRepo([]));
  assert.match(surveyText(empty, survey(empty, ["src/a.ts"])), /holds no business knowledge yet.*Start with an interview/);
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
    code("old-pay", "old", [
      { to: "use_case:pay", type: "realizes", status: "proposed" },
      { to: "rule:tax", type: "enforces", status: "proposed" },
      { to: "integration:bank", type: "depends_on", status: "proposed" },
    ]),
    code("old-round", "old", [{ to: "rule:rounding", type: "enforces", status: "contradicted", note: "Rounds down." }]),
    code("new-pay", "new", [{ to: "use_case:pay", type: "realizes", status: "proposed" }]),
  ]));
  const p = parity(g, "old", "new");
  assert.deepEqual(p.carried.map((r) => [r.node.id, r.toReviewed]), [["use_case:pay", false]]);
  assert.deepEqual(p.missing.map((r) => r.node.id), ["rule:tax"]);
  assert.deepEqual(p.knownFalse.map((k) => k.node.id), ["rule:rounding"]);
  assert.deepEqual(p.thirdParties.map((n) => n.id), ["integration:bank"]);
  const text = parityText(g, p);
  assert.match(text, /old → new: 1 of 2 carried over/);
  assert.ok(text.indexOf("Known false in old") < text.indexOf("Not carried over yet"));
  assert.match(text, /claimed, not reviewed/);
  assert.match(parityText(g, parity(g, "old", "nowhere")), /No code on the map has `repo: nowhere`\. Repos on the map: new, old\./);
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

test("map data carries trust words, link directions and coverage", () => {
  const d = mapData(fixtureGraph());
  assert.equal(d.nodes.length, 12);
  assert.equal(d.links.depends_on.up, "reverse");
  assert.equal(d.nodes.find((n) => n.id === "rule:tax-at-checkout")!.trust, "single-source");
  assert.equal(d.coverage.darkCode.length, 1);
});

test("the map is one file with the data embedded safely", () => {
  const repo = memRepo([persona("x", { title: "Bad </script> title" })]);
  const html = renderMap(new Graph(repo));
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(!/__ORBIT_[A-Z_]+__/.test(html));
  // The map's data and script, then the List view's data and script.
  assert.equal(html.match(/<\/script>/g)!.length, 4);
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
  assert.match(d.out, /Checkout API \(Reviewed\)/);
  assert.match(d.out, /checked 2026-01-10; 1 commit since, latest 2026-02-20/);
  assert.match(d.out, /Re-check what rests on it: Check out .*Tax is added at checkout \(Single source\)/);
});

test("fixture node count stays in step with the helpers", () => {
  assert.equal(fixture().nodes.length, mapData(fixtureGraph()).nodes.length);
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
