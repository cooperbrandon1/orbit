import { Graph, field } from "./graph.js";
import { TRUST_WORDS, type Edge, type KNode } from "./model.js";

/**
 * What one system does for the business that another does not yet: for a rewrite or a replacement.
 * The unit is the business knowledge (a use case, a rule, a concept), not the repo. A repo is only where it lives.
 */
export interface ParityRow {
  node: KNode;
  from: KNode[];
  to: KNode[];
  /** False when every link from the target system's code to this node is still unreviewed. */
  toReviewed: boolean;
}

export interface Parity {
  from: string;
  to: string;
  repos: string[];
  /** In both systems. */
  carried: ParityRow[];
  /** The old system does it; nothing in the new one is tied to it yet. */
  missing: ParityRow[];
  /** Only the new system does it. */
  added: ParityRow[];
  /** The old system looks like it does this and is recorded as not doing it. Decide before carrying it over. */
  knownFalse: { edge: Edge; code: KNode; node: KNode }[];
  /** Third parties the old system depends on and the new one does not. */
  thirdParties: KNode[];
}

export function parity(g: Graph, from: string, to: string): Parity {
  // What a system is, runs on and keeps its data in isn't knowledge to carry over: the old app itself never moves.
  const isBuilt = (n: KNode) => g.nodeTypes.get(n.type)?.layer === "implementation";
  const repoOf = (id: string) => field(g.byId.get(id)!, "repo");
  const repos = [...new Set(g.ofType("implementation").map((n) => field(n, "repo")).filter((r): r is string => !!r))].sort();
  const rows = new Map<string, ParityRow & { toEdges: Edge[] }>();
  const row = (id: string) => {
    if (!rows.has(id)) rows.set(id, { node: g.byId.get(id)!, from: [], to: [], toReviewed: false, toEdges: [] });
    return rows.get(id)!;
  };
  const knownFalse: Parity["knownFalse"] = [];
  const deps = { from: new Set<string>(), to: new Set<string>() };
  for (const e of g.edges) {
    const code = g.byId.get(e.from)!;
    if (code.type !== "implementation") continue;
    const repo = repoOf(e.from);
    if (repo !== from && repo !== to) continue;
    const target = g.byId.get(e.to)!;
    if (target.type === "integration") {
      if (e.status !== "contradicted") deps[repo === from ? "from" : "to"].add(e.to);
      continue;
    }
    if (isBuilt(target)) continue;
    if (e.status === "contradicted") {
      if (repo === from) knownFalse.push({ edge: e, code, node: target });
      continue;
    }
    const r = row(e.to);
    if (repo === from && !r.from.includes(code)) r.from.push(code);
    if (repo === to) {
      if (!r.to.includes(code)) r.to.push(code);
      r.toEdges.push(e);
    }
  }
  const order = (a: ParityRow, b: ParityRow) => a.node.type.localeCompare(b.node.type) || a.node.title.localeCompare(b.node.title);
  const all = [...rows.values()].map(({ toEdges, ...r }) => ({ ...r, toReviewed: toEdges.some((e) => e.status === "confirmed") })).sort(order);
  return {
    from,
    to,
    repos,
    carried: all.filter((r) => r.from.length && r.to.length),
    missing: all.filter((r) => r.from.length && !r.to.length),
    added: all.filter((r) => !r.from.length && r.to.length),
    knownFalse,
    thirdParties: [...deps.from].filter((id) => !deps.to.has(id)).map((id) => g.byId.get(id)!).sort((a, b) => a.title.localeCompare(b.title)),
  };
}

export function parityText(g: Graph, p: Parity): string {
  const repos = `Repos on the map: ${p.repos.join(", ") || "none"}.`;
  if (!p.repos.includes(p.from)) return `No code on the map has \`repo: ${p.from}\`. ${repos}`;
  const t = (n: KNode) => `${n.title} (${g.label(n.type)}, ${TRUST_WORDS[g.trust(n.id)]})`;
  const names = (ns: KNode[]) => ns.map((n) => n.title).join(", ");
  const verb = (e: Edge) => g.linkTypes.get(e.type)?.verb ?? e.type.replace(/_/g, " ");
  const total = p.carried.length + p.missing.length;
  const out = [`${p.from} → ${p.to}: ${p.carried.length} of ${total} carried over`];
  // A rewrite starts here, before any of the new code is on the map. So does a misspelled name.
  if (!p.repos.includes(p.to)) out.push(`No code on the map has \`repo: ${p.to}\` yet. If it should, check the spelling. ${repos}`);
  out.push("");
  if (p.knownFalse.length) {
    out.push(`Known false in ${p.from}. Decide what the new system should do before copying the old behavior:`);
    for (const k of p.knownFalse) out.push(`  ${k.code.title} does not ${verb(k.edge)} ${k.node.title}. ${k.edge.note ?? ""}`);
    out.push("");
  }
  if (p.missing.length) {
    out.push(`Not carried over yet (${p.missing.length}):`);
    for (const r of p.missing) out.push(`  ${t(r.node)}: in ${p.from} by ${names(r.from)}`);
    out.push("");
  }
  if (p.thirdParties.length) out.push(`Third parties ${p.from} depends on and ${p.to} does not: ${names(p.thirdParties)}`, "");
  if (p.carried.length) {
    out.push(`Carried over (${p.carried.length}):`);
    for (const r of p.carried) out.push(`  ${t(r.node)}: ${names(r.from)} → ${names(r.to)}${r.toReviewed ? "" : "  [claimed, not reviewed]"}`);
    out.push("");
  }
  if (p.added.length) {
    out.push(`Only in ${p.to} (${p.added.length}):`);
    for (const r of p.added) out.push(`  ${t(r.node)}: ${names(r.to)}`);
    out.push("");
  }
  out.push(`This compares what the map records, not the code itself: knowledge nobody has written down about ${p.from} is not counted.`);
  return out.join("\n").trimEnd();
}
