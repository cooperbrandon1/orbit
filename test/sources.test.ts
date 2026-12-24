import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { sourceView } from "../src/sources.js";
import { validate } from "../src/validate.js";
import { pagesData } from "../src/pages.js";

test("a document recorded by its web address gets a link, opened at its page", () => {
  const s = sourceView("doc:https://example.com/guides/ordering-guide.pdf#page=12@2025-03-01");
  assert.equal(s.kind, "document");
  assert.equal(s.href, "https://example.com/guides/ordering-guide.pdf#page=12");
  assert.equal(s.label, "ordering-guide.pdf (example.com)");
  assert.equal(s.section, "page 12");
  assert.equal(s.date, "2025-03-01");
});

test("a document recorded by path or name has no link, and no date unless it carries one", () => {
  assert.deepEqual(
    { ...sourceView("doc:wiki/Ordering/Cutoffs#holidays@2024-01-02"), raw: undefined },
    { kind: "document", label: "wiki/Ordering/Cutoffs", section: "holidays", date: "2024-01-02", href: undefined, raw: undefined },
  );
  const bare = sourceView("doc:handbook.docx");
  assert.equal(bare.href, undefined);
  assert.equal(bare.date, undefined);
});

test("interviews, work sessions and code read as plain words", () => {
  assert.equal(sourceView("interview:2026-10-14-rosa").label, "Interview 2026-10-14-rosa");
  const said = sourceView("session:2026-11-20-tracking-page-copy");
  assert.equal(said.label, "Said while working: tracking page copy");
  assert.equal(said.date, "2026-11-20");
  const code = sourceView("code:bakery-orders/src/Cutoff.cs#AssignBakeDay");
  assert.deepEqual([code.kind, code.label, code.section], ["code", "bakery-orders/src/Cutoff.cs", "AssignBakeDay"]);
});

test("each page carries where it came from, with a link to the document", () => {
  const rule = pagesData(new Graph(load(EXAMPLE)), "").pages.find((p) => p.id === "rule:promise-two-hour-windows")!;
  assert.deepEqual(rule.backers, [{ doc: { label: "driver-handbook.pdf (example.com)", section: "page 4", date: "2023-02-14", href: "https://example.com/bakery/driver-handbook.pdf#page=4" } }]);
});

test("validate warns about business knowledge that doesn't say where it came from", () => {
  const repo = load(EXAMPLE);
  const n = repo.nodes.find((x) => x.id === "rule:promise-two-hour-windows")!;
  n.review.sources = [];
  const problems = validate(repo).filter((p) => p.id === n.id && /where this came from/.test(p.message));
  assert.equal(problems.length, 1);
  assert.equal(problems[0].level, "warning");
});
