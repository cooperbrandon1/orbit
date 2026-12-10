import { Graph, field, fieldList } from "./graph.js";
import { TRUST_WORDS, type Edge, type KNode } from "./model.js";
import { appsOf } from "./apps.js";
import { serversOf } from "./servers.js";

// Calls between code that live in different repos. Each side is a code fact a survey can point at in its own
// repo: the routes one piece of code serves (`endpoints`), and the requests another piece of code makes
// (`calls`). Neither says the two are connected, because the host a call goes to is usually set in config
// per environment and can't be read from the code. Matching them is an inference, so it is only ever a
// question for a person: "Wholesale portal POSTs /preorders. Preorder API serves POST /preorders. Same thing?"
//
//   endpoints:                      on code or a third party: the routes it serves
//     - POST /preorders
//     - GET /preorders/{orderId}
//   calls:                          on code: the requests it makes
//     - GET /api/preorders/{id}     a route on its own, or with where it was seen and the host clue:
//     - call: POST /preorders
//       at: src/Wholesale/Portal/OrderClient.cs#Submit
//       host: config:Orders:BaseUrl
//   hosts:                          on code, a third party, an app or a server: the addresses and config keys
//     - orders.bakery.example       a person said point at it. A server's hosts point at the code and apps
//     - config:Orders:BaseUrl       that run on it.

export const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "*"];

export interface Route {
  method: string;
  /** Lower-case segments; a parameter is "{}". */
  segments: string[];
  /** As written, method and path. */
  text: string;
}

export interface OutCall {
  route: Route;
  at?: string;
  host?: string;
}

const PARAM = /^(\{[^}]*\}|:[A-Za-z_]\w*|\*|<[^>]*>)$/;

/** Parses "POST /orders/{id}" or "GET https://host/orders?x=1". Undefined when it isn't a method and a path. */
export function parseRoute(text: string): { route: Route; host?: string } | undefined {
  const m = /^\s*([A-Za-z*]+)\s+(\S+)\s*$/.exec(text);
  if (!m) return undefined;
  const method = m[1].toUpperCase();
  if (!METHODS.includes(method)) return undefined;
  let path = m[2];
  let host: string | undefined;
  const abs = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)(.*)$/i.exec(path);
  if (abs) {
    host = abs[1].toLowerCase();
    path = abs[2] || "/";
  }
  path = path.replace(/[?#].*$/, "").replace(/^~/, "");
  if (!path.startsWith("/")) return undefined;
  const segments = path
    .split("/")
    .filter(Boolean)
    .map((s) => (PARAM.test(s) || /^\$?\{.*\}$/.test(s) ? "{}" : s.toLowerCase()));
  return { route: { method, segments, text: `${method} ${m[2]}` }, host };
}

export const endpointsOf = (n: KNode): Route[] =>
  fieldList(n, "endpoints")
    .map((t) => parseRoute(t)?.route)
    .filter((r): r is Route => !!r);

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export function callsOf(n: KNode): OutCall[] {
  const v = n.fields.calls;
  const items = Array.isArray(v) ? v : [];
  const out: OutCall[] = [];
  for (const it of items) {
    const rec = typeof it === "string" ? { call: it } : ((it ?? {}) as Record<string, unknown>);
    const parsed = str(rec.call) ? parseRoute(rec.call as string) : undefined;
    if (!parsed) continue;
    out.push({ route: parsed.route, at: str(rec.at), host: str(rec.host) ?? parsed.host });
  }
  return out;
}

/** Problems with the `endpoints`, `calls` and `hosts` fields of one node, as plain messages. */
export function callFieldProblems(n: KNode): string[] {
  const out: string[] = [];
  const bad = (what: string, t: unknown) =>
    out.push(`${what} "${String(t)}" is not a request. Write the method and the path, like "POST /orders/{id}".`);
  const { endpoints, calls, hosts } = n.fields;
  if (endpoints != null) {
    if (!["implementation", "integration"].includes(n.type)) out.push("Only code and third parties serve `endpoints`.");
    if (!Array.isArray(endpoints)) out.push("`endpoints` must be a list.");
    else for (const e of endpoints) if (typeof e !== "string" || !parseRoute(e)) bad("Endpoint", e);
  }
  if (calls != null) {
    if (n.type !== "implementation") out.push("Only code makes `calls`.");
    if (!Array.isArray(calls)) out.push("`calls` must be a list.");
    else
      for (const c of calls) {
        const t = typeof c === "string" ? c : (c as Record<string, unknown> | null)?.call;
        if (t == null) out.push('Each entry in `calls` needs `call`: the method and path, like "GET /orders/{id}".');
        else if (typeof t !== "string" || !parseRoute(t)) bad("Call", t);
      }
  }
  if (hosts != null) {
    if (!["implementation", "integration", "app", "server"].includes(n.type)) out.push("Only code, third parties, apps and servers have `hosts`.");
    if (!Array.isArray(hosts)) out.push("`hosts` must be a list of addresses or config keys.");
  }
  return out;
}

/** Path words that say nothing about which service a route belongs to. */
const FILLER = new Set(["api", "rest", "public", "internal", "external", "service", "services"]);
const isFiller = (s: string) => FILLER.has(s) || /^v\d+(\.\d+)?$/.test(s);
/** Routes nearly every service has. A match on these alone means nothing. */
const COMMON = new Set(["health", "healthz", "ready", "live", "ping", "status", "metrics", "version", "info", "login", "logout", "token", "auth", "me", "swagger", "index", "search"]);

/** A parameter in the endpoint takes anything; a value the caller fills in only fits a parameter. */
const segMatch = (call: string, endpoint: string) => endpoint === "{}" || call === endpoint;

/**
 * Whether a call can be the request an endpoint serves. A call may carry leading segments the endpoint lacks,
 * when the base address in config ends in a path ("https://host/api"). Returns those dropped segments.
 */
export function routeMatch(call: Route, endpoint: Route): { dropped: string[]; literal: string[] } | undefined {
  if (call.method !== endpoint.method && call.method !== "*" && endpoint.method !== "*") return undefined;
  const extra = call.segments.length - endpoint.segments.length;
  if (extra < 0) return undefined;
  const tail = call.segments.slice(extra);
  if (!tail.every((s, i) => segMatch(s, endpoint.segments[i]))) return undefined;
  const literal = tail.filter((s, i) => s !== "{}" && endpoint.segments[i] !== "{}");
  // Taking part of the path as the base address is only believable when what is left still names something.
  if (extra && !literal.length) return undefined;
  return { dropped: call.segments.slice(0, extra), literal };
}

/** Words of a name or host, split on punctuation and camel case: "config:Orders:BaseUrl" -> orders. */
const HOST_FILLER = new Set(["config", "env", "https", "http", "www", "com", "net", "org", "example", "internal", "local", "localhost", "api", "base", "url", "uri", "host", "address", "endpoint", "service", "client", "prod", "production", "dev", "staging", "test", "qa", "uat"]);
const nameWords = (s: string): Set<string> =>
  new Set(
    s
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !HOST_FILLER.has(w))
      .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w)),
  );

/**
 * The addresses and config keys a person said point at a node: its own, its app's, and those of the servers it or
 * its app runs on (`server` names the server a host came from).
 */
function hostsOf(g: Graph, n: KNode): { host: string; server?: KNode }[] {
  const own = [n, ...appsOf(g, n.id)];
  const out: { host: string; server?: KNode }[] = own.flatMap((x) => fieldList(x, "hosts").map((h) => ({ host: h.toLowerCase() })));
  const servers = new Map<string, KNode>();
  for (const x of own) for (const s of serversOf(g, x.id)) servers.set(s.id, s);
  for (const s of servers.values()) for (const h of fieldList(s, "hosts")) out.push({ host: h.toLowerCase(), server: s });
  return out;
}

const namesOf = (g: Graph, n: KNode): string[] => [n.title, field(n, "repo") ?? "", ...appsOf(g, n.id).flatMap((a) => [a.title, ...fieldList(a, "also_called")])].filter(Boolean);

export interface CallMatch {
  /** The code that makes the call. */
  from: string;
  call: OutCall;
  /** The code or third party that serves it. */
  to: string;
  endpoint: Route;
  reasons: string[];
  /** For ordering only; never shown. */
  rank: number;
}

export interface CallsReport {
  /** Calls that look like an endpoint elsewhere on the map, with no `depends_on` between the two yet. */
  candidates: CallMatch[];
  /** Calls already covered by a `depends_on` link to the code that serves them. */
  linked: (CallMatch & { status: Edge["status"]; evidence?: Edge["evidence"] })[];
  /** Calls nothing on the map serves: a dependency on something nobody has recorded. */
  unknown: { from: string; call: OutCall }[];
  /** Calls whose route is too common to match on its path alone and that have no host to go on. */
  tooCommon: { from: string; call: OutCall; matches: number }[];
  /** Matches someone has rejected (a known-false `depends_on`). Not asked again. */
  rejected: number;
}

const dependsOn = (g: Graph, from: string, to: string): Edge | undefined =>
  g.edgesOf(from).find((e) => e.from === from && e.to === to && e.type === "depends_on");

/**
 * Pairs every call on the map with the endpoints it could be. Read-only, and it works in any order: the caller
 * may have been surveyed before the code it calls was on the map, or the other way round.
 */
export function matchCalls(g: Graph, limit = 20): CallsReport {
  const servers = g.nodes.filter((n) => n.status !== "contradicted" && endpointsOf(n).length);
  // host -> the nodes it points at, each with the server it came through, if any.
  const hostOwner = new Map<string, Map<string, KNode | undefined>>();
  for (const n of g.nodes) for (const { host, server } of hostsOf(g, n)) {
    const m = hostOwner.get(host) ?? new Map<string, KNode | undefined>();
    if (!m.has(n.id) || !server) m.set(n.id, server);
    hostOwner.set(host, m);
  }

  const report: CallsReport = { candidates: [], linked: [], unknown: [], tooCommon: [], rejected: 0 };
  for (const caller of g.ofType("implementation")) {
    if (caller.status === "contradicted") continue;
    for (const call of callsOf(caller)) {
      const host = call.host?.toLowerCase();
      const ownerMap = host ? hostOwner.get(host) : undefined;
      const owners = ownerMap ? [...ownerMap.keys()] : [];
      // Each match keeps whether a host backs it and how many telling words its path shares.
      const found: { m: CallMatch; hosted: boolean; telling: number }[] = [];
      for (const server of servers) {
        if (server.id === caller.id) continue;
        // A host a person tied to other code rules this one out.
        if (owners.length && !owners.includes(server.id)) continue;
        // The endpoint that fits best: most literal segments in common, fewest dropped.
        let best: { ep: Route; m: { dropped: string[]; literal: string[] } } | undefined;
        for (const ep of endpointsOf(server)) {
          const m = routeMatch(call.route, ep);
          if (m && (!best || m.literal.length - m.dropped.length > best.m.literal.length - best.m.dropped.length)) best = { ep, m };
        }
        if (best) {
          const { ep, m } = best;
          const reasons: string[] = [];
          let rank = 0;
          let hosted = false;
          const telling = m.literal.filter((s) => !isFiller(s) && !COMMON.has(s));
          if (owners.includes(server.id)) {
            const via = ownerMap?.get(server.id);
            reasons.push(via ? `It goes to ${call.host}, which is ${via.title}'s, and ${server.title} runs there.` : `It goes to ${call.host}, which is recorded as ${server.title}'s.`);
            rank += 10;
            hosted = true;
          } else if (call.host) {
            const hw = nameWords(call.host);
            const hit = namesOf(g, server).find((name) => [...nameWords(name)].some((w) => hw.has(w)));
            if (hit) {
              reasons.push(`Its host, ${call.host}, sounds like ${hit}.`);
              rank += 4;
              hosted = true;
            } else reasons.push(`Its host, ${call.host}, isn't tied to anything on the map yet.`);
          }
          const on = telling.length ? `, including ${telling.map((s) => `"${s}"`).join(" and ")}` : "";
          reasons.push(`The path matches ${ep.text}${on}.`);
          rank += telling.length;
          if (m.dropped.length) {
            reasons.push(`That is once the leading /${m.dropped.join("/")} is taken as part of the base address.`);
            rank -= 1;
          }
          found.push({ m: { from: caller.id, call, to: server.id, endpoint: ep, reasons, rank }, hosted, telling: telling.length });
        }
      }
      if (!found.length) {
        report.unknown.push({ from: caller.id, call });
        continue;
      }
      // One call, several servers: say so on each, so the person sees the choice.
      if (found.length > 1) {
        for (const f of found) {
          const others = found.filter((o) => o !== f).map((o) => g.byId.get(o.m.to)!.title);
          f.m.reasons.push(`${others.join(" and ")} also serve${others.length === 1 ? "s" : ""} it.`);
          f.m.rank -= others.length;
        }
      }
      let asked = false;
      for (const f of found) {
        const link = dependsOn(g, caller.id, f.m.to);
        if (link?.status === "contradicted") report.rejected++;
        else if (link) report.linked.push({ ...f.m, status: link.status, evidence: link.evidence });
        else if (f.hosted || f.telling >= 2) report.candidates.push(f.m);
        else continue;
        asked = true;
      }
      if (!asked) report.tooCommon.push({ from: caller.id, call, matches: found.length });
    }
  }
  report.candidates.sort((a, b) => b.rank - a.rank || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  if (limit) report.candidates = report.candidates.slice(0, limit);
  return report;
}

/** The calls on `caller` that land on endpoints of `server`. For `orbit affected`: what exactly depends on what. */
export function callsBetween(caller: KNode, server: KNode): { call: OutCall; endpoint: Route }[] {
  const out: { call: OutCall; endpoint: Route }[] = [];
  for (const call of callsOf(caller))
    for (const ep of endpointsOf(server))
      if (routeMatch(call.route, ep)) {
        out.push({ call, endpoint: ep });
        break;
      }
  return out;
}

const where = (c: OutCall) => [c.at ? `at ${c.at}` : "", c.host ? `host ${c.host}` : ""].filter(Boolean).join(", ");

export function callsText(g: Graph, r: CallsReport): string {
  const t = (id: string) => g.byId.get(id)!.title;
  const repo = (id: string) => {
    const x = field(g.byId.get(id)!, "repo");
    return x ? ` (${x})` : "";
  };
  const total = r.candidates.length + r.linked.length + r.unknown.length + r.tooCommon.length;
  if (!total) return "No code on the map records the calls it makes. A survey adds them as `calls`, and the routes code serves as `endpoints`.";
  const out: string[] = [];
  if (r.candidates.length) {
    out.push(`Possible connections to ask about (${r.candidates.length}). Nothing here is decided: a person says whether each is right.`);
    for (const c of r.candidates) {
      const w = where(c.call);
      out.push(`  ${t(c.from)}${repo(c.from)} ${c.call.route.text}${w ? ` (${w})` : ""}`, `    -> ${t(c.to)}${repo(c.to)}`, `    ${c.reasons.join(" ")}`, "");
    }
  }
  if (r.unknown.length) {
    out.push(`Calls nothing on the map serves (${r.unknown.length}). Something these depend on isn't recorded:`);
    for (const u of r.unknown) {
      const w = where(u.call);
      out.push(`  ${t(u.from)}: ${u.call.route.text}${w ? ` (${w})` : ""}`);
    }
    out.push("");
  }
  if (r.tooCommon.length) {
    out.push(`Too common to match without a host (${r.tooCommon.length}): ${r.tooCommon.map((x) => `${t(x.from)} ${x.call.route.text}`).join(", ")}. Add the host or config key the call uses.`, "");
  }
  if (r.linked.length) {
    out.push(`Already on the map (${r.linked.length}):`);
    for (const l of r.linked) out.push(`  ${t(l.from)} ${l.call.route.text} -> ${t(l.to)} (${l.status === "confirmed" ? TRUST_WORDS.reviewed : TRUST_WORDS.unreviewed} link)`);
    out.push("");
  }
  if (r.rejected) out.push(`${r.rejected} match${r.rejected === 1 ? "" : "es"} someone said was wrong, not asked again.`);
  return out.join("\n").trimEnd();
}

/** The `depends_on` link a person's "yes" turns a candidate into. Proposed and inferred, with the evidence. */
export function proposedLink(g: Graph, c: CallMatch): { to: string; type: "depends_on"; status: "proposed"; evidence: "inferred"; note: string } {
  const w = where(c.call);
  return {
    to: c.to,
    type: "depends_on",
    status: "proposed",
    evidence: "inferred",
    note: `Calls ${c.call.route.text}${w ? ` (${w})` : ""}, which ${g.byId.get(c.to)!.title} serves as ${c.endpoint.text}.`,
  };
}
