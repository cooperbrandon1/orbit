# The Orbit model

Orbit records what a team knows as a graph of small YAML files. Every piece of code, every database it keeps data in and every server it runs on traces up to the use cases it delivers, the people those serve, and the objectives they advance. The rules and terms that govern it all sit alongside.

| Layer | Answers | Node types |
|---|---|---|
| Objectives | Why does the business want this? | `objective` |
| Roles | Who needs it? | `persona` |
| Use cases | What do they do? | `use_case` |
| Implementation | How is it built, and where does it run? | `app`, `implementation` (code), `integration` (third party), `server`, `database` |
| Rules and concepts | What must hold, and what do the words mean? | `rule`, `concept` |

Rules and concepts are not the bottom rung. Rules constrain use cases and are enforced by code; concepts are the vocabulary rules are written in. They govern every layer at once.

A map keeps two kinds of knowledge apart, because they are found out in different ways:

| | What it does | What it should do, and why |
|---|---|---|
| Comes from | The code, the logs and the database, read by an agent | People, and documents somebody stands behind |
| Lives in | `read/`, and the code and third-party nodes in `nodes/` | The other nodes in `nodes/`, and the answers in `gaps/` |
| Carries | The day and the commit it was read at | Who said it, when, and who agreed |
| Wrong when | The code changed (`orbit drift`), or it was read badly. Read it again | Somebody says otherwise |
| Reviewed by | Nobody. `orbit survey --strict` holds it against the code | Somebody other than whoever said it |

Where the two disagree, or the code disagrees with itself, one question holds both sides and [a person picks](#what-people-decide). Whatever nobody asks about stays the way the code has it, in a new version too.

"Roles" is the layer's name; the node type is `persona`, so it is never confused with access-control roles.

## Node types

| Type | Required | Useful extras |
|---|---|---|
| `objective` | `summary` | `measure` (how you would know it is working), `owner` |
| `persona` | `summary` | |
| `use_case` | `summary` | `goal` (what the person wants, in their words). How it is done is in its reading (see "What the code does") |
| `rule` | `statement` (one sentence someone could test) | `rationale`, `caveats`, `applies_when`, `owner` |
| `concept` | `definition` | `also_called` (other words people use for it) |
| `app` | `summary` | `also_called` (the other names people use for it), `owner` (who knows the work in it), `hosts` |
| `implementation` | `summary` (what it does, a sentence for each thing) | `repo`, `paths` (globs, used by `orbit affected`), `library` (true for code that only runs inside what builds it in; see "Shared code"), `endpoints`, `calls`, `hosts` (see "Calls between repos") |
| `integration` | `summary` | `endpoints`, `hosts` |
| `server` | `summary` | `hosts` (names it is reached at), `os`, `platform`, `hosting`, `environment` (production, test…), `also_called` (other names people use) |
| `database` | `summary` | `engine` (the product it runs on, like PostgreSQL), `environment`, `also_called` |

Every node also has `id` (`<type>:<slug>`, matching the file `nodes/<type>/<slug>.yaml`), `title`, `status`, `review` and `links`. Free-form `notes` and `owner` are allowed anywhere.

`orbit validate` points out a field Orbit doesn't read, with the one it was probably meant to be. When the slip is in a field that holds a claim back, like `review.evidence` or a link's `status`, it is an error: without it a guess reads as something a person said, or a known-false link is followed. Fields of your own start with `x-` (`x-short`), at any level. Orbit keeps them, never reads them, and doesn't ask for a review when they change.

A concept's definition comes along with whatever uses its name. `orbit context` looks for each concept's title and its `also_called` names in the text it hands over (the use case, its steps, the rules on it) and adds the definitions, so terms need no links of their own. The links to a concept say more than that a word appears: a rule is `about` it, code `implements`, `reads` or `writes` it.

An app is what a user would name: the Trade desk, the online shop, the driver app, an API outside developers call. People say app, system, site, portal or API for the same idea, so a node has one title and lists the other names in `also_called`, which search matches as well as the title. A name only engineers use (a service, a worker, a queue processor) is code that is `part_of` an app. Apps group use cases and code sideways: one app holds many use cases and many pieces of code, a use case can happen in several apps, and the why chain still runs from code straight to the use case it realizes, so apps never change coverage or the "why" sentences. A knowledge repo that says "System" can rename the type in its config (`types: [{ id: app, layer: implementation, label: System, plural: Systems, required: [summary] }]`); the map and the CLI use that word. Apps are optional.

A server is a machine or hosting service that apps and code run on: a VM, a box in an office, a cloud web host. Code and apps `runs_on` it. The link points down, so a server sits under what runs on it: its "why" sentences read up through the code ("Office server runs Nightly cleanup job, which delivers …"), `orbit trace` from a server reaches the people a patch or an outage would touch, and `orbit servers` lists every server with the apps and code on it. An app counts as on a server when it runs there itself or when code that belongs to it does. Link the app when nobody has mapped its code yet. Servers come from people and documents, never from a survey: the same deployment config points at different machines in each environment. A repo that says "Host" or "Machine" can rename the type in its config. Servers are optional; once a map has one, `orbit gaps` asks where each app runs and what runs on each server. What a server is: any name will do for the title, a made-up one included, and `also_called` holds the rest; `hosts` lists names it is reached at (`web-01.bakery.example`), never a network address; `os` its operating system ("Linux"); `platform` what it runs apps on, a line or a list ("nginx", "Node"), both without versions; `hosting` where it lives and who provides it ("Rented VM, CloudCo"); `environment` which one it serves. These are the server's own, not what is deployed to it: the version of an app on a server changes with every deploy, and the deploy pipeline already knows it. A server's `hosts` count for the code and apps that run on it, so `orbit calls` can tie a request to the server it reaches (see "Calls between repos").

A database is where apps and code keep their data: one node per logical database ("Orders database"), not per table and not per instance. The instance is a server, so one database server can hold many databases and a patch to it still reaches all of them. Apps and code `uses` a database, and a database `runs_on` a server. Like `runs_on`, `uses` points down: a database sits under everything that uses it, so its "why" sentences read up through the code ("Orders database is used by Preorder API, which delivers …"), `orbit trace` from a database reaches everyone a schema change or an outage would touch, and `orbit databases` lists each one with the apps that share it. An app counts as using a database when it uses it itself or when code that belongs to it does; link the app when nobody has mapped its code. Tables are not modeled: they change too often to keep current by hand. Databases come from people and documents, never from a survey: which database a connection reaches is set in config, per environment, and config files hold secrets (see "What stays out of a map"). Once a map has a database, `orbit gaps` asks what uses one nothing is linked to and, when the map has servers, where it runs. In System, a database sits outside the server rings beside the apps that share it; when it goes down, the code that uses it goes with it, so its apps lose that part, and an app linked to it directly goes down whole, since nobody has said which parts of it need it.

## Shared code

Some code never runs on its own: an include file in a classic ASP site, a class library, a COM component. It runs inside whatever builds it in, so a bad change to it breaks every app that does, and porting it means porting it for all of them. Mark it `library: true`. The code that builds it in links to it with `depends_on`, as with any dependency; a survey writes those links from the include and reference lines it can point at (`<!--#include file="…"-->`, a `ProjectReference`, `Server.CreateObject("…")`), with `evidence: observed` and the line in the `note`.

The apps that build a library in are the apps whose code reaches it through `depends_on`, passing only through other libraries, plus the app it belongs to (`part_of`). Code another app serves over a call is that app's, not built in, so it is never counted this way. A library two or more apps build in is **shared code**:

- In System it is detail, like a use case: drawn only while lit, when an app that builds it in is picked or when it is picked from the Shared code list, on a circle between the server rings and the third parties. Its switch reads "If it breaks": everything that builds it in is hit as its own footprint, not one call away, and those apps are half filled. An app going down doesn't take its libraries down with it, since the other apps run their own copies.
- `orbit shared` lists each piece with the apps that build it in (directly, or only through another library), the app it belongs to when other apps reach into it, what it builds in, calls and keeps data in, and its known-false links. It ends with a port order: a library comes after everything it builds in, and libraries that build each other in are moved together. These are facts to read, not a score.
- A database a library uses is shared by every app that builds the library in (`orbit databases`).

A library has no server of its own; `validate` warns about a `runs_on` from one. An include reached by its address on the web server (`<!--#include virtual="/includes/inc_dates.asp"-->`) depends on which folder that address points to, which is server config: a survey raises a question until someone says, then writes the link with `evidence: stated`. Code copied into several apps rather than shared is a question too ("fnGetTier() and PriceTierCalculator both work out the tier: do they agree?"), routed to whoever knows the rule.

The file-by-file include graph is not kept on the map. It changes with every edit, and a stale one looks like fact. The map keeps one code node per library and the links between pieces of code, which is what blast radius and port order need.

## What the code does

A use case says what someone comes to get done. Its reading says how, step by step, as read from the code: `read/<use-case-slug>.yaml`, one file for each use case.

```yaml
of: use_case:place-standing-order
read: 2026-12-24                 # the day the code was read
commits:
  TradeDesk: "3f2a9c1d20"        # and the commit, for each repo that has one
nothing_in: [app:kitchen-display]  # apps whose code was read and that don't do this
steps:
  - id: set-up
    app: app:trade-desk          # needed when the use case happens in more than one app
    title: Set up the order
    person: Picks a bread, how many loaves a week and a delivery day, and saves.
    system: Shows the account's tier and prices, saves the order and starts it the next day.
    code:
      - code:TradeDesk/orders/standing.asp
      - code:Includes/inc_dates.asp#GetNextBakeDay
    reads: [trade-desk-db.tblProducts, trade-desk-db.tblPrices]
    changes: [trade-desk-db.tblStandingOrders]
    calls: [integration:mailpost]
    at: [/tradedesk/orders/standing.asp]
  - id: change-or-pause
    app: app:trade-desk
    title: Change or pause it
    when: something about it has to change
    code: [code:TradeDesk/orders/edit.asp]
traffic:
  - source: Web server logs, office server
    from: 2026-11-01
    to: 2026-11-30
    counted: sessions            # sessions, visits or requests
    app: app:trade-desk
    steps: { set-up: 212, change-or-pause: 97 }
    arrives_from: { Trade desk sign-in: 171 }
```

- **Nobody writes in `read/` by hand.** Reading the code again replaces the file, so what people said is kept somewhere else and never touched by it. `orbit diff` lists what was read again and asks nobody to review it. `orbit init` marks the folder as generated, so GitHub folds it in a pull request.
- **The order in the file** is the order people go in. A step with **`when`** only happens sometimes; the words read on from "When".
- **`person`** is what the person does, from their side; **`system`** is what happens in answer.
- **`code`** is every file the step runs, with the function when a file holds several. Code a step runs delivers the use case, so nobody links the two as well. A library doesn't: it is reached through the code that builds it in.
- **`reads` and `changes`** name tables, each after its database: `trade-desk-db.tblTiers`. The names come from the code, so they are kept current by reading it again. A table is not a node.
- **`calls`** is a third party or other code on the map, or a plain name for something nobody has placed yet.
- **`at`** is the address without the site's name or anything from the `?` on, which is often about a person.
- **Step ids stay the same** when the code is read again and it is still the same step. Counts and test results are tied to them.
- **`traffic` is an observation.** It always carries its source and the days it covers, so an old count can't pass for a current one. No traffic is not proof nobody does it: a yearly job falls outside a month of logs. A log shows the page and not the button, so when several steps share an address the count is for all of them, and the page says so.

`orbit survey --strict` fails when a reading names a file, a function or a table that isn't in the code. With `--schema <database>=<file>`, a list of the tables and columns the database really has, `orbit survey` also finds code that saves into something that was dropped: it fails when it runs, and the code alone doesn't show it. `orbit drift` lists the use cases to read again.

A use case's page draws the steps down the middle, with the code they run and what they call on one side and the tables on the other. Point at a step to see what it uses, or at a file or table to see which steps use it.

Maps from before readings had `steps` and `traffic` on the use case. They still load, validate and draw, and a reading takes their place for the apps it covers. A step a person described, where no code can be read, still goes there, and is part of what a review of the use case covers.

Tests stay off the map; a test can name the use case and step it covers. `orbit viz --results` shows what they last said beside each use case, from a file of its own ([Test results](commands.md#test-results)).

## What people decide

The code can go against what somebody said, and two apps can do the same thing differently. That is one question with both sides, and a person picks:

```yaml
id: gap:standing-change-starts
question: When does a change to a standing order start?
category: business
status: open
about: [rule:standing-changes-after-cutoff]
options:
  - says: After the next cutoff          # what the rule says now
    code: [code:bakery-orders/src/Wholesale/Portal/StandingOrderChange.cs#EffectiveFrom]
  - says: Straight away
    code: [code:TradeDesk/orders/edit.asp]
    rule: A change to a standing order starts straight away.
route_to: rosa
raised_by: sam
```

- **An option with no `rule`** is what the rule in `about` says now, so whoever said the rule stands behind it. The others say what the rule would become. With no rule on the map yet, every option has one, and picking it writes the rule.
- **`said_by`** names who said a side when it isn't a rule: `[priya@2026-10-16]`, or a document. **`more`** is a line on what a side means for people.
- **It comes up** on every step that runs the code in question, on that use case's page and in `orbit context`. When somebody has given their word on a side, only the code that goes against it asks. An app in `about` keeps the question to that app.
- **`orbit validate` refuses a side no step runs.** Old apps are full of routines nothing leads to, and asking somebody to settle a difference that isn't one costs their trust.

`orbit answer <question> --by <person> --option <n>` writes the answer down: who, the day and why, on the question. When it changes the rule, the rule gets the new words and that person as its author, and the side that leaned on the old words keeps them, with who said them. `--says` is for neither side, in the person's own words.

```yaml
status: answered
answer: { option: 1, why: Late sales belong to the night they were made on., by: priya, on: 2026-12-09 }
```

**Known false is what comes out of that:** the code on a side nobody picked has it wrong. `orbit context`, `orbit affected`, `orbit parity` and `orbit shared` say so first, with who decided, so an agent doesn't copy it. Something people believe that isn't true can be recorded as known false too, with a node or a link (`status: contradicted` and the reason).

**Why** the business wants a use case is an objective it advances, or a reason somebody gave. When there is neither, an agent guesses from the code and a person says yes or puts it right:

```yaml
id: gap:why-schedule-staff
kind: why
question: Why build the week's shifts from the bake plan?
guess: So nobody is paid to bake on a day with nothing to bake.
notes: There's only a bake shift when something is planned.     # what it was guessed from
status: open
about: [use_case:schedule-staff]
```

`--yes` records `agreed: true`: a yes to somebody else's words, which is weaker than their own (`--says`). Both are shown as what they are.

`orbit answer` records what a person said, as an interview does. It confirms nothing, and an agent runs it only on an answer the person has just given. People can also pick on the map's page. A page opened from a file can't write to the repo, so what they pick stays in their browser until they copy it out, and `orbit answer --from <file>` writes the whole block down.

A plain question that reading the code settles ("does the cutoff move on holidays?") is answered with `says` and `code` in place of `by`.

## One use case after another

Work carries on from one app into the next: a wholesale buyer sets up a standing order in the Trade desk, and a driver delivers it from the Driver app. `comes_after` records that, from the later use case to the one it starts from.

```yaml
# Follow a delivery route (Driver app)
links:
  - to: use_case:place-standing-order     # Trade desk
    type: comes_after
    status: proposed
    note: The stops on a run are the week's standing orders for that day.
```

- Link it when the later one needs something the earlier one leaves: a saved order, a status, a number somebody was given. What people usually do next isn't enough.
- Link to the one right before. Orbit follows the chain from there.
- The same thing done in two apps is one use case with steps for each (`app` on a step). Work that carries on in another app is a second use case, linked back to the first.
- `orbit validate` refuses a use case that ends up after itself.

`orbit context` lists what comes before a use case, in the order it happens, and what comes after it, in whatever app. `orbit affected` lists the use cases that start from what a change touches, since they can break without calling the changed code. A use case's page shows both. The links also say what has to be run first to try a later use case out.

They are sideways: what happens next gives a use case no reason to exist, so they change no coverage figure and no "why" sentence. System and the blast radius don't use them.

## Shared data

Two apps can depend on each other without either calling the other: one writes the standing orders, the other reads them. `uses` says they share a database, which is true of apps that have nothing in it in common. `reads` and `writes` say what they share.

```yaml
# TradeDesk/orders
links:
  - to: concept:standing-order
    type: writes
    status: proposed
    evidence: inferred
    note: standing.asp inserts into tblStandingOrders; edit.asp updates it.
```

- The link goes to the concept the data is about. Tables are in the readings, where each step names the ones it uses.
- `writes` covers adding, changing and deleting. Code that reads and writes the same data gets `writes` only, unless different files do each. Then both links are there, each with its files in `at`.
- Link the app when nobody has mapped its code.

`orbit data` lists each kind of data with what writes and reads it, **grouped by database**, worked out from the `uses` links of the code and of the libraries it builds in. An old app and its replacement can both write standing orders and share nothing, because each keeps its own copy. Data written in more than one database is pointed out, since a rewrite has to decide what happens to both. Code with no database recorded is listed apart.

`orbit affected` lists what else reads or writes the data a changed piece of code writes, in the same database or where the database isn't recorded. `orbit context` gives an agent the same, and `orbit gaps` asks what writes data that something reads and nothing on the map writes: often a component or a stored procedure nobody could see into.

Both links are sideways. Sharing data with code that serves someone doesn't give code a reason to exist, so they change no coverage figure and no "why" sentence. System doesn't draw them.

## What stays out of a map

Orbit is filled in by talking to an AI model, and agents read the map for context, so everything in a knowledge repo passes through AI tools. Check the map against your organization's AI policy and data classification before you start, and put the knowledge repo, and the AI account that works on it, where that policy allows. What usually stays out, whatever the policy says:

- Secrets: passwords, keys, tokens, connection strings, and the config files that hold them. A survey records config key names (`config:Orders:BaseUrl`), never values.
- Personal data and anything a contract restricts.
- Security details: network addresses and layouts, firewall rules, versions of what a machine runs, missing patches, vulnerability and audit findings.

`orbit validate` checks the text of every node and question. A network address, or anything that looks like a password, key or connection string, is an error that names the field and never repeats the value. A version in a server's `os` or `platform` or a database's `engine` is a warning. It reads patterns, so it catches what is recognizable, not everything; it doesn't read `transcripts/` or `sessions/`.

What is left is worth having: a server's name, what it is for, what runs on it, where it lives and which environment it serves. The name can be an alias the team agrees on, with no record of what it stands for. Names and links are enough to answer what runs where, which apps share a database, and who a change or an outage reaches. Every field that describes a machine is optional. Without `hosts`, `orbit calls` can't tie a request to the server it reaches; it asks instead.

Commands about one node (`trace`, `context`, `blast`) take its id, its title or anything in `also_called`: `orbit blast "back office PC"`. When two nodes share a name, the command lists both and asks for the id.

Rules and concepts are separate types on purpose. A concept says what a word means ("Order cutoff: a store's daily time after which new orders go to a later bake"). A rule says what must hold ("An order placed after cutoff goes to the following bake day"), why, and when it doesn't. Rules are what code enforces and what requirements conflict with; definitions rarely change.

## Link types

Links live on the node they start from. "Up" means toward people and objectives.

| Link | From | To | Up is |
|---|---|---|---|
| `advances` | use_case | objective | the objective |
| `serves` | use_case | persona | the persona |
| `refines` | use_case | use_case | the broader use case |
| `comes_after` | use_case | use_case | sideways |
| `realizes` | implementation | use_case | the use case |
| `constrains` | rule | use_case | the use case |
| `enforces` | implementation | rule | the rule |
| `about` | rule | concept | the rule (concepts sit beneath the rules written in them) |
| `implements` | implementation | concept | the concept |
| `depends_on` | implementation | implementation, integration | the code that depends |
| `relates_to` | concept, rule | concept, rule | sideways |
| `happens_in` | use_case | app | sideways |
| `part_of` | implementation | app | sideways |
| `runs_on` | app, implementation, database | server | the app, code or database (servers sit beneath what runs on them) |
| `uses` | app, implementation | database | the app or code (databases sit beneath what uses them) |
| `reads` | app, implementation | concept | sideways |
| `writes` | app, implementation | concept | sideways |

A link has `to`, `type`, and optionally `status` (proposed when left out), `note` and `evidence` (`stated`, `observed`, `inferred`). On an `enforces` link the `note` says in plain words what the code does, because it is what the rule's page shows.

A link from code can say which of that code's files it is true of, in `at`, from the top of the repo:

```yaml
# TradeDesk/orders: three pages, and only one of them shows prices
links:
  - to: implementation:inc-pricing
    type: depends_on
    status: proposed
    at: [orders/standing.asp]
  - to: concept:standing-order
    type: writes
    status: proposed
    at: [orders/standing.asp, orders/edit.asp]
  - to: concept:standing-order
    type: reads
    status: proposed
    at: [orders/confirm.asp]          # src/Risk.cs#Load names one function in a file
```

Left out, the link is true of all of them. `orbit validate` checks that each file is in the node's `paths`, and `orbit survey --strict` that it is still in the code. Adding or changing `at` leaves the node's review alone.

## Status and trust

| Status | Trust word | Means |
|---|---|---|
| any, on code and third parties | Read from the code | True of the code on the day it was read, and no sign that it is right |
| `confirmed` | Reviewed | Confirmed by someone other than its author, with a source |
| `confirmed` + `review.bypass` | Single source | Confirmed on one person's word, with the reason that is enough. With `review.stamp`, an override |
| `proposed` | Unreviewed | Recorded, not yet checked |
| `proposed` + `review.evidence: inferred` | Inferred | Worked out from code or documents by an agent; nobody has said it |
| `stale` | Needs re-check | Was confirmed; may no longer be true |
| `contradicted` | Known false | Recorded as wrong, with the reason |

```yaml
review:
  author: rosa                 # who the knowledge came from
  reviewed_by: [jon]           # who confirmed it; never the author
  sources: [interview:2026-10-14-rosa, code:bakery-orders/src/Orders]
  bypass: Rosa is the only person who plans bakes.   # only for single-source knowledge
  verified_at: 2026-10-20@3f2a9c1d20   # the day it was checked against the code, and the commit that was read
```

### Inferred knowledge

A map of a system nobody documented starts from its code. The people, use cases and rules an agent reads there go on the map as **Inferred**: `status: proposed` with `review.evidence: inferred`, and every place they were read from in `review.sources`. An import can do the same with what documents imply, objectives included. An objective never comes from code.

Inferred says that nobody has said it. It isn't a list of things to approve:

- A rule read from the code ("a preorder over 200 items needs a store manager's approval") stays as it is, in a new version too, unless somebody says otherwise. If something contradicts it, that is something to decide.
- It counts as read, never as anything a person stands behind: `orbit coverage` counts it in what has been read and leaves it out of what is reviewed. A path through it carries the word, and `orbit context` tells agents never to repeat it to someone as how the business works.
- `orbit agenda` lists what is worth going over while somebody is sitting down anyway, best supported first: the number of separate documents, plus code once.

It becomes a person's word only when a person says it:

- `validate`: inferred knowledge must cite its sources and stay proposed (or known false, once someone rejects it). An objective can't be inferred from code alone. A node with an interview or session source is warned that it isn't inferred any more.
- `orbit confirm` refuses inferred knowledge: someone who knows says it in their own words first, in an interview or with `orbit override`. `orbit reject` records a wrong guess as known false, so nobody infers it again.
- `orbit diff` refuses a change that takes `review.evidence: inferred` off without a new `interview:`, `session:` or `answer:` source or a new stamp.
- `orbit merge` keeps what a person stated over what was inferred.

`review.sources` entries are plain strings with a kind in front: `interview:<session>`, `session:<YYYY-MM-DD>-<slug>` for something a person said while working with an agent, `answer:<question>@<YYYY-MM-DD>` for what they said when they settled that question, `code:<repo>/<path>#<symbol>`, `survey:<date>-<repo>`, and `doc:<where>#<section>@<YYYY-MM-DD>` for a document, the date being the day it was last edited. A document on the web is recorded by its full address, and a PDF page as `#page=<n>`, so the map links to it: `doc:https://example.com/guides/ordering-guide.pdf#page=12@2025-03-01`. Every page on the map lists its sources under "Where this came from", and `orbit validate` warns about a proposed objective, persona, use case, rule or concept with none. Unreviewed knowledge whose only sources are documents is shown with that date ("Unreviewed, from a document last edited 2023-02-14") and listed by `orbit gaps` for a double-check, oldest first. There is no stored confidence score: the trust words say who has vouched for a claim, and the sources say where it came from and how old it is. Inferred knowledge adds how many separate sources it was read from (see "Inferred knowledge" below), counted from `review.sources`, never written down as a number.

`review.stamp: { by, on }` records one person's call on a node: on confirmed knowledge, an override (`by` is then the author, and `bypass` holds the reason; no other source is needed); on known-false knowledge, who rejected it. A link can carry a `stamp` too, saying who confirmed or rejected it. See "Calls a person makes" below.

A contradicted link needs a `note`; a contradicted node needs `notes`. Known-false links, and links to known-false nodes, are never followed when tracing: nothing is justified through something recorded as wrong. They are shown first everywhere.

## Review rules

`orbit validate` checks a snapshot:

- Every reading is of a use case on the map, has its day, and names databases, apps and code that are there. Every question with sides has two that differ, code behind them that people can reach, and an answer with a name and a day once it is answered.
- Confirmed knowledge has an author, at least one source, and either a reviewer who is not the author or a `bypass` reason.
- The author is never a reviewer.
- A link can be confirmed only on a node whose own review is recorded.
- Ids, file names, required fields, link types and their endpoints are all valid.

`orbit diff --base <ref> --actor <user>` checks a change:

- What was read from the code, in `read/` or on code and third parties, needs no review. It is listed as read.
- New knowledge arrives as proposed. Nobody confirms their own knowledge, and nobody adds themselves as a reviewer.
- Confirming needs a new reviewer who is not the author. It may be the person making the change only when the change does nothing else to that node (a confirm from the page).
- A stamp, on a node or a link, names the person making the change. Editing overridden knowledge needs a new call, a new reviewer, or a step back to proposed.
- A substantive edit to confirmed knowledge (its title, summary, statement, definition, goal, measure, rationale, applies_when, caveats, the steps a person described, any fact about a server or a database, or its links) needs a new independent review, or the status goes back to proposed.
- A proposed link beside the up/down chain, like another app a use case happens in (`happens_in`) or the use case it starts from (`comes_after`), leaves the review of the node alone and is listed as new.
- Deleting confirmed knowledge is flagged: record it as contradicted instead.

With `--approved-by <user,user>` (the people who approved the pull request on the git host), every newly named reviewer must be among them. The approval is the review; `reviewed_by` records it. Without the flag, as on a laptop, the name is taken on trust.

### Calls a person makes

Besides [picking a side](#what-people-decide), a person can make three calls on what somebody said without a pull request, each one commit in their own name. None of them works on code, which is read and has nothing to confirm; `reject --link` on code records that it doesn't call what a match says it does.

| Call | Command | Result | Trailer |
|---|---|---|---|
| Confirm | `orbit confirm <id> --by <user> [--link <type>><to>]` | Added to `reviewed_by` (a link: confirmed and stamped). Reviewed | `Reviewed-by` |
| Override | `orbit override <id> --by <user> --reason "…" [--set <field>=<text>]` | New words; they become the author; `bypass` and `stamp`. Single source | `Overridden-by` |
| Reject | `orbit reject <id> --by <user> --reason "…" [--link <type>><to>]` | `notes` (a link: `note`) and `stamp`. Known false. A link that isn't there yet is added already known false, so a match nobody drew stops being proposed | `Rejected-by` |

Anyone signed in can make any of them; the name on the call is what it is worth. Each command writes the node's file, prints the commit message and lists who had vouched for what was overridden or rejected, so they can be told. A confirm is refused for your own claim and for one with no source; an override sets only the words of a claim (title, summary, statement, definition, goal, measure, applies_when, rationale), never code facts. A peer's confirm on an override makes it Reviewed. CI checks such a commit with `orbit diff --base HEAD~1 --actor <commit author> --approved-by ""`.

Reviewer names are the usernames people use on the git host, so the actor in CI and the names in YAML match.

`review.verified_at` on code is the day it was read and, after an `@`, the commit: `2026-12-20@3f2a9c1d20`. A reading has the same two as `read` and `commits`. A survey writes them, and `orbit survey` prints it for the copy it is looking at. `orbit drift` compares that commit with the code you give it. It lists the use cases to read again first, then the code that isn't the same, with the rules that rest on it and the steps in the files that changed. With only a day, it looks for commits made after that day. Code with neither is listed as not compared, and a folder with no git history has nothing to compare with, so commit old code as it stands before you survey it. Nothing is written: `stale` is still set by a person.

When an app has two copies, like production and a staging site that has moved ahead of it, keep both in one repo: production as the first commit, staging on a branch from it. The commit on a claim then says which copy it was read from.

- `orbit drift --code-dir <production> --repo <name>` lists what was read from staging and is different in production.
- `orbit affected --from-git <production branch> --code-dir <staging> --repo <name>` lists the use cases and steps that staging's changes touch.

## Gaps

A question is a file in `gaps/`. It is a plain one like this, one with [sides to pick from or a guess at why](#what-people-decide), or a [report](#reports):

```yaml
id: gap:holiday-cutoff
question: Does the cutoff move earlier on holidays when a store closes early?
category: business      # or technical: who can answer it
status: open            # or answered
route_to: rosa
about: [rule:late-orders-move-to-next-bake]
raised_by: sam
sources: [code:bakery-orders/src/Orders/Cutoff.cs#IsLate]   # optional: where the question came from
```

`category` says who can answer:

- **business**: how people work and what the business wants. Who reads the Monday report, what happens next, is that limit a rule.
- **technical**: how it is built and where it runs. Which site serves which app, which folder an address points to, whether two repos are one app.

A question that needs both people is written as two. Left out, the side comes from what the question is about when that settles it: anything about a persona, objective, use case, rule or concept is business, and anything only about servers, databases and third parties is technical. Code and apps settle nothing, so a question about those alone is listed as "Not sorted yet" and `orbit validate` warns about it.

Name the person who knows the work in an app as its `owner`, and every business question about its use cases, steps, rules and terms goes to them unless the claim names someone itself. When a claim is in two apps with different owners, nobody is picked.

`orbit gaps` lists what somebody is waiting on, by side, business first: what to decide, the guesses at why, reports, open questions, and the ones the map's shape raises (code nobody's work leads to, use cases and apps nobody has found the code for, requests nothing serves, rules no code follows). It says who each side's questions go to. `--category` gives one side and `--for <person>` one person (theirs, and the ones nobody is named for). `orbit agenda` takes the same two and adds what is worth going over with somebody who is already there: rules nobody else has agreed with, claims from old documents, what was worked out from the code. The map's Questions page has the first list, by who each decision is for, and `#questions/<name>` on the end of its address shows one person only theirs.

### Reports

A report is a gap someone files when they find, during real work, that the map doesn't match what is true: an agent reads a rule that says two-hour windows and then sees a page that promises 90 minutes, or a person corrects an agent mid-task.

```yaml
id: gap:delivery-window-length
kind: report                # default is question
question: Is the promised window still two hours, or did it change to 90 minutes?
category: business
found: The order tracking page tells customers their delivery arrives within a 90-minute window.
status: open
about: [rule:promise-two-hour-windows]
raised_by: sam
route_to: rosa
sources: [session:2026-11-20-tracking-page-copy]
```

A report needs `found`, `about` and at least one source. It changes no status and no trust word: the node keeps what it says until a person decides. Until then `orbit context` shows it right after the known-false claims, and `orbit gaps` and `orbit agenda` list it near the top of its side.

Reports come from work (an agent sees the map and a page disagree, or a person corrects an agent) and from interviews: a speaker who disagrees with a node someone else stands behind is asked whether to raise it or leave the map as it is, and raising it writes a report routed to that person. A speaker correcting their own node just edits it. Nobody's disagreement records someone else's claim as known false.

The person a report is routed to, or the node's owner or author, settles it one of three ways: the map is right (say why in `notes`, mark it answered); the map is wrong and they say what's right (edit the node, a substantive edit, so it goes back to proposed if it was confirmed); or the map is wrong and nothing replaces it (`orbit reject`, which records it as known false under their name). Anyone else adds what they know to `notes`, and the report stays open.

When a person corrects an agent with something new rather than something that contradicts a node, the agent proposes it as knowledge with that person as `review.author` and a `session:` source. A session source is a person's word, like an interview: unreviewed knowledge that has one doesn't show a document's date.

## Calls between repos

Code in one repo often calls code in another over HTTP, and nothing in either repo says so outright: the caller builds a path and takes the base address from config, set per environment. Orbit keeps each side as a fact about its own code and treats the connection as a question.

```yaml
# Preorder API, in bakery-orders
endpoints:                       # the routes it serves: method and full path
  - POST /preorders
  - GET /preorders/{orderId}/status
hosts:                           # addresses and config keys a person said point at it
  - orders.bakery.example
  - config:Orders:BaseUrl

# Order tracking page, in bakery-web
calls:                           # the requests it makes
  - call: GET /api/preorders/{id}/status
    at: src/Web/Tracking/StatusClient.ts#fetchStatus
    host: config:ORDERS_BASE_URL # where the base address comes from; left out when unknown
```

A survey writes `endpoints` and `calls` from the code (a call can also be a plain string, `GET /orders/{id}`). `hosts` comes from a person, in an interview or when answering a question about a call; it can sit on the code, the third party or the app the code is part of. Third parties have `endpoints` and `hosts` too, so a call to an outside API can be matched the same way.

`orbit calls` matches every call against every endpoint on the map, whichever repo was recorded first. A call matches an endpoint when the method is the same and the paths line up segment by segment: a parameter in the endpoint (`{orderId}`, `:id`) takes anything, a value the caller fills in only fits a parameter, and leading segments the endpoint lacks (`/api`, `/v2`) are taken as part of the base address when the rest still matches a word. It gives reasons, not a score:

- **Possible connections:** a match with no `depends_on` between the two yet. One is listed when the call's host is in the target's `hosts`, when the host sounds like the target's name, its repo or its app, or when the path shares at least two telling words (not `api`, a version, or a route every service has, like `/health`). A host recorded for other code rules a match out.
- **Calls nothing on the map serves:** a dependency on something nobody has recorded.
- **Too common to match:** a call that matches only on a common route and has no host. Adding the host makes it matchable.
- **Already on the map:** the call is covered by a `depends_on` link. A known-false `depends_on` is a match someone rejected, and is never asked again.

A possible connection is a question, not a link. `orbit gaps` and `orbit agenda` ask it ("Does Wholesale portal call Preorder API?"), routed to the owner or author of the calling code, and so do calls nothing serves ("What serves GET /stock/{sku}?"). When someone says yes, the skill writes the `depends_on` link `orbit calls --json` gives: proposed, `evidence: inferred`, with a note naming the call and the endpoint. A person who says how a call is reached adds a `host`, which settles later matches without asking. A person who says no records it with `orbit reject <caller> --link depends_on><target> --reason "…"`, which adds the link already known false.

`orbit affected` lists the code that depends on a change, following `depends_on` links back in any repo, with the requests each makes to the changed code and whether the link has been reviewed. That is the blast radius of a change, as far as the map knows it: code that isn't on the map, or calls nobody has recorded, are outside it.

## Written twice

When many people add to a map, one thing gets written under two names, and two rules get stated that can't both hold. A person decides which; Orbit finds the candidates, asks, and records the answer on the nodes themselves.

`orbit similar` lists pairs of the same type that may be one thing, with reasons a person can check (their titles share a word, their descriptions overlap, they are linked to the same use cases), and rules on the same use case or concept to read together. With `--base <ref>` it only lists pairs that include something the change added or edited. It gives reasons, not a score, and over-reports on purpose: the knowledge-reconcile skill reads each pair before asking anyone.

The answer is recorded in one of two ways:

```yaml
# On the node that was kept, after someone said "same". `orbit merge <old> <kept>` writes it.
replaces:
  - id: persona:wholesale-customer
    title: Wholesale customer
    text: A café that orders bread every week on account.   # the old node's summary, so nothing is lost
    by: rosa                                                # who said they are the same
    on: 2026-11-21

# On both nodes, after someone said "different". `orbit distinct <a> <b> --reason ...` writes it.
distinct_from:
  - id: persona:wholesale-customer
    reason: Buyers are restaurants on account; customers are cafés on a standing order.
    by: rosa
```

A merge moves every link and question from the old id to the kept node, adds the old node's links and sources to it, and deletes the old file. Links keep their own status; a merge confirms nothing. It refuses to merge across types, to merge something recorded as known false, and to merge reviewed knowledge into unreviewed knowledge (keep the reviewed one). A link or question that still names a merged id fails `orbit validate` with the id to use instead. Pairs recorded as `distinct_from` are never suggested again.

`orbit diff` reports a merge as `merged`, not as a deletion, and does not count moving a link onto the kept node, or the kept node taking over the old one's links, as a substantive edit. Merging reviewed knowledge needs an approval of the pull request from someone other than the person making it, when approvals are known (`--approved-by`): that approval is the decision that the two are the same.

## Extending the model

A knowledge repo can add node and link types in `orbit.config.yaml` without forking the framework:

```yaml
name: Example Bakery
types:
  - id: event
    layer: use_cases
    label: Event
    plural: Events
    required: [summary]
links:
  - id: triggers
    from: [event]
    to: [use_case]
    up: forward
    verb: trigger
review:
  require_source: true
  require_reviewer: true
web_addresses:          # which repo each web address on the server points to, as a person said
  /includes: Includes
```

A type's `layer` is one of `objectives`, `roles`, `use_cases`, `implementation` or `rules_and_concepts`; it decides where the type sorts on the map. Left out, it is `use_cases`. The older ids `behaviors` and `terms` still load, with a warning to rename them; anything else is an error.
