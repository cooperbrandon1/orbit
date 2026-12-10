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
  assert.match(md, /Does not actually enforce Late orders move to the next bake day: Uses the server's clock/);
  assert.match(md, /Possibly out of date \(Promise two-hour delivery windows\)/);
  assert.match(md, /Does the cutoff move earlier on holidays/);
  for (const word of ["Reviewed", "Unreviewed", "Single source", "Known false", "interview:", "doc:", "session:"]) assert.ok(!md.includes(word), `no "${word}"`);
});
