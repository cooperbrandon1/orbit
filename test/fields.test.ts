import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { memRepo } from "./helpers.js";
import { NODE_FIELDS } from "../src/fields.js";
import { SUBSTANTIVE_FIELDS } from "../src/model.js";
import { validate } from "../src/validate.js";

type Doc = Record<string, unknown>;
const rule = (slug: string, more: Doc = {}) => ({ id: `rule:${slug}`, type: "rule", title: slug, status: "proposed", statement: "Cakes are ordered two days ahead.", review: { author: "ana", sources: ["interview:one"] }, ...more });
/** Only what validate says about names nothing reads. */
const said = (docs: Doc[], extra: Record<string, string> = {}) =>
  validate(memRepo(docs, extra)).filter((p) => p.message.includes("Orbit doesn't read")).map((p) => `${p.level}: ${p.message}`);

test("a misspelled field is pointed out, with the one it was meant to be", () => {
  assert.match(said([rule("a", { sumary: "Two days." })])[0], /^warning: Orbit doesn't read `sumary`\. Did you mean `summary`\?/);
  assert.match(said([rule("a", { appliesWhen: "It is a cake." })])[0], /Did you mean `applies_when`\?/);
  assert.match(said([rule("a", { links: [{ to: "rule:a", type: "relates_to", notes: "x" }] })])[0], /`links\[\]\.notes`\. Did you mean `links\[\]\.note`\?/);
  assert.deepEqual(said([rule("a", { rationale: "Dough rests overnight.", caveats: ["Not in December."] })]), []);
  // With `status` there as well, `stats` is somebody's own field, not a slip.
  assert.match(said([rule("a", { stats: { orders: 4 } })])[0], /^warning: Orbit doesn't read `stats`, .* call it `x-stats`/);
});

test("a slip that would make a claim look more trusted is an error", () => {
  const drafted = { author: "sam", sources: ["code:shop/Cake.cs"] };
  // Each of these holds a claim back. Dropped without a word, a guess reads as said and a known-false link is followed.
  for (const [doc, path] of [
    [{ review: { ...drafted, evidense: "inferred" } }, "review.evidense"],
    [{ review: drafted, evidence: "inferred" }, "evidence"],
    [{ status: undefined, staus: "contradicted", notes: "Wrong." }, "staus"],
    [{ links: [{ to: "rule:b", type: "relates_to", staus: "contradicted", note: "No." }] }, "links[].staus"],
  ] as [Doc, string][]) {
    const [first] = said([rule("a", doc), rule("b")]);
    assert.ok(first?.startsWith(`error: Orbit doesn't read \`${path}\``), `${path}: ${first}`);
    assert.match(first, /looks more trusted than it is/);
  }
  const step = { id: "pick", title: "Pick a cake", evidense: "inferred", code: ["code:shop/Pick.cs"] };
  assert.match(said([{ id: "use_case:order", type: "use_case", title: "Order", status: "proposed", summary: "s", review: drafted, steps: [step] }])[0], /^error: Step pick: .*Did you mean `evidence`\? Without it this step reads as something a person described/);
});

test("a field of someone's own is named once however many files hold it, and x- keeps it quiet", () => {
  const own = said([rule("a", { journey: 1 }), rule("b", { journey: 2 }), rule("c", { journey: 3 })]);
  assert.equal(own.length, 1);
  assert.match(own[0], /^warning: Orbit doesn't read `journey`, .* call it `x-journey`\. It is in 2 other files too\./);
  assert.deepEqual(said([rule("a", { "x-journey": 1, review: { author: "ana", "x-seen": "yes" }, links: [{ to: "rule:b", type: "relates_to", "x-why": "z" }] }), rule("b")]), []);
});

test("a field a config's own type requires is known, and questions are checked too", () => {
  const config = { "orbit.config.yaml": "types:\n  - { id: recipe, layer: rules_and_concepts, label: Recipe, required: [oven_minutes] }\n" };
  assert.deepEqual(said([{ id: "recipe:rye", type: "recipe", title: "Rye", status: "proposed", oven_minutes: 40, review: { author: "ana" } }], config), []);
  const gap = { "gaps/late.yaml": "id: gap:late\nquestion: How late?\nstatus: open\nabout: [rule:a]\nrouted_to: ana\n" };
  assert.match(said([rule("a")], gap)[0], /^warning: Orbit doesn't read `routed_to`\. Did you mean `route_to`\?/);
});

test("every field the source reads is one validate knows", () => {
  const src = fileURLToPath(new URL("../../src/", import.meta.url));
  const read = readdirSync(src).flatMap((f) => [...readFileSync(src + f, "utf8").matchAll(/(?:field|fieldList)\([^,()]+(?:\([^()]*\))?[^,()]*, "([a-z_]+)"\)|\.fields\.([a-z_]+)/g)].map((m) => m[1] ?? m[2]));
  assert.ok(read.length > 40, "the pattern still finds the reads");
  assert.deepEqual([...new Set([...read, ...SUBSTANTIVE_FIELDS])].filter((k) => !NODE_FIELDS.includes(k)), []);
});
