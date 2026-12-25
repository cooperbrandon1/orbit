---
name: knowledge-survey
description: Read an app's code onto the Orbit knowledge map: what people can do in it, step by step, with the files each step runs and the tables it reads and changes, the rules the code follows, and the places where the code goes against what somebody said or two places do the same thing differently, each as one question with both sides for a person to pick. Also reads it again when the code has changed. Use when someone wants to "scan this repo", "map this codebase", "read this app", "add this folder to the map", "get started from the code", "see what this app does", or prepare a rewrite of a system nobody has documented.
---

# Knowledge survey

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

The code says what the software does. Read it and write that down; nobody has to confirm it. What the software should do, and why, comes from people. So a survey leaves a person only what the code can't settle:

- **To decide:** the code goes against what somebody said, or two places do the same thing differently.
- **Why:** nobody has said why the business wants something. You guess, and a person says yes or puts it right.
- **What the code doesn't say:** who gets a report, which folder an address on the server points to.

Everything nobody asks about stays as the code has it, in a new version too.

## Start

1. **Find both repos:** the knowledge repo (`orbit.config.yaml` and `nodes/`) and the code repo. This writes to the knowledge repo, so it needs a working copy: if there is none here, `~/.orbit/settings.json` may have its address, and you can clone it beside the code. Real company code and knowledge never go in the public Orbit framework repo.
2. **Ask who is running the survey** and record their git host username. They are `raised_by` on the questions.
3. **See where things stand:**
   ```
   orbit coverage <knowledge-dir>
   orbit survey <knowledge-dir> --code-dir <code-dir> --repo <repo-name>
   orbit drift <knowledge-dir> --code-dir <code-dir> --repo <repo-name>
   ```
   `survey` lists what to look for, what hasn't been read and what the map gets wrong. `drift` lists what changed since it was read; read those again first.
4. **Find the code, the logs and the database's structure.** Look in `.orbit/local.yaml` in the knowledge repo, then beside it and in the folder Claude Code was started in. Ask once for what you can't find: "Where are the Trade desk's code, its logs and its database's structure?" Write down where they are, so nobody is asked twice, and add `.orbit/local.yaml` to `.gitignore` if it isn't there:
   ```yaml
   repos: { TradeDesk: C:/src/TradeDesk }
   schemas: { trade-desk-db: C:/src/TradeDesk-db }    # a file, or a folder of scripts and lists
   logs: { trade-desk: C:/collected/office/logs/Trade desk }
   ```
   - **Use what is there, as it is.** Never ask anybody to export something again. The structure goes in as `--schema <database-slug>=<file or folder>`, as SQL scripts or a CSV with table and column names. From any other form, make a `table,column` list and a `.sql` file for each procedure and trigger in a scratch folder yourself.
   - **They don't have the code:** getting it off a server is the knowledge-discover skill, done once, before this one.
   - **They have the code and not the rest:** offer discovery for what is missing, and go on without it if they'd rather. Say in the summary that nothing was checked against the database, or that nothing says how often anything is used.
   - **Stored procedures and triggers** that came with the structure are code, and often most of it. Put them in a repo of their own, like `TradeDesk-db`, if they aren't in one, and read them like the rest.
5. **Check which copy of the code this is.** `orbit survey` prints its commit and branch, and says so when the folder isn't in git or has changes nobody has committed. Commit those first. When there is a staging copy as well, keep both in one repo, production as the first commit and staging on a branch from it, and read the one people use today unless the person says otherwise.
6. **Pick one app, the most used first.** The logs say which; so will the person. Read one app per session, or one part of a big one (`--under <folder>`).

## List everything it can do before you read any of it

One page can handle a dozen buttons, so a list of pages is not a list of what people do. Search for, and write down:

- each form and what it posts, each button and link that does something, each branch on a posted value or an action in the address (`Select Case Request("cmd")`)
- each route, and each screen with something to press
- what runs on its own: scheduled tasks, scripts somebody starts by hand, jobs in the database (`tasks.csv` and `jobs.csv` when discovery collected them)
- stored procedures and components the code calls, and which of them you can read

For each, note who can get to it (the sign-in check, the role, the menu it is on). Tell the person how many there are before going on, and agree which to start with: the most used, or the ones on the screen being rebuilt next.

**Can people still get there?** Old apps are full of routines nothing leads to. For each one, find the button or link that starts it, and what stops it before it runs: a button that is hidden or greyed out, a check at the top of the page, a constraint in the database. Leave what nothing leads to out of the readings, and list it in the summary, since a new version can drop it.

## Read a use case

A use case is one thing somebody comes to get done, whatever pages it takes. `orbit search` before you add one: if the map has it under another name, use that. When the same thing is done in two apps, it is one use case with steps for each.

A use case, a persona or a rule that isn't on the map yet goes in `nodes/` marked as read from the code: `status: proposed`, `review: { evidence: inferred, sources: [code:<repo>/<path>#<symbol>] }`. Personas come from roles, sign-in checks and who a page is addressed to. Say what the code does. Leave `goal` and `rationale` out unless somebody said them. Never write an objective.

Then write how it is done, in `read/<use-case-slug>.yaml`. This folder is yours: nobody edits it by hand, and you overwrite a file when you read its code again. Keep a step's `id` when it is still the same step, because counts and tests are tied to it.

```yaml
of: use_case:place-standing-order
read: 2026-12-24                  # today
commits:
  TradeDesk: "3f2a9c1d20"         # as `orbit survey` prints it, in quotes
nothing_in: [app:wholesale-portal]  # apps whose code you read and that don't do this
steps:
  - id: set-up
    app: app:trade-desk           # when it is done in more than one app
    title: Set up the order
    person: Picks a bread, how many loaves a week and a delivery day, and saves.
    system: Shows the account's tier and prices, saves the order and starts it the next day.
    code:                         # every file it runs, with the function when a file holds several
      - code:TradeDesk/orders/standing.asp
      - code:Includes/inc_dates.asp#GetNextBakeDay
    reads: [trade-desk-db.tblProducts, trade-desk-db.tblPrices]
    changes: [trade-desk-db.tblStandingOrders]
    calls: [integration:mailpost]   # or its name in plain words when nobody knows what it is
    at: [/tradedesk/orders/standing.asp]
  - id: change-or-pause
    app: app:trade-desk
    title: Change or pause it
    when: something about it has to change   # the words after "When", for what only happens sometimes
    code: [code:TradeDesk/orders/edit.asp]
```

- **`person`** is what they do, **`system`** what the software does in answer, in words the person would use. No function names, table names or reasons.
- **Three to six steps.** Leave out signing in and moving between pages.
- **Follow every call.** Open what the page includes and what those call, down to the statement that saves. Most wrong readings come from stopping at a function's name: `GetNextBakeDay` adds one day and never looks at which days the store bakes.
- **Follow it into the database.** A procedure runs others, and a trigger runs by itself when a row is saved, so the page never mentions it. For each procedure a step runs and each table it saves to:
  ```
  orbit procs --schema <database-slug>=<file or folder> --from <procedure or table>
  ```
  It follows both all the way down and lists the files and tables for the step. Put the ones this step really sets off in `code`, `reads` and `changes`: a trigger on deleting doesn't run when the step only adds. Say what they do in `system` when a person would notice it. Open every line it says it can't follow.
- **Name tables with their database** (`trade-desk-db.tblTiers`). Add the database to the map first if it isn't there; a name for it is enough, and the person tells you which one the connection reaches. Never open a config file for its values.
- **A procedure or component you don't have** goes in `calls` by name, and what it does is a question.
- **Counts** go in `traffic`, from logs already turned into counts, with no user names, addresses or query strings in them. If all there is are the raw logs, count them with a script on that machine and never read them into the conversation. An entry has `source`, `from`, `to`, `counted` (`sessions`, `visits` or `requests`), `app` and `steps` (step id to count). A log shows the page, not the button: when several steps share an address, the count covers them all, and Orbit says so.

**Then read it back.** Take each sentence and find the line that makes it true, as if somebody else had written it: which day, whose clock, before or after what, for everyone or only some. Fix what is wrong and keep a tally. If more than one in ten was wrong, read the rest of the app back the same way before you go on, and put the tally in the summary.

## What the code follows

Limits, prices, dates and money, who may do what, what happens to a status, a special case for one customer. For each one:

- **The map has the rule and the code follows it:** `enforces` from the code to the rule, with what it does in plain words in the `note` and the file in `at`.
- **The map has the rule and the code does something else:** a decision (below).
- **The map has no such rule:** write one, marked as read from the code: "A preorder over 200 items needs a store manager's approval." It stays as it is in a new version unless somebody says otherwise.

A setting, a price table or a list of codes in the database can drive any of these. Say where the value comes from, and never copy a value out of a config file.

## Differences are decisions

When the code goes against what somebody said, or two places do the same thing differently, write one question with both sides. Never pick one, and never record one as known false: that is what a pick does.

**First prove it is a real difference.** Asking somebody to settle one that isn't costs their trust.

1. People can still get to the code on both sides, and each is in a step you read. `orbit validate` refuses a side no step runs.
2. Nothing stops the case earlier. Read what shows the button as well as what runs when it is pressed: a page that never says it is too late to pause an order may hide the button for it instead.
3. Both sides answer the same question for the same people.

```yaml
# gaps/standing-change-starts.yaml
id: gap:standing-change-starts
question: When does a change to a standing order start?   # one line, in their words
category: business
status: open
about: [rule:standing-changes-after-cutoff]    # the rule it is about; else the use case, and the app when it is only about one
options:
  - says: After the next cutoff                # what the rule says now, so it needs no `rule` of its own
    code: [code:bakery-orders/src/Wholesale/Portal/StandingOrderChange.cs#EffectiveFrom]
  - says: Straight away
    code: [code:TradeDesk/orders/edit.asp]
    rule: A change to a standing order starts straight away.   # what the rule would say if this is picked
route_to: rosa                                 # who knows the work; the app's `owner` when nobody is named on the rule
raised_by: sam
```

- **`says`** is a few words that answer the question. **`more`** is one line on what it means for them, when that isn't plain.
- With no rule on the map, give every option a `rule` and name the use case in `about`. Somebody who said something without it being a rule goes in `said_by: [priya@2026-10-16]`, a document as `doc:…`.
- **Raise them for what is being built or changed next.** An app can have dozens. Write them all down, and ask about one screen's worth at a time.
- A plain question that reading the code answers ("does the cutoff move on holidays?") is answered with what you read: `status: answered`, `answer: { says: …, on: …, code: […] }`.

## Why

Look for the reason before you guess one: comments beside the code, a changelog, commit messages, a help page, the documents on the map. When somebody wrote it down, use their words, with where and when, as the source.

When nobody did, and nothing on the map says why the business wants a use case, write a guess:

```yaml
# gaps/why-schedule-staff.yaml
id: gap:why-schedule-staff
kind: why
question: Why build the week's shifts from the bake plan?
guess: So nobody is paid to bake on a day with nothing to bake.
notes: There's only a bake shift when something is planned.     # what you guessed it from
status: open
about: [use_case:schedule-staff]       # several, when one reason covers them
route_to: rosa
raised_by: sam
```

One plain sentence somebody could say no to. If all you have is the title again in other words, leave it out: Orbit lists use cases with no reason and no guess.

## The code itself

One node per coherent piece in `nodes/implementation/`: a folder of pages, a service, a job, a library.

- **`summary`** says what it does, a sentence for each thing, in plain words. No author, no `status`, and nobody reviews it.
- **`repo`**, **`paths`** (globs) and `review.verified_at`, the day and commit you read, as `orbit survey` prints it.
- **`part_of`** the app it belongs to. A use case's steps already say which code delivers it, so `realizes` is only for code no step names yet.
- **`depends_on`** the code and third parties it uses, with the line you can point at in the `note` and the files in `at`.
- **`library: true`** for code that only runs inside what builds it in: an include file, a class library, a COM component. `orbit survey` lists what builds what in, read from the code's own lines, with the line to quote. A web address in an include (`virtual="/includes/…"`) depends on which folder it points to on the server: ask, record the answer under `web_addresses` in `orbit.config.yaml`, and run the survey again.
- **`endpoints`** it serves (`POST /preorders/{orderId}/cancel`) and **`calls`** it makes, each with `at` and the `host` when the code names one (`config:Orders:BaseUrl`). Don't decide what a call reaches from its name: `orbit calls` matches them, and a person settles the ones it can't.
- An include that opens a connection usually holds a password. Name it from where it is included and never open it.
- Code nothing leads to gets a node of its own and no step, so a live folder's `paths` don't hide it.

People name apps and say where things run. When code looks like an app nobody has named, ask what people call it. Which server or database a deployment reaches is a question for whoever runs it.

## What the code doesn't say

Anything else goes in `gaps/` as a plain question: `category: business` for how people work, `technical` for how it is built and where it runs. One question for one person, in words they can answer without opening anything. Files and functions go in `sources`.

When a person tells you something happens differently from what you read, read it again. If the code still says otherwise, they may be working around it: write a report (`kind: report`, their words in `found`).

## Hand it over

```
orbit validate <knowledge-dir>
orbit survey <knowledge-dir> --code-dir <code-dir> --repo <repo-name> --schema <database-slug>=<file or folder> --strict
orbit calls <knowledge-dir>
orbit gaps <knowledge-dir>
```

`--strict` fails when a reading names a file, a function or a table the code doesn't have. With `--schema`, the survey also lists code that saves into tables and columns the database no longer has: that fails when it runs, so correct the step and tell the person, since it is a bug people live with today. When the schema holds the procedures too, it lists the ones this code runs that no step has, and what triggers and procedures change that a step doesn't say.

For each possible connection `orbit calls` lists in what you read, ask the person whether that is where it goes. A yes adds the link it gives with `--json`. A no is theirs to record: give them `orbit reject <knowledge-dir> <caller-id> --link depends_on><target-id> --by <them> --reason "<their words>"`.

Tell the person, in this order:

1. what there is to decide, by who it is for
2. what people can do in the app, and how much of it has been read
3. what nothing leads to, and what fails when it runs
4. how many sentences the read-back put right, and whether the tables were checked

Branch `knowledge/read-<app>`, commit, and open a pull request titled "Read: <app>". Say that nothing in `read/` or on code needs a review, and that the questions are what needs people. A map with file and table names in it is as sensitive as the code: keep it where the code may go.

Then offer to build the map (knowledge-publish) so people can answer on the page, or to go through the decisions with whoever they are for (knowledge-interview).

## Never

- Pick a side, or write down an answer nobody gave.
- Set `confirmed`, fill in `reviewed_by`, or run `orbit confirm`, `override` or `reject`.
- Write a reason as if somebody had said it.
- Touch a node's words when a person stands behind them. Raise a decision or a report.
- Copy a password, key, connection string, config value, network address or anybody's personal data.
