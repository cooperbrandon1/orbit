import { test } from "node:test";
import assert from "node:assert/strict";
import { stringify } from "yaml";
import { memRepo, persona, EXAMPLE } from "./helpers.js";
import { agendaMarkdown, contextMarkdown, questions } from "../src/commands.js";
import { validate } from "../src/validate.js";
import { pagesData } from "../src/pages.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";

const useCase = {
  id: "use_case:checkout",
  type: "use_case",
  title: "Check out",
  status: "proposed",
  summary: "Pay for the basket.",
  review: { author: "ana" },
  links: [{ to: "persona:shopper", type: "serves", status: "proposed" }],
};
const rule = (more: Record<string, unknown> = {}) => ({
  id: "rule:fee-is-three-percent",
  type: "rule",
  title: "Card fee is 3%",
  status: "confirmed",
  statement: "Card payments carry a 3% fee.",
  review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:2026-10-01-ana"] },
  links: [{ to: "use_case:checkout", type: "constrains", status: "confirmed" }],
  ...more,
});
const report = (more: Record<string, unknown> = {}) => ({
  id: "gap:fee-looks-like-two-percent",
  kind: "report",
  question: "Is the fee 3% or 2%?",
  found: "The checkout screen charges 2% on card payments.",
  status: "open",
  about: ["rule:fee-is-three-percent"],
  raised_by: "agent",
  route_to: "ana",
  sources: ["session:2026-11-22-checkout-copy"],
  ...more,
});
const withReport = (r: Record<string, unknown>, extra: Record<string, string> = {}) =>
  memRepo([persona(), useCase, rule()], { "gaps/fee.yaml": stringify(r), ...extra });

test("a report needs what was found, what it is about and where it was seen", () => {
  assert.deepEqual(validate(withReport(report())).filter((p) => p.level === "error"), []);
  const errs = (r: Record<string, unknown>) => validate(withReport(r)).filter((p) => p.level === "error").map((p) => p.message);
  assert.ok(errs(report({ found: undefined })).some((m) => m.includes("needs `found`")));
  assert.ok(errs(report({ sources: [] })).some((m) => m.includes("needs `sources`")));
  assert.ok(errs(report({ about: [] })).some((m) => m.includes("needs `about`")));
  assert.ok(errs(report({ kind: "complaint" })).some((m) => /"question"/.test(m) && /"report"/.test(m) && /"why"/.test(m)));
  assert.equal(withReport({ id: "gap:plain", question: "Who sets the fee?", status: "open", about: [] }).gaps[0].kind, "question", "kind defaults to question");
});

test("a report changes no trust word: a person decides", () => {
  const g = new Graph(withReport(report()));
  assert.equal(g.trust("rule:fee-is-three-percent"), "reviewed");
});

test("context puts reports right after known false, and not among open questions", () => {
  const md = contextMarkdown(new Graph(withReport(report(), { "gaps/who.yaml": stringify({ id: "gap:who", question: "Who sets the fee?", status: "open", about: ["rule:fee-is-three-percent"] }) })), ["use_case:checkout"]);
  const at = (s: string) => md.indexOf(s);
  assert.ok(at("## Reported as not matching") > 0);
  assert.ok(at("## Reported as not matching") < at("## Rules that apply"));
  assert.match(md, /Card fee is 3% \(Reviewed\): The checkout screen charges 2% on card payments\. Is the fee 3% or 2%\? Seen in session:2026-11-22-checkout-copy\. Reported by agent\. Ask ana\./);
  const open = md.slice(at("## Open questions"));
  assert.ok(open.includes("Who sets the fee?"));
  assert.ok(!open.includes("Is the fee 3% or 2%?"), "a report is not repeated as an open question");
  assert.ok(!contextMarkdown(new Graph(withReport(report({ status: "answered" }))), ["use_case:checkout"]).includes("Reported as not matching"));
});

test("gaps and the agenda list reports first on their side", () => {
  const g = new Graph(withReport(report()));
  const qs = questions(g);
  assert.equal(qs[0].kind, "Doesn't match");
  assert.equal(qs[0].routeTo, "ana");
  assert.ok(!qs[0].text.includes("Ask ana"), "who to ask is carried separately");
  const agenda = agendaMarkdown(g, undefined);
  assert.equal(agenda.match(/^### .*$/m)![0], "### Settle what someone found doesn't match the map");
});

test("something a person said while working is their word, not a dated document", () => {
  const said = rule({ status: "proposed", review: { author: "ana", sources: ["doc:wiki/fees#cards@2021-05-01", "session:2026-11-22-checkout"] } });
  const g = new Graph(memRepo([persona(), useCase, said]));
  assert.doesNotMatch(contextMarkdown(g, ["use_case:checkout"]), /\(from a document last edited/);
  assert.ok(questions(g).some((q) => q.kind === "Unreviewed" && q.about === "rule:fee-is-three-percent"));
});

test("a report on a page says what was found, then who found it", () => {
  const r = pagesData(new Graph(load(EXAMPLE)), "").asks.find((q) => q.about.includes("use_case:plan-daily-bake") && q.kind === "Doesn't match")!;
  assert.match(r.ask, /work from paper\. What does the code do here, and which is right\?$/);
  assert.equal(r.because, "Dana found it.");
});
