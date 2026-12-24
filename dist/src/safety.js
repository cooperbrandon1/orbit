// A dotted quad on its own. A version (`Version=4.0.0.0`, `Foo.1.2.3.4`, `v1.2.3.4`) or a section number is not one.
const IPV4 = /(?<![\w.#§-])(?<!\b(?:version|section|v)["'\s:=(]{0,3})((?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3})(?![\w-]|\.\d)/gi;
const IPV6 = /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|f(?:e[89ab]|[cd][0-9a-f])[0-9a-f]:(?:[0-9a-f]{0,4}:){1,6}[0-9a-f]{0,4})(?![\w:])/i;
// Addresses that mean "this machine" or "any machine" say nothing about a network.
const HARMLESS = /^(127\.|0\.0\.0\.0$|255\.255\.255\.255$)/;
const CREDENTIALS = [
    // `Password=hunter2;`, but not a placeholder (`Password=***`, `pwd=<from the vault>`, `password=${DB_PASSWORD}`).
    /\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?key|accountkey|sharedaccesskey)\s*=\s*["']?(?![\s*<{$%"'.;]|x{3,})[^\s;"']{3,}/i,
    // A sign-in inside an address: postgres://orders:hunter2@host
    /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:(?![*<{$%])[^\s/@]+@/i,
    // A connection string, with or without its password.
    /\b(?:data source|server|host)\s*=\s*[^;\s][^;]*;\s*(?:initial catalog|database|user id|uid|user|port)\s*=/i,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|xox[abprs]-[A-Za-z0-9-]{10,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]+)/,
];
export function leaksIn(text) {
    const out = [];
    if ([...text.matchAll(IPV4)].some((m) => !HARMLESS.test(m[1])) || IPV6.test(text))
        out.push("address");
    if (CREDENTIALS.some((re) => re.test(text)))
        out.push("credential");
    return out;
}
const strings = (v) => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
const found = (parts) => parts.flatMap(([field, v]) => [...new Set(strings(v).flatMap(leaksIn))].map((leak) => ({ field, leak })));
/** `paths` is left out: it holds folder globs, and a folder can be named after a version. */
export const nodeLeaks = (n) => found([
    ["title", n.title],
    ...Object.entries(n.fields).filter(([k]) => k !== "paths"),
    ["review.sources", n.review.sources],
    ["review.bypass", n.review.bypass],
    ["links", n.links.map((l) => [l.note, l.at])],
]);
export const gapLeaks = (x) => found([["question", x.question], ["found", x.found], ["options", x.options.map(({ says, more, said_by, rule }) => [says, more, said_by, rule])], ["guess", x.guess], ["answer", [x.answer?.says, x.answer?.why]], ["notes", x.notes], ["sources", x.sources]]);
/** The words in a reading. Its `code` is left out for the reason `paths` is. */
export const readingLeaks = (r) => {
    const { code, ...words } = Object.fromEntries((Array.isArray(r.steps) ? r.steps : []).flatMap((s) => Object.entries(s ?? {})).reduce((all, [k, v]) => all.set(k, [...(all.get(k) ?? []), v]), new Map()));
    return found([...Object.entries(words), ["traffic", r.traffic]]);
};
export const leakMessage = ({ field, leak }) => leak === "address"
    ? `\`${field}\` holds a network address. Leave it out: a name, even one the team made up, is enough to say what runs where.`
    : `\`${field}\` looks like it holds a password, key or connection string. Take it out. If it has been committed or shared, change it too: it stays in git's history.`;
/** A version in a field that says what a machine or database runs: "Ubuntu 22.04", "IIS 10". */
export const hasVersion = (v) => strings(v).some((s) => /\d/.test(s));
