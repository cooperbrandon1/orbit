import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

export interface InitResult {
  root: string;
  created: string[];
  kept: string[];
}

const readme = (name: string) => `# ${name}

An [Orbit](https://github.com/cooperbrandon1/orbit) knowledge repo: what the business needs, who it is for, and the code, databases and servers that deliver it.

\`\`\`
orbit.config.yaml   name, and any extra node or link types
nodes/<type>/       one YAML file per node
gaps/               open questions
transcripts/        what people said in interviews, word for word; the source behind each claim
sessions/           where each interview stands, so the next one can pick up
\`\`\`

Add knowledge by talking: in Claude Code, install the plugin and ask to be interviewed.

\`\`\`
/plugin marketplace add cooperbrandon1/orbit
/plugin install orbit@orbit
\`\`\`

Check it with \`orbit validate\`, see it with \`orbit viz --out map.html\`.
`;

const claudeMd = (name: string) => `# ${name} (Orbit knowledge repo)

This folder is an Orbit knowledge repo, not code. Use the Orbit plugin's skills here:

- **knowledge-interview** when someone wants to talk through how something works, add to the map, or pick up an unfinished interview. Check \`sessions/\` first.
- **knowledge-import** to read existing documents onto the map as Unreviewed knowledge, each claim citing its document and the day it was last edited.
- **knowledge-survey** to hold a code repo up against the map: record the code, link it to what the map already holds, and turn the rest into questions. It never invents a use case or a rule to explain code.
- **knowledge-answer** for questions about the business or system.
- **knowledge-check** to test a requirement or planned change against the rules.
- **knowledge-rewrite** to build the new version of an app from the map, one use case at a time.

Rules: every node and link you write is \`status: proposed\`. Never mark anything confirmed and never add a reviewer. Run \`orbit validate\` before committing.
`;

/** Lay out a knowledge repo. Never overwrites: files that already exist are kept as they are. */
export function initRepo(dir: string, name?: string): InitResult {
  const root = resolve(dir);
  const title = name ?? basename(root);
  const created: string[] = [], kept: string[] = [];
  mkdirSync(root, { recursive: true });
  const file = (rel: string, text: string) => {
    const p = join(root, rel);
    if (existsSync(p)) return kept.push(rel);
    mkdirSync(join(p, ".."), { recursive: true });
    writeFileSync(p, text);
    created.push(rel);
  };
  file("orbit.config.yaml", `name: ${JSON.stringify(title)}\n`);
  for (const d of ["nodes", "gaps", "transcripts", "sessions"]) {
    if (existsSync(join(root, d))) kept.push(`${d}/`);
    else file(`${d}/.gitkeep`, "");
  }
  file("README.md", readme(title));
  file("CLAUDE.md", claudeMd(title));
  // .orbit/local.yaml says where code repos are cloned on this machine; .orbit/artifact.json is shared and stays tracked.
  file(".gitignore", "orbit-map.html\nnode_modules/\n.orbit/local.yaml\n");
  return { root, created, kept };
}

export function initText(r: InitResult): string {
  const lines = [`Knowledge repo at ${r.root}`];
  if (r.created.length) lines.push("", "Created:", ...r.created.map((f) => `  ${f}`));
  if (r.kept.length) lines.push("", "Already there, left alone:", ...r.kept.map((f) => `  ${f}`));
  lines.push("", r.created.length ? "Next: commit it, then ask Claude to interview you." : "Nothing to do.");
  return lines.join("\n");
}
