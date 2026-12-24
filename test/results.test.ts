import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXAMPLE } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { latest, readResults, type Result } from "../src/results.js";

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const RESULTS = fileURLToPath(new URL("../../examples/bakery-tests/results.json", import.meta.url));
const g = new Graph(load(EXAMPLE));
const read = (results: unknown[], ran: string | undefined = "2026-12-23") => readResults(g, JSON.stringify({ ran, results }));
const passed = { use_case: "place-standing-order", result: "passed" };

test("a results file is read as JSON or YAML, with ids short or in full and the day on each or once at the top", () => {
  assert.deepEqual(read([passed]).results, [{ useCase: "use_case:place-standing-order", passed: true, on: "2026-12-23" }]);
  const yaml = "ran: 2026-12-23\nresults:\n  - use_case: use_case:close-month\n    result: passed\n    ran: 2026-12-01\n  - { use_case: place-standing-order, app: app:trade-desk, result: failed, step: see-it-saved }\n";
  assert.deepEqual(readResults(g, yaml), {
    results: [
      { useCase: "use_case:close-month", passed: true, on: "2026-12-01" },
      { useCase: "use_case:place-standing-order", app: "app:trade-desk", passed: false, on: "2026-12-23", step: "see-it-saved" },
    ],
    notes: [],
  });
  assert.equal(read([{ ...passed, ran: "2026-12-24T09:30:00Z" }]).results[0].on, "2026-12-24", "a time is read as its day");
});

test("one failing test is enough for a use case to fail, and a later day settles it", () => {
  const fail = { ...passed, result: "failed", says: "The total was wrong." };
  for (const rows of [[passed, fail], [fail, passed]]) assert.deepEqual(read(rows).results.map((r) => [r.passed, r.says]), [[false, "The total was wrong."]]);
  assert.equal(read([fail, { ...passed, ran: "2026-12-24" }]).results[0].passed, true);
  // Each app a use case is done in has its own.
  assert.equal(read([{ ...fail, app: "trade-desk" }, { ...passed, app: "wholesale-portal" }]).results.length, 2);
  // Another file from the same day is a rerun, so the one given last stands.
  const r = (ok: boolean, on: string): Result => ({ useCase: "use_case:close-month", passed: ok, on });
  assert.deepEqual(latest([r(false, "2026-12-23"), r(true, "2026-12-23")]), [r(true, "2026-12-23")]);
  assert.deepEqual(latest([r(false, "2026-12-23"), r(true, "2026-12-01")]), [r(false, "2026-12-23")]);
});

test("a result that says nothing about this map is left out, with the reason", () => {
  const { results, notes } = read([
    { result: "passed" },
    { use_case: "bake-a-pie", result: "passed" },
    { use_case: "place-standing-order", result: "ok" },
    { use_case: "place-standing-order", app: "till", result: "passed" },
    { use_case: "place-standing-order", app: "driver-app", result: "passed" },
  ]);
  assert.deepEqual(results, []);
  assert.deepEqual(notes.map((n) => n.replace(/\. It is a list under .*/, ".")), [
    "Left out result 1: it names no `use_case`.",
    "Left out bake-a-pie: no use case on the map has that id.",
    'Left out place-standing-order: `result` is passed or failed, not "ok".',
    "Left out place-standing-order: no app on the map has the id till.",
    "Left out place-standing-order: the map doesn't have people doing it in Driver app.",
  ]);
  assert.match(readResults(g, JSON.stringify({ results: [passed] })).notes[0], /which day it ran/);
  // The use case still failed; only where is not known.
  const lost = read([{ ...passed, result: "failed", step: "pay" }]);
  assert.deepEqual([lost.results[0].step, lost.notes[0]], [undefined, "place-standing-order failed at pay, which isn't one of its steps on the map."]);
});

test("a failure message with an address or a password in it stays off the page, and out of the note", () => {
  for (const says of ["Can't reach http://10.20.0.15/orders", "Login failed for Server=orders;Password=sourdough1"]) {
    const { results, notes } = read([{ ...passed, result: "failed", says }]);
    assert.deepEqual([results[0].passed, results[0].says], [false, undefined]);
    assert.match(notes[0], /the message was left out/);
    assert.doesNotMatch(JSON.stringify({ results, notes }), /10\.20|sourdough1/);
  }
  assert.equal(read([{ ...passed, result: "failed", says: "Expected Friday.\n   at Orders.Steps.Check() in C:\\work" }]).results[0].says, "Expected Friday.", "one line, not the trace");
});

test("a file that isn't results says what one looks like", () => {
  assert.throws(() => readResults(g, "{", "run.json"), /^Error: run\.json can't be read as JSON or YAML\.$/);
  assert.throws(() => readResults(g, "[]", "run.json"), /run\.json has no `results`\. It is a list under `results`, each with `use_case` and `result: passed` or `failed`/);
});

test("viz shows results only when it is given some, and says what it left out", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-results-"));
  const out = join(dir, "map.html"), extra = join(dir, "extra.json");
  const viz = (...args: string[]) => execFileSync("node", [CLI, "viz", EXAMPLE, "--out", out, ...args], { encoding: "utf8", stdio: "pipe" });
  assert.doesNotMatch(viz(), /test result/);
  assert.match(readFileSync(out, "utf8"), /"tests":false/);
  assert.match(viz("--results", RESULTS), /148 nodes, 18 test results/);
  assert.match(readFileSync(out, "utf8"), /"tests":true/);
  writeFileSync(extra, JSON.stringify({ ran: "2026-12-24", results: [{ use_case: "schedule-staff", result: "passed" }] }));
  assert.match(viz("--results", RESULTS, "--results", extra), /19 test results/);
  writeFileSync(extra, "[]");
  assert.throws(() => viz("--results", extra), /has no `results`/);
  assert.throws(() => viz("--results", join(dir, "gone.json")), /There is no results file at .*gone\.json\. Run the tests first/);
});

test("the example's results all belong to the example", () => {
  const { results, notes } = readResults(g, readFileSync(RESULTS, "utf8"));
  assert.deepEqual(notes, []);
  assert.deepEqual(results.filter((r) => !r.passed).map((r) => [r.useCase, r.step]), [["use_case:cancel-order", "order-is-closed"]]);
});
