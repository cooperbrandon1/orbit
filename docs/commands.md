# Commands

```
orbit init [dir] [--name <name>]              Start a knowledge repo. Never overwrites.
orbit validate [dir]                          Check every node, link and review. Exits 1 on errors.
orbit coverage [dir]                          Code traced to people and objectives; dark code; code explained only by inferred knowledge; known false.
orbit trace [dir] <id> [--down]               Paths up to personas and objectives, or what it is built on.
orbit blast [dir] <id>                        What stops if a server, database, third party, app or use case goes down, or shared code breaks, and what it relies on.
orbit context [dir] <id|path>...              Markdown for an agent: rules that apply, who it serves, what is false.
orbit affected [dir] <file>... [--markdown]   What a code change touches, including code in other repos that depends on it.
                                              --from-git <base> --code-dir <dir> reads the diff.
orbit diff [dir] --base <ref> --actor <user>  Review rules across a change. Exits 1 on violations.
           [--approved-by <user,user>]        Named reviewers must be among the people who approved the pull request.
orbit survey [dir] --code-dir <dir>           A code repo against the map: what the map expects and has no code for,
           [--repo <name>] [--strict]         what it names that is gone, and the code it does not know.
           [--under <folder>]                 One project of a big repo per session; paths still match the whole repo.
orbit parity [dir] --from <repo> --to <repo>  For a rewrite: the use cases and rules one system covers that another does not yet.
orbit drift [dir] --code-dir <dir>            Code changed since the knowledge about it was last checked. Writes nothing.
orbit calls [dir]                             Requests code makes matched to routes other code serves, across repos:
                                              possible connections to ask about, and calls nothing on the map serves.
orbit similar [dir] [--base <ref>]            What may be written twice, and rules to read together. --markdown: a PR comment.
orbit merge [dir] <old-id> <kept-id>          After someone says two nodes are the same: keep one, move everything to it.
orbit distinct [dir] <id> <id> --reason "…"   After someone says they differ: record it on both, so nobody asks again.
orbit confirm [dir] <id> --by <user>          A person checked someone else's claim and it is right. --link <type>><to> for a link. Refused for Inferred knowledge: override it in your words.
orbit override [dir] <id> --by <user>         A person says it is wrong and gives the right version (--set <field>=<text>),
           --reason "…"                       or vouches for it on their own word. Single source, stamped with their name.
orbit reject [dir] <id> --by <user>           A person says it is wrong and nothing replaces it. Known false, stamped.
           --reason "…"                       --link <type>><to> rejects a link, or records one nobody drew yet as known false.
                                              Each of these three writes the node and prints the commit message.
orbit search [dir] <words>                    Find nodes.
orbit agenda [dir] [topic|id] [--for <user>]  An interview agenda: what to confirm, correct and draw out.
           [--category business|technical]
orbit gaps [dir] [--for <user>]               Reports that the map doesn't match, open questions, and those the map implies,
           [--category business|technical]     sorted by who can answer: how people work, or how it's built and where it runs.
orbit servers [dir]                           Every server and the apps and code that run on it.
orbit databases [dir]                         Every database and the apps and code that use it.
orbit shared [dir]                            Code built into more than one app, what it builds in, and the order to port it in.
orbit includes --code-dir <dir> [--map /includes=<dir>]...  What builds what in, read from include and reference lines, with no model and no knowledge repo.
orbit viz [dir] [--out file] [--focus id]     The map, as one HTML file. --demo-calls: try the page's Confirm, Override and
                                              Reject buttons in the browser; nothing is saved.
```

`trace`, `context` and `blast` take a node's id, its title or any other name it goes by (`also_called`).

`gaps`, `agenda` and `similar` show ten per section and say how many more there are, so a big map doesn't fill an agent's context. `--limit <n>` changes that; `--limit 0` shows everything, and `--json` always lists every one.

`--json` works on `validate`, `coverage`, `affected`, `diff`, `survey`, `parity`, `drift`, `calls`, `similar`, `confirm`, `override`, `reject`, `search` and `gaps`.

Every command takes the knowledge repo's folder first (or `-C <dir>`), except `includes`, which reads code and needs none.
