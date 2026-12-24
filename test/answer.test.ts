import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { EXAMPLE } from "./helpers.js";
import { applyAnswer, applyAnswers, AnswerError, type Given } from "../src/answer.js";
import { load } from "../src/load.js";

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const repo = load(EXAMPLE), disk = (p: string) => readFileSync(join(EXAMPLE, p), "utf8");
const answer = (id: string, given: Partial<Given>) => {
  const w = applyAnswer(repo, disk, id, { by: "rosa", on: "2026-12-24", ...given });
  return { ...w, doc: (p: string) => parse(w.files.get(p)!) };
};

test("picking what the rule already says answers the question and leaves the rule alone", () => {
  const w = answer("gap:standing-change-starts", { option: 1 });
  assert.deepEqual([...w.files.keys()], ["gaps/standing-change-starts.yaml"]);
  const doc = w.doc("gaps/standing-change-starts.yaml");
  assert.deepEqual([doc.status, doc.answer], ["answered", { option: 1, by: "rosa", on: "2026-12-24" }]);
  assert.match(w.message, /^Answer standing-change-starts\n\nWhen does a change to a standing order start\? After the next cutoff\n\nAnswered-by: rosa\n$/);
  assert.deepEqual(w.notify, []);
});

test("picking the other side changes the rule, in the words the side had, and tells whoever said the old one", () => {
  const w = answer("standing-change-starts", { option: 2, by: "dana", why: "Buyers ring when it takes days." });
  const rule = w.doc("nodes/rule/standing-changes-after-cutoff.yaml");
  assert.deepEqual([rule.id, rule.statement, rule.rationale, rule.status], ["rule:standing-changes-after-cutoff", "A change to a standing order starts straight away.", "Buyers ring when it takes days.", "proposed"]);
  assert.deepEqual(rule.review, { author: "dana", sources: ["answer:standing-change-starts@2026-12-24"] });
  assert.deepEqual(w.notify, ["rosa"]);
  // The rule says something else now, so the side that leaned on it keeps the old words and who said them.
  const [was] = w.doc("gaps/standing-change-starts.yaml").options;
  assert.deepEqual([was.rule, was.said_by], ["A standing order repeats weekly until the buyer changes it; a change takes effect after the next cutoff.", ["rosa@2026-10-14"]]);
});

test("an answer where there was no rule puts one on the map, tied to what it is about", () => {
  const w = answer("delivery-saved", { option: 1, by: "dana" });
  const rule = w.doc("nodes/rule/delivery-saved.yaml");
  assert.deepEqual([rule.statement, rule.links], ["A confirmed delivery is saved, with the time.", [{ to: "use_case:confirm-delivery", type: "constrains", status: "proposed" }]]);
  assert.deepEqual(w.doc("gaps/delivery-saved.yaml").about, ["rule:delivery-saved", "use_case:confirm-delivery"]);
});

test("neither side: their own words become the side that was picked", () => {
  const w = answer("delivery-window", { says: "One hour, once the van has left." });
  const doc = w.doc("gaps/delivery-window.yaml");
  assert.deepEqual(doc.options[2], { says: "One hour, once the van has left", said_by: ["rosa@2026-12-24"], rule: "One hour, once the van has left." });
  assert.equal(doc.answer.option, 3);
  assert.equal(w.doc("nodes/rule/promise-two-hour-windows.yaml").statement, "One hour, once the van has left.");
  assert.deepEqual(doc.options[0].said_by, ["doc:https://example.com/bakery/driver-handbook.pdf#page=4@2023-02-14"]);
});

test("a yes to a guess is written down as agreeing with one, and their own reason as their own", () => {
  const yes = answer("why-schedule-staff", { yes: true });
  assert.deepEqual(yes.doc("gaps/why-schedule-staff.yaml").answer, { says: "So nobody is paid to bake on a day with nothing to bake.", agreed: true, by: "rosa", on: "2026-12-24" });
  assert.match(yes.message, /Agreed-by: rosa/);
  const own = answer("why-schedule-staff", { says: "Bakers cost the most." });
  assert.deepEqual(own.doc("gaps/why-schedule-staff.yaml").answer, { says: "Bakers cost the most.", by: "rosa", on: "2026-12-24" });
  assert.match(own.message, /Answered-by: rosa/);
});

test("comments and the rest of a file survive an answer", () => {
  const w = answer("points-online", { option: 1, by: "dana" });
  assert.match(w.files.get("gaps/points-online.yaml")!, /# The app keeps it to the Online shop/);
});

test("an answer that can't be written down says what to give instead", () => {
  const no = (id: string, given: Partial<Given>, re: RegExp) => assert.throws(() => answer(id, given), (e: unknown) => e instanceof AnswerError && re.test(e.message), String(re));
  no("gone", { option: 1 }, /There is no question "gone"/);
  no("delivery-window", { option: 1, by: " " }, /Say who answered/);
  no("delivery-window", { option: 5 }, /has 2 options; there is no option 5/);
  no("delivery-window", {}, /Give --option <n> to pick a side/);
  no("delivery-window", { yes: true }, /has no guess to agree with/);
  no("why-schedule-staff", {}, /Give --yes to agree with the guess/);
  no("report-mailer-recipients", { option: 1 }, /has no options to pick from/);
  assert.throws(() => applyAnswers(repo, disk, "hello", "2026-12-24"), /There are no `answers` in it/);
  assert.throws(() => applyAnswers(repo, disk, "by: ''\nanswers:\n  - {id: gap:delivery-window, answer: Two hours}\n", "2026-12-24"), /doesn't say who answered/);
  assert.throws(() => applyAnswers(repo, disk, "by: rosa\nanswers:\n  - {about: rule:gone, says: x}\n", "2026-12-24"), /isn't on the map/);
});

test("a pasted block matches sides by their words, survives a code fence, and changes one rule twice in order", () => {
  const block = "```yaml\nby: ROSA\non: 2026-12-20\nanswers:\n  - id: gap:standing-change-starts\n    answer: straight away.\n  - about: rule:standing-changes-after-cutoff\n    says: A change starts the next morning.\n```";
  const w = applyAnswers(repo, disk, block, "2026-12-24");
  assert.equal(parse(w.files.get("gaps/standing-change-starts.yaml")!).answer.option, 2);
  // Rosa stands behind that rule, so her words change it. Somebody else's would be a question for her.
  assert.equal(parse(w.files.get("nodes/rule/standing-changes-after-cutoff.yaml")!).statement, "A change starts the next morning.");
  const other = applyAnswers(repo, disk, block.replace("ROSA", "dana").replace(/ {2}- id[\s\S]*?away\.\n/, ""), "2026-12-24");
  const report = parse(other.files.get("gaps/standing-changes-after-cutoff-not-right.yaml")!);
  assert.deepEqual([report.kind, report.route_to, report.found], ["report", "rosa", "A change starts the next morning."]);
  assert.deepEqual([...other.files.keys()], ["gaps/standing-changes-after-cutoff-not-right.yaml"]);
});

test("the command writes the files and prints the commit", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-answer-"));
  cpSync(EXAMPLE, dir, { recursive: true });
  const run = (args: string[], input?: string) => execFileSync("node", [CLI, "answer", ...args], { encoding: "utf8", input, stdio: "pipe" });
  const out = run([dir, "delivery-window", "--by", "rosa", "--option", "2"]);
  assert.match(out, /wrote {2}gaps\/delivery-window\.yaml/);
  assert.match(out, /Commit with:\n {2}Answer delivery-window/);
  assert.equal(parse(readFileSync(join(dir, "nodes/rule/promise-two-hour-windows.yaml"), "utf8")).review.author, "rosa");
  const file = join(dir, "answers.txt");
  writeFileSync(file, "by: dana\nanswers:\n  - {id: gap:why-buy-gift-card, answer: 'yes'}\n");
  assert.match(run([dir, "--from", file]), /1 answer from dana/);
  assert.match(run([dir, "--from", "-"], "by: dana\nanswers:\n  - {id: gap:delivery-saved, answer: 'Yes, as proof'}\n"), /Added rule:delivery-saved/);
  assert.match(execFileSync("node", [CLI, "validate", dir], { encoding: "utf8" }), /0 error\(s\)/);
  assert.throws(() => run([dir, "delivery-window", "--option", "2"]), /answer needs --by <person>: who answered/);
});
