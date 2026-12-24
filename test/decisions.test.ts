import { test } from "node:test";
import assert from "node:assert/strict";
import { stringify } from "yaml";
import { memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { affected, affectedText } from "../src/affected.js";
import { comesUp, decisions, doingAbout, isOpen, wrongs } from "../src/decisions.js";
import { contextMarkdown, gapsText, questions } from "../src/commands.js";
import { coverage } from "../src/coverage.js";
import { parity, parityText } from "../src/parity.js";
import { validate } from "../src/validate.js";

// The code says what happens. Where it goes against what somebody said, or two places do the same thing differently, one
// question holds both sides and a person picks.

type Doc = Record<string, unknown>;
const link = (to: string, type: string, more: Doc = {}) => ({ to, type, ...more });
const app = (slug: string) => ({ id: `app:${slug}`, type: "app", title: slug === "desk" ? "Desk" : "Portal", status: "proposed", summary: "s", review: { author: "ana" } });
const code = (slug: string, repo: string, links: Doc[] = [], more: Doc = {}) => ({ id: `implementation:${slug}`, type: "implementation", title: slug, summary: "s", repo, paths: [`${slug}/**`], links, ...more });
const order = { id: "use_case:order", type: "use_case", title: "Order", status: "proposed", summary: "s", review: { author: "ana" }, links: [link("persona:buyer", "serves"), link("app:desk", "happens_in"), link("app:portal", "happens_in")] };
const rule = { id: "rule:cutoff", type: "rule", title: "Changes wait", status: "proposed", statement: "A change starts after the next cutoff.", review: { author: "rosa", sources: ["interview:2026-10-14-rosa"] }, links: [link("use_case:order", "constrains")] };
const DOCS: Doc[] = [
  persona("buyer"), app("desk"), app("portal"), order, rule,
  code("pages", "old", [link("app:desk", "part_of"), link("implementation:dates", "depends_on")]),
  code("dates", "old", [], { library: true }),
  code("api", "new", [link("app:portal", "part_of"), link("rule:cutoff", "enforces", { note: "Waits for the cutoff." })]),
];
const READ = { "read/order.yaml": stringify({ of: "use_case:order", read: "2026-12-24", steps: [
  { id: "edit", app: "app:desk", title: "Change it", code: ["code:old/pages/edit.asp", "code:old/dates/inc.asp#Next"] },
  { id: "change", app: "app:portal", title: "Change it", code: ["code:new/api/Change.cs#Starts"] },
] }) };
const gap = (more: Doc = {}): Record<string, string> => ({ "gaps/starts.yaml": stringify({ id: "gap:starts", question: "When does a change start?", status: "open", category: "business", route_to: "rosa", about: ["rule:cutoff"], options: [
  { says: "After the next cutoff", code: ["code:new/api/Change.cs#Starts"] },
  { says: "Straight away", code: ["code:old/pages/edit.asp", "code:old/dates/inc.asp"], rule: "A change starts straight away." },
], ...more }) });
const graph = (extra: Record<string, string> = gap(), docs = DOCS) => new Graph(memRepo(docs, { ...READ, ...extra }));
const errors = (g: Graph) => validate(g.repo).filter((p) => p.level === "error").map((p) => p.message);

test("each side knows who says it and what does it, by the names people use", () => {
  const [d] = decisions(graph());
  assert.deepEqual(d.sides.map((s) => [s.option.says, s.current, s.backers, s.names]), [
    ["After the next cutoff", true, [{ by: "rosa", on: "2026-10-14" }], ["Portal"]],
    // The include runs inside the page, so the page speaks for it.
    ["Straight away", false, [], ["Desk"]],
  ]);
  assert.ok(isOpen(d));
  assert.deepEqual(errors(graph()), []);
});

test("it comes up where the code goes against what somebody said, and only in the app it names", () => {
  const g = graph();
  assert.deepEqual(comesUp(g, decisions(g)[0]), [{ useCase: "use_case:order", app: "app:desk", step: "edit" }]);
  const both = { options: [{ says: "Yes", code: ["code:new/api/Change.cs"], rule: "It does." }, { says: "No", code: ["code:old/pages/edit.asp"], rule: "It doesn't." }] };
  const nobody = graph(gap({ about: ["use_case:order"], ...both }));
  assert.deepEqual(comesUp(nobody, decisions(nobody)[0]).map((x) => x.step), ["edit", "change"], "with nobody's word on it, both sides ask");
  const inPortal = graph(gap({ about: ["use_case:order", "app:portal"], ...both }));
  assert.deepEqual(comesUp(inPortal, decisions(inPortal)[0]).map((x) => x.step), ["change"]);
});

test("once somebody picks, the code on the other side has it wrong", () => {
  const answer = (option: number) => gap({ status: "answered", answer: { option, by: "rosa", on: "2026-12-24" } });
  const kept = graph(answer(1));
  assert.deepEqual(wrongs(kept).map((w) => [w.ref, w.does, w.should, w.by]), [["code:old/pages/edit.asp", "Straight away", "After the next cutoff", "rosa"], ["code:old/dates/inc.asp", "Straight away", "After the next cutoff", "rosa"]]);
  assert.deepEqual(doingAbout(kept, kept.byId.get("rule:cutoff")!).map((x) => [x.code.id, x.state]), [["implementation:api", "same"], ["implementation:pages", "wrong"]]);
  assert.deepEqual(wrongs(graph(answer(2))).map((w) => w.code.id), ["implementation:api"]);
  assert.deepEqual(coverage(kept).decided, { total: 1, hit: 1, percent: 100 });
  // Code on both sides does both, so it isn't wrong for doing the one that was picked.
  const shared = graph(gap({ options: [{ says: "Now", code: ["code:old/pages/edit.asp"] }, { says: "Later", code: ["code:old/pages/edit.asp", "code:new/api/Change.cs"], rule: "Later." }], status: "answered", answer: { option: 1, by: "rosa", on: "2026-12-24" } }));
  assert.deepEqual(wrongs(shared).map((w) => w.ref), ["code:new/api/Change.cs"]);
});

test("an agent is told what nobody has decided before the rules, and not to pick a side", () => {
  const md = contextMarkdown(graph(), ["use_case:order"]);
  const at = md.indexOf("## Nobody has decided these yet");
  assert.ok(at > 0 && at < md.indexOf("## Rules that apply"));
  assert.match(md, /Don't pick a side yourself, and don't copy whichever one the code you are reading happens to do/);
  assert.match(md, /- When does a change start\? \(`gap:starts`, ask rosa\)\n {2}- 1\. After the next cutoff \(Rosa said so on 2026-10-14; the Portal does this: `new\/api\/Change\.cs#Starts`\)\n {2}- 2\. Straight away \(the Desk does this: `old\/pages\/edit\.asp`/);
  const done = contextMarkdown(graph(gap({ status: "answered", answer: { option: 1, by: "rosa", on: "2026-12-24" } })), ["use_case:order"]);
  assert.doesNotMatch(done, /Nobody has decided/);
  assert.match(done, /## Known false: do not repeat these\n\n- When does a change start\? "After the next cutoff" \(Rosa decided, 2026-12-24\)\. pages \(`old\/pages\/edit\.asp`\) does something else: "Straight away"\./);
});

test("a change to code on either side says to ask first, and a rewrite starts from what isn't decided", () => {
  const g = graph();
  assert.match(affectedText(g, affected(g, ["pages/edit.asp"], "old")), /^NOBODY HAS DECIDED, ask before merging:\n {2}When does a change start\? After the next cutoff \(.*\), or straight away \(the Desk does this\)\? Ask rosa\./);
  assert.deepEqual(affected(g, ["pages/show.asp"], "old").toDecide, [], "the same folder, and not the file in question");
  const p = parityText(g, parity(g, "old", "new"));
  assert.match(p, /Nobody has decided \(1\)\. Ask before you build the screen each one is on:\n {2}When does a change start\?/);
});

test("questions put what to decide first, then the guesses at why", () => {
  const why = { "gaps/why.yaml": stringify({ id: "gap:why", kind: "why", question: "Why let people order?", guess: "So nobody has to ring.", status: "open", about: ["use_case:order"] }) };
  const qs = questions(graph({ ...gap(), ...why }));
  assert.deepEqual(qs.slice(0, 2).map((q) => [q.kind, q.gap]), [["To decide", "gap:starts"], ["Why", "gap:why"]]);
  assert.match(gapsText(graph({ ...gap(), ...why }), 0), /To decide \(1\)[\s\S]*Why \(1\)/);
});

test("nobody is asked to settle a difference people can't reach", () => {
  const gone = gap({ options: [{ says: "After the next cutoff", code: ["code:new/api/Change.cs"] }, { says: "Straight away", code: ["code:old/pages/old_edit.asp"], rule: "Straight away." }] });
  assert.ok(errors(graph(gone)).some((m) => m.startsWith("No step on the map runs code:old/pages/old_edit.asp. Check that people can still get to it")));
  // Unless the question is about that code: a job nobody's work leads to.
  assert.deepEqual(errors(graph(gap({ about: ["rule:cutoff", "implementation:pages"], options: [{ says: "A", code: ["code:new/api/Change.cs"] }, { says: "B", code: ["code:old/pages/old_edit.asp"], rule: "B." }] }))), []);
  // Once it is settled, the code may well be gone.
  assert.deepEqual(errors(graph({ ...gone, ...gap({ options: [{ says: "A", code: ["code:new/api/Change.cs"] }, { says: "B", code: ["code:old/pages/old_edit.asp"], rule: "B." }], status: "answered", answer: { option: 1, by: "rosa", on: "2026-12-24" } }) })), []);
});

test("validate says what is wrong with a question that has sides", () => {
  const has = (more: Doc, re: RegExp) => assert.ok(errors(graph(gap(more))).some((m) => re.test(m)), `${re} in\n${errors(graph(gap(more))).join("\n")}`);
  const [yes, no] = [{ says: "Yes", code: ["code:new/api/Change.cs"] }, { says: "No", code: ["code:old/pages/edit.asp"], rule: "No." }];
  has({ options: [yes] }, /One option is nothing to decide/);
  has({ options: [yes, { ...no, says: "yes" }] }, /say the same thing/);
  has({ options: [yes, { says: "No", code: ["code:old/pages/edit.asp"] }] }, /Only one option can be what the rule says now/);
  has({ options: [{ says: "Yes" }, { says: "No", rule: "No." }] }, /No option names the `code`/);
  has({ options: [yes, { ...no, code: ["pages/edit.asp"] }] }, /`code` is a list like/);
  has({ status: "answered" }, /needs `answer\.option`/);
  has({ status: "answered", answer: { option: 3, by: "rosa", on: "2026-12-24" } }, /there are 2 options/);
  has({ status: "answered", answer: { option: 1, on: "2026-12-24" } }, /needs `by`/);
  has({ answer: { option: 1, by: "rosa", on: "2026-12-24" } }, /its `status` is answered/);
  has({ options: [yes, { ...no, says: "On http://10.20.0.15/x" }] }, /network address/);
});
