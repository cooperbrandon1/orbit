import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stringify } from "yaml";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { journeysOf } from "../src/steps.js";
import { affected, affectedMarkdown, affectedText } from "../src/affected.js";
import { contextMarkdown, questions } from "../src/commands.js";
import { search } from "../src/search.js";
import { diffRepos, diffText } from "../src/diff.js";
import { listData } from "../src/list.js";
import { merge } from "../src/merge.js";
import { brokenSources } from "../src/survey.js";
import { validate } from "../src/validate.js";

type Doc = Record<string, unknown>;
const bakery = () => new Graph(load(EXAMPLE));
const useCase = (more: Doc = {}) => ({ id: "use_case:order-cake", type: "use_case", title: "Order a cake", status: "proposed", summary: "Someone orders a cake.", review: { author: "ana", sources: ["interview:one"] }, ...more });
const messages = (...docs: Doc[]) => validate(memRepo(docs)).map((p) => `${p.level}: ${p.message}`);
const has = (ms: string[], re: RegExp) => assert.ok(ms.some((m) => re.test(m)), `${re} in\n${ms.join("\n")}`);
const pick = { id: "pick", title: "Pick a cake" };
const pay = { id: "pay", title: "Pay" };
const november = { source: "Logs", from: "2026-11-01", to: "2026-11-30", counted: "sessions" };

test("a use case done in two apps reads as two journeys, numbered apart from its side trips", () => {
  const g = bakery();
  const [old, now] = journeysOf(g, g.byId.get("use_case:place-standing-order")!);
  assert.deepEqual([old.app?.id, now.app?.id], ["app:trade-desk", "app:wholesale-portal"]);
  assert.deepEqual(old.steps.map((s) => [s.id, s.n, s.count]), [["set-up", 1, 212], ["see-it-saved", 2, 164], ["change-or-pause", null, 97]]);
  assert.equal(now.traffic, null);
  assert.deepEqual(now.steps.map((s) => s.count), [null, null]);
});

test("each step knows what its own code uses, through libraries but not into code it calls", () => {
  const g = bakery();
  const [j] = journeysOf(g, g.byId.get("use_case:cancel-order")!);
  const steps = (id: string) => [...j.needs, ...j.data].find((b) => b.node.id === id)?.steps;
  assert.deepEqual(steps("implementation:cancel-flow"), ["ask-to-cancel", "go-to-the-store"]);
  assert.deepEqual(steps("integration:paygate"), ["ask-to-cancel", "go-to-the-store", "order-is-closed"]);
  assert.deepEqual(steps("integration:textbell"), ["order-is-closed"]);
  // Cancel flow calls Preorder API, which keeps the data. The database is not behind the first step.
  assert.deepEqual(steps("database:orders-db"), ["order-is-closed"]);
});

test("the newest window is shown, for the app it was counted in", () => {
  const g = new Graph(memRepo([useCase({ steps: [pick], traffic: [{ ...november, steps: { pick: 9 } }, { ...november, from: "2026-10-01", to: "2026-10-31", steps: { pick: 5 } }] })]));
  assert.equal(journeysOf(g, g.byId.get("use_case:order-cake")!)[0].steps[0].count, 9);
});

test("steps are checked: shape, order, addresses and what they were read from", () => {
  const steps = (...s: unknown[]) => messages(useCase({ steps: s }));
  assert.ok(!messages(useCase({ steps: [pick, pay] })).some((m) => m.startsWith("error")));
  has(steps("Pick a cake"), /error: `steps` is a list/);
  has(steps({ title: "Pick" }), /Step 1 needs an `id`/);
  has(steps(pick, pick), /Two steps have the id pick/);
  has(steps({ id: "pick" }), /Step pick needs a `title`/);
  has(steps({ ...pick, side_trip: true }), /comes after the step people take it from/);
  has(steps({ ...pick, code: ["src/Cart.cs"] }), /`code` is a list like/);
  has(steps({ ...pick, at: ["/order?email=a"] }), /leave out everything from the `\?`/);
  has(steps({ ...pick, at: ["shop.example/order"] }), /start with \//);
  has(steps({ ...pick, evidence: "inferred" }), /what it was read from/);
  has(steps({ ...pick, evidence: "observed" }), /only `inferred`/);
  has(steps({ ...pick, app: "app:gone" }), /id of an app on the map/);
  has(steps({ ...pick, log_paths: ["/x"] }), /warning: Step pick: Orbit doesn't read `log_paths`/);
  has(messages({ id: "concept:cake", type: "concept", title: "Cake", status: "proposed", definition: "A cake.", review: { author: "ana" }, steps: [pick] }), /Only use cases have `steps`/);
  has(messages(useCase({ review: { author: "ana", evidence: "inferred", sources: ["code:shop/a.cs"] }, steps: [pick] })), /its steps are `evidence: inferred` too/);
});

test("a count needs its source, its days, what was counted and a step it belongs to", () => {
  const traffic = (t: Doc) => messages(useCase({ steps: [pick], traffic: [t] }));
  assert.ok(!traffic({ ...november, steps: { pick: 3 } }).some((m) => m.startsWith("error")));
  has(traffic({ source: "Logs", counted: "sessions", steps: { pick: 3 } }), /the days it covers/);
  has(traffic({ ...november, to: "2026-10-01", steps: {} }), /`from` is after `to`/);
  has(traffic({ ...november, counted: "hits", steps: {} }), /sessions, visits, requests/);
  has(traffic({ ...november, steps: { gone: 3 } }), /counts gone, which is not a step here/);
  has(traffic({ ...november, steps: { pick: "3" } }), /whole numbers/);
  has(traffic({ ...november, steps: { pick: 3 }, arrives_from: { "/x?user=1": 2 } }), /often about a person/);
});

const reviewed = (more: Doc) => memRepo([useCase({ status: "confirmed", review: { author: "ana", reviewed_by: ["ben"], sources: ["interview:one"] }, ...more })]);
const errors = (a: ReturnType<typeof memRepo>, b: ReturnType<typeof memRepo>) => diffRepos(a, b, "cy").problems.filter((p) => p.level === "error").map((p) => p.message);

test("drafted steps, traffic and moved code leave a review alone; a stated step doesn't", () => {
  const guess = { ...pay, evidence: "inferred", code: ["code:shop/pay.asp"] };
  assert.deepEqual(errors(reviewed({ steps: [pick] }), reviewed({ steps: [pick, guess], traffic: [{ ...november, steps: { pick: 1 } }] })), []);
  assert.deepEqual(errors(reviewed({ steps: [pick] }), reviewed({ steps: [{ ...pick, code: ["code:shop/pick.asp"] }] })), []);
  assert.match(errors(reviewed({ steps: [pick] }), reviewed({ steps: [pick, pay] }))[0], /Substantive edit to confirmed knowledge \(steps\)/);
  assert.match(errors(reviewed({ steps: [pick, pay] }), reviewed({ steps: [pay, pick] }))[0], /\(steps\)/);
});

test("a reviewed use case can happen in another app too: that waits for its own check and is listed", () => {
  const inShop = { to: "app:shop", type: "happens_in", status: "proposed" };
  const later = [{ to: "app:till", type: "happens_in", status: "proposed" }, { to: "use_case:pay", type: "comes_after", status: "proposed", evidence: "inferred" }];
  const before = reviewed({ links: [inShop], steps: [pick] });
  const guess = { ...pay, app: "app:till", evidence: "inferred" };
  const after = reviewed({ links: [inShop, ...later], steps: [pick, guess] });
  assert.deepEqual(errors(before, after), []);
  const [change] = diffRepos(before, after, "cy").changes;
  assert.deepEqual([change.substantive, change.arrived], [[], ["step pay", "happens_in app:till", "comes_after use_case:pay"]]);
  assert.match(diffText(diffRepos(before, after, "cy")), /\(confirmed\) {2}to confirm: step pay, happens_in app:till, comes_after use_case:pay/);
  // Already confirmed, taken away, or on the way up to who it is for: somebody has to look at the use case again.
  assert.match(errors(before, reviewed({ links: [inShop, { ...later[0], status: "confirmed" }], steps: [pick] }))[0], /\(links\)/);
  assert.match(errors(after, before)[0], /\(links\)/);
  assert.match(errors(before, reviewed({ links: [inShop, { to: "persona:shopper", type: "serves", status: "proposed" }], steps: [pick] }))[0], /\(links\)/);
  // Confirming it in the same change as adding to it is still refused.
  const both = memRepo([useCase({ status: "confirmed", links: [inShop, ...later], steps: [pick], review: { author: "ana", reviewed_by: ["ben", "cy"], sources: ["interview:one"] } })]);
  assert.match(errors(before, both)[0], /added themselves as a reviewer while changing it/);
});

test("a step stops being inferred only when a person described it", () => {
  const a = memRepo([useCase({ steps: [{ ...pick, evidence: "inferred", code: ["code:shop/pick.asp"] }] })]);
  assert.match(errors(a, memRepo([useCase({ steps: [pick] })]))[0], /Taking `evidence: inferred` off pick says a person described it/);
  assert.deepEqual(errors(a, memRepo([useCase({ steps: [pick], review: { author: "ana", sources: ["interview:one", "interview:two"] } })])), []);
});

test("affected names the steps a change is in, even when no code node claims the file", () => {
  const g = bakery();
  const a = affected(g, ["orders/confirm.asp"], "TradeDesk");
  assert.match(affectedText(g, a), /Steps it changes:\n  Place a standing order, in Trade desk: 2\. See that it was saved\n/);
  assert.match(affectedText(g, affected(g, ["src/Wholesale/Portal/StandingOrders.cs"], "bakery-orders")), /in Wholesale portal: 1\. Set up or change the order \(Inferred\)/);
  assert.match(affectedMarkdown(g, a), /#### Steps it changes\n\n- Place a standing order/);
  assert.deepEqual(affected(g, ["orders/confirm.asp"], "PriceBook").steps, []);
  const bare = new Graph(memRepo([useCase({ steps: [{ ...pick, code: ["code:shop/pick.asp"] }] })]));
  assert.match(affectedText(bare, affected(bare, ["pick.asp"], "shop")), /Order a cake: 1\. Pick a cake/);
});

test("context, search, questions and the page carry the steps", () => {
  const g = bakery();
  const text = contextMarkdown(g, ["use_case:place-standing-order"]);
  assert.match(text, /### How it is done in Trade desk\n\n- 1\. Set up the order: .*\(dana confirmed it 2026-12-23; 212 sessions; `TradeDesk\/orders\/standing\.asp`\)/);
  assert.match(text, /### How it is done in Wholesale portal\n\n- 1\. Set up or change the order: .*\(Inferred; /);
  assert.match(text, /- Sessions counted from Web server logs, office server, 2026-11-01 to 2026-11-30\./);
  assert.ok(search(g, "confirm.asp").some((h) => h.node.id === "use_case:place-standing-order"));
  assert.deepEqual(questions(g).filter((q) => q.kind === "Inferred steps").map((q) => [q.about, q.category]), [["use_case:cancel-order", "business"], ["use_case:place-standing-order", "business"]], "steps somebody confirmed aren't asked about again");
  const page = listData(g, "2026-12-22").pages.find((p) => p.id === "use_case:cancel-order")!;
  assert.deepEqual(page.journeys[0].steps.map((s) => s.n), [1, null, 2]);
});

test("a step whose file or symbol is gone is a broken source", () => {
  const g = new Graph(memRepo([useCase({ steps: [{ ...pick, code: ["code:shop/pick.asp#Choose", "code:shop/gone.asp"] }] })]));
  assert.deepEqual(brokenSources(g, "shop", ["pick.asp"], () => "Sub Pick").map((b) => [b.source, b.problem]), [["step pick: code:shop/gone.asp", "no file"], ["step pick: code:shop/pick.asp#Choose", "no symbol"]]);
});

test("a merge brings the steps along, and says so when both nodes had them", () => {
  const dir = mkdtempSync(join(tmpdir(), "orbit-steps-"));
  mkdirSync(join(dir, "nodes/use_case"), { recursive: true });
  const write = (slug: string, more: Doc) => writeFileSync(join(dir, `nodes/use_case/${slug}.yaml`), stringify(useCase({ id: `use_case:${slug}`, title: slug, ...more })));
  write("a", { steps: [pick] });
  write("b", {});
  write("c", { steps: [pay] });
  merge(dir, "use_case:a", "use_case:b", { on: "2026-12-22" });
  assert.match(readFileSync(join(dir, "nodes/use_case/b.yaml"), "utf8"), /steps:\n  - id: pick/);
  assert.match(merge(dir, "use_case:c", "use_case:b", { on: "2026-12-22" }).notes.join(" "), /kept its own steps/);
});
