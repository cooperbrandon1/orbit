// The Orbit model: five layers, ten core node types, seventeen link types.
// Layers from why to how: objectives, roles (who), use cases (what they do), implementation, rules and concepts.
export const TRUST_WORDS = {
    read: "Read from the code",
    reviewed: "Reviewed",
    "single-source": "Single source",
    unreviewed: "Unreviewed",
    inferred: "Inferred",
    "needs-recheck": "Needs re-check",
    "known-false": "Known false",
};
/** Weakest first. A sentence or a path is only as trusted as its weakest hop. */
export const TRUST_ORDER = ["known-false", "inferred", "needs-recheck", "unreviewed", "single-source", "reviewed", "read"];
export const LAYERS = [
    { id: "objectives", label: "Objectives", question: "Why does the business want this?" },
    { id: "roles", label: "Roles", question: "Who needs it?" },
    { id: "use_cases", label: "Use cases", question: "What do they do?" },
    { id: "implementation", label: "Implementation", question: "How is it built, and where does it run?" },
    { id: "rules_and_concepts", label: "Rules and concepts", question: "What must hold, and what do the words mean?" },
];
/** Layer ids a config may still use from before 2026-12-07, and what they are called now. */
export const RENAMED_LAYERS = { behaviors: "use_cases", terms: "rules_and_concepts" };
export const CORE_NODE_TYPES = [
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
export const CORE_LINK_TYPES = [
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
export const STATUSES = ["proposed", "confirmed", "contradicted", "stale"];
export const EVIDENCE = ["stated", "observed", "inferred"];
export const GAP_KINDS = ["question", "report", "why"];
export const CATEGORIES = [
    { id: "business", label: "Business questions" },
    { id: "technical", label: "Technical questions" },
];
/** Recorded questions nobody has put on a side, and what they are about doesn't settle it. */
export const UNSORTED_LABEL = "Not sorted yet";
/** Whether a question is why the business wants something. */
export const isWhy = (x) => x.kind === "why" || !!x.guess;
/** True for knowledge an agent read out of code or documents that no person has said yet, whatever its status. */
export const isInferred = (n) => n.review.evidence === "inferred";
/** The code itself and the third parties it calls. Read from the code, so nobody writes them down or signs them off. */
export const isRead = (type) => type === "implementation" || type === "integration";
/** `answer:<question>@<day>`: a person decided it when they were asked. */
export const isDecided = (source) => source.startsWith("answer:");
export function trustOf(n) {
    if (n.status === "contradicted")
        return "known-false";
    if (n.status === "stale")
        return "needs-recheck";
    if (isRead(n.type))
        return "read";
    if (n.status === "confirmed")
        return n.review.bypass ? "single-source" : "reviewed";
    if (n.review.evidence === "inferred")
        return "inferred";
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
