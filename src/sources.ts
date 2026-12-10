import type { KNode } from "./model.js";

/**
 * Where a claim came from, read from `review.sources`. Sources are plain strings with a kind in front:
 * `interview:<session>`, `session:<YYYY-MM-DD>-<slug>` (a person said it while working with an agent),
 * `code:<repo>/<path>#<symbol>`, `survey:<date>-<repo>`, and for a document a person stands behind,
 * `doc:<where>#<section>@<YYYY-MM-DD>`, the date being the day the document was last edited.
 */
export interface DocOrigin {
  refs: string[];
  /** The latest edit date among the documents, when any carries one. */
  date?: string;
}

const DATED = /@(\d{4}-\d{2}-\d{2})$/;

/** Sources where a person said the claim themselves, as opposed to a page they once wrote. */
export const isSpoken = (s: string) => s.startsWith("interview:") || s.startsWith("session:");

/**
 * Set when unreviewed knowledge rests on documents alone: nobody has said it (in an interview or while working
 * with an agent) and nobody has confirmed it. The document's date is a fact to show, not a score: old pages are
 * wrong more often, and a person decides.
 */
export function docOrigin(n: KNode): DocOrigin | null {
  if (n.status !== "proposed") return null;
  const sources = n.review.sources ?? [];
  const refs = sources.filter((s) => s.startsWith("doc:"));
  if (!refs.length || sources.some(isSpoken)) return null;
  const dates = refs.map((r) => r.match(DATED)?.[1]).filter((d): d is string => !!d).sort();
  return { refs, date: dates.at(-1) };
}

/** "from a document last edited 2023-02-14", or "from an undated document". */
export const docNote = (o: DocOrigin): string => (o.date ? `from a document last edited ${o.date}` : "from an undated document");

/** One `review.sources` entry, read for people: what kind of source, a label, and a link when it has one. */
export interface SourceView {
  kind: "document" | "interview" | "session" | "code" | "survey" | "other";
  label: string;
  /** Part of the document: a heading, or "page 12". */
  section?: string;
  /** The day the document was last edited, or the day of a session or survey. */
  date?: string;
  /** Only for a document recorded by its web address. */
  href?: string;
  raw: string;
}

const WEB = /^https?:\/\//i;

function docView(raw: string): SourceView {
  let rest = raw.slice("doc:".length);
  const date = rest.match(DATED)?.[1];
  if (date) rest = rest.slice(0, -date.length - 1);
  // The section follows the last "#", so a web address keeps its own path. "page=12" is how a PDF link opens a page.
  const cut = rest.lastIndexOf("#");
  const where = cut >= 0 ? rest.slice(0, cut) : rest;
  const frag = cut >= 0 ? rest.slice(cut + 1) : "";
  const page = frag.match(/^page=(\d+)$/i)?.[1];
  const section = page ? `page ${page}` : frag || undefined;
  let label = where;
  let href: string | undefined;
  if (WEB.test(where)) {
    href = frag ? `${where}#${frag}` : where;
    try {
      const u = new URL(where);
      const file = decodeURIComponent(u.pathname.split("/").filter(Boolean).at(-1) ?? "");
      label = file ? `${file} (${u.hostname})` : u.hostname;
    } catch {
      href = undefined;
    }
  }
  return { kind: "document", label, section, date, href, raw };
}

/** Reads a source string for people. Pure: no file or network access. */
export function sourceView(raw: string): SourceView {
  const [kind, ...more] = raw.split(":");
  const rest = more.join(":");
  if (kind === "doc") return docView(raw);
  if (kind === "interview") return { kind: "interview", label: `Interview ${rest}`, raw };
  if (kind === "session") {
    const d = rest.match(/^(\d{4}-\d{2}-\d{2})-?(.*)$/);
    return { kind: "session", label: d?.[2] ? `Said while working: ${d[2].replace(/-/g, " ")}` : "Said while working", date: d?.[1], raw };
  }
  if (kind === "code") {
    const [path, symbol] = rest.split("#");
    return { kind: "code", label: path, section: symbol || undefined, raw };
  }
  if (kind === "survey") return { kind: "survey", label: `Code survey ${rest}`, raw };
  return { kind: "other", label: raw, raw };
}

/** Business knowledge comes from people, so every claim should say where; code and third parties are checked against code. */
export const NEEDS_SOURCE = new Set(["objective", "persona", "use_case", "app", "server", "database", "rule", "concept"]);
