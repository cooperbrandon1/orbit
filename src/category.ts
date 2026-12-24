import type { Graph } from "./graph.js";
import type { Category, Gap } from "./model.js";

// Who can answer a question: someone who knows how people work, or someone who knows the code and where it runs.
// Pure. A question on the map's shape always has a side. One a person or a survey recorded says its side in
// `category`; without one it is sorted by what it is about, when that settles it, and otherwise left unsorted.

const sorts: Record<string, Category | undefined> = {
  server: "technical",
  database: "technical",
  integration: "technical",
  // "Who reads this report?" and "which repo is this in?" are both about code, so code and apps settle nothing.
  implementation: undefined,
  app: undefined,
};

/** The side a node's own claims fall on: is it true of the business, or of the system? */
export function nodeCategory(g: Graph, id: string): Category {
  const type = g.byId.get(id)?.type ?? "";
  // People name apps and say what they are for; everything else in the implementation layer is the builders'.
  return type !== "app" && g.nodeTypes.get(type)?.layer === "implementation" ? "technical" : "business";
}

/** The side a recorded question is on, or undefined when nobody has said and what it is about doesn't settle it. */
export function gapCategory(g: Graph, gap: Gap): Category | undefined {
  if (gap.category) return gap.category;
  const sides = gap.about.map((id) => {
    const type = g.byId.get(id)?.type ?? "";
    return g.nodeTypes.get(type)?.layer === "implementation" ? sorts[type] : g.byId.has(id) ? "business" : undefined;
  });
  if (sides.includes("business")) return "business";
  return sides.length && sides.every((s) => s === "technical") ? "technical" : undefined;
}

/**
 * Every kind of question, in the order they are asked, with its heading on an agenda and what it means on the pages. One
 * table for all of them, so a kind can't be counted on an agenda and then left off it. `inTalk`: nobody is waiting for
 * the answer, so it is only worth asking somebody who is already sitting down to talk.
 */
export const QUESTION_KINDS = {
  "To decide": { ask: "Settle which is right", means: "The code goes against what somebody said, or two places do the same thing differently. Somebody picks." },
  Why: { ask: "Check the guesses at why", means: "Nobody has said why the business wants these. Orbit guessed from the code: is that it?" },
  "Doesn't match": { ask: "Settle what someone found doesn't match the map", means: "Someone found, during real work, that the map says something else. A person decides which is right." },
  "Open question": { ask: "Questions already asked and not answered", means: "Questions someone has asked and nobody has answered." },
  "Needs re-check": { ask: "Re-check what may have changed", means: "Somebody said it, and something has changed since." },
  "Unenforced rule": { ask: "Ask who follows the rules no code follows", means: "Rules nothing in the code follows. Are they followed by hand, or not at all?" },
  "Dark code": { ask: "Explain code nobody has tied to a person", means: "Code with no path to anyone it serves." },
  "Nobody uses": { ask: "Ask who uses it", means: "Apps on the map with no use case: nobody has said who uses them, or for what." },
  "Nothing implements": { ask: "Find the code behind these", means: "Use cases nobody has found the code for." },
  "Nothing built": { ask: "Find the code for these apps", means: "Apps nobody has found the code for." },
  "Unknown dependency": { ask: "Find what serves these requests", means: "Requests nothing on the map serves." },
  "Possible connection": { ask: "Settle which code calls which", means: "Requests that look like they reach other code on the map. Do they?" },
  "Nothing writes it": { ask: "Find what writes this data", means: "Data something reads and nothing on the map writes: code nobody has mapped, a component, or a person." },
  "Where it runs": { ask: "Ask where it runs", means: "Apps and databases with no server recorded." },
  "Nothing runs here": { ask: "Ask what runs here", means: "Servers with nothing recorded on them." },
  "Nothing uses it": { ask: "Ask what uses it", means: "Databases no app or code is recorded using." },
  "No objective": { ask: "Ask why", means: "Use cases with no recorded reason the business wants them.", inTalk: true },
  "No rules": { ask: "Draw out the rules", means: "Use cases with no recorded rules. Are there really none?", inTalk: true },
  "Nothing advances": { ask: "Connect objectives to work", means: "Objectives no use case is tied to.", inTalk: true },
  "From a document": { ask: "Double-check what came from documents, oldest first", means: "Recorded from a document, oldest first. Documents go out of date.", inTalk: true },
  Inferred: { ask: "Go over what was worked out from code and documents, best supported first", means: "Worked out from code or documents. Is each one right, and why?", inTalk: true },
  Unreviewed: { ask: "Confirm or correct", means: "Rules, objectives and apps one person has said. Does somebody else agree?", inTalk: true },
  "Single source": { ask: "Find a second source", means: "Confirmed on one person's word.", inTalk: true },
} satisfies Record<string, { ask: string; means: string; inTalk?: boolean }>;

export type QuestionKind = keyof typeof QUESTION_KINDS;
export const KIND_ORDER = Object.keys(QUESTION_KINDS) as QuestionKind[];
/** Whether somebody is waiting for the answer, rather than it being worth asking while they are here anyway. */
export const isWaiting = (kind: QuestionKind): boolean => !("inTalk" in QUESTION_KINDS[kind]);
