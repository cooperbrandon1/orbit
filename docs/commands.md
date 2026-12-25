# Commands

```
orbit init [dir] [--name <name>]              Start a knowledge repo. Never overwrites.
orbit validate [dir]                          Check every node, link, reading and question, and point out names nothing reads. Exits 1 on errors.
orbit coverage [dir]                          What has been read from the code, what people have said, what is left to decide; dark code; known false.
orbit trace [dir] <id> [--down]               Paths up to personas and objectives, or what it is built on.
orbit blast [dir] <id>                        What stops if a server, database, third party, app or use case goes down, or shared code breaks, and what it relies on.
orbit context [dir] <id|path>...              Markdown for an agent: what the code does, what nobody has decided, what is false, the rules that
                                              apply, who it serves and why, what comes before and after.
orbit affected [dir] <file>... [--markdown]   What a code change touches: use cases and the steps it is in, the use cases that start from what
                                              those leave, and code in other repos that depends on it.
                                              --from-git <base> --code-dir <dir> reads the diff.
orbit diff [dir] --base <ref> --actor <user>  Review rules across a change. Exits 1 on violations.
           [--approved-by <user,user>]        Named reviewers must be among the people who approved the pull request.
orbit survey [dir] --code-dir <dir>           A code repo against the map: what to look for, what hasn't been read, what it names that is gone,
           [--repo <name>] [--strict]         and the code it does not know. --strict exits 1 when a file, function or table isn't in the code.
           [--schema <database>=<path>]...    What a database is made of, as a file or a folder of SQL and lists: finds code that saves into
                                              columns it dropped, procedures no step lists, and what triggers change that a step leaves out.
           [--under <folder>]                 One project of a big repo per session; paths still match the whole repo.
orbit parity [dir] --from <repo> --to <repo>  For a rewrite: the use cases and rules one system covers that another does not yet.
orbit drift [dir] --code-dir <dir>            What to read again: use cases and code changed since they were read, or read from another copy
           [--repo <name>]                    (staging, say) and different in this one, and what rests on them. Writes nothing.
orbit calls [dir]                             Requests code makes matched to routes other code serves, across repos:
                                              possible connections to ask about, and calls nothing on the map serves.
orbit similar [dir] [--base <ref>]            What may be written twice, and rules to read together. --markdown: a PR comment.
orbit merge [dir] <old-id> <kept-id>          After someone says two nodes are the same: keep one, move everything to it.
orbit distinct [dir] <id> <id> --reason "…"   After someone says they differ: record it on both, so nobody asks again.
orbit answer [dir] <question> --by <person>   Write down what somebody answered: the side they picked, a yes to the guess at why, or their own
           --option <n> | --yes | --says "…"  words. A pick that changes a rule changes the rule, and lists who said the old one.
           [--why "…"]
orbit answer [dir] --from <file>              The same for a block of answers copied from the map's page. - reads it from the terminal.
orbit confirm [dir] <id> --by <user>          A person checked someone else's claim and it is right. --link <type>><to> for a link. Refused for
                                              Inferred knowledge (override it in your words) and for code (it is read from the code).
orbit override [dir] <id> --by <user>         A person says it is wrong and gives the right version (--set <field>=<text>),
           --reason "…"                       or vouches for it on their own word. Single source, stamped with their name.
orbit reject [dir] <id> --by <user>           A person says it is wrong and nothing replaces it. Known false, stamped.
           --reason "…"                       --link <type>><to> rejects a link, or records one nobody drew yet as known false.
                                              Each of these three writes the node and prints the commit message.
orbit search [dir] <words>                    Find nodes. A question works as it was asked: what has every word comes first, then the
                                              closest, each with the words it doesn't mention.
orbit agenda [dir] [topic|id] [--for <user>]  An interview agenda: everything worth asking, what holds up work first.
           [--category business|technical]
orbit gaps [dir] [--for <user>]               What somebody is waiting on: what to decide, the guesses at why, and what the code doesn't say,
           [--category business|technical]     sorted by who can answer: how people work, or how it's built and where it runs.
orbit servers [dir]                           Every server and the apps and code that run on it.
orbit databases [dir]                         Every database and the apps and code that use it.
orbit data [dir] [concept]                    Which code reads and writes each kind of business data, by database: apps that
                                              share data without calling each other, and data written in more than one place.
orbit shared [dir]                            Code built into more than one app, what it builds in, and the order to port it in.
orbit includes --code-dir <dir> [--map /includes=<dir>]...  What builds what in, read from include and reference lines, with no model and no knowledge repo.
orbit procs --schema <database>=<path> [--from <procedure or table>]  What calling a stored procedure, or saving to a table, sets off
                                              inside a SQL Server database, all the way down, triggers included. Read from the SQL, with no model.
                                              Without --from: what is in there, what runs on its own, and what can't be followed.
orbit mcp [dir|address]                       The map as tools for a coding agent in any repo. The plugins start it (see "The map in every repo").
orbit hook                                    What the plugins run when an agent is about to change a file (see "Before an edit").
orbit viz [dir] [--out file] [--focus id]     The map, as one HTML file. --focus opens it on one node's page.
           [--results <file>]...              Shows what automated tests last said about each use case (see "Test results").
                                              What people pick on it stays in their browser until they copy it out for `answer --from`.
```

`trace`, `context`, `blast` and `data` take a node's id, its title or any other name it goes by (`also_called`).

`gaps`, `agenda` and `similar` show ten per section and say how many more there are, so a big map doesn't fill an agent's context. `--limit <n>` changes that; `--limit 0` shows everything, and `--json` always lists every one.

`--json` works on `validate`, `coverage`, `affected`, `diff`, `survey`, `parity`, `drift`, `calls`, `similar`, `confirm`, `override`, `reject`, `search`, `gaps`, `data` and `procs`.

Every command takes the knowledge repo's folder first (or `-C <dir>`), except `includes` and `procs`, which read code and need none, and `mcp`, which fetches its own.

## The map in every repo

`orbit mcp` gives a coding agent the map as tools, over the [Model Context Protocol](https://modelcontextprotocol.io). The plugins for Claude Code and Codex start it on the dev's own machine. There is nothing to host, and nobody clones the knowledge repo.

| Tool | What the agent gets |
|---|---|
| `context` | What to know before changing some files, or about anything on the map by name. The same as `orbit context`. |
| `affected` | What else a change to some files reaches. The same as `orbit affected`. |
| `search` | Things on the map, by plain words. |
| `report` | Sends a mismatch to the knowledge repo as a question on a branch of its own. It changes nothing on the map, and the agent shows the person first. |
| `use_map` | Sets which knowledge repo to use. Once for each machine, with an address a person gives. |

- **Which map:** the one set with `use_map`, for every code repo on the machine and every tool. A session inside a knowledge repo uses the files there, uncommitted changes included. `ORBIT_KNOWLEDGE` in the environment, or an address after `orbit mcp`, wins over both. When the map is in a folder of a bigger repo, put the folder after a `#`: `https://github.com/example-bakery/monorepo#knowledge`.
- **How it stays current:** it looks for something newer when its copy is more than five minutes old. Off the network the last copy still answers, and says so. Every answer ends with which map it came from and the day that last changed.
- **Signing in** is git's job. If `git ls-remote <address>` works on the machine, so does this. An address with a password in it is refused.
- **What it keeps:** `~/.orbit/settings.json` has the address, `~/.orbit/maps/` a bare copy of the knowledge repo, read straight from git, and `~/.orbit/told/` what each session has been told, for a week. Treat all of it like the knowledge repo itself. `ORBIT_HOME` moves it.
- **What it can't do:** answer a question, confirm anything or change what is on the map. Those take a person.

### Before an edit

An agent is told to look a file up before it changes it, and it can forget. The plugins also run `orbit hook` before each edit. When the map has something on the file that this session hasn't seen, the edit is held, nothing changes, and the agent gets a short note in place of a result:

- anything nobody has decided that the file is one side of, and who to ask
- what the file does that is known to be wrong
- code in another repo or app that uses it
- the rules it has a part in

The agent can then make the same edit again, and it goes through.

- **Each thing is said once in a session**, and again after the session is compacted. An agent that called `context` or `affected` first isn't held for what they told it.
- **It never refuses an edit for good.** The map can be wrong, so what to do about it is up to the agent and the person it works for. When the map can't be read, the edit goes through.
- **It is quick.** It uses the copy of the map on the machine and never the network. An edit to a file it has seen waits about a tenth of a second, and a new one a few tenths.
- **Codex asks each dev to approve it** when it starts with the plugin for the first time, and again after every update. Until then the tools above still work and nothing is held. Claude Code runs it from the start.
- **A file changed by a shell command** such as `sed` goes past it. The comment on the pull request ([CI](../README.md#ci)) still covers that.

### Other tools

Any other tool that runs MCP servers can start it, from a clone of the `release` branch:

```json
{ "mcpServers": { "orbit": { "command": "node", "args": ["/path/to/orbit/dist/src/cli.js", "mcp"] } } }
```

## Test results

`orbit viz --results <file>` shows whether each use case works. A test that passed says the software did what the test expected; whether anyone wants it to is for people to say. A filled number on a step means a test has run it, and an empty one that it has only been read. Results stay out of the knowledge repo, since they go out of date with every run.

Any test runner will do, as long as something writes this file, as JSON or YAML:

```json
{
  "ran": "2026-12-23",
  "results": [
    { "use_case": "place-standing-order", "app": "trade-desk", "result": "passed" },
    { "use_case": "cancel-order", "result": "failed", "step": "order-is-closed", "says": "Expected \"Cancelled\", and it still read \"Placed\"." },
    { "use_case": "close-month", "result": "passed", "ran": "2026-12-01" }
  ]
}
```

- `use_case` and `app` are ids, short or in full (`use_case:cancel-order`). Give `app` when the use case is done in more than one.
- `result` is `passed` or `failed`. For a failure, `step` is the step it stopped at and `says` is what went wrong, in one line.
- `ran` is the day, once at the top or on a result of its own.
- A use case can have several tests, one result each. If one of them failed that day, the use case shows as failed.
- Give `--results` more than once for several files. The last run of each use case in each app is what shows.

Anything in the file that isn't on the map is left out, and `orbit viz` says so. A failure message that looks like it holds an address or a password is left out too. The example's made-up results are in [`examples/bakery-tests`](../examples/bakery-tests/results.json).
