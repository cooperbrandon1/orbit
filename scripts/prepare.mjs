// Runs when npm installs Orbit from git. A release commit already holds the compiled code in dist/,
// so nothing needs building and TypeScript doesn't have to be installed. Anywhere else, build it.
import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

if (existsSync(new URL("../dist/src/cli.js", import.meta.url))) process.exit(0);

try {
  execSync("tsc -p tsconfig.json", { stdio: "inherit" });
} catch {
  console.error(
    "\nCould not compile Orbit: TypeScript is not installed here, usually because npm is set to skip dev dependencies.\n" +
      "Install a release instead, which needs no build: clone the release branch and install from the folder,\n" +
      "as the README's Install section shows.\n",
  );
  process.exit(1);
}
