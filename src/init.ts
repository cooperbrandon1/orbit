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
read/               what the code does, as last read. Written by the survey skill, never by hand
gaps/               what to decide, guesses at why, questions, and their answers
transcripts/        what people said in interviews, word for word; the source behind each claim
sessions/           where each interview stands, so the next one can pick up
\`\`\`

Start with an app: in Claude Code, install the plugin and ask it to read the app's code onto the map. It reads what the app does, and asks people only what the code can't settle.

\`\`\`
/plugin marketplace add cooperbrandon1/orbit
/plugin install orbit@orbit
\`\`\`

Check it with \`orbit validate\`, see it with \`orbit viz --out map.html\`.
`;

const claudeMd = (name: string) => `# ${name} (Orbit knowledge repo)

This folder is an Orbit knowledge repo, not code. Use the Orbit plugin's skills here:

- **knowledge-survey** to read an app's code onto the map: what people do in it, the rules it follows, and the places where it goes against what somebody said. Also when \`orbit drift\` says to read something again.
- **knowledge-interview** when someone wants to answer what is waiting on them, talk through how something should work, pastes answers copied from the map, or picks up an unfinished interview. Check \`sessions/\` first.
- **knowledge-import** to read existing documents onto the map as Unreviewed knowledge, each claim citing its document and the day it was last edited.
- **knowledge-answer** for questions about the business or system.
- **knowledge-check** to test a requirement or planned change against the rules.
- **knowledge-rewrite** to build the new version of an app from the map, one use case at a time.

Rules: \`read/\` is what the code does, and only a survey writes there. What people said stays as they said it: never change it, never pick a side for somebody, never mark anything confirmed and never add a reviewer. \`orbit answer\` only writes down what a person has just told you. Run \`orbit validate\` before committing.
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
  for (const d of ["nodes", "read", "gaps", "transcripts", "sessions"]) {
    if (existsSync(join(root, d))) kept.push(`${d}/`);
    else file(`${d}/.gitkeep`, "");
  }
  file("README.md", readme(title));
  file("CLAUDE.md", claudeMd(title));
  // What was read from the code is written by a machine and read again when the code changes, so a pull request folds it.
  file(".gitattributes", "read/** linguist-generated=true\n");
  // .orbit/local.yaml says where code repos are cloned on this machine; .orbit/artifact.json is shared and stays tracked.
  file(".gitignore", "orbit-map.html\nnode_modules/\n.orbit/local.yaml\n");
  return { root, created, kept };
}

export function initText(r: InitResult): string {
  const lines = [`Knowledge repo at ${r.root}`];
  if (r.created.length) lines.push("", "Created:", ...r.created.map((f) => `  ${f}`));
  if (r.kept.length) lines.push("", "Already there, left alone:", ...r.kept.map((f) => `  ${f}`));
  lines.push("", r.created.length ? "Next: commit it, then ask Claude to read one of your apps onto the map." : "Nothing to do.");
  return lines.join("\n");
}
