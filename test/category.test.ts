import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { stringify } from "yaml";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { KIND_ORDER, isWaiting } from "../src/category.js";
import { agendaMarkdown, askedOf, bySide, gapsText, questions, whoToAsk } from "../src/commands.js";
import { Graph } from "../src/graph.js";
import { pagesData } from "../src/pages.js";
import { load } from "../src/load.js";
import { named } from "../src/names.js";
import { validate } from "../src/validate.js";

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const bakery = () => new Graph(load(EXAMPLE));
const code = { id: "implementation:oven-timer", type: "implementation", title: "Oven timer", status: "proposed", summary: "Times the ovens.", paths: ["src/**"], review: { author: "sam" } };
const box = { id: "server:oven-box", type: "server", title: "Oven box", status: "proposed", summary: "Runs the timers.", review: { author: "sam" } };
const gap = (slug: string, more: Record<string, unknown>) => ({ [`gaps/${slug}.yaml`]: stringify({ id: `gap:${slug}`, question: `${slug}?`, status: "open", ...more }) });
const recorded = (files: Record<string, string>) => {
  const repo = memRepo([persona("baker"), code, box], files);
  return { repo, side: (slug: string) => questions(new Graph(repo)).find((q) => q.text === `${slug}?`)?.category };
};

test("a recorded question is on the side it says, else the side what it is about settles, else neither", () => {
  const { repo, side } = recorded({
    ...gap("said", { category: "technical", about: ["persona:baker"] }),
    ...gap("people", { about: ["implementation:oven-timer", "persona:baker"] }),
    ...gap("machine", { about: ["server:oven-box"] }),
    ...gap("code", { about: ["implementation:oven-timer"] }),
    ...gap("nothing", {}),
  });
  assert.deepEqual(["said", "people", "machine", "code", "nothing"].map(side), ["technical", "business", "technical", undefined, undefined]);
  assert.deepEqual(validate(repo).filter((p) => /who can answer/.test(p.message)).map((p) => p.id), ["gap:code", "gap:nothing"]);
});

test("a category that is neither side is an error", () => {
  const { repo } = recorded(gap("odd", { category: "tech", about: ["server:oven-box"] }));
  assert.ok(validate(repo).some((p) => p.level === "error" && /"business" .* or "technical"/.test(p.message)));
});

test("every question the bakery raises is sorted, none is lost, and the two sides read as expected", () => {
  const qs = questions(bakery());
  const sides = bySide(qs);
  assert.deepEqual(sides.map((s) => s.label), ["Business questions", "Technical questions"]);
  assert.equal(sides.flatMap((s) => s.kinds.flatMap((k) => k.questions)).length, qs.length);
  const of = (kind: string) => new Set(qs.filter((q) => q.kind === kind).map((q) => q.category));
  for (const k of ["To decide", "Why", "No rules", "No objective", "Inferred", "Doesn't match"]) assert.deepEqual([...of(k)], ["business"], k);
  for (const k of ["Where it runs", "Nothing built", "Possible connection", "Unknown dependency", "Dark code"]) assert.deepEqual([...of(k)], ["technical"], k);
  assert.deepEqual([...of("Open question")].sort(), ["business", "technical"]);
});

test("an agenda prints every question it counts, by side", () => {
  const g = bakery();
  const md = agendaMarkdown(g, undefined, undefined, 0);
  assert.equal(md.match(/^- \[ \] /gm)!.length, questions(g).length);
  assert.ok(md.indexOf("## Business questions") < md.indexOf("## Technical questions"));
  assert.match(md, /### Find what serves these requests/);
  const tech = agendaMarkdown(g, undefined, undefined, 0, "technical");
  assert.doesNotMatch(tech, /## Business questions/);
  assert.match(tech, /Which servers does Driver app run on\?/);
});

test("asking one person gives theirs, and the ones nobody is named for on the side asked about", () => {
  const qs = askedOf(questions(bakery()), { forPerson: "Rosa", category: "business" });
  assert.ok(qs.some((q) => q.routeTo === "rosa") && qs.some((q) => !q.routeTo));
  assert.ok(qs.every((q) => (q.routeTo ? q.routeTo === "rosa" : q.category === "business")));
  assert.equal(whoToAsk([{ kind: "Open question", text: "a", routeTo: "sam" }, { kind: "Open question", text: "b", routeTo: "rosa" }, { kind: "Open question", text: "c", routeTo: "rosa" }, { kind: "Open question", text: "d" }]), "rosa 2, sam 1, nobody named 1");
});

test("asking for one side says how many questions aren't sorted yet", () => {
  const { repo } = recorded(gap("code", { about: ["implementation:oven-timer"] }));
  assert.match(gapsText(new Graph(repo), 0, { category: "business" }), /1 question isn't sorted yet\./);
  assert.match(gapsText(new Graph(repo), 0), /NOT SORTED YET \(1\)/);
});

test("the pages and `orbit gaps` hold only what somebody is waiting on, and explain every kind they show", () => {
  const g = bakery();
  const d = pagesData(g, "2026-12-16"), all = questions(g), now = all.filter((q) => isWaiting(q.kind));
  assert.equal(d.asks.length + d.decisions.filter((x) => !x.answer).length + d.reasons.filter((x) => !x.answer).length, now.length);
  assert.ok(d.asks.every((q) => q.means && KIND_ORDER.includes(q.kind)));
  assert.deepEqual([...new Set(all.filter((q) => !isWaiting(q.kind)).map((q) => q.kind))].sort(), ["From a document", "Inferred", "No objective", "No rules", "Nothing advances", "Single source", "Unreviewed"]);
  // The rest is worth asking somebody who is already sitting down to talk, and the command says where to find it.
  assert.match(gapsText(g, 0), new RegExp(`${all.length - now.length} more things are worth asking somebody who is sitting down to talk: \`orbit agenda\``));
  assert.equal(d.asks.find((q) => /\/legal/.test(q.ask))!.recorded, true);
  assert.equal(d.asks.find((q) => q.kind === "Dark code")!.recorded, false);
});

test("a node is found by its id, its title or any other name, and a shared name finds both", () => {
  const g = bakery();
  for (const s of ["server:office-server", "office server", "Back Office PC", "the back office PC"]) assert.deepEqual(named(g, s).map((n) => n.id), ["server:office-server"], s);
  assert.deepEqual(named(g, "back"), []);
  const two = new Graph(memRepo([box, { ...box, id: "server:spare-box", title: "Spare box", also_called: ["oven box"] }]));
  assert.equal(named(two, "Oven box").length, 2);
});

test("the CLI takes an alias, and refuses a category it doesn't know", () => {
  const run = (...args: string[]) => execFileSync("node", [CLI, ...args], { encoding: "utf8", stdio: "pipe" });
  assert.equal(run("blast", EXAMPLE, "back office PC"), run("blast", EXAMPLE, "server:office-server"));
  assert.equal(run("trace", EXAMPLE, "app box"), run("trace", EXAMPLE, "server:store-app-host"));
  assert.throws(() => run("gaps", EXAMPLE, "--category", "tech"), /--category is business or technical/);
});
