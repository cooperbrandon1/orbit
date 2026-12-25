// Tables and columns the SQL in some code names, and what a database says it has. Code outlives its database: a page can
// still save into a column that was dropped years ago, and reading only the code says that works. Pure: text in, names
// out. Nothing here reads a database; the schema is a file of names somebody exported, with no data in it.

/** One place in some code that uses a table. */
export interface SqlUse {
  table: string;
  /** Columns it writes, when the statement names them where it can be read. */
  columns: string[];
  line: number;
}

/** What a database has: table → its columns, all in lower case. Empty columns when only the tables are known. */
export type Schema = Map<string, Set<string>>;

const NAME = String.raw`(?:\[[^\]]+\]|"[^"]+"|${"`"}[^${"`"}]+${"`"}|[A-Za-z_#@][\w$#@]*)`;
const DOTTED = String.raw`${NAME}(?:\s*\.\s*${NAME})*`;
const bare = (s: string) => s.split(/\s*\.\s*(?![^\[]*\])/).pop()!.replace(/^[[\"`]|[\]\"`]$/g, "");
const STATEMENT = new RegExp(String.raw`\b(insert\s+into|update|delete\s+from)\s+(${DOTTED})([^\n]*)`, "gi");
/** Words that follow `update` in code and prose and are never a table. */
const NOT_TABLES = new Set(["set", "the", "a", "an", "from", "where", "is", "of", "on", "statistics", "this", "all", "your"]);

/** The statements that write, which are the ones that can be read off a line with any certainty. */
export function sqlWrites(text: string): SqlUse[] {
  const out: SqlUse[] = [];
  text.split(/\r?\n/).forEach((l, i, lines) => {
    if (/^\s*('|\/\/|--|\*|#|<!--)/.test(l)) return;
    for (const [, verb, name, rest] of l.matchAll(STATEMENT)) {
      const table = bare(name);
      const v = verb.toLowerCase();
      if (NOT_TABLES.has(table.toLowerCase())) continue;
      // `update` is an everyday word ("Update Device" on a button). It is only SQL when `set` comes next, here or on the line after.
      if (v === "update" && !/^\s*set\b/i.test(rest) && !(/^\s*(["'`]\s*[&+;,_\w\s]*)?$/.test(rest) && /(^|["'`])\s*set\b/i.test(lines[i + 1] ?? ""))) continue;
      const columns = v.startsWith("insert")
        ? (rest.match(/^\s*\(([^)]*)\)/)?.[1] ?? "").split(",").map((c) => bare(c.trim())).filter((c) => /^\w+$/.test(c))
        : [...(rest.match(/^\s*set\b(.*?)(?:\bwhere\b|$)/i)?.[1] ?? "").matchAll(new RegExp(String.raw`(?:^|,)\s*(${DOTTED})\s*=`, "g"))].map((m) => bare(m[1]));
      out.push({ table, columns, line: i + 1 });
    }
  });
  return out;
}

/**
 * The tables and columns a schema file names. It takes the SQL that makes them (`create table`, and what `alter table` adds and
 * drops after), a list with one column to a line (`table,column`, `schema,table,column` or `table.column`), or an export with a
 * heading line that says which is which.
 */
export function readSchema(source: string): Schema {
  const out: Schema = new Map(), text = source.replace(/^\uFEFF/, "");
  const add = (table: string, column?: string) => {
    const t = bare(table.trim()).toLowerCase();
    if (!out.has(t)) out.set(t, new Set());
    if (column?.trim()) out.get(t)!.add(bare(column.trim()).toLowerCase());
  };
  if (!/\bcreate\s+table\b/i.test(text)) {
    const rows = text.split(/\r?\n/).map((l) => (l.match(/"(?:[^"]|"")*"|[^,;\t|]+|(?<=[,;\t|])(?=[,;\t|])/g) ?? []).map((c) => c.trim().replace(/^"|"$/g, "")));
    // An export usually says which of its columns is which: TABLE_CATALOG, TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, …
    const head = rows.find((r) => r.some(Boolean)) ?? [], isTable = head.findIndex((c) => /^table(_?name)?$/i.test(c)), isColumn = head.findIndex((c) => /^column(_?name)?$/i.test(c));
    if (isTable >= 0 && isColumn >= 0) {
      for (const r of rows) if (r !== head && r[isTable]) add(r[isTable], r[isColumn]);
      return out;
    }
    for (const r of rows) {
      const cells = r.filter(Boolean);
      if (!cells.length || /^(table_?(name|schema|catalog)|column_?name|schema)$/i.test(cells[0]) || /^-+$/.test(cells[0])) continue;
      if (cells.length === 1 && cells[0].includes(".")) add(cells[0].split(".").slice(-2)[0], cells[0].split(".").pop());
      else if (cells.length === 1) add(cells[0]);
      else add(cells[cells.length - 2], cells[cells.length - 1]);
    }
    return out;
  }
  const sql = text.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const make = new RegExp(String.raw`\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(${DOTTED})\s*\(|\balter\s+table\s+(${DOTTED})\s+(add|drop)\s+(?:column\s+)?(${NAME})|\bdrop\s+table\s+(?:if\s+exists\s+)?(${DOTTED})`, "gi");
  for (const m of sql.matchAll(make)) {
    if (m[5]) out.delete(bare(m[5]).toLowerCase());
    else if (m[2]) {
      if (/^(constraint|primary|foreign|unique|check|default|index)$/i.test(bare(m[4]))) continue;
      if (m[3].toLowerCase() === "add") add(m[2], m[4]);
      else out.get(bare(m[2]).toLowerCase())?.delete(bare(m[4]).toLowerCase());
    } else {
      add(m[1]);
      // The columns: what comes first after the bracket and after each comma that isn't inside another one.
      let depth = 1, start = m.index + m[0].length;
      for (let i = start; i < sql.length && depth; i++) {
        const c = sql[i];
        if (c === "(") depth++;
        if (c === ")") depth--;
        if ((c === "," && depth === 1) || !depth) {
          const word = sql.slice(start, i).trim().match(new RegExp(`^${NAME}`))?.[0];
          if (word && !/^(constraint|primary|foreign|unique|check|key|index|period|like)$/i.test(word)) add(m[1], word);
          start = i + 1;
        }
      }
    }
  }
  return out;
}

/** A database's structure kept in several files, one script for each table, say. */
export function joinSchemas(parts: Schema[]): Schema {
  const out: Schema = new Map();
  for (const p of parts) for (const [t, cs] of p) out.set(t, new Set([...(out.get(t) ?? []), ...cs]));
  return out;
}

/** Something code writes that no database it was given has. */
export interface NotThere {
  table: string;
  /** Left out when the table itself isn't there. */
  column?: string;
  /** `path:line`, every place that writes it. */
  at: string[];
}

export function notInDatabase(schemas: Schema[], files: { path: string; uses: SqlUse[] }[]): NotThere[] {
  if (!schemas.length) return [];
  const out = new Map<string, NotThere>();
  const note = (table: string, column: string | undefined, at: string) => {
    const key = `${table}.${column ?? ""}`.toLowerCase();
    const had = out.get(key) ?? { table, ...(column ? { column } : {}), at: [] };
    if (!had.at.includes(at)) had.at.push(at);
    out.set(key, had);
  };
  for (const { path, uses } of files)
    for (const u of uses) {
      const have = schemas.map((s) => s.get(u.table.toLowerCase())).filter((x): x is Set<string> => !!x);
      if (!have.length) note(u.table, undefined, `${path}:${u.line}`);
      else for (const c of u.columns) if (have.every((s) => s.size && !s.has(c.toLowerCase()))) note(u.table, c, `${path}:${u.line}`);
    }
  return [...out.values()].sort((a, b) => a.table.localeCompare(b.table) || (a.column ?? "").localeCompare(b.column ?? ""));
}
