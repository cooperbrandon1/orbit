// Builds the CLI the Claude Code plugin ships, so the plugin works without `orbit` installed. The release job
// runs this and commits plugin/cli/ on the `release` branch only; on main the folder is gitignored.
//
// plugin/cli/ mirrors the repo's own layout (dist/src/cli.js, viz/, package.json) so the CLI finds its map
// templates and version the same way it does when installed with npm. The yaml dependency is bundled in, so
// there is no node_modules to copy. Run after `npm run build`.
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const out = new URL("plugin/cli/", root);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

rmSync(out, { recursive: true, force: true });
await build({
  entryPoints: [fileURLToPath(new URL("dist/src/cli.js", root))],
  outfile: fileURLToPath(new URL("dist/src/cli.js", out)),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  logLevel: "warning",
  // yaml is CommonJS and requires Node built-ins; an ES module bundle needs a require to hand it.
  banner: { js: "import { createRequire as __orbitRequire } from 'node:module'; const require = __orbitRequire(import.meta.url);" },
});
mkdirSync(new URL("viz/", out), { recursive: true });
cpSync(new URL("viz/", root), new URL("viz/", out), { recursive: true });
writeFileSync(new URL("package.json", out), JSON.stringify({ name: pkg.name, version: pkg.version, private: true, type: "module" }, null, 2) + "\n");
console.log(`Built plugin/cli for ${pkg.name} ${pkg.version}.`);
