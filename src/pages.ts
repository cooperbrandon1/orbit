import { Graph, field, fieldList } from "./graph.js";
import { waiting } from "./commands.js";
import { LAYERS, isRead, type Edge, type KNode } from "./model.js";
import { QUESTION_KINDS } from "./category.js";
import { checkedAt, docNote, docOrigin } from "./sources.js";
import { membersOf } from "./apps.js";
import { runningOn } from "./servers.js";
import { usersOf } from "./databases.js";
import { storesOf, touchName } from "./data.js";
import { appsBuilding, isLibrary, librariesOf, sharedIds } from "./shared.js";
import { systemView } from "./system.js";
import { backersOf } from "./decisions.js";
import { tiles } from "./tiles.js";
import type { Result } from "./results.js";

// The pages of the map file: people and apps as tiles that open, what there is to decide (src/tiles.ts), and one page
// for every node to read and link to. Built here as plain data; viz/pages.html draws it.

/** Section headings for each link type, read from the node's end: [this node is the link's `from`, its `to`]. */
const HEADINGS: Record<string, [string, string]> = {
  comes_after: ["Comes after", "What comes next"],
  advances: ["Objectives it advances", "Use cases that advance it"],
  serves: ["Who it serves", "What they do"],
  refines: ["Part of", "Broken down into"],
  realizes: ["Delivers", "Built in"],
  constrains: ["Applies to", "Rules that apply"],
  enforces: ["Follows", "Followed in"],
  about: ["Words it uses", "Rules that use it"],
  implements: ["Implements", "Implemented in"],
  depends_on: ["Uses", "Used by"],
  relates_to: ["Related", "Related"],
  happens_in: ["Happens in", "Used for"],
  part_of: ["Belongs to", "Built from"],
  runs_on: ["Runs on", "Runs here"],
  uses: ["Keeps data in", "Used by"],
  writes: ["Data it writes", "Written by"],
  reads: ["Data it reads", "Read by"],
};

const FIELD_LABELS: [string, string][] = [
  ["also_called", "Also called"],
  ["measure", "Measured by"],
  ["rationale", "Why"],
  ["applies_when", "Applies when"],
  ["notes", "Notes"],
  ["owner", "Who to ask"],
  ["environment", "Environment"],
  ["hosts", "Hosts"],
  ["os", "Operating system"],
  ["platform", "Platform"],
  ["hosting", "Hosting"],
  ["engine", "Engine"],
];

/** Where a page's opening line comes from, in order: the field a reader most needs for that type. */
function lead(n: KNode): { key: string; text: string } {
  for (const key of ["statement", "definition", "goal", "summary"]) {
    const text = field(n, key);
    if (text) return { key, text };
  }
  return { key: "", text: "" };
}

/** A summary as the lines of a list: "Prints labels. Takes the allergens from the recipe." is two things it does. */
export const sentences = (text: string): string[] => text.split(/(?<=[a-z0-9)”"'][.!?])\s+(?=[A-Z“"'])/).map((s) => s.trim()).filter(Boolean);

/** One node in a list on another node's page. */
interface Item {
  id: string;
  note?: string;
}

export interface PagesOptions {
  /** What the tests last said. Left out when nobody gave any, and the pages then say nothing about tests. */
  results?: Result[];
}

export function pagesData(g: Graph, generatedAt: string, { results }: PagesOptions = {}) {
  // Lists on a page are ids: the page looks up the title and the first line on the node itself.
  const title = (id: string) => g.byId.get(id)!.title;
  const byTitle = <T extends { id: string }>(xs: T[]) => xs.sort((a, b) => title(a.id).localeCompare(title(b.id)));
  const shared = sharedIds(g);
  // What System draws: those pages link straight to their place there.
  const inSystem = new Set(systemView(g, shared).nodes.map((n) => n.id));
  const ofType = (ids: Iterable<string>, type: string): Item[] => byTitle([...new Set(ids)].filter((x) => g.byId.get(x)?.type === type).map((id) => ({ id })));

  const page = (n: KNode) => {
    const l = lead(n);
    const live = g.edgesOf(n.id).filter((e) => g.live(e) || e.from === e.to);
    const groups = new Map<string, { e: Edge; other: string }[]>();
    for (const e of live) {
      const out = e.from === n.id;
      const [asFrom, asTo] = HEADINGS[e.type] ?? [`${g.linkTypes.get(e.type)?.verb ?? e.type}`, `Linked from (${e.type.replace(/_/g, " ")})`];
      const heading = out ? asFrom : asTo;
      groups.set(heading, [...(groups.get(heading) ?? []), { e, other: out ? e.to : e.from }]);
    }
    // Headings follow the link types' order: what a node is for comes before what it is built on.
    const order = Object.keys(HEADINGS);
    const rank = (xs: { e: Edge }[]) => (order.indexOf(xs[0].e.type) + order.length + 1) % (order.length + 1);
    const sections: { heading: string; items: Item[] }[] = [...groups]
      .sort((a, b) => rank(a[1]) - rank(b[1]))
      .map(([heading, xs]) => ({ heading, items: byTitle([...new Map(xs.map(({ other }) => [other, { id: other }])).values()]) }));

    // Who or what sits beside the top of the map, which the links alone don't show.
    const add = (heading: string, items: Item[]) => {
      if (items.length) sections.push({ heading, items });
    };
    const peopleOf = (ucs: string[]) => ucs.flatMap((u) => g.neighbors(u, "up").filter((x) => g.byId.get(x)?.type === "persona"));
    if (n.type === "objective") add("People it serves", ofType(peopleOf([...g.reach(n.id, "down")].filter((x) => g.byId.get(x)?.type === "use_case")), "persona"));
    if (n.type === "app") {
      // Code it doesn't own but runs: what a change elsewhere can break here, and what a rewrite has to bring along.
      const libs = librariesOf(g, n.id).filter((l) => !g.edgesOf(l.id).some((e) => e.type === "part_of" && e.from === l.id && e.to === n.id));
      add("Libraries it builds in", libs.map((l) => ({ id: l.id, ...(shared.has(l.id) ? { note: `also in ${appsBuilding(g, l.id).filter((a) => a.id !== n.id).map((a) => a.title).join(", ")}` } : {}) })));
    }
    if (n.type === "server") {
      // Apps whose code runs here count too: "which apps are on this server" is the question people ask.
      const { apps } = runningOn(g, n.id);
      add("Apps whose code runs here", apps.filter((a) => !g.edgesOf(n.id).some((e) => e.type === "runs_on" && e.from === a.id)).map((a) => ({ id: a.id })));
    }
    if (n.type === "database") {
      const { apps } = usersOf(g, n.id);
      add("Apps whose code uses it", apps.filter((a) => !g.edgesOf(n.id).some((e) => e.type === "uses" && e.from === a.id)).map((a) => ({ id: a.id })));
    }
    if (n.type === "concept") {
      // Which database each side is in: two apps that write the same kind of data may each keep their own copy.
      const side = (label: string, xs: Parameters<typeof touchName>[0][]) => (xs.length ? `${label} ${xs.map(touchName).join(", ")}` : "");
      add("Kept in", storesOf(g, n.id).filter((s) => s.database).map((s) => ({ id: s.database!.id, note: [side("written by", s.writers), side("read by", s.readers)].filter(Boolean).join("; ") })));
    }
    // A library runs inside what builds it in: the apps that do are what a change to it reaches.
    if (isLibrary(n)) add(appsBuilding(g, n.id).length > 1 ? "Shared by these apps" : "Built into", appsBuilding(g, n.id).map((a) => ({ id: a.id })));

    const read = isRead(n.type), trust = g.trust(n.id), doc = docOrigin(n);
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      names: fieldList(n, "also_called"),
      lead: l.text,
      leadKey: l.key,
      summary: l.key !== "summary" ? field(n, "summary") ?? null : null,
      /** What some code does, a line for each thing. */
      does: read ? sentences(field(n, "summary") ?? "") : null,
      /** Who said it. Empty for what was read from the code, and for what nobody has said yet. */
      backers: read ? [] : backersOf(n),
      /** Worked out from code or documents, out of date, or wrong. Null for anything a person stands behind. */
      state: read ? null : trust === "inferred" ? "guess" : trust === "needs-recheck" ? "old" : trust === "known-false" ? "false" : null,
      old: doc ? docNote(doc) : null,
      read: read ? checkedAt(n)?.day ?? null : null,
      repo: field(n, "repo") ?? null,
      paths: fieldList(n, "paths"),
      fields: FIELD_LABELS.filter(([k]) => k !== l.key && fieldList(n, k).length).map(([k, label]) => ({ key: k, label, value: fieldList(n, k).join(", ") })),
      caveats: fieldList(n, "caveats"),
      inSystem: inSystem.has(n.id),
      sections,
    };
  };

  const asks = waiting(g).filter((q) => q.kind !== "To decide" && q.kind !== "Why");
  return {
    name: g.repo.config.name,
    generatedAt,
    /** Whether anyone gave test results. Without them the pages say nothing about tests. */
    tests: !!results,
    types: g.repo.config.types.map((t) => ({ id: t.id, label: t.label, plural: t.plural, question: LAYERS.find((l) => l.id === t.layer)?.question ?? "" })),
    ...tiles(g, results),
    /** What the code doesn't say, and nobody has either. `recorded`: somebody wrote it down, so it isn't the map's shape asking. */
    asks: asks.map((q) => ({ kind: q.kind, means: QUESTION_KINDS[q.kind].means, ask: q.ask ?? q.text, because: q.because ?? null, about: q.gap ? g.repo.gaps.find((x) => x.id === q.gap)!.about.filter((id) => g.byId.has(id)) : q.about && g.byId.has(q.about) ? [q.about] : [], who: q.routeTo ?? null, recorded: !!q.gap })),
    /** Questions that waited for a person until reading the code answered them. */
    settled: g.repo.gaps
      .filter((x) => x.status === "answered" && x.answer?.says && x.answer.code.length)
      .map((x) => ({ ask: x.question, says: x.answer!.says!, about: x.about.filter((id) => g.byId.has(id)) })),
    pages: g.nodes.map(page),
  };
}
