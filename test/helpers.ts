import { fileURLToPath } from "node:url";
import { stringify } from "yaml";
import { load, loadFrom, type FileSource, type Repo } from "../src/load.js";
import { Graph } from "../src/graph.js";
import { coverage } from "../src/coverage.js";

export const FIXTURE = fileURLToPath(new URL("../../test/fixture", import.meta.url));
export const EXAMPLE = fileURLToPath(new URL("../../examples/bakery", import.meta.url));

export const fixture = (): Repo => load(FIXTURE);
export const fixtureGraph = (): Graph => new Graph(fixture());

/** A knowledge repo held in memory: node docs keyed by id, written to nodes/<type>/<slug>.yaml. */
export function memRepo(docs: Record<string, unknown>[], extra: Record<string, string> = {}): Repo {
  const files = new Map<string, string>(Object.entries(extra));
  for (const d of docs) {
    const [type, slug] = String(d.id).split(":");
    files.set(`nodes/${type}/${slug}.yaml`, stringify(d));
  }
  const src: FileSource = {
    list: (dir) => [...files.keys()].filter((p) => p.startsWith(dir + "/")).sort(),
    read: (p) => files.get(p)!,
    exists: (p) => files.has(p),
  };
  return loadFrom(src, "/mem");
}

/** Coverage with nodes as ids, so two maps that differ in links can be compared figure by figure. */
export const figures = (g: Graph) => {
  const c = coverage(g);
  return { ...c, wrong: c.wrong.map((w) => `${w.ref} ${w.does}`) };
};

export const persona = (slug = "shopper", more: Record<string, unknown> = {}) => ({
  id: `persona:${slug}`,
  type: "persona",
  title: slug,
  status: "proposed",
  summary: "Someone.",
  review: { author: "ana" },
  ...more,
});
