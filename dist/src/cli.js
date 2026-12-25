#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { load, loadFrom } from "./load.js";
import { Graph } from "./graph.js";
import { validate, hasErrors } from "./validate.js";
import { coverage } from "./coverage.js";
import { blast, blastText } from "./system.js";
import { sharedCode, sharedText } from "./shared.js";
import { dataText, sharedData } from "./data.js";
import { named } from "./names.js";
import { CATEGORIES } from "./model.js";
import { agendaMarkdown, askedOf, contextMarkdown, coverageText, databasesText, gapsText, serversText, traceText, waiting } from "./commands.js";
import { AnswerError, answerFiles, answerText } from "./answer.js";
import { search, searchText } from "./search.js";
import { affected, affectedMarkdown, affectedText, changedFiles } from "./affected.js";
import { diffAgainst, diffText, gitSource } from "./diff.js";
import { similar, similarMarkdown, similarText, touchedBetween } from "./similar.js";
import { callsText, matchCalls, proposedLink } from "./calls.js";
import { distinct, merge, MergeError, writeText } from "./merge.js";
import { parseLinkRef, stampFile, StampError, stampText } from "./stamp.js";
import { renderMap } from "./viz.js";
import { latest, readResults } from "./results.js";
import { lookUp } from "./mcp.js";
import { runHook } from "./run-hook.js";
import { serve } from "./serve.js";
import { includesText, readable, readIncludes } from "./includes.js";
import { brokenSources, brokenTables, copyOf, listCodeFiles, sourceFiles, survey, surveyText } from "./survey.js";
import { stepsOf } from "./steps.js";
import { notInDatabase, sqlWrites } from "./tables.js";
import { databaseText, follow, followText, procsNamed, readDatabase, unsaid } from "./procs.js";
import { today } from "./today.js";
import { parity, parityText } from "./parity.js";
import { changedSince, commitsSince, drift, driftText, noHistory } from "./drift.js";
import { initRepo, initText } from "./init.js";
const HELP = `orbit: a knowledge map for software teams, kept as YAML in git.
Connects what the business needs to the code and infrastructure that deliver it.

Usage: orbit <command> [knowledge-dir] [options]   (knowledge-dir defaults to .)

  init [dir] [--name <name>]     Start a knowledge repo: config, folders, README. Never overwrites.
  validate                       Check every node, link, reading and question. Exits 1 on errors.
  coverage                       What has been read from the code, what people have said, and what is left to decide.
  trace <id|name> [--down]       Paths from a node up to personas and objectives (or what it is built on).
  context <id|name|path>...      Markdown for an agent: what the code does, what it should do and why, what nobody has
                                 decided, and what is known false.
  affected <file>... [--from-git <base> --code-dir <dir>] [--repo <name>] [--markdown]
                                 What a code change touches. --markdown writes a pull request comment.
  diff --base <ref> [--actor <user>] [--approved-by <user,user>]
                                 Review rules across a change to the knowledge repo. Exits 1 on violations.
                                 --approved-by: who approved the pull request; named reviewers must be among them.
  survey --code-dir <dir> [--repo <name>] [--under <folder>] [--schema <database>=<file>]... [--strict]
                                 A code repo held up against the map: what to look for in it, what hasn't been read,
                                 what the map gets wrong about it, and the code the map does not know.
                                 --schema: what a database is made of, as a file or a folder: the SQL that makes its
                                 tables and procedures, or a list like table,column. Shows code that writes to a column
                                 that is gone, procedures no step lists, and what triggers do that a step leaves out.
                                 --strict exits 1 when a code node's paths match no file, or (with --repo) the map names a
                                 file, symbol or table the code doesn't have.
  parity --from <repo> --to <repo>
                                 For a rewrite: the use cases and rules one system covers that another does not yet.
  drift --code-dir <dir> [--repo <name>]
                                 What to read again: code changed since it was read, or read from another copy and
                                 different in this one. Reads git; writes nothing.
  similar [--base <ref>] [--limit <n>] [--markdown]
                                 Things that may be written twice, and rules on the same use case to read together.
                                 --base: only pairs that include something this change added or edited.
                                 --markdown writes a pull request comment (empty when there is nothing to ask).
  calls [--limit <n>]            Requests code makes (\`calls\`) matched to routes other code serves (\`endpoints\`), across
                                 repos: possible connections to ask a person about, and calls nothing on the map serves.
                                 Read-only. --json gives the \`depends_on\` link to write when a person says yes.
  merge <old-id> <kept-id> [--by <user>]
                                 After a person says two nodes are the same: keep one, move links and questions to it,
                                 and record what it replaces. Confirms nothing.
  distinct <id> <id> --reason "<how they differ>" [--by <user>]
                                 After a person says two similar nodes are different: record it on both, so
                                 \`similar\` stops asking.
  answer <question> --by <person> (--option <n> | --yes | --says "<words>") [--why "<reason>"]
  answer --from <file>           Write down what somebody answered: the side they picked, a yes to the guess at why, or
                                 their own words. A pick that changes a rule changes the rule. --from takes a block of
                                 answers copied from the page (- reads it from the terminal). Records what a person
                                 said, never what an agent thinks.
  confirm <id> --by <user> [--link <type>><to>]
                                 A person checked someone else's claim and it is right. --link: one of its links.
  override <id> --by <user> --reason "<why my word is enough>" [--set <field>=<text>]...
                                 A person says it is wrong and gives the right version, or vouches for it on their
                                 own word. Single source, stamped with their name and the day.
  reject <id> --by <user> --reason "<why it is wrong>" [--link <type>><to>]
                                 A person says it is wrong and nothing replaces it. Known false, stamped. With --link,
                                 a link that isn't there yet is added known false (a call match someone said no to).
                                 These three write the node's file and print the commit message. They run for a
                                 person's own action, never on an agent's judgment.
  search <words>                 Find nodes. What has every word comes first, then the closest, each with the words it
                                 doesn't mention.
  agenda [topic|id] [--for <person>] [--category business|technical] [--limit <n>]
                                 For an interview: everything worth asking, what holds up work first.
  gaps [--for <person>] [--category business|technical] [--limit <n>]
                                 What somebody is waiting on: what to decide, the guesses at why, and what the code
                                 doesn't say. Sorted by who can answer: business (how people work) or technical (how
                                 it is built and where it runs). --for: theirs, and the ones nobody is named for.
  servers                        Every server and the apps and code that run on it.
  databases                      Every database and the apps and code that use it.
  data [concept]                 Which code reads and writes each kind of business data, by database: what apps share
                                 through data rather than calls, and what is written in more than one place.
  shared                         Code built into more than one app, what it builds in, and the order to port it in.
  includes --code-dir <folder> [--repo <name>] [--map <address prefix>=<folder>]...
                                 Read what builds what in from the code's own lines, with no knowledge repo and no
                                 model: classic ASP includes, .vbproj/.csproj references, CreateObject. Prints only
                                 the lines and names, never other file content. --map says which folder an address in
                                 a virtual include points to (/includes=../Includes); without one it's a question.
  procs --schema <database>=<folder> [--from <procedure or table>]
                                 What calling a stored procedure, or saving to a table, sets off inside a SQL Server
                                 database, all the way down: the procedures and functions it runs, the triggers that
                                 fire, and every table read and changed. Read from the SQL itself, with no model.
  mcp [knowledge-dir|address]    The map as tools for a coding agent in any repo, over the Model Context Protocol. The
                                 plugins for Claude Code and Codex start it by themselves. It fetches the map from the
                                 knowledge repo and keeps it current, so nobody has to clone it.
  hook                           What the plugins run when an agent is about to change a file. It reads the coding tool's
                                 message from its input, and holds the edit once when the map has something on that file
                                 the agent hasn't looked at.
  blast <id|name>                What stops working if a server, database, third party, app or use case goes down,
                                 or shared code breaks, and what it relies on.
  viz [--out <file>] [--focus <id>] [--results <file>]...
                                 Write the map as one HTML file (default: orbit-map.html). What people pick on it is
                                 kept in their browser until they copy it out; \`answer --from\` takes the copy.
                                 --results: what automated tests last said about each use case, shown beside it and
                                 kept out of the map. One small JSON or YAML file per test run; docs/commands.md has
                                 its shape.

Options: --json for machine-readable output where it applies. --help.`;
/** --limit for the long lists: a number, 0 for no cap, the default when not given. */
const limitOf = (v) => (v === undefined ? undefined : Math.max(0, Number(v) || 0));
/** The databases --schema names, read from files or folders of scripts and lists. Never from a database. */
function readSchemas(given) {
    const databases = new Map();
    for (const x of given) {
        const [, db, path] = x.match(/^(?:database:)?([^=]+)=(.+)$/) ?? [];
        if (!db)
            return { databases, error: `--schema takes <database>=<file or folder>, like trade-desk-db=../databases/TradeDesk; got "${x}".` };
        if (!existsSync(path))
            return { databases, error: `There is no schema at ${path}.` };
        // A folder of scripts, one for each table and procedure, is as good as one file.
        const files = statSync(path).isDirectory() ? readdirSync(path, { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => /\.(sql|csv|tsv|txt)$/i.test(f)).sort() : [""];
        if (!files.length)
            return { databases, error: `Nothing in ${path} is a schema: give it .sql, .csv, .tsv or .txt files.` };
        const text = (file) => {
            const raw = readFileSync(file);
            // SQL Server's own tools save scripts as UTF-16.
            return raw[0] === 0xff && raw[1] === 0xfe ? raw.toString("utf16le") : raw.toString("utf8");
        };
        databases.set(`database:${db}`, readDatabase(files.map((f) => ({ path: f || path.split(/[\\/]/).pop(), text: text(f ? join(path, f) : path) }))));
    }
    return { databases };
}
function procsCommand(given, from, asJson) {
    const { databases, error } = readSchemas(given);
    const [first] = databases;
    if (error || !first || databases.size > 1) {
        console.error(error ?? "procs needs one --schema <database>=<folder>: the SQL of its procedures and triggers, like trade-desk-db=../databases/TradeDesk.");
        return 2;
    }
    const [id, db] = first;
    if (!from) {
        console.log(asJson ? JSON.stringify(db.code, null, 2) : databaseText(db));
        return 0;
    }
    const f = follow(db, from);
    if (!f) {
        console.error(`No procedure, trigger or table called ${from} is in there.`);
        return 1;
    }
    console.log(asJson ? JSON.stringify({ ...f, code: f.code.map((c) => ({ name: c.name, kind: c.kind, file: c.file })) }, null, 2) : followText(from, f, id.replace(/^database:/, "")));
    return 0;
}
/**
 * The shell around the include reader: list and read the code folder and every folder an address points to, hand
 * the text to the pure reader. Addresses come from the knowledge repo's `web_addresses` (address → repo name, the
 * repo found as a folder next to the code) and from --map (address → folder), which wins. Only files the reader scans
 * are read, and none of their text is printed.
 */
function runReader(codeDir, repoName, known, maps) {
    const name = (d) => resolve(d).split(/[\\/]/).filter(Boolean).pop() ?? d;
    const repo = repoName ?? name(codeDir);
    const notes = [];
    const folders = new Map([[repo, codeDir]]);
    const virtual = [];
    const add = (prefix, r, dir) => {
        if (r !== repo)
            folders.set(r, dir);
        const i = virtual.findIndex((v) => v.prefix.toLowerCase() === prefix.toLowerCase());
        if (i >= 0)
            virtual[i] = { prefix, repo: r };
        else
            virtual.push({ prefix, repo: r });
    };
    for (const [prefix, r] of Object.entries(known)) {
        const dir = r === repo ? codeDir : join(dirname(resolve(codeDir)), r);
        if (r === repo || (existsSync(dir) && statSync(dir).isDirectory()))
            add(prefix, r, dir);
        else
            notes.push(`${prefix} is ${r} (orbit.config.yaml), but there's no ${r} folder next to ${codeDir}. Copy it there, or rerun with --map ${prefix}=<folder>.`);
    }
    for (const m of maps) {
        const i = m.indexOf("=");
        if (i < 1)
            return { notes, error: `--map takes <address>=<folder>, like /includes=../Includes; got "${m}".` };
        const dir = m.slice(i + 1);
        add("/" + m.slice(0, i).replace(/^\/+|\/+$/g, ""), resolve(dir) === resolve(codeDir) ? repo : name(dir), dir);
    }
    const files = [];
    for (const [r, d] of folders) {
        if (!existsSync(d) || !statSync(d).isDirectory())
            return { notes, error: `${d} is not a folder.` };
        for (const path of listCodeFiles(d))
            if (readable(path))
                files.push({ repo: r, path, text: readFileSync(join(d, path), "latin1") });
    }
    return { report: readIncludes(repo, files, virtual), notes };
}
function includesCommand(codeDir, repoName, known, maps, asJson) {
    if (!codeDir) {
        console.error("includes needs --code-dir <folder>: the code to read. Add --map /includes=<folder> for each address a virtual include uses.");
        return 2;
    }
    const r = runReader(codeDir, repoName, known, maps);
    if (r.error) {
        console.error(r.error);
        return 2;
    }
    console.log(asJson ? JSON.stringify({ ...r.report, notes: r.notes }, null, 2) : [includesText(r.report), ...r.notes].join("\n"));
    return 0;
}
function main(argv) {
    const { values, positionals } = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            json: { type: "boolean" },
            help: { type: "boolean", short: "h" },
            down: { type: "boolean" },
            markdown: { type: "boolean" },
            out: { type: "string", short: "o" },
            focus: { type: "string" },
            results: { type: "string", multiple: true },
            base: { type: "string" },
            actor: { type: "string" },
            "approved-by": { type: "string" },
            to: { type: "string" },
            from: { type: "string" },
            strict: { type: "boolean" },
            for: { type: "string" },
            category: { type: "string" },
            name: { type: "string" },
            repo: { type: "string" },
            "from-git": { type: "string" },
            "code-dir": { type: "string" },
            limit: { type: "string" },
            under: { type: "string" },
            by: { type: "string" },
            reason: { type: "string" },
            set: { type: "string", multiple: true },
            link: { type: "string" },
            option: { type: "string" },
            yes: { type: "boolean" },
            says: { type: "string" },
            why: { type: "string" },
            on: { type: "string" },
            schema: { type: "string", multiple: true },
            /** From when the page had a mode to try its buttons in. They always work now. */
            "demo-calls": { type: "boolean" },
            dir: { type: "string", short: "C" },
            map: { type: "string", multiple: true },
            version: { type: "boolean", short: "v" },
        },
    });
    if (values.version) {
        const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
        console.log(pkg.version);
        return 0;
    }
    const [cmd, ...rest] = positionals;
    if (!cmd || values.help) {
        console.log(HELP);
        return cmd ? 0 : 1;
    }
    // The knowledge dir is the first positional when it is a folder holding nodes/ or orbit.config.yaml (or set with -C).
    const isKnowledgeDir = (p) => existsSync(join(p, "nodes")) || existsSync(join(p, "orbit.config.yaml")) || existsSync(join(p, "orbit.config.yml"));
    // The include reader reads code, not a map, so it needs no knowledge repo.
    if (cmd === "includes") {
        // A knowledge repo is optional: with -C, its web_addresses resolve virtual includes too.
        const known = values.dir && existsSync(values.dir) ? load(values.dir).config.web_addresses : {};
        return includesCommand(values["code-dir"] ?? rest[0], values.repo, known, values.map ?? [], !!values.json);
    }
    // So does the reader of a database's own code.
    if (cmd === "procs")
        return procsCommand(values.schema ?? [], values.from ?? rest[0], !!values.json);
    if (cmd === "init") {
        console.log(initText(initRepo(values.dir ?? rest[0] ?? ".", values.name)));
        return 0;
    }
    let dir = values.dir ?? ".";
    let args = rest;
    if (!values.dir && rest.length && isKnowledgeDir(rest[0])) {
        dir = rest[0];
        args = rest.slice(1);
    }
    if (!isKnowledgeDir(dir)) {
        // Name the folder the person most likely meant: the one they passed, or the current one.
        const meant = values.dir ?? (rest.length && existsSync(rest[0]) && statSync(rest[0]).isDirectory() ? rest[0] : dir);
        const initCmd = meant === "." ? "orbit init" : `orbit init ${meant}`;
        console.error(`${resolve(meant)} is not an Orbit knowledge repo: it has no orbit.config.yaml or nodes/ folder.\nRun \`${initCmd}\` to start one there, or pass the folder that holds your knowledge.`);
        return 2;
    }
    const repo = load(dir);
    const g = new Graph(repo);
    const print = (s) => console.log(s);
    const json = (o) => console.log(JSON.stringify(o, null, 2));
    const category = CATEGORIES.find((c) => c.id === values.category)?.id;
    const known = !values.category || !!category;
    const badCategory = `--category is business or technical; got "${values.category}".`;
    // A command about one node takes its id, its title or any other name it goes by.
    const about = (text, show) => {
        const found = named(g, text);
        if (found.length > 1) {
            console.error(`"${text}" could be ${found.map((n) => `${n.title} (${n.id})`).join(" or ")}. Give the id.`);
            return 1;
        }
        show(found[0]?.id ?? text);
        return found.length ? 0 : 1;
    };
    switch (cmd) {
        case "validate": {
            const ps = validate(repo);
            if (values.json)
                json(ps);
            else {
                const errors = ps.filter((p) => p.level === "error"), warnings = ps.filter((p) => p.level === "warning");
                for (const p of [...errors, ...warnings])
                    print(`${p.level === "error" ? "error  " : "warning"} ${p.file ?? ""}${p.id ? ` (${p.id})` : ""}: ${p.message}`);
                print(`${repo.nodes.length} nodes, ${g.edges.length} links: ${errors.length} error(s), ${warnings.length} warning(s).`);
            }
            return hasErrors(ps) ? 1 : 0;
        }
        case "coverage":
            values.json ? json(coverage(g)) : print(coverageText(g));
            return 0;
        case "trace":
            if (!args[0])
                return usage("trace needs a node id or name.");
            return about(args.join(" "), (id) => print(traceText(g, id, values.down)));
        case "context": {
            if (!args.length)
                return usage("context needs node ids or file paths.");
            const ids = lookUp(g, args, { repo: values.repo });
            print(contextMarkdown(g, ids.length ? ids : args));
            return ids.length ? 0 : 1;
        }
        case "affected": {
            let files = args;
            if (values["from-git"])
                files = changedFiles(values["code-dir"] ?? ".", values["from-git"]);
            const a = affected(g, files, values.repo);
            if (values.json)
                json({ ...a, code: a.code.map((c) => ({ id: c.node.id, files: c.files })), delivered: a.delivered.map((n) => n.id), later: a.later.map((h) => ({ id: h.node.id, after: h.beside.id })), dependents: a.dependents.map((d) => ({ id: d.node.id, on: d.on.id, calls: d.calls })), toDecide: a.toDecide.map((d) => d.gap.id), wrong: a.wrong.map((w) => ({ code: w.code.id, ref: w.ref, rule: w.rule?.id, does: w.does, should: w.should })), reached: a.reached.map((n) => n.id), personas: a.personas.map((n) => n.id), objectives: a.objectives.map((n) => n.id), governedBy: a.governedBy.map((n) => n.id) });
            else if (values.markdown) {
                const md = affectedMarkdown(g, a);
                if (values.out)
                    write(values.out, md);
                else
                    print(md);
            }
            else
                print(affectedText(g, a));
            return 0;
        }
        case "diff": {
            if (!values.base)
                return usage("diff needs --base <ref>.");
            const approved = values["approved-by"];
            const r = diffAgainst(dir, values.base, values.actor, approved === undefined ? undefined : approved.split(",").map((x) => x.trim()).filter(Boolean));
            values.json ? json(r) : print(diffText(r));
            return hasErrors(r.problems) ? 1 : 0;
        }
        case "survey": {
            if (!values["code-dir"])
                return usage("survey needs --code-dir <dir>: the code repo to hold up against the map.");
            const files = listCodeFiles(values["code-dir"]);
            const s = survey(g, files, values.repo, values.under);
            s.copy = copyOf(values["code-dir"], today());
            const { databases, error } = readSchemas(values.schema ?? []);
            if (error)
                return usage(error);
            for (const id of databases.keys())
                if (!g.byId.has(id))
                    return usage(`--schema names ${id.slice("database:".length)}, and there is no ${id} on the map.`);
            const schemas = new Map([...databases].map(([id, d]) => [id, d.schema]));
            // What the map says is checked against the code: read only the files it names, unless there is a schema to hold them all to.
            if (values.repo) {
                const texts = new Map(sourceFiles(g, values.repo, files).map((f) => [f, readFileSync(join(values["code-dir"], f), "utf8")]));
                s.broken = [...brokenSources(g, values.repo, files, (f) => texts.get(f)), ...brokenTables(g, values.repo, (f) => texts.get(f), schemas)];
            }
            if (schemas.size) {
                const code = files.filter((f) => /\.(asp|aspx|ascx|inc|vb|vbs|cs|cls|bas|frm|js|ts|sql|php|java|py)$/i.test(f) && (!s.under || f.startsWith(s.under)));
                const texts = code.map((path) => ({ path, text: readFileSync(join(values["code-dir"], path), "latin1") }));
                s.notThere = notInDatabase([...schemas.values()], texts.map(({ path, text }) => ({ path, uses: sqlWrites(text) })));
                const steps = g.ofType("use_case").map((u) => ({ id: u.id, steps: stepsOf(u).filter((x) => x.read) }));
                s.unsaid = unsaid(databases, steps);
                const listed = steps.flatMap((u) => u.steps.flatMap((x) => x.code.map((c) => c.toLowerCase())));
                s.procs = [...databases.values()].flatMap((d) => [...procsNamed(d, texts)].map(([c, at]) => ({ name: c.name, at })))
                    .filter((p) => !listed.some((c) => c.split(/[/#]/).pop().replace(/\.sql$/, "").split(".").pop() === p.name.toLowerCase().split(".").pop()));
            }
            // What builds what in, read from the code's own lines, so a survey never needs a separate step for it.
            const reader = runReader(values["code-dir"], values.repo, repo.config.web_addresses, values.map ?? []);
            if (values.json) {
                const ids = (ns) => ns.map((n) => n.id);
                json({ ...s, wanting: { useCases: ids(s.wanting.useCases), rules: ids(s.wanting.rules) }, unread: ids(s.unread), gone: s.gone.map((x) => ({ id: x.node.id, paths: x.paths })), broken: (s.broken ?? []).map((b) => ({ id: b.node.id, source: b.source, problem: b.problem })), mapped: s.mapped.map((x) => ({ id: x.node.id, files: x.files, traces: x.traces })), noPaths: ids(s.noPaths), includes: reader.report ?? null, includeNotes: reader.error ? [reader.error, ...reader.notes] : reader.notes });
            }
            else {
                print(surveyText(g, s));
                print(["", "What builds what in, read from the code's own lines:", "", reader.report ? includesText(reader.report) : "", ...(reader.error ? [reader.error] : []), ...reader.notes].join("\n"));
            }
            return values.strict && (s.gone.length || s.broken?.length) ? 1 : 0;
        }
        case "parity": {
            if (!values.from || !values.to)
                return usage("parity needs --from <repo> and --to <repo>, as named in the `repo` field of code nodes.");
            const p = parity(g, values.from, values.to);
            if (values.json) {
                const rows = (rs) => rs.map((r) => ({ id: r.node.id, from: r.from.map((n) => n.id), to: r.to.map((n) => n.id) }));
                json({ from: p.from, to: p.to, carried: rows(p.carried), missing: rows(p.missing), added: rows(p.added), toDecide: p.toDecide.map((d) => d.gap.id), wrong: p.wrong.map((w) => ({ code: w.code.id, ref: w.ref, does: w.does, should: w.should })), knownFalse: p.knownFalse.map((k) => ({ from: k.code.id, to: k.node.id, type: k.edge.type, note: k.edge.note })), thirdParties: p.thirdParties.map((n) => n.id) });
            }
            else
                print(parityText(g, p));
            return p.repos.includes(p.from) ? 0 : 1;
        }
        case "drift": {
            if (!values["code-dir"])
                return usage("drift needs --code-dir <dir>: the code repo whose history to read.");
            const codeDir = values["code-dir"];
            const none = noHistory(codeDir);
            if (none) {
                console.error(none);
                return 2;
            }
            const d = drift(g, (since) => commitsSince(codeDir, since), values.repo, (commit) => changedSince(codeDir, commit));
            if (values.json)
                json({ again: d.again.map((r) => ({ useCase: r.useCase.id, on: r.on, at: r.at, files: r.files, steps: r.steps.map((s) => s.step.id) })), checked: d.checked, changed: d.changed.map((r) => ({ id: r.node.id, since: r.since, at: r.at, elsewhere: r.elsewhere, commits: r.commits, last: r.last, files: r.files, rests: r.rests.map((n) => n.id), steps: r.steps.map((s) => ({ useCase: s.useCase.id, step: s.step.id })) })), undated: d.undated.map((n) => n.id), unknown: d.unknown.map((u) => ({ id: u.node.id, at: u.at })) });
            else
                print(driftText(g, d));
            return 0;
        }
        case "similar": {
            const touched = values.base ? touchedBetween(loadFrom(gitSource(dir, values.base), dir), repo) : undefined;
            const s = similar(g, touched, limitOf(values.limit) ?? 10);
            if (values.json)
                json(s);
            else if (values.markdown) {
                const md = similarMarkdown(g, s);
                if (values.out)
                    write(values.out, md);
                else if (md)
                    print(md);
            }
            else
                print(similarText(g, s));
            return 0;
        }
        case "calls": {
            const r = matchCalls(g, limitOf(values.limit) ?? 20);
            if (values.json) {
                const call = (c) => ({ call: c.route.text, at: c.at, host: c.host });
                json({
                    candidates: r.candidates.map((c) => ({ from: c.from, to: c.to, ...call(c.call), endpoint: c.endpoint.text, reasons: c.reasons, link: proposedLink(g, c) })),
                    unknown: r.unknown.map((u) => ({ from: u.from, ...call(u.call) })),
                    tooCommon: r.tooCommon.map((x) => ({ from: x.from, ...call(x.call), matches: x.matches })),
                    linked: r.linked.map((l) => ({ from: l.from, to: l.to, ...call(l.call), endpoint: l.endpoint.text, status: l.status })),
                    rejected: r.rejected,
                });
            }
            else
                print(callsText(g, r));
            return 0;
        }
        case "merge":
        case "distinct": {
            if (args.length !== 2)
                return usage(`${cmd} needs two node ids.`);
            try {
                const r = cmd === "merge" ? merge(dir, args[0], args[1], { by: values.by }) : distinct(dir, args[0], args[1], values.reason ?? "", values.by);
                print(writeText(r));
                return 0;
            }
            catch (e) {
                if (e instanceof MergeError) {
                    console.error(e.message);
                    return 1;
                }
                throw e;
            }
        }
        case "answer": {
            try {
                let w;
                if (values.from) {
                    if (values.from !== "-" && !existsSync(values.from))
                        return usage(`There is no file at ${values.from}.`);
                    w = answerFiles(dir, { block: readFileSync(values.from === "-" ? 0 : values.from, "utf8") });
                }
                else {
                    if (args.length !== 1)
                        return usage("answer needs one question's id. `orbit gaps` lists them.");
                    if (!values.by)
                        return usage("answer needs --by <person>: who answered.");
                    const option = values.option === undefined ? undefined : Number(values.option);
                    if (option !== undefined && !Number.isInteger(option))
                        return usage(`--option is a number, counting from 1; got "${values.option}".`);
                    w = answerFiles(dir, { id: args[0], given: { by: values.by, option, yes: values.yes, says: values.says, why: values.why, on: values.on } });
                }
                values.json ? json({ files: [...w.files.keys()], lines: w.lines, message: w.message, notify: w.notify }) : print(answerText(w));
                return 0;
            }
            catch (e) {
                if (e instanceof AnswerError) {
                    console.error(e.message);
                    return 1;
                }
                throw e;
            }
        }
        case "confirm":
        case "override":
        case "reject": {
            if (args.length !== 1)
                return usage(`${cmd} needs one node id.`);
            if (!values.by)
                return usage(`${cmd} needs --by <user>: the person making the call.`);
            try {
                const set = {};
                for (const kv of values.set ?? []) {
                    const eq = kv.indexOf("=");
                    if (eq <= 0)
                        return usage(`--set takes <field>=<text>; got "${kv}".`);
                    set[kv.slice(0, eq)] = kv.slice(eq + 1);
                }
                const call = cmd === "confirm" ? { kind: "confirm", by: values.by } : cmd === "override" ? { kind: "override", by: values.by, reason: values.reason ?? "", set } : { kind: "reject", by: values.by, reason: values.reason ?? "" };
                const r = stampFile(dir, args[0], call, { link: values.link ? parseLinkRef(values.link) : undefined });
                values.json ? json({ file: r.file, message: r.message, notify: r.notify }) : print(stampText(r));
                return 0;
            }
            catch (e) {
                if (e instanceof StampError) {
                    console.error(e.message);
                    return 1;
                }
                throw e;
            }
        }
        case "search":
            if (!args.length)
                return usage("search needs words.");
            values.json ? json(search(g, args.join(" ")).map((h) => ({ id: h.node.id, title: h.node.title, score: h.score, missing: h.missing }))) : print(searchText(g, args.join(" ")));
            return 0;
        case "agenda":
            if (!known)
                return usage(badCategory);
            print(agendaMarkdown(g, args.join(" ") || undefined, values.for, limitOf(values.limit), category));
            return 0;
        case "databases":
            print(databasesText(g));
            return 0;
        case "data": {
            const show = (id) => {
                if (!values.json)
                    return print(dataText(g, id));
                const touch = (t) => ({ id: t.node.id, apps: t.apps.map((a) => a.id), status: t.link.status, evidence: t.link.evidence, note: t.link.note });
                json(sharedData(g).filter((d) => !id || d.concept.id === id).map((d) => ({ id: d.concept.id, title: d.concept.title, apps: d.apps.map((a) => a.id), stores: d.stores.map((s) => ({ database: s.database?.id ?? null, writers: s.writers.map(touch), readers: s.readers.map(touch) })) })));
            };
            if (args.length)
                return about(args.join(" "), show);
            show();
            return 0;
        }
        case "servers":
            print(serversText(g));
            return 0;
        case "shared":
            values.json ? json(sharedCode(g).map((s) => ({ id: s.node.id, title: s.node.title, apps: s.apps.map((a) => ({ id: a.app.id, direct: a.direct })), belongsTo: s.belongsTo.map((n) => n.id), builds: s.builds.map((n) => n.id), calls: s.calls.map((n) => n.id), databases: s.databases.map((n) => n.id), knownFalse: s.knownFalse.map((e) => ({ type: e.type, to: e.to, note: e.note })), wrong: s.wrong.map((w) => ({ ref: w.ref, does: w.does, should: w.should })), order: s.order, cycle: s.cycle }))) : print(sharedText(g));
            return 0;
        case "blast":
            if (!args[0])
                return usage("blast needs a node id or name.");
            return about(args.join(" "), (id) => (values.json ? json(blast(g, id)) : print(blastText(g, id))));
        case "gaps":
            if (!known)
                return usage(badCategory);
            values.json ? json(askedOf(waiting(g), { forPerson: values.for, category })) : print(gapsText(g, limitOf(values.limit), { forPerson: values.for, category }));
            return 0;
        case "viz": {
            const out = values.out ?? "orbit-map.html";
            if (values.focus && !g.byId.has(values.focus))
                return usage(`--focus names ${values.focus}, which isn't on the map.`);
            for (const f of values.results ?? [])
                if (!existsSync(f))
                    return usage(`There is no results file at ${f}. Run the tests first, or leave --results out.`);
            const read = (values.results ?? []).map((f) => readResults(g, readFileSync(f, "utf8"), f));
            for (const n of read.flatMap((r) => r.notes))
                console.error(n);
            const results = latest(read.flatMap((r) => r.results));
            write(out, renderMap(g, { focus: values.focus, ...(read.length ? { results } : {}) }));
            print(`Wrote ${out} (${repo.nodes.length} nodes${read.length ? `, ${results.length} test result${results.length === 1 ? "" : "s"}` : ""}).`);
            return 0;
        }
        default:
            return usage(`Unknown command "${cmd}".`);
    }
}
function write(path, text) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
}
function usage(msg) {
    console.error(`${msg}\n\n${HELP}`);
    return 2;
}
const stop = (e) => {
    console.error(`orbit: ${e.message}`);
    process.exitCode = 2;
};
const version = () => JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version;
const [first, second] = process.argv.slice(2);
if (first === "mcp" && second !== "--help" && second !== "-h") {
    // The one command that keeps running: it ends when whatever started it goes away, even halfway through a fetch.
    serve(version(), second).then(() => process.exit(0), stop);
}
else if (first === "hook" && second === undefined) {
    // Nothing it could say about its own trouble is worth stopping an edit for, and the map's tools say it when asked.
    Promise.resolve().then(() => runHook(version())).catch(() => { });
}
else {
    try {
        process.exitCode = main(process.argv.slice(2));
    }
    catch (e) {
        stop(e);
    }
}
