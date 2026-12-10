import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EXAMPLE, memRepo } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { load } from "../src/load.js";
import { validate } from "../src/validate.js";
import { affected, affectedMarkdown } from "../src/affected.js";
import { questions } from "../src/commands.js";
import { matchCalls, parseRoute, routeMatch, proposedLink } from "../src/calls.js";

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));

const code = (slug: string, more: Record<string, unknown> = {}, links: Record<string, unknown>[] = []) => ({
  id: `implementation:${slug}`,
  type: "implementation",
  title: slug.replace(/-/g, " "),
  status: "proposed",
  summary: `The ${slug}.`,
  repo: "orders",
  paths: [`src/${slug}/**`],
  review: { author: "ana" },
  links,
  ...more,
});

const api = (more: Record<string, unknown> = {}) =>
  code("orders-api", { endpoints: ["POST /orders", "GET /orders/{orderId}", "GET /orders/{orderId}/items", "GET /health"], ...more });

const site = (calls: unknown[], links: Record<string, unknown>[] = [], more: Record<string, unknown> = {}) =>
  code("shop-site", { repo: "shop-web", calls, ...more }, links);

const errors = (r: { level: string; message: string }[]) => r.filter((p) => p.level === "error").map((p) => p.message);
const route = (t: string) => parseRoute(t)!.route;

// ------------------------------------------------------------ reading routes

test("a route reads its method and path; parameters in any style are one thing", () => {
  assert.deepEqual(route("get /Orders/{id}/items").segments, ["orders", "{}", "items"]);
  assert.deepEqual(route("GET /orders/:id").segments, ["orders", "{}"]);
  assert.deepEqual(route("GET /orders/${orderId}?expand=1").segments, ["orders", "{}"]);
  const abs = parseRoute("POST https://Orders.Example/api/orders")!;
  assert.equal(abs.host, "orders.example");
  assert.deepEqual(abs.route.segments, ["api", "orders"]);
  assert.equal(parseRoute("orders/{id}"), undefined);
  assert.equal(parseRoute("FETCH /orders"), undefined);
});

test("a value the caller fills in fits only a parameter, and a base path is dropped only when something still matches", () => {
  assert.ok(routeMatch(route("GET /orders/{id}"), route("GET /orders/{orderId}")));
  assert.ok(routeMatch(route("GET /orders/latest"), route("GET /orders/{orderId}")));
  assert.equal(routeMatch(route("GET /{kind}/{id}"), route("GET /orders/{orderId}")), undefined);
  assert.equal(routeMatch(route("POST /orders"), route("GET /orders")), undefined);
  assert.deepEqual(routeMatch(route("GET /api/v2/orders/{id}"), route("GET /orders/{orderId}"))!.dropped, ["api", "v2"]);
  assert.equal(routeMatch(route("GET /stock/{sku}"), route("GET /health")), undefined);
});

// ------------------------------------------------------------ matching across repos

test("a call to a host a person tied to the code is a possible connection, with the reason", () => {
  const g = new Graph(memRepo([api({ hosts: ["config:Orders:BaseUrl"] }), site([{ call: "POST /orders", at: "src/Cart.ts#checkout", host: "config:Orders:BaseUrl" }])]));
  const r = matchCalls(g);
  assert.equal(r.candidates.length, 1);
  const [c] = r.candidates;
  assert.equal(c.from, "implementation:shop-site");
  assert.equal(c.to, "implementation:orders-api");
  assert.match(c.reasons.join(" "), /config:Orders:BaseUrl, which is recorded as orders api's/);
  const link = proposedLink(g, c);
  assert.equal(link.status, "proposed");
  assert.equal(link.evidence, "inferred");
  assert.match(link.note, /Calls POST \/orders \(at src\/Cart\.ts#checkout/);
});

test("a host on the app the code is part of counts, and a host tied to other code rules a match out", () => {
  const app = { id: "app:orders", type: "app", title: "Orders", status: "proposed", summary: "Orders.", hosts: ["orders.example"], review: { author: "ana" } };
  const other = code("billing-api", { endpoints: ["POST /orders"], hosts: ["billing.example"] });
  const ordersApi = { ...api(), links: [{ to: "app:orders", type: "part_of", status: "proposed" }] };
  const g = new Graph(memRepo([app, ordersApi, other, site(["POST https://orders.example/orders"])]));
  const r = matchCalls(g);
  assert.deepEqual(r.candidates.map((c) => c.to), ["implementation:orders-api"]);
});

test("a server's host counts for the code that runs on it, and says which server", () => {
  const box = { id: "server:web-01", type: "server", title: "Web 01", status: "proposed", summary: "A VM.", hosts: ["web-01.example"], review: { author: "ana" } };
  const other = code("billing-api", { endpoints: ["POST /orders"] });
  const ordersApi = { ...api(), links: [{ to: "server:web-01", type: "runs_on", status: "proposed" }] };
  const g = new Graph(memRepo([box, ordersApi, other, site([{ call: "POST /orders", host: "web-01.example" }])]));
  const r = matchCalls(g);
  assert.deepEqual(r.candidates.map((c) => c.to), ["implementation:orders-api"]);
  assert.match(r.candidates[0].reasons.join(" "), /web-01\.example, which is Web 01's, and orders api runs there/);
});

test("a host that only sounds like the code is a weaker reason, still worth asking", () => {
  const r = matchCalls(new Graph(memRepo([api(), site([{ call: "POST /orders", host: "config:OrdersApi:Url" }])])));
  assert.equal(r.candidates.length, 1);
  assert.match(r.candidates[0].reasons[0], /sounds like orders api/);
});

test("a path with two telling words is asked about without a host; a common one is not", () => {
  const r = matchCalls(new Graph(memRepo([api(), site(["GET /orders/{id}/items", "GET /orders/{id}", "GET /health"])])));
  assert.deepEqual(r.candidates.map((c) => c.call.route.text), ["GET /orders/{id}/items"]);
  assert.deepEqual(r.tooCommon.map((x) => x.call.route.text).sort(), ["GET /health", "GET /orders/{id}"]);
});

test("a call nothing serves is an unknown dependency", () => {
  const r = matchCalls(new Graph(memRepo([api(), site([{ call: "GET /stock/{sku}", host: "config:Stock:BaseUrl" }])])));
  assert.equal(r.unknown.length, 1);
  assert.equal(r.unknown[0].call.host, "config:Stock:BaseUrl");
});

test("calls already linked are listed, and a rejected match is never asked again", () => {
  const call = ["GET /orders/{id}/items"];
  const linked = matchCalls(new Graph(memRepo([api(), site(call, [{ to: "implementation:orders-api", type: "depends_on", status: "proposed" }])])));
  assert.equal(linked.candidates.length, 0);
  assert.equal(linked.linked.length, 1);
  const rejected = matchCalls(new Graph(memRepo([api(), site(call, [{ to: "implementation:orders-api", type: "depends_on", status: "contradicted", note: "It calls the old orders API, not this one." }])])));
  assert.equal(rejected.candidates.length, 0);
  assert.equal(rejected.tooCommon.length, 0);
  assert.equal(rejected.rejected, 1);
});

test("when two services serve the same route, each candidate says so", () => {
  const twin = code("legacy-orders", { repo: "legacy", endpoints: ["GET /orders/{id}/items"] });
  const r = matchCalls(new Graph(memRepo([api(), twin, site(["GET /orders/{id}/items"])])));
  assert.equal(r.candidates.length, 2);
  assert.ok(r.candidates.every((c) => /also serves it/.test(c.reasons.join(" "))));
});

// ------------------------------------------------------------ the rest of the map

test("possible connections and unknown dependencies are questions for whoever wrote the calling code", () => {
  const g = new Graph(memRepo([api(), site(["GET /orders/{id}/items", "GET /stock/{sku}"], [], { review: { author: "bo" } })]));
  const qs = questions(g);
  const conn = qs.find((q) => q.kind === "Possible connection")!;
  assert.match(conn.text, /^Does shop site call orders api\?/);
  assert.equal(conn.routeTo, "bo");
  const unknown = qs.find((q) => q.kind === "Unknown dependency")!;
  assert.match(unknown.text, /What serves GET \/stock\/\{sku\}/);
});

test("affected lists the code in other repos that depends on a change, and the requests it makes", () => {
  const g = new Graph(memRepo([api(), site(["GET /orders/{id}/items"], [{ to: "implementation:orders-api", type: "depends_on", status: "proposed", evidence: "inferred" }])]));
  const a = affected(g, ["src/orders-api/Items.cs"]);
  assert.equal(a.dependents.length, 1);
  assert.equal(a.dependents[0].node.id, "implementation:shop-site");
  assert.deepEqual(a.dependents[0].calls, ["GET /orders/{id}/items"]);
  assert.match(affectedMarkdown(g, a), /shop site \(shop-web\) on orders api: GET \/orders\/\{id\}\/items\. Unreviewed link, inferred\./);
});

test("validate names a route it can't read and fields on the wrong type", () => {
  const rule = { id: "rule:r", type: "rule", title: "R", status: "proposed", statement: "S.", calls: ["GET /x"], review: { author: "ana" } };
  const msgs = errors(validate(memRepo([api({ endpoints: ["orders/{id}"] }), site([{ at: "x.ts" }]), rule])));
  assert.ok(msgs.some((m) => /Endpoint "orders\/\{id\}" is not a request/.test(m)));
  assert.ok(msgs.some((m) => /Each entry in `calls` needs `call`/.test(m)));
  assert.ok(msgs.includes("Only code makes `calls`."));
});

test("the example has a possible connection, an unknown dependency, and a dependent in another repo", () => {
  const g = new Graph(load(EXAMPLE));
  const r = matchCalls(g);
  assert.ok(r.candidates.some((c) => c.from === "implementation:wholesale-portal" && c.to === "implementation:preorder-api"));
  assert.ok(r.unknown.some((u) => u.from === "implementation:stock-count-app"));
  const a = affected(g, ["src/Orders/Api.cs"]);
  assert.ok(a.dependents.some((d) => d.node.id === "implementation:order-tracking-page" && d.calls.length === 1));
  const out = JSON.parse(execFileSync("node", [CLI, "calls", EXAMPLE, "--json"], { encoding: "utf8" }));
  assert.equal(out.candidates[0].link.type, "depends_on");
});
