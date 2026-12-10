import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, fixtureGraph, memRepo, persona, EXAMPLE } from "./helpers.js";
import { load } from "../src/load.js";
import { validate, hasErrors } from "../src/validate.js";
import { trustOf } from "../src/model.js";
import { Graph } from "../src/graph.js";
import { globToRegExp, matchesAny } from "../src/glob.js";

const errors = (repo: ReturnType<typeof memRepo>) => validate(repo).filter((p) => p.level === "error").map((p) => p.message);

test("loads every node and gap in the fixture", () => {
  const r = fixture();
  assert.equal(r.config.name, "Fixture Shop");
  assert.equal(r.nodes.length, 12);
  assert.equal(r.gaps.length, 1);
  assert.deepEqual(r.problems, []);
});

test("the fixture and the bakery example validate with no errors", () => {
  assert.equal(hasErrors(validate(fixture())), false);
  const bakery = validate(load(EXAMPLE));
  assert.deepEqual(bakery.filter((p) => p.level === "error"), []);
});

test("trust words follow status and review", () => {
  const g = fixtureGraph();
  assert.equal(g.trust("persona:shopper"), "reviewed");
  assert.equal(g.trust("rule:tax-at-checkout"), "single-source");
  assert.equal(g.trust("rule:wrap-fee"), "unreviewed");
  assert.equal(trustOf({ status: "stale", review: {} }), "needs-recheck");
  assert.equal(trustOf({ status: "contradicted", review: {} }), "known-false");
});

test("confirmed knowledge needs a reviewer other than the author and a source", () => {
  const msgs = errors(memRepo([persona("a", { status: "confirmed", review: { author: "ana" } })]));
  assert.ok(msgs.some((m) => m.includes("reviewer other than the author")));
  assert.ok(msgs.some((m) => m.includes("review.sources")));
});

test("the author cannot review their own knowledge", () => {
  const msgs = errors(memRepo([persona("a", { status: "confirmed", review: { author: "ana", reviewed_by: ["ana"], sources: ["x"] } })]));
  assert.ok(msgs.some((m) => m.includes("cannot also be a reviewer")));
});

test("a bypass with a reason makes single-source confirmation valid", () => {
  const repo = memRepo([persona("a", { status: "confirmed", review: { author: "ana", sources: ["interview"], bypass: "Only Ana knows." } })]);
  assert.deepEqual(errors(repo), []);
  assert.equal(new Graph(repo).trust("persona:a"), "single-source");
});

test("links must point at nodes that exist, with the right types at each end", () => {
  const uc = { id: "use_case:buy", type: "use_case", title: "Buy", summary: "s", status: "proposed", links: [{ to: "persona:ghost", type: "serves", status: "proposed" }] };
  assert.ok(errors(memRepo([uc])).some((m) => m.includes("does not exist")));
  const wrong = { ...uc, links: [{ to: "persona:shopper", type: "realizes", status: "proposed" }] };
  assert.ok(errors(memRepo([persona(), wrong])).some((m) => m.includes('cannot "realizes"')));
  const unknown = { ...uc, links: [{ to: "persona:shopper", type: "loves", status: "proposed" }] };
  assert.ok(errors(memRepo([persona(), unknown])).some((m) => m.includes("unknown link type")));
});

test("a known-false link needs a note saying why", () => {
  const uc = { id: "use_case:buy", type: "use_case", title: "Buy", summary: "s", status: "proposed", links: [{ to: "persona:shopper", type: "serves", status: "contradicted" }] };
  assert.ok(errors(memRepo([persona(), uc])).some((m) => m.includes("needs a `note`")));
});

test("a link cannot be confirmed on a node that is not", () => {
  const uc = { id: "use_case:buy", type: "use_case", title: "Buy", summary: "s", status: "proposed", links: [{ to: "persona:shopper", type: "serves", status: "confirmed" }] };
  assert.ok(errors(memRepo([persona(), uc])).some((m) => m.includes("confirm the node first")));
});

test("ids follow type:slug and match their file name", () => {
  const repo = memRepo([persona()], { "nodes/persona/other.yaml": "id: persona:shopper2\ntype: persona\ntitle: x\nsummary: y\n" });
  assert.ok(errors(repo).some((m) => m.includes("File name should be shopper2.yaml")));
  const bad = memRepo([], { "nodes/persona/Bad_Id.yaml": "id: persona:Bad_Id\ntype: persona\ntitle: x\nsummary: y\n" });
  assert.ok(errors(bad).some((m) => m.includes("lower-case-words")));
});

test("each type's required fields are enforced: rules need a statement, concepts a definition", () => {
  const msgs = errors(memRepo([
    { id: "rule:r", type: "rule", title: "R", status: "proposed" },
    { id: "concept:c", type: "concept", title: "C", status: "proposed" },
  ]));
  assert.ok(msgs.some((m) => m.includes("rule needs `statement`")));
  assert.ok(msgs.some((m) => m.includes("concept needs `definition`")));
});

test("unknown types fail; types added in config are accepted", () => {
  const doc = { id: "event:launch", type: "event", title: "Launch", status: "proposed" };
  assert.ok(errors(memRepo([doc])).some((m) => m.includes('Unknown type "event"')));
  const withConfig = memRepo([doc], { "orbit.config.yaml": "name: X\ntypes:\n  - id: event\n    layer: use_cases\n    label: Event\n" });
  assert.deepEqual(errors(withConfig), []);
});

test("a config type's layer: old names still load with a warning; unknown ones are errors", () => {
  const doc = { id: "event:launch", type: "event", title: "Launch", status: "proposed" };
  const old = memRepo([doc], { "orbit.config.yaml": "name: X\ntypes:\n  - id: event\n    layer: behaviors\n" });
  assert.deepEqual(errors(old), []);
  assert.equal(old.config.types.find((t) => t.id === "event")!.layer, "use_cases");
  assert.ok(validate(old).some((p) => p.level === "warning" && p.message.includes("now called `use_cases`")));
  const typo = memRepo([doc], { "orbit.config.yaml": "name: X\ntypes:\n  - id: event\n    layer: behaviours\n" });
  assert.ok(errors(typo).some((m) => m.includes("isn't a layer") && m.includes("rules_and_concepts")));
});

test("server fields: only on servers, as text (platform may be a list)", () => {
  const server = (more: Record<string, unknown>) => ({ id: "server:box", type: "server", title: "Box", status: "proposed", summary: "A box.", review: { author: "ana" }, ...more });
  assert.deepEqual(errors(memRepo([server({ hosts: ["box.example", "10.0.0.4"], os: "Ubuntu 22.04", platform: ["nginx 1.24", "Node 20"], hosting: "Rented VM" })])), []);
  assert.ok(errors(memRepo([server({ os: ["Ubuntu", "22.04"] })])).includes("`os` is one line of text."));
  const persona = { id: "persona:p", type: "persona", title: "P", status: "proposed", summary: "P.", os: "macOS", review: { author: "ana" } };
  assert.ok(errors(memRepo([persona])).includes("Only servers have `os`."));
});

test("a YAML parse error is reported against its file", () => {
  const repo = memRepo([], { "nodes/persona/broken.yaml": "id: [unclosed\n" });
  assert.ok(validate(repo).some((p) => p.level === "error" && p.file === "nodes/persona/broken.yaml"));
});

test("warnings point at knowledge worth adding", () => {
  const repo = memRepo([{ id: "rule:lonely", type: "rule", title: "Lonely", statement: "s", status: "proposed" }]);
  const warnings = validate(repo).filter((p) => p.level === "warning").map((p) => p.message);
  assert.ok(warnings.some((m) => m.includes("constrains no use case")));
});

test("graph traversal follows links toward people and never follows known-false links", () => {
  const g = fixtureGraph();
  assert.deepEqual(g.neighbors("implementation:checkout-api", "up").sort(), ["rule:tax-at-checkout", "use_case:check-out"]);
  assert.deepEqual(g.neighbors("implementation:old-tax", "up"), []);
  assert.ok(g.reach("implementation:price-lib", "up").has("persona:shopper"));
  assert.ok(g.reach("rule:tax-at-checkout", "down").has("concept:delivery-address"));
  assert.ok(g.reachesType("implementation:checkout-api", "objective"));
});

test("paths up end at personas and objectives", () => {
  const paths = fixtureGraph().pathsUp("implementation:checkout-api").map((p) => p.at(-1));
  assert.ok(paths.includes("persona:shopper"));
  assert.ok(paths.includes("objective:sell-more"));
});

test("glob matching handles **, * and folder prefixes", () => {
  assert.ok(globToRegExp("src/**/*.cs").test("src/a/b/C.cs"));
  assert.ok(globToRegExp("src/**/*.cs").test("src/C.cs"));
  assert.ok(!globToRegExp("src/*.cs").test("src/a/C.cs"));
  assert.ok(matchesAny("src/Checkout/Pay.ts", ["src/Checkout/**"]));
  assert.ok(matchesAny("./src/Price/fmt.ts", ["src/Price/*.ts"]));
  assert.ok(!matchesAny("src/Pricing/fmt.ts", ["src/Price/**"]));
});
