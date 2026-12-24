import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse } from "yaml";
import {
  CORE_LINK_TYPES,
  CORE_NODE_TYPES,
  type Config,
  type Answer,
  CATEGORIES, GAP_KINDS,
  type Gap,
  type GapKind,
  type KNode,
  LAYERS,
  type Layer,
  type Link,
  type LinkTypeDef,
  type NodeTypeDef,
  type Option,
  RENAMED_LAYERS,
  type Review,
  type Stamp,
  type Status,
} from "./model.js";
import { unreadInGap, unreadInNode, unreadInReading, type Unread } from "./fields.js";

export interface Problem {
  level: "error" | "warning";
  file?: string;
  id?: string;
  message: string;
}

/** A name nothing reads, and the file it is in. */
export interface UnreadIn extends Unread {
  file: string;
  id: string;
  /** The node's type, "gap" or "reading". */
  type: string;
}

export interface Repo {
  root: string;
  config: Config;
  nodes: KNode[];
  gaps: Gap[];
  /** Names in the files that nothing reads: a typo, or someone's own field. Validation says so. */
  unread: UnreadIn[];
  /** Problems found while reading files (parse errors, missing ids). Validation adds the rest. */
  problems: Problem[];
}

/** A source of files: the working tree, or a git revision (see diff.ts). */
export interface FileSource {
  list(dir: string): string[];
  read(path: string): string;
  exists(path: string): boolean;
}

export const diskSource = (root: string): FileSource => ({
  list(dir) {
    const abs = join(root, dir);
    if (!existsSync(abs)) return [];
    const out: string[] = [];
    const walk = (d: string) => {
      for (const name of readdirSync(d).sort()) {
        const p = join(d, name);
        if (statSync(p).isDirectory()) walk(p);
        else out.push(relative(root, p).split(sep).join("/"));
      }
    };
    walk(abs);
    return out;
  },
  read: (p) => readFileSync(join(root, p), "utf8"),
  exists: (p) => existsSync(join(root, p)),
});

const isYaml = (p: string) => /\.ya?ml$/i.test(p);
const asString = (v: unknown) => (typeof v === "string" ? v : v == null ? undefined : String(v));
const asStrings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v == null ? [] : [String(v)]);
type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
/** A date YAML reads as a Date comes back as YYYY-MM-DD. */
const asDay = (v: unknown): string => (v instanceof Date ? v.toISOString().slice(0, 10) : asString(v) ?? "");
/** `{ by, on }`. */
export const asStamp = (v: unknown): Stamp | undefined => (isRaw(v) ? { by: asString(v.by) ?? "", on: asDay(v.on) } : undefined);

const asOptions = (v: unknown): Option[] =>
  (Array.isArray(v) ? v.filter(isRaw) : []).map((o) => ({
    says: asString(o.says) ?? "",
    ...(o.more == null ? {} : { more: asString(o.more) }),
    said_by: asStrings(o.said_by),
    code: asStrings(o.code),
    ...(o.rule == null ? {} : { rule: asString(o.rule) }),
  }));

const asAnswer = (v: unknown): Answer | undefined =>
  isRaw(v)
    ? {
        ...(typeof v.option === "number" ? { option: v.option } : {}),
        ...(v.says == null ? {} : { says: asString(v.says) }),
        ...(v.agreed === true ? { agreed: true } : {}),
        ...(v.why == null ? {} : { why: asString(v.why) }),
        ...(v.by == null ? {} : { by: asString(v.by) }),
        on: asDay(v.on),
        code: asStrings(v.code),
      }
    : undefined;

const CONFIG = "orbit.config.yaml";

/** The layer a config's own type sits in. An old layer id still works, with a warning; an unknown one is an error. */
export function configLayer(type: string, named: string | undefined, problems: Problem[]): Layer {
  if (named === undefined) return "use_cases";
  if (LAYERS.some((l) => l.id === named)) return named as Layer;
  const now = RENAMED_LAYERS[named];
  if (now) {
    problems.push({ level: "warning", file: CONFIG, message: `Type \`${type}\` names layer \`${named}\`, which is now called \`${now}\`. Change it in the config; the old name still works for now.` });
    return now;
  }
  problems.push({ level: "error", file: CONFIG, message: `Type \`${type}\` names layer \`${named}\`, which isn't a layer. Use one of: ${LAYERS.map((l) => l.id).join(", ")}.` });
  return "use_cases";
}

function readConfig(src: FileSource, problems: Problem[]): Config {
  let raw: Record<string, unknown> = {};
  for (const name of ["orbit.config.yaml", "orbit.config.yml"]) {
    if (src.exists(name)) {
      try {
        raw = (parse(src.read(name)) as Record<string, unknown>) ?? {};
      } catch (e) {
        problems.push({ level: "error", file: name, message: `Cannot parse config: ${(e as Error).message}` });
      }
      break;
    }
  }
  const types: NodeTypeDef[] = [...CORE_NODE_TYPES];
  for (const t of (raw.types as Record<string, unknown>[] | undefined) ?? []) {
    const id = asString(t.id);
    if (!id) continue;
    const def: NodeTypeDef = {
      id,
      layer: configLayer(id, asString(t.layer), problems),
      label: asString(t.label) ?? id,
      plural: asString(t.plural) ?? `${asString(t.label) ?? id}s`,
      required: asStrings(t.required),
    };
    const i = types.findIndex((x) => x.id === id);
    if (i >= 0) types[i] = def;
    else types.push(def);
  }
  const links: LinkTypeDef[] = [...CORE_LINK_TYPES];
  for (const l of (raw.links as Record<string, unknown>[] | undefined) ?? []) {
    const id = asString(l.id);
    if (!id) continue;
    const def: LinkTypeDef = {
      id,
      from: asStrings(l.from),
      to: asStrings(l.to),
      up: (asString(l.up) as LinkTypeDef["up"]) ?? "none",
      verb: asString(l.verb) ?? id.replace(/_/g, " "),
    };
    const i = links.findIndex((x) => x.id === id);
    if (i >= 0) links[i] = def;
    else links.push(def);
  }
  const review = (raw.review as Record<string, unknown> | undefined) ?? {};
  const addresses = raw.web_addresses && typeof raw.web_addresses === "object" ? (raw.web_addresses as Record<string, unknown>) : {};
  const web_addresses: Record<string, string> = {};
  for (const [k, v] of Object.entries(addresses)) if (typeof v === "string" && v.trim()) web_addresses["/" + k.replace(/^\/+|\/+$/g, "")] = v.trim();
  return {
    web_addresses,
    name: asString(raw.name) ?? "Knowledge map",
    types,
    links,
    review: {
      require_source: review.require_source !== false,
      require_reviewer: review.require_reviewer !== false,
    },
  };
}

function toNode(file: string, doc: Record<string, unknown>, problems: Problem[]): KNode | null {
  const id = asString(doc.id);
  const type = asString(doc.type);
  if (!id || !type) {
    problems.push({ level: "error", file, message: "Every node needs an `id` and a `type`." });
    return null;
  }
  const r = (doc.review as Record<string, unknown> | undefined) ?? {};
  const review: Review = {
    author: asString(r.author),
    reviewed_by: asStrings(r.reviewed_by),
    sources: asStrings(r.sources),
    bypass: asString(r.bypass),
    verified_at: asString(r.verified_at),
    stamp: asStamp(r.stamp),
    evidence: asString(r.evidence) as Review["evidence"],
  };
  const links: Link[] = [];
  const rawLinks = doc.links;
  if (rawLinks != null && !Array.isArray(rawLinks)) {
    problems.push({ level: "error", file, id, message: "`links` must be a list." });
  }
  for (const l of Array.isArray(rawLinks) ? (rawLinks as Record<string, unknown>[]) : []) {
    links.push({
      to: asString(l?.to) ?? "",
      type: asString(l?.type) ?? "",
      status: (asString(l?.status) as Status) ?? "proposed",
      note: asString(l?.note),
      evidence: asString(l?.evidence) as Link["evidence"],
      stamp: asStamp(l?.stamp),
      ...(l?.at == null ? {} : { at: asStrings(l.at) }),
    });
  }
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc)) {
    if (!["id", "type", "title", "status", "review", "links"].includes(k)) fields[k] = v;
  }
  return {
    id,
    type,
    title: asString(doc.title) ?? "",
    status: (asString(doc.status) as Status) ?? "proposed",
    review,
    links,
    fields,
    file,
  };
}

/** What was read from the code, one file for each use case, laid beside what people said about it. */
function readReadings(src: FileSource, nodes: KNode[], unread: UnreadIn[], problems: Problem[]) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const file of src.list("read").filter(isYaml)) {
    const err = (message: string, id?: string) => problems.push({ level: "error", file, ...(id ? { id } : {}), message });
    let doc: unknown;
    try {
      doc = parse(src.read(file));
    } catch (e) {
      err(`Cannot parse YAML: ${(e as Error).message.split("\n")[0]}`);
      continue;
    }
    const of = isRaw(doc) ? asString(doc.of) : undefined;
    if (!isRaw(doc) || !of) {
      err("A reading needs `of`: the use case it is about, like `of: use_case:place-standing-order`.");
      continue;
    }
    const n = byId.get(of);
    if (n?.type !== "use_case") {
      err(n ? `This is about ${of}, which isn't a use case. Only a use case has a reading.` : `This is about "${of}", which isn't on the map. If the use case was renamed or merged, rename this file and its \`of\` too.`);
      continue;
    }
    if (n.reading) {
      err(`${of} is already read in ${n.reading.file}. Keep the later of the two.`, of);
      continue;
    }
    const commits: Record<string, string> = {};
    for (const [repo, commit] of Object.entries(isRaw(doc.commits) ? doc.commits : {})) commits[repo] = typeof commit === "string" ? commit : "";
    n.reading = { of, on: asDay(doc.read), commits, nothing_in: asStrings(doc.nothing_in), steps: doc.steps, traffic: doc.traffic, file };
    unread.push(...unreadInReading(doc).map((u) => ({ ...u, file, id: of, type: "reading" })));
  }
}

export function loadFrom(src: FileSource, root: string): Repo {
  const problems: Problem[] = [];
  const config = readConfig(src, problems);
  const nodes: KNode[] = [];
  const unread: UnreadIn[] = [];
  const required = config.types.flatMap((t) => t.required);
  for (const file of src.list("nodes").filter(isYaml)) {
    let doc: unknown;
    try {
      doc = parse(src.read(file));
    } catch (e) {
      problems.push({ level: "error", file, message: `Cannot parse YAML: ${(e as Error).message.split("\n")[0]}` });
      continue;
    }
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      problems.push({ level: "error", file, message: "A node file must hold one YAML mapping." });
      continue;
    }
    const n = toNode(file, doc as Record<string, unknown>, problems);
    if (!n) continue;
    nodes.push(n);
    unread.push(...unreadInNode(doc as Record<string, unknown>, required).map((u) => ({ ...u, file, id: n.id, type: n.type })));
  }
  readReadings(src, nodes, unread, problems);
  const gaps: Gap[] = [];
  for (const file of src.list("gaps").filter(isYaml)) {
    try {
      const g = parse(src.read(file)) as Record<string, unknown>;
      const id = asString(g?.id);
      const question = asString(g?.question);
      if (!id || !question) {
        problems.push({ level: "error", file, message: "A gap needs an `id` and a `question`." });
        continue;
      }
      const kind = asString(g.kind) ?? "question";
      if (!GAP_KINDS.includes(kind as GapKind)) {
        problems.push({ level: "error", file, id, message: `A gap's \`kind\` is "question", "report" or "why"; got "${kind}".` });
      }
      const category = asString(g.category);
      if (category && !CATEGORIES.some((c) => c.id === category)) {
        problems.push({ level: "error", file, id, message: `A question's \`category\` is "business" (how people work) or "technical" (how it is built and where it runs); got "${category}".` });
      }
      gaps.push({
        id,
        kind: GAP_KINDS.includes(kind as GapKind) ? (kind as GapKind) : "question",
        category: CATEGORIES.find((c) => c.id === category)?.id,
        question,
        found: asString(g.found),
        options: asOptions(g.options),
        guess: asString(g.guess),
        answer: asAnswer(g.answer),
        route_to: asString(g.route_to),
        about: asStrings(g.about),
        raised_by: asString(g.raised_by),
        sources: asStrings(g.sources),
        notes: asString(g.notes),
        status: asString(g.status) === "answered" ? "answered" : "open",
        file,
      });
      unread.push(...unreadInGap(g).map((u) => ({ ...u, file, id, type: "gap" })));
    } catch (e) {
      problems.push({ level: "error", file, message: `Cannot parse YAML: ${(e as Error).message.split("\n")[0]}` });
    }
  }
  return { root, config, nodes, gaps, unread, problems };
}

export const load = (root: string): Repo => loadFrom(diskSource(root), root);
