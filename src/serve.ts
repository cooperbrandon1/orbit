import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { basename, isAbsolute, join, relative } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { MapCopy } from "./map-copy.js";
import { hereOn, instructions, read, reply, reposOf, type Checkout, type Said, type Server } from "./mcp.js";
import type { Graph } from "./graph.js";

// `orbit mcp`: the loop around src/mcp.ts. A coding tool starts it, writes a message on each line of its input and reads a
// reply on each line of its output. Nothing else may be written there, so anything worth saying goes to the error stream.

/** The checkout a folder is in, and the names its repo might have on the map: where it came from, else what the folder is called. */
export function checkout(cwd: string): Checkout {
  const git = (...args: string[]) => {
    try {
      return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 5000, windowsHide: true }).trim();
    } catch {
      return "";
    }
  };
  const [top = "", under = ""] = git("rev-parse", "--show-toplevel", "--show-prefix").split(/\r?\n/), from = git("config", "--get", "remote.origin.url").replace(/\/+$/, "").replace(/\.git$/, "");
  return { top: top || cwd, under, names: [from, top || cwd].filter(Boolean).map((p) => basename(p.replace(/\\/g, "/").replace(/:/g, "/"))) };
}

export async function serve(version: string, fixed: string | undefined): Promise<void> {
  const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const copy = new MapCopy({ home: process.env.ORBIT_HOME || join(homedir(), ".orbit"), cwd, fixed: fixed || process.env.ORBIT_KNOWLEDGE || undefined, now: Date.now, version });
  // Started from the folder this file is in, it is in a plugin and not in anybody's code.
  const me = relative(cwd, fileURLToPath(import.meta.url)), own = me.startsWith("..") || isAbsolute(me) ? checkout(cwd) : undefined;
  const here = (g: Graph, folders: string[] = []) => hereOn(g, [...folders.map(checkout), ...(own ? [own] : [])]);
  // What is on this machine already says enough for the first message. The newest comes in while the agent reads it.
  const known = await copy.here().catch(() => null);
  const server: Server = {
    version,
    instructions: () => instructions(known ? { name: known.repo.config.name, repos: reposOf(known), knows: here(known).repo, repo: own?.names[0], itself: copy.itself } : copy.set ? { name: "the company", repos: [] } : null),
    async call(tool, args, folders): Promise<Said> {
      if (tool === "use_map") return { text: await copy.use(String(args.address)) };
      if (tool === "report") return { text: await copy.report(args) };
      const { graph, as } = await copy.current(), said = read(graph, tool, args, here(graph, folders));
      return { ...said, text: `${said.text}\n\n${as}` };
    },
  };
  void copy.refresh().catch(() => {});

  const say = (m: unknown) => process.stdout.write(JSON.stringify(m) + "\n");
  const waiting = new Set<Promise<void>>();
  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    if (!line.trim()) continue;
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      say({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "That isn't JSON." } });
      continue;
    }
    // Not one after the other: a slow fetch shouldn't hold up everything else.
    const answered: Promise<void> = reply(message, server).then((r) => { if (r) say(r); }, (e: Error) => { console.error(`orbit: ${e.message}`); }).finally(() => waiting.delete(answered));
    waiting.add(answered);
  }
  await Promise.all(waiting);
}
