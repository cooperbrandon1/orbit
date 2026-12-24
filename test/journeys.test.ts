import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLE, memRepo, persona } from "./helpers.js";
import { Graph } from "../src/graph.js";
import { journeyFrom, journeysByPerson, stopsOf, type Stop } from "../src/journeys.js";
import { load } from "../src/load.js";

const link = (to: string, type: string) => ({ to, type, status: "proposed" });
const doing = (slug: string, who: string, after: string[] = []) => ({ id: `use_case:${slug}`, type: "use_case", title: slug, status: "proposed", summary: "s", review: { author: "ana" }, links: [link(`persona:${who}`, "serves"), ...after.map((a) => link(`use_case:${a}`, "comes_after"))] });
/** A stop and what follows it: "order > bake > deliver", or "order > (bake, cancel)" where it forks. */
const drawn = (s: Stop): string => (s.next.length ? `${s.node.title} > ${s.next.length > 1 ? `(${s.next.map(drawn).join(", ")})` : drawn(s.next[0])}` : s.node.title);
const from = (g: Graph, slug: string) => drawn(journeyFrom(g, g.byId.get(`use_case:${slug}`)!));

test("a journey runs on through what starts from each stop, each use case once, after the last stop it needs", () => {
  const g = new Graph(memRepo([persona("buyer"), persona("baker"), doing("order", "buyer"), doing("bake", "baker", ["order"]), doing("load", "baker"), doing("deliver", "baker", ["order", "bake", "load"]), doing("invoice", "buyer", ["order", "deliver"]), doing("cancel", "buyer", ["order"])]));
  assert.equal(from(g, "order"), "order > (bake > deliver > invoice, cancel)");
});

test("a stop two journeys share doesn't lead one of them on into the other", () => {
  // One bake takes both kinds of order. Only the wholesale ones go out on a delivery, and that is what gets invoiced.
  const g = new Graph(memRepo([persona("buyer"), persona("shopper"), persona("baker"), doing("order", "buyer"), doing("preorder", "shopper"), doing("bake", "baker", ["order", "preorder"]), doing("deliver", "baker", ["order", "bake"]), doing("invoice", "buyer", ["deliver"])]));
  assert.equal(from(g, "order"), "order > bake > deliver > invoice");
  assert.equal(from(g, "preorder"), "preorder > bake");
});

test("a loop, which validate refuses, still ends", () => {
  const g = new Graph(memRepo([persona("buyer"), doing("order", "buyer", ["pay"]), doing("bake", "buyer", ["order"]), doing("pay", "buyer", ["bake"])]));
  assert.equal(stopsOf(journeyFrom(g, g.byId.get("use_case:order")!)).length, 3);
  assert.equal(journeysByPerson(g).flatMap((p) => p.starts.flatMap(stopsOf)).length, 3);
});

test("a journey belongs to whoever starts it, and everyone else on it hears which stops are theirs", () => {
  const g = new Graph(load(EXAMPLE));
  const people = new Map(journeysByPerson(g).map((p) => [p.person?.title, p]));
  assert.deepEqual(people.get("Wholesale buyer")!.starts.map((s) => s.node.title), ["Place a standing order"]);
  assert.deepEqual(people.get("Delivery driver")!.partOf.map((x) => [x.start.title, x.stops.map((n) => n.title)]), [["Place a standing order", ["Follow a delivery route", "Confirm a delivery"]]]);
  // Everything people do is somewhere: on a journey, or on its own.
  const shown = new Set([...people.values()].flatMap((p) => [...p.starts.flatMap(stopsOf).map((s) => s.node.id), ...p.alone.map((n) => n.id)]));
  assert.equal(shown.size, g.ofType("use_case").filter((u) => u.status !== "contradicted").length);
});
