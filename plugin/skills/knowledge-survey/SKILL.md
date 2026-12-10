---
name: knowledge-survey
description: Hold a code repository up against the Orbit knowledge map: find the code for use cases and rules the map already names, record the code the map does not know, propose links to knowledge that exists, and turn everything else into questions for a person. Use when someone wants to "scan this repo", "map this codebase", "add this folder to the map", "get started from the code", "see what this repo is for", or prepare an interview about a system nobody has documented. It never invents a use case, persona, objective, rule or concept to explain code.
---

# Knowledge survey

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

A repo is one part of the business, not the center of the map. Code does not justify itself by existing: reading it tells you what it does, never whether the business wants that, who needs it, or whether it is a leftover. So a survey produces three things and nothing else:

1. **Code facts:** code and third-party nodes, their `paths`, the routes they serve and the requests they make, and `depends_on` links you can point at in the source.
2. **Proposed links** from that code to business knowledge **already on the map**.
3. **Questions** for a person about everything the map cannot yet explain.

You never create an objective, persona, use case, rule or concept here. Those come from people, through knowledge-interview. Code that fits nothing on the map stays dark and gets a question. Dark code is an honest answer; a use case made up to cover it is not.

## Start

1. **Find both repos:** the knowledge repo (`orbit.config.yaml` and `nodes/`) and the code repo. Real company code and knowledge never go in the public Orbit framework repo.
2. **Ask who is running the survey** and record their git host username. They are `review.author` on the nodes you write and `raised_by` on the questions: they are committing your reading of the code, and so cannot be the one who later confirms it.
3. **Read the map before the code:**
   ```
   orbit coverage <knowledge-dir>
   orbit survey <knowledge-dir> --code-dir <code-dir> --repo <repo-name>
   ```
   If the map is empty, say so and offer an interview first: fifteen minutes on what the business does and who it is for gives the survey something to attach to. Go on without it if the person prefers; everything will land dark, with questions.
4. **Agree a slice.** One folder, service or feature per session, not the whole repo. In a repo with many projects, narrow the survey to it: `orbit survey <knowledge-dir> --code-dir <code-dir> --repo <repo-name> --under <folder>`. Paths still match against the whole repo, so nothing outside the slice is called gone. The full survey shows what is left, so the next session starts where this one stopped.

**Read narrowly.** Reading code is most of what a survey costs. List the slice's files and search them (for class and function names, validations, thresholds, date and money arithmetic, calls to other services) before opening anything. Open entry points, handlers and the files those searches point to, and read the part that matters, not the whole file. Skip generated code, migrations, vendored libraries, build output and test files unless a question needs one. When the slice is done, stop: write up what you found and open the pull request rather than starting the next slice in the same session.

## Work the survey in its own order

The order is the point: the business first, the code second.

**1. What the map expects and has no code for.** For each use case nothing implements and each rule no code enforces, look for it in this repo. Found: write or extend the code node, and add the link (`realizes`, `enforces`) as `status: proposed`, `evidence: inferred`, with a `note` naming the file and symbol. Not found after a fair look: leave it. It may live in another repo, be done by hand, or not exist.

**2. What the map names that is gone.** Paths that match no file. Don't delete the node. Find where the code went and propose the new `paths`, or raise a question if it has really been removed: a rule may have lost the only thing enforcing it.

**3. Code the map does not know.** For each coherent piece in the slice (a service, a job, a module; not a file):

- Write a code node. The `summary` says what the code does in plain words, with no claim about why: "Recomputes loyalty points every night from the last 90 days of orders", not "Keeps customers engaged".
- Set `repo` and `paths` (globs), and `review.sources` to what you read: `code:<repo>/<path>#<symbol>`.
- Add `depends_on` links to code and third parties you can see it import or name in this repo (a package reference, a typed client, an SDK), with `evidence: observed`.
- Code that never runs on its own gets `library: true`: an include file (`.inc`, or an `.asp` file only ever included, like `inc_dates.asp`), a class library, a COM component. Title code the way developers name it (`inc_dates.asp`, `Bakery.Common`, `TradeDesk/orders`) and put in `also_called` only names people or documents use for it; never make one up. Write one node per library, not per file, and a `depends_on` from each piece of code that builds it in, with `evidence: observed` and the line in the `note` (`<!--#include file="../inc/inc_pricing.asp"--> in standing.asp`, `<HintPath>..\lib\Bakery.Common.dll</HintPath> in RecipeBook.Web.vbproj`). `orbit survey` reads what builds what in for you, before you open any file: its "What builds what in" section lists classic ASP includes, JS and TS imports, pages' scripts and stylesheets, CSS imports, project and DLL references and CreateObject, each with a line to quote in the note; the files other files build in (candidates for `library: true`, with everything that builds each in); packages; files that look like they hold connection details; and a question for everything it can't resolve. It uses no model and prints no file content, so most files never need opening. A web address (`virtual="/includes/…"`, `src="/js/…"`) depends on which folder it points to on the server, which the code can't tell you. When the survey asks ("Which folder is /legal?"), ask the person, record the answer under `web_addresses` in the knowledge repo's `orbit.config.yaml` (`/legal: Legal`, the repo's name, with a comment saying who said it), and run the survey again: it finds that repo as a folder next to the code, so nobody is asked twice. Links through an address are `evidence: stated`; `file=` includes, relative imports and references are `evidence: observed`. A path alias (`@/components`) is set in tsconfig.json or the bundler config: read that one file for it. Packages are nobody's code on the map unless the organization builds them. The reader works on a plain folder; on a copy of code that isn't in git, suggest `git init` and one commit first, so `--strict` has real paths to check and later copies can be diffed. An include that opens a connection holds credentials more often than not: name it from where it is included and never open it for its values. The same file copied into several apps is a question for whoever knows the rule it carries, not two links.
- Record the routes it serves as `endpoints`, each the method and the full path, controller prefix included: `POST /preorders/{orderId}/cancel`.
- Record the requests it makes to other services as `calls`, each with `at` (file and symbol) and `host` (the config key the base address comes from, like `config:Orders:BaseUrl`, or the address when it is written in the code). Leave `host` out rather than guess. When the address comes from config, don't decide which service the call reaches, even if the name makes it look obvious: the host is set per environment and can't be read from the code. Record the call and let `orbit calls` match it (Hand it over, below).
- Then look for what it serves **on the map**. If an existing use case, rule or concept clearly fits, propose the link (`inferred`, with a note). If nothing fits, don't stretch the nearest node to cover it. Leave it dark and ask.

**What the map already says about this code.** When the code you read disagrees with an existing node or a link's note about that code (the note says it averages orders, the code averages deliveries), raise a question that quotes both and names the rule it bears on. A suggestion in your reply isn't enough: nobody reads it after the pull request is merged.

**Dead code inside a mapped folder** (an old copy of a page nothing links to or includes) gets its own code node with no `realizes`, and a question. Don't let a node's `paths` glob fold it into live code, and don't call a slice fully mapped while a question about dark code in it is open.

**4. Things in the code that look like rules.** Validations, thresholds, date and money arithmetic, status transitions, permission checks, special cases for one customer.

- The map has a rule it matches: propose `enforces` with the file and symbol in the note.
- The map has a rule it **disagrees with**: don't decide who is right, and don't record a known-false claim yourself. Ask: "The rule says store local time; `CutoffCheck.IsLate` uses the server clock. Is the rule wrong, or the code?"
- The map has no such rule: ask. "Orders over 500 skip the fraud check (`Risk.cs#ShouldScreen`). Is that a rule, a bug or a leftover, and who decided it?"

## Questions

One file per question in `gaps/<slug>.yaml`:

```yaml
id: gap:orders-over-500-skip-screening
question: Orders over 500 skip the fraud check. Is that a rule, a bug or a leftover, and who decided it?
status: open
about: [implementation:risk-screening]
sources: [code:shop/src/Risk.cs#ShouldScreen]
raised_by: sam
route_to: rosa          # only when you know who would know
```

Write questions a business person can answer without opening the code: say what the system does, in their words, then ask. Merge near-duplicates. Twenty good questions beat two hundred; if a slice raises more than about thirty, the slice was too big or the questions too small.

## Record it

Code nodes follow the same file rules as everything else: `nodes/implementation/<slug>.yaml`, id `implementation:<slug>`; third parties in `nodes/integration/`. Everything you write is `status: proposed`, including links. Never set `confirmed`, never fill in `reviewed_by`, never delete a node someone else wrote.

```yaml
id: implementation:risk-screening
type: implementation
title: Risk screening
status: proposed
summary: Scores each order before payment and holds the ones above a threshold for manual review.
repo: shop
paths:
  - src/Risk/**
endpoints:
  - POST /risk/screenings
calls:
  - call: GET /customers/{id}/history
    at: src/Risk/History.cs#Load
    host: config:Customers:BaseUrl
review:
  author: sam
  sources: [survey:2026-11-15-shop, code:shop/src/Risk/Screen.cs#Score]
links:
  - to: integration:fraudwatch
    type: depends_on
    status: proposed
    evidence: observed
  - to: use_case:check-out
    type: realizes
    status: proposed
    evidence: inferred
    note: Called from CheckoutController.Pay before the charge.
```

If the map has apps, propose `part_of` from each code node to the app it serves (`status: proposed`, `evidence: inferred`, a `note` saying what tied them: a project name, a deployment, a route prefix). Never create an app from code: what an app is called and what people use it for come from people. Don't write servers, databases, `runs_on` or `uses` links either: the same deployment config points at different machines and databases in each environment, so where something runs and keeps its data comes from people or documents. Code that opens a named connection gets a question: "`OrderRepository` opens the `Orders` connection. Which database is that, and what else uses it?" Never open a config file for its values (appsettings, web.config, .env, anything with a connection string): record the key name, never what it is set to. Code that looks like an app nobody has named gets a question: "`src/Portal/` serves pages to outside users under /trade. Is that an app people know by name?"

## Hand it over

1. Run `orbit validate <knowledge-dir>` and fix every error.
2. Run `orbit calls <knowledge-dir>`. It matches the calls on the map against the endpoints on the map, across repos, in either order: this slice's calls against code surveyed earlier, and this slice's endpoints against calls already recorded. For each possible connection that touches this slice, ask the person running the survey whether they know: "Wholesale portal POSTs /preorders to the address in `Orders:BaseUrl`. Preorder API serves POST /preorders. Is that where it goes?"
   - Yes: add the `depends_on` link `orbit calls --json` gives for it (`link`: proposed, `evidence: inferred`, a note naming the call and the endpoint). If they name the config key or address, add it to the target's `hosts`, so later calls to it match without asking.
   - No, it goes somewhere else: record the host on whatever they name, which rules out the wrong match. If that is a service the map doesn't have, write it as code or a third party.
   - No, and they don't know where it goes: that is their call to record, not yours. Give them the command: `orbit reject <knowledge-dir> <caller-id> --link depends_on><target-id> --by <them> --reason "<their words>"`. It adds the link already known false, so the match isn't asked again.
   - They don't know: leave it. `orbit gaps` and `orbit agenda` keep asking, routed to whoever wrote the calling code.
   Calls nothing on the map serves are dependencies nobody has recorded. Ask what serves them; if nobody here knows, they stay on the agenda too.
3. Run `orbit survey` again and show the difference: what is now on the map, what is still dark, how many questions were raised.
4. Summarize for the person, business first: which use cases and rules now have code tied to them, which still have none, what the code does that nobody has explained.
5. Branch `knowledge/survey-<repo>-<slice>`, commit, and open a pull request titled "Survey: <repo> <slice>". Say in the description that every link is a reading of the code and needs someone who knows the area.
6. Offer the next step: `orbit agenda <knowledge-dir>` now carries the questions, and a knowledge-interview with whoever knows the area is how they get answered. The answers, in that person's words, are where use cases and rules come from.
