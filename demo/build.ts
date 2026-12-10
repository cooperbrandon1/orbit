// Writes the flat baseline next to the demo it belongs to. The only I/O in the demo.

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { load } from "../src/load.js";
import { flatMarkdown } from "./flat.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const out = `${root}demo/wholesale-cutoff/flat.md`;
writeFileSync(out, flatMarkdown(load(`${root}examples/bakery`)));
console.log(`Wrote ${out}`);
