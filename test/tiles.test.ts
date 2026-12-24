import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { stringify } from "yaml";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { pagesData } from "../src/pages.js";
import { readResults, type Result } from "../src/results.js";
import { tested, tiles } from "../src/tiles.js";
import { templatePath } from "../src/viz.js";

type Doc = Record<string, unknown>;
const bakery = () => new Graph(load(EXAMPLE));
const RESULTS = readFileSync(fileURLToPath(new URL("../../examples/bakery-tests/results.json", import.meta.url)), "utf8");
const link = (to: string, type: string, more: Doc = {}) => ({ to, type, ...more });
const app = (slug: string, more: Doc = {}) => ({ id: `app:${slug}`, type: "app", title: slug, status: "proposed", summary: "s", review: { author: "ana" }, ...more });
const code = (slug: string, more: Doc = {}) => ({ id: `implementation:${slug}`, type: "implementation", title: slug, summary: "s", repo: "shop", paths: [`${slug}/**`], ...more });
const doing = (slug: string, who: string[], links: Doc[] = [], more: Doc = {}) => ({ id: `use_case:${slug}`, type: "use_case", title: slug, status: "proposed", summary: "s", review: { author: "ana", sources: ["interview:one"] }, links: [...who.map((w) => link(`persona:${w}`, "serves")), ...links], ...more });
const after = (slug: string) => link(`use_case:${slug}`, "comes_after");
const reading = (slug: string, more: Doc): Record<string, string> => ({ [`read/${slug}.yaml`]: stringify({ of: `use_case:${slug}`, read: "2026-12-24", ...more }) });
const from = (docs: Doc[], extra: Record<string, string> = {}, results?: Result[]) => tiles(new Graph(memRepo(docs, extra)), results);
const tail = (ids: string[]) => ids.map((id) => id.split(":")[1]);

// ------------------------------------------------------------ what tests said

test("what tests said is kept apart by app, and one failing app is a failure", () => {
  const r = (passed: boolean, app?: string): Result => ({ useCase: "use_case:order", passed, on: "2026-12-23", ...(app ? { app } : {}) });
  assert.equal(tested([]), "none");
  assert.equal(tested([r(true, "app:till"), r(false, "app:shop")]), "failed");
  assert.deepEqual([tested([r(true, "app:till")], "app:till"), tested([r(true, "app:till")], "app:shop"), tested([r(true)], "app:shop")], ["passed", "none", "passed"]);
});

test("the page works out what tests said the way this does, in every app", () => {
  // The pages can't import TypeScript, so they keep their own copy of these lines.
  const g = bakery();
  const { results } = readResults(g, RESULTS);
  const html = readFileSync(templatePath("pages.html"), "utf8");
  const lines = html.slice(html.indexOf("// ---- how far"), html.indexOf("// ---- end of how far"));
  const testedOf = new Function(`${lines}\nreturn testedOf;`)() as (u: unknown, app?: string) => string;
  const seen = new Set<string>();
  for (const u of pagesData(g, "", { results }).uses)
    for (const app of [undefined, ...u.apps]) {
      const want = tested(results.filter((r) => r.useCase === u.id), app);
      assert.equal(testedOf(u, app), want, `${u.id} in ${app ?? "every app"}`);
      seen.add(want);
    }
  assert.deepEqual([...seen].sort(), ["failed", "none", "passed"], "the example has one of each");
});

// ------------------------------------------------------------ people, apps and journeys

test("a journey is laid out in columns, and a stop says what it follows when that isn't plain", () => {
  const { people } = from([
    persona("buyer"), persona("baker"),
    doing("order", ["buyer"], [], { goal: "Bread every week." }), doing("bake", ["baker"], [after("order")]), doing("deliver", ["baker"], [after("bake")]), doing("cancel", ["buyer"], [after("order")]), doing("refund", ["buyer"], [after("cancel")]), doing("browse", ["buyer"]),
  ]);
  const [buyer, baker] = ["persona:buyer", "persona:baker"].map((id) => people.find((p) => p.id === id)!);
  assert.equal(buyer.starts[0].goal, "Bread every week.");
  assert.deepEqual(buyer.starts[0].cols.map((c) => c.map((x) => tail([x.id, ...(x.after ? [x.after] : [])]).join(" after "))), [["order"], ["bake", "cancel"], ["deliver", "refund after cancel"]]);
  assert.deepEqual(tail(buyer.alone), ["browse"]);
  assert.deepEqual(baker.starts, []);
  assert.deepEqual(baker.partOf.map((x) => [x.whose, tail(x.mine)]), [["persona:buyer", ["bake", "deliver"]]]);
  // Cancelling and refunds never reach the baker, so the baker's page leaves that branch out.
  assert.deepEqual(baker.partOf[0].cols.map((c) => tail(c.map((x) => x.id))), [["order"], ["bake"], ["deliver"]]);
  assert.deepEqual([tail(buyer.uses).sort(), tail(baker.uses)], [["bake", "browse", "cancel", "deliver", "order", "refund"], ["bake", "deliver"]]);
});

test("nobody is left out: a person with nothing to do yet, and things to do with nobody named", () => {
  const { people } = from([persona("miller"), persona("buyer"), doing("order", ["buyer"]), doing("shape-loaves", [])]);
  assert.deepEqual(people.map((p) => [p.id, tail(p.uses)]), [["persona:buyer", ["order"]], [null, ["shape-loaves"]], ["persona:miller", []]]);
});

test("everything on the tiles is on the map, and every use case is somebody's or nobody's", () => {
  const g = bakery();
  const t = tiles(g, readResults(g, RESULTS).results);
  const known = (ids: (string | null)[]) => ids.forEach((id) => id === null || assert.ok(g.byId.has(id), id));
  for (const p of t.people) known([p.id, ...p.uses, ...p.apps, ...p.alone, ...p.starts.flatMap((r) => r.cols.flat().map((x) => x.id))]);
  for (const a of t.apps) known([a.id, ...a.uses, ...a.people, ...a.code, ...a.servers, ...a.databases]);
  for (const u of t.uses) known([u.id, ...u.who, ...u.why, ...u.apps, ...u.rules, ...u.before, ...u.next, ...u.ways.flatMap((w) => [w.app, ...w.steps.flatMap((s) => [...s.files.map((f) => f.node), ...s.calls.map((c) => c.node), ...[...s.reads, ...s.changes].flatMap((x) => [x.db, x.concept])])])]);
  for (const d of t.decisions) known([d.rule, ...d.about, ...d.on.flatMap((x) => [x.useCase, x.app]), ...d.sides.flatMap((s) => s.code.map((c) => c.node))]);
  for (const r of t.reasons) known(r.on);
  known(t.loose);
  assert.equal(new Set(t.people.flatMap((p) => p.uses)).size, t.uses.length);
  assert.deepEqual(t.people.slice(0, 2).map((p) => p.id), ["persona:wholesale-buyer", "persona:online-customer"], "the longest journeys first");
  // Everything there is to decide is met somewhere: on a step, a use case, or code nobody's work leads to.
  assert.deepEqual(t.decisions.filter((d) => !d.on.length && !d.about.length).map((d) => d.id), []);
  assert.deepEqual(t.uses.flatMap((u) => u.ways.flatMap((w) => w.steps.flatMap((s) => s.files.filter((f) => !f.node).map((f) => `${u.id} ${f.path}`)))), [], "every file a step runs is on a page");
});

test("what nobody's work leads to is listed apart, once somebody has read the app around it", () => {
  const docs = [
    persona("buyer"), app("shop"),
    doing("order", ["buyer"], [link("app:shop", "happens_in")]),
    code("orders", { links: [link("app:shop", "part_of"), link("server:box", "runs_on")] }),
    { id: "server:box", type: "server", title: "Box", status: "proposed", summary: "s", review: { author: "sam" } },
    { id: "server:spare", type: "server", title: "Spare", status: "proposed", summary: "s", review: { author: "sam" } },
    code("oven-timer"),
  ];
  assert.deepEqual(tail(from(docs).loose).sort(), ["oven-timer", "spare"], "nobody has read the shop yet, so its code isn't called dark");
  const read = (file: string) => reading("order", { steps: [{ id: "fill", title: "Fill it in", code: [`code:shop/${file}`] }] });
  assert.deepEqual(tail(from(docs, read("elsewhere/new.asp")).loose).sort(), ["orders", "oven-timer", "spare"]);
  assert.deepEqual(tail(from(docs, read("orders/new.asp")).loose).sort(), ["oven-timer", "spare"]);
});

// ------------------------------------------------------------ how a use case is done

const shop = (extra: Doc[] = []) => [
  persona("buyer"), app("shop"),
  { id: "integration:mail", type: "integration", title: "Mail", summary: "s" },
  { id: "database:db", type: "database", title: "DB", status: "proposed", summary: "s", review: { author: "ana" } },
  code("orders", { links: [link("app:shop", "part_of")] }),
  doing("order", ["buyer"], [link("app:shop", "happens_in")]),
  ...extra,
];

test("a step holds what it runs, calls, reads and changes, and what only happens sometimes has no number", () => {
  const { uses } = from(shop(), reading("order", {
    steps: [
      { id: "fill", title: "Fill it in", person: "Picks a cake.", code: ["code:shop/orders/new.asp#Save", "code:shop/orders/new.asp#Check"], reads: ["db.tblCakes"], changes: ["db.tblOrders"] },
      { id: "receipt", title: "Get a receipt", when: "they want one", code: ["code:shop/orders/mail.asp"], calls: ["integration:mail", "BakeCOM.Printer"] },
      { id: "done", title: "See it saved", code: ["code:shop/orders/show.asp"], reads: ["db.dbo.tblOrders"] },
    ],
  }));
  const [w] = uses[0].ways;
  assert.deepEqual([w.app, w.read, w.none], [null, "2026-12-24", null], "done in one app, so it needn't say which");
  assert.deepEqual(w.steps.map((s) => [s.id, s.n, s.when]), [["fill", 1, null], ["receipt", null, "they want one"], ["done", 2, null]]);
  assert.deepEqual(w.steps[0].files, [{ path: "shop/orders/new.asp", node: "implementation:orders" }], "two routines in one file are one file");
  assert.deepEqual([w.steps[0].reads, w.steps[0].changes], [[{ name: "tblCakes", db: "database:db", concept: null }], [{ name: "tblOrders", db: "database:db", concept: null }]]);
  assert.deepEqual(w.steps[1].calls, [{ name: "Mail", node: "integration:mail" }, { name: "BakeCOM.Printer", node: null }], "what nobody knows is named all the same");
  assert.equal(w.steps[2].reads[0].name, "dbo.tblOrders");
});

test("with no steps, the page says why: nobody found the code, nobody read it, or it was read and doesn't do this", () => {
  const apps = [app("till"), app("kiosk"), code("counter", { links: [link("app:till", "part_of")] })];
  const order = doing("order", ["buyer"], ["shop", "till", "kiosk"].map((a) => link(`app:${a}`, "happens_in")));
  const docs = [...shop(apps).filter((d) => d.id !== "use_case:order"), order];
  const none = (extra: Record<string, string>) => from(docs, extra).uses[0].ways.map((w) => [w.app, w.none]);
  assert.deepEqual(none({}), [["app:kiosk", "no-code"], ["app:shop", "not-read"], ["app:till", "not-read"]]);
  assert.deepEqual(none(reading("order", { nothing_in: ["app:till"], steps: [{ id: "fill", title: "Fill it in", app: "app:shop", code: ["code:shop/orders/new.asp"] }] })), [["app:shop", null], ["app:kiosk", "no-code"], ["app:till", "not-here"]]);
});

test("steps a person described before anybody read the code still draw, with what their code is linked to", () => {
  const steps = [{ id: "fill", title: "Fill it in", code: ["code:shop/orders/new.asp"] }, { id: "check", title: "Check it", code: ["code:shop/orders/show.asp"] }];
  const docs = [
    { id: "concept:order", type: "concept", title: "Order", status: "proposed", definition: "d", review: { author: "ana" } },
    ...shop().filter((d) => !["use_case:order", "implementation:orders"].includes(String(d.id))),
    code("orders", { links: [link("app:shop", "part_of"), link("concept:order", "writes", { at: ["orders/new.asp"] }), link("integration:mail", "depends_on", { at: ["orders/show.asp"] })] }),
    doing("order", ["buyer"], [link("app:shop", "happens_in")], { steps }),
  ];
  const [w] = from(docs).uses[0].ways;
  assert.equal(w.read, null, "a person described it");
  assert.deepEqual(w.steps.map((s) => [s.calls.map((c) => c.name), s.changes.map((t) => [t.name, t.concept])]), [[[], [["Order", "concept:order"]]], [["Mail"], []]]);
});

// ------------------------------------------------------------ what there is to decide

const rule = (more: Doc = {}) => ({ id: "rule:fee", type: "rule", title: "Fee", status: "proposed", statement: "A late order costs more.", review: { author: "rosa", sources: ["interview:2026-10-14-rosa"] }, links: [link("use_case:order", "constrains")], ...more });
const steps = { steps: [{ id: "fill", title: "Fill it in", code: ["code:shop/orders/new.asp"] }, { id: "tweak", title: "Change it", when: "something has to change", code: ["code:shop/orders/edit.asp"] }] };
const fee = (more: Doc = {}): Record<string, string> => ({ "gaps/fee.yaml": stringify({ id: "gap:fee", question: "Does a late order cost more?", status: "open", about: ["rule:fee"], options: [{ says: "Yes", code: ["code:shop/orders/new.asp"] }, { says: "No", code: ["code:shop/orders/edit.asp"], rule: "A late order costs the same." }], ...more }) });

test("a decision comes up on the step that goes against what somebody said, and its rule on the use case", () => {
  const t = from([...shop(), rule()], { ...reading("order", steps), ...fee() });
  const [d] = t.decisions;
  assert.deepEqual(d.on, [{ useCase: "use_case:order", app: null, step: "tweak" }], "the step that does what Rosa said raises nothing");
  assert.deepEqual(d.sides.map((s) => [s.says, s.backers, s.names, s.rule]), [["Yes", [{ by: "rosa", on: "2026-10-14" }], ["shop"], null], ["No", [], ["shop"], "A late order costs the same."]]);
  assert.deepEqual(t.uses[0].rules, ["rule:fee"]);
  assert.deepEqual(t.rules["rule:fee"].map((x) => [x.code, x.state, x.decision, x.side]), [["implementation:orders", "differs", "gap:fee", 1]]);
});

test("with nobody's word on either side, both steps ask", () => {
  const gap = { "gaps/fee.yaml": stringify({ id: "gap:fee", question: "Does a late order cost more?", status: "open", about: ["use_case:order"], options: [{ says: "Yes", code: ["code:shop/orders/new.asp"], rule: "It does." }, { says: "No", code: ["code:shop/orders/edit.asp"], rule: "It doesn't." }] }) };
  assert.deepEqual(from(shop(), { ...reading("order", steps), ...gap }).decisions[0].on.map((x) => x.step), ["fill", "tweak"]);
});

test("a guess at why, and what somebody said about it, is on the use case it explains", () => {
  const why = (more: Doc = {}): Record<string, string> => ({ "gaps/why.yaml": stringify({ id: "gap:why", kind: "why", question: "Why take orders online?", guess: "So nobody has to queue.", notes: "The page says skip the line.", status: "open", about: ["use_case:order"], route_to: "dana", ...more }) });
  assert.deepEqual(from(shop(), why()).reasons, [{ id: "gap:why", on: ["use_case:order"], who: "dana", says: "So nobody has to queue.", from: "The page says skip the line.", answer: null }]);
  const [r] = from(shop(), why({ status: "answered", answer: { says: "So nobody has to queue.", agreed: true, by: "dana", on: "2026-12-24" } })).reasons;
  assert.deepEqual(r.answer, { by: "dana", on: "2026-12-24", agreed: true });
});
