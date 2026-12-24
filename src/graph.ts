import type { Repo } from "./load.js";
import { nodesHolding, refOf, stepsOf } from "./steps.js";
import { trustOf, type Edge, type KNode, type Link, type LinkTypeDef, type NodeTypeDef, type Trust } from "./model.js";

/** An indexed view of a repo: nodes by id, edges, and the up/down direction of every link. */
export class Graph {
  readonly byId = new Map<string, KNode>();
  readonly edges: Edge[] = [];
  readonly linkTypes = new Map<string, LinkTypeDef>();
  readonly nodeTypes = new Map<string, NodeTypeDef>();
  private readonly touching = new Map<string, Edge[]>();

  constructor(readonly repo: Repo) {
    for (const t of repo.config.types) this.nodeTypes.set(t.id, t);
    for (const l of repo.config.links) this.linkTypes.set(l.id, l);
    for (const n of repo.nodes) if (!this.byId.has(n.id)) this.byId.set(n.id, n);
    for (const n of repo.nodes) {
      for (const l of n.links) {
        if (!this.byId.has(l.to)) continue;
        this.add(n.id, l);
      }
    }
    this.addWhatStepsRun();
  }

  private add(from: string, l: Link) {
    const e: Edge = { ...l, from, up: this.linkTypes.get(l.type)?.up ?? "none" };
    this.edges.push(e);
    for (const id of [e.from, e.to]) {
      if (!this.touching.has(id)) this.touching.set(id, []);
      this.touching.get(id)!.push(e);
    }
  }

  /**
   * Code a use case's steps run delivers it, so nobody has to link the two as well. A library doesn't: it is reached
   * through the code that builds it in.
   */
  private addWhatStepsRun() {
    for (const u of this.ofType("use_case")) {
      const run = stepsOf(u).flatMap((s) => (s.read ? s.code : [])).map(refOf).flatMap((r) => (r ? nodesHolding(this, r) : []));
      const linked = new Set(this.edgesOf(u.id).filter((e) => e.type === "realizes").map((e) => e.from));
      for (const n of new Set(run)) if (!linked.has(n.id) && n.fields.library !== true) this.add(n.id, { to: u.id, type: "realizes", status: "proposed", evidence: "observed" });
    }
  }

  get nodes(): KNode[] {
    return [...this.byId.values()];
  }

  ofType(type: string): KNode[] {
    return this.nodes.filter((n) => n.type === type);
  }

  edgesOf(id: string): Edge[] {
    return this.touching.get(id) ?? [];
  }

  trust(id: string): Trust {
    return trustOf(this.byId.get(id)!);
  }

  label(type: string): string {
    return this.nodeTypes.get(type)?.label ?? type;
  }

  /** [lower, upper] ends of a link, or null for a sideways link. */
  static upEnds(e: Edge): [string, string] | null {
    if (e.up === "forward") return [e.from, e.to];
    if (e.up === "reverse") return [e.to, e.from];
    return null;
  }

  /**
   * True when a link can be followed from `id`: the link isn't known false and neither is the node at its other
   * end. A path stops at something recorded as wrong, so nothing is justified through it. Starting at a known-false
   * node still works, to show what it claimed.
   */
  follows(e: Edge, id: string): boolean {
    if (e.status === "contradicted") return false;
    const other = e.from === id ? e.to : e.from;
    return this.byId.get(other)?.status !== "contradicted";
  }

  /** True when a link can be followed at all: neither it nor the node at either end is known false. */
  live(e: Edge): boolean {
    return e.status !== "contradicted" && this.byId.get(e.from)?.status !== "contradicted" && this.byId.get(e.to)?.status !== "contradicted";
  }

  /**
   * Neighbors one step toward the people (up) or toward the code (down). Known-false links, and links to
   * known-false nodes, are never followed. `only` narrows the links followed, e.g. to confirmed ones.
   */
  neighbors(id: string, dir: "up" | "down", only?: (e: Edge) => boolean): string[] {
    const out: string[] = [];
    for (const e of this.edgesOf(id)) {
      if (!this.follows(e, id)) continue;
      if (only && !only(e)) continue;
      const ends = Graph.upEnds(e);
      if (!ends) continue;
      if (dir === "up" && ends[0] === id) out.push(ends[1]);
      if (dir === "down" && ends[1] === id) out.push(ends[0]);
    }
    return out;
  }

  /** Breadth-first layers from a node: id -> distance and the nodes one step closer to the start. */
  layers(start: string, dir: "up" | "down", only?: (e: Edge) => boolean): Map<string, { d: number; parents: string[] }> {
    const info = new Map<string, { d: number; parents: string[] }>([[start, { d: 0, parents: [] }]]);
    let frontier = [start];
    while (frontier.length) {
      const next: string[] = [];
      for (const id of frontier) {
        const d = info.get(id)!.d;
        for (const nb of this.neighbors(id, dir, only)) {
          const inf = info.get(nb);
          if (!inf) {
            info.set(nb, { d: d + 1, parents: [id] });
            next.push(nb);
          } else if (inf.d === d + 1 && !inf.parents.includes(id)) inf.parents.push(id);
        }
      }
      frontier = next;
    }
    info.delete(start);
    return info;
  }

  reach(start: string, dir: "up" | "down", only?: (e: Edge) => boolean): Set<string> {
    return new Set(this.layers(start, dir, only).keys());
  }

  reachesType(start: string, type: string, only?: (e: Edge) => boolean): boolean {
    for (const id of this.reach(start, "up", only)) if (this.byId.get(id)?.type === type) return true;
    return false;
  }

  /** Every path from a node up to a node with no further up-links (a persona or objective, normally). Shortest first. */
  pathsUp(start: string, limit = 50): string[][] {
    const out: string[][] = [];
    const cap = limit * 10; // walk past the limit so the shortest paths are not cut off by long ones found first
    const walk = (id: string, path: string[]) => {
      if (out.length >= cap) return;
      const ups = this.neighbors(id, "up").filter((x) => !path.includes(x));
      if (!ups.length) {
        if (path.length > 1) out.push(path);
        return;
      }
      for (const u of ups) walk(u, [...path, u]);
    };
    walk(start, [start]);
    return out
      .map((p, i) => ({ p, i }))
      .sort((a, b) => a.p.length - b.p.length || a.i - b.i)
      .slice(0, limit)
      .map((x) => x.p);
  }
}

export const field = (n: KNode, key: string): string | undefined => {
  const v = n.fields[key];
  return typeof v === "string" ? v : undefined;
};

export const fieldList = (n: KNode, key: string): string[] => {
  const v = n.fields[key];
  return Array.isArray(v) ? v.map(String) : typeof v === "string" ? [v] : [];
};
