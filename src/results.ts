import { parse } from "yaml";
import type { Graph } from "./graph.js";
import { appsOf } from "./apps.js";
import { stepsOf } from "./steps.js";
import { leaksIn } from "./safety.js";

// What automated tests last said about each use case, read from a small file whatever ran them wrote. Results are laid
// over the pages when the map is drawn and never kept in the map: a test passing says the code did what the test
// expected, not that what the map says is right. Any runner can write the file, so nothing here knows about one. Pure.

export interface Result {
  useCase: string;
  /** The app it was run in. Absent when the use case is done in one app, or the test doesn't say. */
  app?: string;
  passed: boolean;
  /** The step it stopped at, when it failed. */
  step?: string;
  /** What the test said went wrong, one line. */
  says?: string;
  /** The day it ran, YYYY-MM-DD. */
  on: string;
}

export interface Results {
  /** One for each use case in each app. */
  results: Result[];
  /** What was left out of the pages and why, one line each. */
  notes: string[];
}

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
/** The day in a date or a time, whether YAML read it as one or left it as text. */
const day = (v: unknown): string | undefined => {
  const s = v instanceof Date ? v.toISOString() : text(v);
  return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : undefined;
};
const SHAPE = 'It is a list under `results`, each with `use_case` and `result: passed` or `failed`, and `ran`, the day, on each or once at the top.';

/** One results file, JSON or YAML, held against the map. Throws when it isn't one. */
export function readResults(g: Graph, file: string, name = "The results file"): Results {
  let doc: unknown;
  try {
    doc = parse(file);
  } catch {
    throw new Error(`${name} can't be read as JSON or YAML.`);
  }
  const rows = isRaw(doc) ? doc.results : undefined;
  if (!Array.isArray(rows)) throw new Error(`${name} has no \`results\`. ${SHAPE}`);
  const ran = day((doc as Raw).ran);
  const notes: string[] = [];
  const out: Result[] = [];
  const find = (type: string, v: unknown) => {
    const n = g.byId.get(`${type}:${(text(v) ?? "").replace(new RegExp(`^${type}:`), "")}`);
    return n?.type === type ? n : undefined;
  };
  rows.forEach((r: unknown, i) => {
    const which = isRaw(r) ? text(r.use_case) : undefined;
    const say = (why: string) => notes.push(`Left out ${which ?? `result ${i + 1}`}: ${why}`);
    if (!isRaw(r) || !which) return say(`it names no \`use_case\`. ${SHAPE}`);
    const u = find("use_case", which);
    if (!u) return say("no use case on the map has that id.");
    if (r.result !== "passed" && r.result !== "failed") return say(`\`result\` is passed or failed, not ${JSON.stringify(r.result) ?? "missing"}.`);
    const on = day(r.ran) ?? ran;
    if (!on) return say("nothing says which day it ran. Add `ran`, like 2026-12-23.");
    const app = r.app == null ? undefined : find("app", r.app);
    if (r.app != null && !app) return say(`no app on the map has the id ${text(r.app) ?? "it gives"}.`);
    if (app && !appsOf(g, u.id).includes(app)) return say(`the map doesn't have people doing it in ${app.title}.`);
    const result: Result = { useCase: u.id, ...(app ? { app: app.id } : {}), passed: r.result === "passed", on };
    if (!result.passed) {
      const step = text(r.step);
      if (step && stepsOf(u).some((s) => s.id === step)) result.step = step;
      else if (step) notes.push(`${which} failed at ${step}, which isn't one of its steps on the map.`);
      const says = text(r.says)?.split("\n")[0].slice(0, 240);
      if (says && leaksIn(says).length) notes.push(`${which} failed with a message that looks like it holds an address or a password, so the message was left out.`);
      else if (says) result.says = says;
    }
    out.push(result);
  });
  // A use case can have several tests. One that failed on the last day they ran is what the pages show.
  return { results: pick(out, (r, had) => r.on > had.on || (r.on === had.on && had.passed)), notes };
}

/** Results out of several files, in the order they were given: the last run of each use case in each app. */
export const latest = (results: Result[]): Result[] => pick(results, (r, had) => r.on >= had.on);

/** One result for each use case in each app: a later one takes the place of the one before when `over` says so. */
function pick(results: Result[], over: (r: Result, had: Result) => boolean): Result[] {
  const by = new Map<string, Result>();
  for (const r of results) {
    const key = `${r.useCase} ${r.app ?? ""}`, had = by.get(key);
    if (!had || over(r, had)) by.set(key, r);
  }
  return [...by.values()];
}
