import { readSchema, joinSchemas } from "./tables.js";
const LEX = /(\s+|--[^\n]*)|(\/\*)|N?'((?:[^']|'')*)'?|\[((?:[^\]]|\]\])*)\]|"((?:[^"]|"")*)"|([@#\p{L}_$][\w@#$\p{L}]*)|(\d[\w.]*|\S)/uy;
function tokens(text) {
    const out = [];
    let line = 1, at = 0;
    const lines = (from, to) => { for (let i = from; i < to; i++)
        if (text.charCodeAt(i) === 10)
            line++; };
    while (at < text.length) {
        LEX.lastIndex = at;
        const m = LEX.exec(text);
        if (!m)
            break;
        let to = LEX.lastIndex;
        if (m[2]) {
            // T-SQL comments nest: the first */ doesn't always end one.
            for (let depth = 1; depth && to < text.length;) {
                if (text.startsWith("*/", to)) {
                    depth--;
                    to += 2;
                }
                else if (text.startsWith("/*", to)) {
                    depth++;
                    to += 2;
                }
                else
                    to++;
            }
        }
        else if (m[1] === undefined) {
            const add = (kind, t) => out.push({ kind, text: t, up: kind === "word" ? t.toUpperCase() : "", line, from: at, to });
            if (m[3] !== undefined)
                add("text", m[3]);
            else if (m[4] !== undefined)
                add("name", m[4].replace(/\]\]/g, "]"));
            // A name, or in an old procedure text. Names are only looked for where one belongs, so text does no harm.
            else if (m[5] !== undefined)
                add("name", m[5].replace(/""/g, '"'));
            else if (m[6] !== undefined)
                add("word", m[6]);
            else
                add("mark", m[7]);
        }
        lines(at, to);
        at = to;
    }
    return out;
}
const KEYWORDS = new Set(("ADD ALL ALTER AND ANY AS ASC BEGIN BETWEEN BREAK BY CASE CATCH CLOSE COMMIT CONTINUE CREATE CROSS CURSOR DEALLOCATE DECLARE DEFAULT DELETE DESC " +
    "DISTINCT DROP ELSE END EXCEPT EXEC EXECUTE EXISTS FETCH FOR FROM FULL GO GOTO GROUP HAVING IF IN INNER INSERT INTERSECT INTO IS JOIN LEFT LIKE MERGE NOT NULL OF " +
    "ON OPEN OPTION OR ORDER OUTER OUTPUT PERCENT PIVOT PRINT RAISERROR RETURN RETURNS RIGHT ROLLBACK SELECT SET STATISTICS TABLE TABLESAMPLE THEN THROW TOP " +
    "TRAN TRANSACTION TRUNCATE TRY UNION UNPIVOT UPDATE USING VALUES VIEW WAITFOR WHEN WHERE WHILE WITH").split(" "));
const isName = (t) => !!t && (t.kind === "name" || (t.kind === "word" && !KEYWORDS.has(t.up)));
/** A name with dots in it, starting at `i`: its parts, and where it ends. `other..tblX` has an empty part. */
function nameAt(ts, i) {
    if (!isName(ts[i]))
        return null;
    const parts = [ts[i].text];
    for (i++; ts[i]?.text === "." && ts[i].kind === "mark";) {
        const t = ts[i + 1];
        if (t && (t.kind === "name" || t.kind === "word")) {
            parts.push(t.text);
            i += 2;
        }
        else if (t?.kind === "mark" && t.text === ".") {
            parts.push("");
            i++;
        }
        else
            break;
    }
    return { parts, next: i };
}
/** Where the bracket opened at `i` closes. */
function closes(ts, i) {
    let depth = 0;
    for (let j = i; j < ts.length; j++) {
        if (ts[j].kind !== "mark")
            continue;
        if (ts[j].text === "(")
            depth++;
        else if (ts[j].text === ")" && !--depth)
            return j;
    }
    return ts.length - 1;
}
const opens = (t) => t?.kind === "mark" && t.text === "(";
const HINTS = new Set("NOLOCK READUNCOMMITTED READCOMMITTED READPAST HOLDLOCK SERIALIZABLE ROWLOCK PAGLOCK TABLOCK TABLOCKX UPDLOCK XLOCK INDEX NOWAIT NOEXPAND".split(" "));
const ELSEWHERE = new Set(["OPENQUERY", "OPENROWSET", "OPENDATASOURCE"]);
/** Not a variable, a temporary table, a trigger's own rows or the server's lists about itself. */
const kept = (table) => !/^[@#]/.test(table) && !/^(inserted|deleted)$/i.test(table) && !/(^|\.)(sys|information_schema)\./i.test(table);
/** What the statements between two tokens run, read and save to. */
function uses(ts) {
    const runs = [], open = [];
    const reads = [], writes = [];
    // `UPDATE o SET … FROM tblOrders o`: o is tblOrders. `WITH d AS (SELECT … FROM tblOrders) DELETE FROM d` deletes from tblOrders.
    const aliases = [], withs = [];
    const up = (i) => ts[i]?.up ?? "";
    const top = (i) => (up(i) !== "TOP" ? i : (i = opens(ts[i + 1]) ? closes(ts, i + 1) + 1 : i + 2, up(i) === "PERCENT" ? i + 1 : i));
    let done = -1;
    /** One table in a FROM, a JOIN or a USING, its hints and its other name. Gives back where it ends. */
    const tableAt = (i) => {
        let from;
        if (opens(ts[i]))
            i = closes(ts, i) + 1;
        else {
            const n = nameAt(ts, i);
            if (!n)
                return i;
            i = n.next;
            const last = n.parts[n.parts.length - 1];
            if (opens(ts[i]) && !HINTS.has(up(i + 1))) {
                if (ELSEWHERE.has(last.toUpperCase()))
                    open.push({ line: ts[i].line, why: "asks another server" });
                else
                    runs.push({ name: n.parts.join("."), line: ts[i].line, maybe: true });
                i = closes(ts, i) + 1;
            }
            else {
                from = n.parts;
                reads.push({ parts: n.parts, at: i });
                if (opens(ts[i]))
                    i = closes(ts, i) + 1;
            }
        }
        if (up(i) === "AS")
            i++;
        if (isName(ts[i])) {
            if (from)
                aliases.push({ name: ts[i].text.toLowerCase(), parts: from, at: i });
            i++;
        }
        if (up(i) === "WITH" && opens(ts[i + 1]))
            i = closes(ts, i + 1) + 1;
        else if (opens(ts[i]) && HINTS.has(up(i + 1)))
            i = closes(ts, i) + 1;
        return i;
    };
    const save = (i, how) => {
        const n = nameAt(ts, i);
        if (n)
            writes.push({ parts: n.parts, how, at: i });
        return n;
    };
    for (let i = 0; i < ts.length; i++) {
        const before = up(i - 1);
        switch (up(i)) {
            case "EXEC":
            case "EXECUTE": {
                if (up(i + 1) === "AS" || before === "WITH" || before === ",")
                    break;
                const j = /^@/.test(ts[i + 1]?.text ?? "") && ts[i + 2]?.text === "=" ? i + 3 : i + 1;
                const n = nameAt(ts, j);
                if (opens(ts[j]) || /^@/.test(ts[j]?.text ?? "") || /^sp_executesql$/i.test(n?.parts.at(-1) ?? ""))
                    open.push({ line: ts[i].line, why: "puts its SQL together while it runs" });
                else if (n)
                    runs.push({ name: n.parts.filter(Boolean).join("."), line: ts[i].line });
                break;
            }
            case "INSERT": {
                let j = top(i + 1);
                if (up(j) === "INTO")
                    done = j++;
                save(j, "insert");
                break;
            }
            case "UPDATE":
                if (before !== "FOR" && before !== "ON")
                    save(top(i + 1), "update");
                break;
            case "DELETE": {
                if (before === "ON")
                    break;
                let j = top(i + 1);
                if (up(j) === "FROM")
                    done = j++;
                save(j, "delete");
                break;
            }
            case "DISABLE":
                if (up(i + 1) === "TRIGGER")
                    open.push({ line: ts[i].line, why: "switches a trigger off while it runs" });
                break;
            case "TRUNCATE":
                if (up(i + 1) === "TABLE")
                    save(i + 2, "empty");
                break;
            case "MERGE": {
                let j = top(i + 1);
                if (up(j) === "INTO")
                    done = j++;
                const n = nameAt(ts, j);
                if (!n)
                    break;
                const how = new Set();
                for (let k = n.next, depth = 0; k < ts.length && !(ts[k].text === ";" && !depth); k++) {
                    if (up(k) === "THEN" && /^(INSERT|UPDATE|DELETE)$/.test(up(k + 1)))
                        how.add(up(k + 1).toLowerCase());
                }
                for (const h of how)
                    save(j, h);
                break;
            }
            case "INTO":
                // SELECT … INTO tblCopy, OUTPUT … INTO tblLog
                if (done !== i)
                    save(i + 1, "insert");
                break;
            case "FROM":
                if (done === i || /^(NEXT|PRIOR|FIRST|LAST|FETCH|DISTINCT)$/.test(before) || /^(ABSOLUTE|RELATIVE)$/.test(up(i - 2)))
                    break;
                for (let j = tableAt(i + 1); ts[j]?.kind === "mark" && ts[j].text === ",";)
                    j = tableAt(j + 1);
                break;
            case "JOIN":
            case "APPLY":
            case "USING":
                tableAt(i + 1);
                break;
            case "WITH":
                for (let j = i + 1;;) {
                    if (!isName(ts[j]))
                        break;
                    const name = ts[j].text.toLowerCase();
                    j = opens(ts[j + 1]) ? closes(ts, j + 1) + 1 : j + 1;
                    if (up(j) !== "AS" || !opens(ts[j + 1]))
                        break;
                    const to = closes(ts, j + 1);
                    withs.push({ name, from: j + 1, to });
                    if (ts[to + 1]?.text !== ",")
                        break;
                    j = to + 2;
                }
                break;
            default:
                // dbo.fnPriceFor(…): one of the database's own functions always has its schema in front.
                if (isName(ts[i]) && ts[i - 1]?.text !== ".") {
                    const n = nameAt(ts, i);
                    if (n.parts.length > 1 && opens(ts[n.next]))
                        runs.push({ name: n.parts.join("."), line: ts[i].line, maybe: true });
                }
        }
    }
    const real = (parts, at, deep = 0) => {
        if (parts.length > 1)
            return parts;
        const name = parts[0].toLowerCase();
        const same = aliases.filter((a) => a.name === name && a.parts.join(".").toLowerCase() !== name);
        const alias = same.find((a) => a.at >= at) ?? same.at(-1);
        if (alias && deep < 5)
            return real(alias.parts, alias.at, deep + 1);
        const w = withs.find((x) => x.name === name);
        if (!w)
            return parts;
        const inside = reads.find((r) => r.at > w.from && r.at <= w.to && r.parts.join(".").toLowerCase() !== name);
        return inside && deep < 5 ? real(inside.parts, inside.at, deep + 1) : null;
    };
    const named = new Set(withs.map((w) => w.name));
    const words = (parts) => parts.join(".");
    return {
        runs,
        open,
        reads: [...new Set(reads.filter((r) => !(r.parts.length === 1 && named.has(r.parts[0].toLowerCase()))).map((r) => words(r.parts)))].filter(kept),
        writes: writes.map((w) => ({ table: words(real(w.parts, w.at) ?? ["#"]), how: w.how, line: ts[w.at].line })).filter((w) => kept(w.table)),
    };
}
const KIND = { PROC: "procedure", PROCEDURE: "procedure", FUNCTION: "function", VIEW: "view", TRIGGER: "trigger" };
/** The code in one file, which may hold one procedure or a whole database's, and what is left of the file around it. */
function readSql(text, file) {
    const ts = tokens(text), code = [], follows = [], off = [];
    const alone = (i) => ts[i].up === "GO" && ts[i - 1]?.line !== ts[i].line && (ts[i + 1]?.line !== ts[i].line || /^\d+$/.test(ts[i + 1].text));
    const headAt = (i) => {
        if (ts[i].up !== "CREATE" && ts[i].up !== "ALTER")
            return null;
        const j = ts[i + 1]?.up === "OR" ? i + 3 : i + 1;
        return KIND[ts[j]?.up ?? ""] ? j : null;
    };
    let rest = "", kept = 0, table = "";
    for (let i = 0; i < ts.length; i++) {
        const j = headAt(i);
        const n = j === null ? null : nameAt(ts, j + 1);
        if (j !== null && n) {
            let end = n.next;
            while (end < ts.length && !alone(end) && headAt(end) === null)
                end++;
            const c = { name: n.parts.join("."), kind: KIND[ts[j].up], file, line: ts[i].line, runs: [], reads: [], writes: [], open: [] };
            let body = n.next;
            if (c.kind === "trigger" && ts[body]?.up === "ON") {
                const t = nameAt(ts, body + 1);
                while (body < end && ts[body].up !== "AS")
                    body++;
                const head = ts.slice(t?.next ?? n.next, body).map((x) => x.up);
                // A trigger on the whole database or server watches its structure, not anybody's rows.
                if (!t || (head[0] ?? "") === "SERVER" || /^DATABASE$/i.test(t.parts[0])) {
                    rest += text.slice(kept, ts[i].from);
                    kept = ts[end - 1].to;
                    i = end - 1;
                    continue;
                }
                c.on = { table: t.parts.join("."), when: ["insert", "update", "delete"].filter((e) => head.includes(e.toUpperCase())), instead: head.includes("INSTEAD") };
            }
            // Its own number of settings and arguments come before the first statement, and none of them reads as one.
            Object.assign(c, uses(ts.slice(body, end)));
            code.push(c);
            rest += text.slice(kept, ts[i].from);
            kept = ts[end - 1].to;
            i = end - 1;
            continue;
        }
        if ((ts[i].up === "CREATE" || ts[i].up === "ALTER") && ts[i + 1]?.up === "TABLE")
            table = nameAt(ts, i + 2)?.parts.join(".") ?? "";
        // FOREIGN KEY … REFERENCES tblOrders (OrderID) ON DELETE CASCADE
        if (ts[i].up === "REFERENCES" && table) {
            const to = nameAt(ts, i + 1);
            let k = to ? (opens(ts[to.next]) ? closes(ts, to.next) + 1 : to.next) : i;
            for (; to && ts[k]?.up === "ON"; k += /^(SET|NO)$/.test(ts[k + 2]?.up ?? "") ? 4 : 3) {
                const when = ts[k + 1]?.up.toLowerCase(), act = ts[k + 2]?.up;
                if (act === "CASCADE" || act === "SET")
                    follows.push({ to: to.parts.join("."), table, when, how: act === "SET" ? "update" : when });
            }
        }
        if (ts[i].up === "DISABLE" && ts[i + 1]?.up === "TRIGGER") {
            const t = nameAt(ts, i + 2), on = t && ts[t.next]?.up === "ON" ? nameAt(ts, t.next + 1) : null;
            if (ts[i + 2]?.up === "ALL")
                off.push({ trigger: "", table: on?.parts.join(".") ?? table });
            else if (t)
                off.push({ trigger: t.parts.join("."), table: on?.parts.join(".") ?? table });
        }
    }
    return { code, rest: rest + text.slice(kept), follows, off };
}
/** Names are compared by schema and name, without regard to case; dbo when nobody says. */
const keyOf = (name) => {
    const p = name.toLowerCase().split(".");
    return `${p.length > 1 && p[p.length - 2] ? p[p.length - 2] : "dbo"}.${p[p.length - 1]}`;
};
const last = (name) => name.split(".").pop();
const short = (name) => name.replace(/^dbo\./i, "");
/** The other database, or the other server and its database, when a name says one. */
const away = (name) => name.split(".").slice(0, -2).filter(Boolean).join(".");
/** A CSV with a heading line, as rows by heading in lower case. */
function rowsOf(text) {
    const cells = (l) => (l.match(/"(?:[^"]|"")*"|[^,;\t|]+|(?<=[,;\t|])(?=[,;\t|]|$)/g) ?? []).map((c) => c.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
    const all = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()).map(cells);
    const head = (all[0] ?? []).map((c) => c.toLowerCase());
    return { head, rows: all.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""]))) };
}
/**
 * A database from whatever was collected of it: SQL scripts, one file or hundreds, and lists as CSV. Lists of columns, keys,
 * triggers and other names are told apart by their headings, and a list of anything else is left alone.
 */
export function readDatabase(files) {
    const parts = [], code = [], synonyms = new Map(), follows = new Map();
    const off = new Set(), offTables = new Set(), follow = (x) => {
        const had = follows.get(keyOf(x.to)) ?? [];
        if (!had.some((h) => keyOf(h.table) === keyOf(x.table) && h.when === x.when))
            follows.set(keyOf(x.to), [...had, x]);
    };
    const called = [];
    const listed = [];
    for (const { path, text } of files) {
        if (/\.sql$/i.test(path)) {
            const r = readSql(text, path);
            code.push(...r.code);
            r.follows.forEach(follow);
            for (const o of r.off)
                o.trigger ? off.add(last(o.trigger).toLowerCase()) : offTables.add(keyOf(o.table));
            if (/\b(create|alter)\s+table\b/i.test(r.rest))
                parts.push(readSchema(r.rest));
            for (const [, name, to] of r.rest.matchAll(/\bcreate\s+synonym\s+(\S+)\s+for\s+([^\s;]+)/gi))
                synonyms.set(keyOf(name.replace(/[[\]"]/g, "")), to.replace(/[[\]"]/g, "").toLowerCase());
            continue;
        }
        const { head, rows } = rowsOf(text), has = (...h) => h.every((x) => head.includes(x));
        if (has("trigger", "table")) {
            for (const r of rows) {
                const table = [r.schema, r.table].filter(Boolean).join(".");
                if (/^(true|1)$/i.test(r.off ?? ""))
                    off.add(r.trigger.toLowerCase());
                if (/^(insert|update|delete)$/i.test(r.on ?? ""))
                    listed.push({ name: [r.schema, r.trigger].filter(Boolean).join("."), table, when: r.on.toLowerCase(), instead: /^(true|1)$/i.test(r.instead ?? "") });
            }
        }
        else if (has("name", "stands_for"))
            for (const r of rows)
                synonyms.set(keyOf([r.schema, r.name].filter(Boolean).join(".")), r.stands_for.replace(/[[\]"]/g, "").toLowerCase());
        else if (has("table", "to_table")) {
            for (const r of rows)
                for (const when of ["delete", "update"]) {
                    const act = (r[`on_${when}`] ?? "").toUpperCase();
                    if (act === "CASCADE" || act.startsWith("SET"))
                        follow({ to: r.to_table, table: r.table, when, how: act === "CASCADE" ? when : "update" });
                }
        }
        else if (has("from", "to_name"))
            called.push(...rows);
        else if (has("job", "command"))
            continue;
        else
            parts.push(readSchema(text));
    }
    // A trigger the server lists and whose text nobody could read still runs.
    for (const t of listed) {
        const had = code.find((c) => c.kind === "trigger" && last(c.name).toLowerCase() === last(t.name).toLowerCase());
        if (!had)
            code.push({ name: t.name, kind: "trigger", file: "", line: 0, on: { table: t.table, when: [t.when], instead: t.instead }, runs: [], reads: [], writes: [], open: [{ line: 0, why: "can't be read here" }] });
        else if (had.on && !had.on.when.includes(t.when))
            had.on.when.push(t.when);
    }
    // The server knows what each one uses, not how. What the text didn't show, somebody reads.
    for (const r of called) {
        const c = code.find((x) => keyOf(x.name) === keyOf(r.from)), to = [r.to_server, r.to_database, r.to_schema || "dbo", r.to_name].filter(Boolean).join(".");
        if (!c || !r.to_name || !(r.to_kind || r.to_database) || keyOf(to) === keyOf(c.on?.table ?? ""))
            continue;
        if (![...c.runs.map((x) => x.name), ...c.reads, ...c.writes.map((w) => w.table)].some((n) => keyOf(n) === keyOf(to)))
            c.open.push({ line: c.line, why: `uses ${short(to)}, and it isn't clear how` });
    }
    for (const c of code)
        if (c.kind === "trigger" && (off.has(last(c.name).toLowerCase()) || (c.on && offTables.has(keyOf(c.on.table)))))
            c.off = true;
    return { schema: joinSchemas(parts), code: code.sort((a, b) => a.name.localeCompare(b.name)), synonyms, follows };
}
export function findCode(db, name) {
    if (away(name))
        return undefined;
    const key = keyOf(name);
    return db.code.find((c) => keyOf(c.name) === key) ?? (name.includes(".") ? undefined : db.code.find((c) => last(c.name).toLowerCase() === name.toLowerCase()));
}
const DOES = { insert: "adds to", update: "changes", delete: "deletes from", empty: "empties" };
const DOING = { insert: "adding", update: "changing", delete: "deleting", empty: "emptying" };
export function follow(db, start) {
    const from = findCode(db, start);
    const table = !from && (db.schema.has(last(start).toLowerCase()) || db.follows.has(keyOf(start)) || db.code.some((c) => c.on && keyOf(c.on.table) === keyOf(start))) ? start : undefined;
    if (!from && !table)
        return null;
    // `seen` is what this telling has been through; `every` is all of it, when a table is told three times over.
    const lines = [], seen = new Set(), every = new Set(), reads = new Map(), changes = new Map(), missing = new Set(), open = [];
    const say = (depth, text) => { if (!(lines.at(-1)?.depth === depth && lines.at(-1)?.text === text))
        lines.push({ depth, text }); };
    /** A synonym's own name, and `dbo.` taken off. */
    const real = (name) => short(db.synonyms.get(keyOf(name)) && !away(name) ? db.synonyms.get(keyOf(name)) : name);
    const note = (to, name) => { if (!to.has(name.toLowerCase()))
        to.set(name.toLowerCase(), name); };
    const fires = (name, how, depth, path) => {
        // Emptying a table with TRUNCATE sets nothing off.
        if (how === "empty")
            return;
        for (const t of db.code.filter((c) => c.on && c.on.when.includes(how) && keyOf(c.on.table) === keyOf(name))) {
            // A trigger that saves to its own table doesn't set itself off, unless somebody turned that on.
            if (path.includes(t))
                continue;
            if (t.off)
                say(depth, `(${short(t.name)} would run here, and somebody switched it off)`);
            else {
                say(depth, t.on.instead ? `${short(t.name)} runs instead` : `sets off ${short(t.name)}`);
                walk(t, depth + 1, path);
            }
        }
        for (const f of db.follows.get(keyOf(name)) ?? [])
            if (f.when === how) {
                say(depth, `${f.how === "delete" ? "deletes" : "changes"} the rows of ${short(f.table)} that point to it`);
                const again = changes.has(short(f.table).toLowerCase());
                note(changes, short(f.table));
                if (!again)
                    fires(f.table, f.how, depth + 1, path);
            }
    };
    const walk = (c, depth, path) => {
        if (seen.has(c))
            return void (c.runs.length || c.writes.length ? say(depth, "(as above)") : 0);
        seen.add(c);
        if (!every.has(c))
            for (const o of c.open)
                open.push({ file: c.file, name: short(c.name), ...o });
        every.add(c);
        const on = [...path, c], told = new Set();
        for (const w of c.writes) {
            const name = real(w.table), key = `${w.how} ${name.toLowerCase()}`;
            if (told.has(key))
                continue;
            told.add(key);
            const view = findCode(db, name)?.kind === "view" ? findCode(db, name) : undefined;
            const instead = db.code.some((t) => t.on?.instead && !t.off && !on.includes(t) && t.on.when.includes(w.how) && keyOf(t.on.table) === keyOf(name));
            say(depth, `${DOES[w.how]} ${name}${view && !instead ? `, a view over ${view.reads.map(short).join(", ")}` : ""}`);
            if (view && !instead)
                view.reads.forEach((r) => note(changes, real(r)));
            else if (!instead)
                note(changes, name);
            fires(name, w.how, depth + 1, on);
        }
        for (const r of c.runs) {
            const name = real(r.name), to = findCode(db, name);
            if ((!to && r.maybe) || told.has(`run ${name.toLowerCase()}`))
                continue;
            told.add(`run ${name.toLowerCase()}`);
            if (!to) {
                missing.add(name);
                say(depth, `runs ${name}, which isn't here${/^(sp|xp)_/i.test(last(name)) ? " (most likely SQL Server's own)" : ""}`);
            }
            else if (on.includes(to))
                say(depth, `runs ${short(to.name)} again`);
            else {
                say(depth, `${to.kind === "function" ? "uses" : "runs"} ${short(to.name)}`);
                walk(to, depth + 1, on);
            }
        }
        const plain = [];
        for (const r of c.reads) {
            const name = real(r), view = findCode(db, name);
            if (view?.kind === "view") {
                say(depth, `reads ${short(view.name)}, a view`);
                walk(view, depth + 1, on);
            }
            else {
                note(reads, name);
                plain.push(name);
            }
        }
        if (plain.length)
            say(depth, `reads ${plain.join(", ")}`);
    };
    if (from)
        walk(from, 0, []);
    else {
        // The same trigger often watches all three. Tell it once.
        const told = new Map();
        for (const how of ["insert", "update", "delete"]) {
            seen.clear();
            fires(table, how, 1, []);
            const mine = lines.splice(0), key = JSON.stringify(mine);
            if (mine.length)
                told.set(key, { hows: [...(told.get(key)?.hows ?? []), DOING[how]], lines: mine });
        }
        for (const t of told.values())
            lines.push({ depth: 0, text: `${t.hows.length > 1 ? `${t.hows.slice(0, -1).join(", ")} or ${t.hows.at(-1)}` : t.hows[0]} a row` }, ...t.lines);
    }
    const many = new Set(db.code.filter((c, i) => db.code.findIndex((x) => x.file === c.file) !== i).map((c) => c.file));
    const files = [...every].filter((c) => c.file).map((c) => (many.has(c.file) ? `${c.file}#${last(c.name)}` : c.file));
    return { lines, code: [...every], files, reads: [...reads].filter(([k]) => !changes.has(k)).map(([, v]) => v), changes: [...changes.values()], missing: [...missing], open };
}
/** What `orbit procs --from` prints: the whole chain, then what a step that starts it should say. */
export function followText(start, f, database) {
    const table = (t) => `${database}.${t}`;
    const first = f.code.find((c) => last(c.name).toLowerCase() === last(start).toLowerCase());
    const out = [first ? `${short(first.name)} (${first.file})` : `Saving to ${short(start)}`, ...f.lines.map((l) => "  ".repeat(l.depth + 1) + l.text)];
    if (!f.lines.length)
        out.push(first ? "  saves nothing and runs nothing" : "  sets nothing off");
    if (f.files.length || f.changes.length) {
        out.push("", "On a step that starts this:");
        if (f.files.length)
            out.push(`  code: ${f.files.join(", ")}`);
        if (f.reads.length)
            out.push(`  reads: [${f.reads.map(table).join(", ")}]`);
        if (f.changes.length)
            out.push(`  changes: [${f.changes.map(table).join(", ")}]`);
    }
    if (f.missing.length)
        out.push("", `Not among the files, so nobody knows what they do: ${f.missing.join(", ")}`);
    if (f.open.length)
        out.push("", "Read these yourself. The names above leave out whatever they do:", ...f.open.map((o) => `  ${o.file ? `${o.file}:${o.line}` : o.name}: ${o.why}`));
    return out.join("\n");
}
/** What `orbit procs` prints on its own: what there is, what runs by itself, and what nothing in the database starts. */
export function databaseText(db) {
    const of = (k) => db.code.filter((c) => c.kind === k), many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
    const out = [`${many(of("procedure").length, "procedure")}, ${many(of("function").length, "function")}, ${many(of("view").length, "view")}, ${many(of("trigger").length, "trigger")}`];
    const triggers = of("trigger");
    if (triggers.length)
        out.push("", "Run on their own when a row is saved:", ...triggers.map((t) => `  ${t.on ? short(t.on.table) : "?"}: ${short(t.name)}, on ${t.on?.when.join(", ") ?? "?"}${t.on?.instead ? ", instead of saving it" : ""}${t.off ? " (switched off)" : ""}`));
    if (db.follows.size)
        out.push("", "Rows that go or change with the row they point to, because a foreign key says so:", ...[...db.follows.values()].map((xs) => `  ${short(xs[0].to)}: ${xs.map((x) => short(x.table)).join(", ")}`));
    const started = new Set(db.code.flatMap((c) => c.runs.map((r) => findCode(db, r.name))));
    const alone = of("procedure").filter((c) => !started.has(c));
    if (alone.length)
        out.push("", `Procedures nothing in the database runs (${alone.length}). An app or a job does, or nobody does any more:`, ...alone.map((c) => `  ${short(c.name)}`));
    const open = db.code.flatMap((c) => c.open.map((o) => `  ${c.file ? `${c.file}:${o.line}` : short(c.name)}: ${o.why}`));
    if (open.length)
        out.push("", `Can't be followed (${open.length}). Read these yourself:`, ...open);
    return out.join("\n");
}
/** Where some code names one of the database's procedures: inside quotes, or after EXEC. */
export function procsNamed(db, files) {
    const byName = new Map(db.code.filter((c) => c.kind === "procedure").map((c) => [last(c.name).toLowerCase(), c]));
    const out = new Map();
    for (const { path, text } of files)
        text.split(/\r?\n/).forEach((l, i) => {
            if (/^\s*('|\/\/|--|\*|#|<!--)/.test(l))
                return;
            const said = [...l.matchAll(/["'`]([^"'`]+)/g)].map((m) => m[1]).concat([...l.matchAll(/\bexec(?:ute)?\s+([\w.[\]$#]+)/gi)].map((m) => m[1]));
            for (const c of new Set(said.flatMap((x) => (x.match(/[\w$#]+/g) ?? []).map((w) => byName.get(w.toLowerCase())).filter((c) => !!c))))
                out.set(c, [...(out.get(c) ?? []), `${path}:${i + 1}`]);
        });
    return out;
}
export function unsaid(databases, useCases) {
    const out = [];
    for (const u of useCases)
        for (const s of u.steps)
            for (const [id, db] of databases) {
                const says = new Set(s.changes.filter((t) => t.db === id).map((t) => short(t.name).toLowerCase()));
                const starts = db.code.filter((c) => c.kind === "procedure" && c.file && s.code.some((r) => { const [path, symbol] = r.split("#"); return symbol ? last(symbol).toLowerCase() === last(c.name).toLowerCase() : path.split("/").pop().toLowerCase() === c.file.split("/").pop().toLowerCase(); }));
                const said = new Set();
                const add = (because, f) => {
                    const more = (f?.changes ?? []).filter((t) => !says.has(t.toLowerCase()) && !said.has(t.toLowerCase()));
                    more.forEach((t) => said.add(t.toLowerCase()));
                    if (more.length)
                        out.push({ useCase: u.id, step: s.id, because, changes: more });
                };
                for (const c of starts)
                    add(`${short(c.name)}`, follow(db, c.name));
                for (const t of s.changes)
                    if (t.db === id)
                        add(`saving to ${t.name}`, follow(db, t.name));
            }
    return out;
}
