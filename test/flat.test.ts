import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { load } from "../src/load.js";
import { flatMarkdown } from "../demo/flat.js";
import { EXAMPLE } from "./helpers.js";

const FLAT = fileURLToPath(new URL("../../demo/wholesale-cutoff/flat.md", import.meta.url));

test("the demo's flat baseline is current with the example", () => {
  assert.equal(readFileSync(FLAT, "utf8"), flatMarkdown(load(EXAMPLE)), "Run npm run demo:flat and commit flat.md.");
});

test("the flat baseline keeps every fact and leaves out who vouched for it", () => {
  const md = flatMarkdown(load(EXAMPLE));
  assert.match(md, /Whose clock says an order is late\? The store's\. .*Wrong in bakery-orders\/src\/Legacy\/CutoffCheck\.cs#IsPastCutoff: The server's\./);
  assert.match(md, /How long is a delivery window\? Two hours \(.*DeliveryWindow\.cs\), or 90 minutes \(.*TrackingCopy\.ts#TRACKING_COPY\)\./);
  assert.match(md, /Possibly out of date \(Plan the daily bake, Back office\)/);
  assert.match(md, /Does the cutoff move earlier on holidays.* No\. A store has one cutoff/);
  for (const word of ["Reviewed", "Unreviewed", "Single source", "Known false", "interview:", "doc:", "session:"]) assert.ok(!md.includes(word), `no "${word}"`);
});
