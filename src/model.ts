// The Orbit model: five layers, ten core node types, seventeen link types.
// Layers from why to how: objectives, roles (who), use cases (what they do), implementation, rules and concepts.

export type Layer = "objectives" | "roles" | "use_cases" | "implementation" | "rules_and_concepts";
export type Status = "proposed" | "confirmed" | "contradicted" | "stale";
export type Evidence = "stated" | "observed" | "inferred";
export type Up = "forward" | "reverse" | "none";

/**
 * How far a claim can be believed. `read` is for the code itself and what it does: true of the commit that was read, and
 * nobody has to say it is. The other six are for what people say. Inferred is the weakest that is still followed: an
 * agent worked it out from code or documents, and no person has said it yet.
 */
export type Trust = "read" | "reviewed" | "single-source" | "unreviewed" | "inferred" | "needs-recheck" | "known-false";

export const TRUST_WORDS: Record<Trust, string> = {
  read: "Read from the code",
  reviewed: "Reviewed",
  "single-source": "Single source",
  unreviewed: "Unreviewed",
  inferred: "Inferred",
  "needs-recheck": "Needs re-check",
  "known-false": "Known false",
};

/** Weakest first. A sentence or a path is only as trusted as its weakest hop. */
export const TRUST_ORDER: Trust[] = ["known-false", "inferred", "needs-recheck", "unreviewed", "single-source", "reviewed", "read"];

export const LAYERS: { id: Layer; label: string; question: string }[] = [
  { id: "objectives", label: "Objectives", question: "Why does the business want this?" },
  { id: "roles", label: "Roles", question: "Who needs it?" },
  { id: "use_cases", label: "Use cases", question: "What do they do?" },
  { id: "implementation", label: "Implementation", question: "How is it built, and where does it run?" },
  { id: "rules_and_concepts", label: "Rules and concepts", question: "What must hold, and what do the words mean?" },
];

/** Layer ids a config may still use from before 2026-12-07, and what they are called now. */
export const RENAMED_LAYERS: Record<string, Layer> = { behaviors: "use_cases", terms: "rules_and_concepts" };

export interface NodeTypeDef {
  id: string;
  layer: Layer;
  label: string;
  plural: string;
  /** Fields that must be present and non-empty. `title` is always required. */
  required: string[];
}

export interface LinkTypeDef {
  id: string;
  from: string[];
  to: string[];
  /** Which end is closer to the people. forward: `to` is above `from`. reverse: `from` is above `to`. none: sideways. */
  up: Up;
  /** Verb for sentences: "<from> does not <verb> <to>". */
  verb: string;
}

export const CORE_NODE_TYPES: NodeTypeDef[] = [
  { id: "objective", layer: "objectives", label: "Objective", plural: "Objectives", required: ["summary"] },
  { id: "persona", layer: "roles", label: "Persona", plural: "Personas", required: ["summary"] },
  { id: "use_case", layer: "use_cases", label: "Use case", plural: "Use cases", required: ["summary"] },
  // An app is what a user would name: a site, a portal, an API outside developers call. People also say "system".
  // It groups use cases and code sideways; the why chain still runs from code straight to the use case it realizes.
  { id: "app", layer: "implementation", label: "App", plural: "Apps", required: ["summary"] },
  { id: "implementation", layer: "implementation", label: "Code", plural: "Code", required: ["summary"] },
  { id: "integration", layer: "implementation", label: "Third party", plural: "Third parties", required: ["summary"] },
  // A server is a machine or hosting service apps and code run on. It sits below the code that runs on it, so a
  // server traces up to why it exists, and a change to it reaches the code and people above.
  { id: "server", layer: "implementation", label: "Server", plural: "Servers", required: ["summary"] },
  // A database is where apps and code keep their data: one per logical database, not per table and not per instance
  // (the instance is a server). It sits below the code that uses it, so it traces up through every app that shares it.
  { id: "database", layer: "implementation", label: "Database", plural: "Databases", required: ["summary"] },
  { id: "rule", layer: "rules_and_concepts", label: "Rule", plural: "Rules", required: ["statement"] },
  { id: "concept", layer: "rules_and_concepts", label: "Concept", plural: "Concepts", required: ["definition"] },
];

export const CORE_LINK_TYPES: LinkTypeDef[] = [
  { id: "advances", from: ["use_case"], to: ["objective"], up: "forward", verb: "advance" },
  { id: "serves", from: ["use_case"], to: ["persona"], up: "forward", verb: "serve" },
  { id: "refines", from: ["use_case"], to: ["use_case"], up: "forward", verb: "refine" },
  // Sideways: the later use case starts from what the earlier one left, often in another app. See src/sequence.ts.
  { id: "comes_after", from: ["use_case"], to: ["use_case"], up: "none", verb: "come after" },
  { id: "realizes", from: ["implementation"], to: ["use_case"], up: "forward", verb: "realize" },
  { id: "constrains", from: ["rule"], to: ["use_case"], up: "forward", verb: "constrain" },
  { id: "enforces", from: ["implementation"], to: ["rule"], up: "forward", verb: "enforce" },
  { id: "about", from: ["rule"], to: ["concept"], up: "reverse", verb: "concern" },
  { id: "implements", from: ["implementation"], to: ["concept"], up: "forward", verb: "implement" },
  { id: "depends_on", from: ["implementation"], to: ["implementation", "integration"], up: "reverse", verb: "depend on" },
  { id: "relates_to", from: ["concept", "rule"], to: ["concept", "rule"], up: "none", verb: "relate to" },
  // Sideways on purpose: an app is an index over use cases and code, not a step every claim has to pass through.
  { id: "happens_in", from: ["use_case"], to: ["app"], up: "none", verb: "happen in" },
  { id: "part_of", from: ["implementation"], to: ["app"], up: "none", verb: "belong to" },
  // Points down: the server is under what runs on it. An app can run on a server before anyone has mapped its code.
  { id: "runs_on", from: ["app", "implementation", "database"], to: ["server"], up: "reverse", verb: "run on" },
  // Points down too: the database is under what uses it. An app can use one before anyone has mapped its code.
  { id: "uses", from: ["app", "implementation"], to: ["database"], up: "reverse", verb: "use" },
  // Sideways: sharing data with code that serves someone doesn't give code a reason to exist, so these stay out of the
  // why chain and coverage. The concept is the business data ("Standing order"), never a table. See src/data.ts.
  { id: "reads", from: ["app", "implementation"], to: ["concept"], up: "none", verb: "read" },
  { id: "writes", from: ["app", "implementation"], to: ["concept"], up: "none", verb: "write" },
];

export const STATUSES: Status[] = ["proposed", "confirmed", "contradicted", "stale"];
export const EVIDENCE: Evidence[] = ["stated", "observed", "inferred"];

/**
 * One person's call, recorded where it was made: who and on what day. A confirmed node with a stamp is Single
 * source on that person's word (an override); a known-false node or link with one was rejected by them; a
 * confirmed link with one was confirmed by them.
 */
export interface Stamp {
  by: string;
  on: string;
}

export interface Link {
  to: string;
  type: string;
  status: Status;
  note?: string;
  evidence?: Evidence;
  stamp?: Stamp;
  /**
   * On a link from code: the files of that code it is true of, `orders/standing.asp` or `src/Risk.cs#Load`, relative to
   * the repo. Left out when it is true of all of them.
   */
  at?: string[];
}

export interface Review {
  author?: string;
  reviewed_by?: string[];
  sources?: string[];
  /** Why one person's word is enough. Makes a confirmed node "Single source". */
  bypass?: string;
  verified_at?: string;
  /** Who made the last one-person call on this node (override or reject), and when. */
  stamp?: Stamp;
  /**
   * `inferred`: an agent read this out of code or documents that don't state it, and no person has said it yet.
   * Absent means a person stated it, in an interview, while working, or in a document they stand behind.
   */
  evidence?: "inferred";
}

export interface KNode {
  id: string;
  type: string;
  title: string;
  status: Status;
  review: Review;
  links: Link[];
  /** Every other field in the file: summary, statement, definition, goal, measure, rationale, repo, paths… */
  fields: Record<string, unknown>;
  /** What was read from the code about how a use case is done, from `read/`. */
  reading?: Reading;
  /** Path relative to the knowledge root. */
  file: string;
}

/**
 * How one use case is done, read from the code, the logs and the database: one file in `read/`. A survey writes the
 * file again whenever the code is read, so it holds nothing a person said.
 */
export interface Reading {
  /** The use case it is about. */
  of: string;
  /** The day the code was read. */
  on: string;
  /** Repo name → the commit that was read. */
  commits: Record<string, string>;
  /** Apps whose code was read and doesn't do this, though somebody says people do it there. */
  nothing_in: string[];
  /** As written in the file; src/steps.ts reads them. */
  steps: unknown;
  traffic: unknown;
  file: string;
}

/**
 * question: something nobody has answered yet.
 * report: someone found, during real work, that the map doesn't match what is true. It changes no status:
 * a person reads it and decides.
 * why: why the business wants a use case, with a `guess` when Orbit has one. A question with a `guess` is one of these
 * whether it says so or not.
 */
export type GapKind = "question" | "report" | "why";
export const GAP_KINDS: GapKind[] = ["question", "report", "why"];

/**
 * Who can answer a question. business: how people work and what the business wants (who reads this, what happens
 * next, is that a rule). technical: how it is built and where it runs (which repo, which site serves which app).
 */
export type Category = "business" | "technical";
export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "business", label: "Business questions" },
  { id: "technical", label: "Technical questions" },
];
/**
 * One side of something to decide. Where the code goes against what somebody said, or two places do the same thing
 * differently, each way is an option, with who says it and what does it.
 */
export interface Option {
  /** The answer, in a few words: "After the next cutoff". */
  says: string;
  /** One more sentence, when the few words aren't enough. */
  more?: string;
  /**
   * Who said it: a person, with the day when it is known (`rosa@2026-10-14`), or a document (`doc:…`). Left out when the
   * rule the question is about already says it: the rule knows who said it.
   */
  said_by: string[];
  /** Code that does it this way: `code:<repo>/<path>#<symbol>`. */
  code: string[];
  /** What the rule says once this is picked. Left out when the rule already says it, or when picking it makes no rule. */
  rule?: string;
}

/** What a person said when they were asked, or what the code turned out to say. */
export interface Answer {
  /** Which option, counting from 1. */
  option?: number;
  /** In their own words, or the guess they agreed with. */
  says?: string;
  /** They said yes to Orbit's guess as it was written. People say yes to a plausible draft, so it shows as that. */
  agreed?: boolean;
  why?: string;
  /** Who answered. Left out when reading the code answered it. */
  by?: string;
  on: string;
  /** The code that answered it, when no person had to. */
  code: string[];
}

/** Recorded questions nobody has put on a side, and what they are about doesn't settle it. */
export const UNSORTED_LABEL = "Not sorted yet";

export interface Gap {
  id: string;
  kind: GapKind;
  category?: Category;
  question: string;
  /** For a report: what was actually found, in plain words. */
  found?: string;
  /** The sides to pick from, when it is something to decide. */
  options: Option[];
  /** Why the business wants what it is about, as far as Orbit can guess. A person says yes or puts it right. */
  guess?: string;
  answer?: Answer;
  route_to?: string;
  about: string[];
  raised_by?: string;
  /** Where the question came from, e.g. `code:shop/src/Legacy/Tax.cs#Compute` for one a code survey raised. */
  sources: string[];
  notes?: string;
  status: "open" | "answered";
  file: string;
}

export interface Config {
  name: string;
  types: NodeTypeDef[];
  links: LinkTypeDef[];
  review: { require_source: boolean; require_reviewer: boolean };
  /**
   * Which repo a web address on the server points to ("/includes" → "Includes"), as a person said. The include reader
   * uses it to resolve `virtual=` includes, scripts and stylesheets, so nobody is asked twice.
   */
  web_addresses: Record<string, string>;
}

export interface Edge extends Link {
  from: string;
  up: Up;
}

/** Whether a question is why the business wants something. */
export const isWhy = (x: Pick<Gap, "kind" | "guess">): boolean => x.kind === "why" || !!x.guess;

/** True for knowledge an agent read out of code or documents that no person has said yet, whatever its status. */
export const isInferred = (n: { review: Review }) => n.review.evidence === "inferred";

/** The code itself and the third parties it calls. Read from the code, so nobody writes them down or signs them off. */
export const isRead = (type: string | undefined): boolean => type === "implementation" || type === "integration";

/** `answer:<question>@<day>`: a person decided it when they were asked. */
export const isDecided = (source: string): boolean => source.startsWith("answer:");

export function trustOf(n: { type?: string; status: Status; review: Review }): Trust {
  if (n.status === "contradicted") return "known-false";
  if (n.status === "stale") return "needs-recheck";
  if (isRead(n.type)) return "read";
  if (n.status === "confirmed") return n.review.bypass ? "single-source" : "reviewed";
  if (n.review.evidence === "inferred") return "inferred";
  // Somebody was asked and picked it, so one person vouches for it.
  return n.review.sources?.some(isDecided) ? "single-source" : "unreviewed";
}

/** What a server is, beyond its summary: its operating system, what it runs apps on, and where it is hosted. */
export const SERVER_FIELDS = ["os", "platform", "hosting"];

/** What a database is, beyond its summary: the product it runs on. */
export const DATABASE_FIELDS = ["engine"];

/**
 * Fields that say something: an edit to any of these on confirmed knowledge needs a new review. Whatever `orbit context`
 * prints beside a trust word belongs here, or an edit nobody checked is handed to an agent as Reviewed.
 */
export const SUBSTANTIVE_FIELDS = ["title", "summary", "statement", "definition", "goal", "measure", "rationale", "applies_when", "caveats", "repo", "paths", "library", "endpoints", "calls", "hosts", "environment", ...SERVER_FIELDS, ...DATABASE_FIELDS];
