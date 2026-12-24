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

"Roles" is the layer's name; the node type is `persona`, so it is never confused with access-control roles.

## Node types

| Type | Required | Useful extras |
|---|---|---|
| `objective` | `summary` | `measure` (how you would know it is working), `owner` |
| `persona` | `summary` | |
| `use_case` | `summary` | `goal` (what the person wants, in their words), `steps` and `traffic` (see "Steps and traffic") |
| `rule` | `statement` (one sentence someone could test) | `rationale`, `caveats`, `applies_when`, `owner` |
| `concept` | `definition` | `also_called` (other words people use for it) |
| `app` | `summary` | `also_called` (the other names people use for it), `owner` (who knows the work in it), `hosts` |
| `implementation` | `summary` | `repo`, `paths` (globs, used by `orbit affected`), `library` (true for code that only runs inside what builds it in; see "Shared code"), `endpoints`, `calls`, `hosts` (see "Calls between repos") |
| `integration` | `summary` | `endpoints`, `hosts` |
| `server` | `summary` | `hosts` (names it is reached at), `os`, `platform`, `hosting`, `environment` (production, test…), `also_called` (other names people use) |
| `database` | `summary` | `engine` (the product it runs on, like PostgreSQL), `environment`, `also_called` |

Every node also has `id` (`<type>:<slug>`, matching the file `nodes/<type>/<slug>.yaml`), `title`, `status`, `review` and `links`. Free-form `notes` and `owner` are allowed anywhere.

`orbit validate` points out a field Orbit doesn't read, with the one it was probably meant to be. When the slip is in a field that holds a claim back, like `review.evidence` or a link's `status`, it is an error: without it a guess reads as something a person said, or a known-false link is followed. Fields of your own start with `x-` (`x-short`), at any level. Orbit keeps them, never reads them, and doesn't ask for a review when they change.

A concept's definition comes along with whatever uses its name. `orbit context` looks for each concept's title and its `also_called` names in the text it hands over (the use case, its steps, the rules on it) and adds the definitions, so terms need no links of their own. The links to a concept say more than that a word appears: a rule is `about` it, code `implements`, `reads` or `writes` it.

An app is what a user would name: the Trade desk, the online shop, the driver app, an API outside developers call. People say app, system, site, portal or API for the same idea, so a node has one title and lists the other names in `also_called`, which search matches as well as the title. A name only engineers use (a service, a worker, a queue processor) is code that is `part_of` an app. Apps group use cases and code sideways: one app holds many use cases and many pieces of code, a use case can happen in several apps, and the why chain still runs from code straight to the use case it realizes, so apps never change coverage or the "why" sentences. A knowledge repo that says "System" can rename the type in its config (`types: [{ id: app, layer: implementation, label: System, plural: Systems, required: [summary] }]`); the map, its Home pages and the CLI use that word. Apps are optional.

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

## Steps and traffic

A use case says what someone does and why. `steps` says how, in order, and `traffic` says how often people were seen doing it.

```yaml
# Place a standing order
steps:
  - id: set-up
    title: Set up the order
    app: app:trade-desk          # needed when the use case happens in more than one app
    evidence: inferred           # read out of code or logs; leave it out when a person described the step
    person: Picks a bread, how many loaves a week and a delivery day, and saves.
    system: Saves the order and starts it on the next bake day.
    code: [code:TradeDesk/orders/standing.asp]
    at: [/tradedesk/orders/standing.asp]
  - id: change-or-pause
    title: Change or pause it
    app: app:trade-desk
    side_trip: true              # something people may do from the step before it
    evidence: inferred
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

- **Steps live on the use case**, not as nodes: a step means nothing without its journey. The order in the file is the order people go in.
- **`app`** keeps an old app's steps apart from its replacement's. Each app reads as its own journey on the same page.
- **`person`** is what the person does, from their side; **`system`** is what happens in answer.
- **`code`** is written the way `review.sources` writes it. `orbit survey --strict` fails when the file or symbol is gone, and `orbit affected` says which steps a change is in. Name a symbol, not a line number.
- **`at`** is the address without the site's name or anything from the `?` on, which is often about a person.
- **Each step carries its own Inferred mark**, whatever the use case's trust word. Drafting steps on a Reviewed use case leaves its review alone; adding or rewording a step a person described is a substantive edit. Taking the mark off needs that person's words as a source.
- **`stamp: { by, on }`** on an inferred step says who confirmed that this is how it's done, and when (`orbit confirm --steps`, or the button under the steps). The mark stays, since the step was still read out of code. Rewording a confirmed step needs a new call; its `code` and `at` can move without one. Confirming the use case doesn't confirm its steps, and the steps of an Inferred use case wait until someone has said the use case itself.
- **`traffic` is an observation, not a claim.** It never needs a review, and it always carries its source and the days it covers, so an old count can't pass for a current one. The page shows the most recent one for each app. No traffic is not proof nobody does it: a yearly job falls outside a month of logs.

A use case's page on Home draws the steps down the middle, with what their code uses on one side and its data on the other. Pick a step to see what it touches, or a thing to see which steps use it. That comes from the code nodes the step's files belong to: when one code node covers every step, everything is behind every step. Map a page as its own code node to tell them apart.

Tests stay off the map; a test can name the use case and step it covers.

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

- The link goes to the concept the data is about, never to a table. Name the table and the file in the `note`, where it is evidence for the link and not a list to keep current.
- `writes` covers adding, changing and deleting. Code that reads and writes the same data gets `writes` only.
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

A link has `to`, `type`, `status` and optionally `note` and `evidence` (`stated`, `observed`, `inferred`). Inferred links draw dotted on the map.

## Status and trust

| Status | Trust word | Means |
|---|---|---|
| `confirmed` | Reviewed | Confirmed by someone other than its author, with a source |
| `confirmed` + `review.bypass` | Single source | Confirmed on one person's word, with the reason that is enough. With `review.stamp`, an override |
| `proposed` | Unreviewed | Recorded, not yet checked |
| `proposed` + `review.evidence: inferred` | Inferred | Read out of code or documents by an agent; nobody has said it yet |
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

A map of a system nobody documented starts blind: no people to interview yet, and nothing on the map for a survey to attach code to. So a survey or an import in draft mode may read personas, use cases, rules and concepts out of code, and objectives out of documents, and write them as **Inferred**: `status: proposed` with `review.evidence: inferred` and every place they were read from in `review.sources`. `review.author` is the person who ran the reading.

Inferred is the weakest trust word that is still followed. A path through a guess carries it, so a why sentence reads as a guess; `orbit context` tells agents to treat it as one and says what it was read from ("read from code", "read from 2 documents and code"); and coverage doesn't count code that reaches a person only through inferred knowledge (it is listed apart, neither covered nor dark), because a use case read out of the code it explains makes the map agree with the code by construction. `orbit gaps` and `orbit agenda` ask one question about each guess, whether it is right and why, best supported first: the number of separate documents, plus code once. That count is a fact shown beside the claim, not a score.

A guess becomes a person's word only when a person says it:

- `validate`: inferred knowledge must cite its sources and stay proposed (or known false, once someone rejects it). An objective can't be inferred from code alone. A node with an interview or session source is warned that it isn't inferred any more.
- `orbit confirm` refuses inferred knowledge: someone who knows says it in their own words first, in an interview (which rewrites it in their words, makes them the author and takes the mark off) or with `orbit override`, which takes the mark off and puts it on their word, Single source. `orbit reject` records a wrong guess as known false, so nobody infers it again.
- `orbit diff` refuses a change that takes `review.evidence: inferred` off without a new `interview:` or `session:` source or a new stamp.
- `orbit merge` keeps what a person stated over what was inferred.

`review.sources` entries are plain strings with a kind in front: `interview:<session>`, `session:<YYYY-MM-DD>-<slug>` for something a person said while working with an agent, `code:<repo>/<path>#<symbol>`, `survey:<date>-<repo>`, and `doc:<where>#<section>@<YYYY-MM-DD>` for a document, the date being the day it was last edited. A document on the web is recorded by its full address, and a PDF page as `#page=<n>`, so the map links to it: `doc:https://example.com/guides/ordering-guide.pdf#page=12@2025-03-01`. The map's side panel and Home pages show every source under "Where it came from", and `orbit validate` warns about a proposed objective, persona, use case, rule or concept with none. Unreviewed knowledge whose only sources are documents is shown with that date ("Unreviewed, from a document last edited 2023-02-14") and listed by `orbit gaps` for a double-check, oldest first. There is no stored confidence score: the trust words say who has vouched for a claim, and the sources say where it came from and how old it is. Inferred knowledge adds how many separate sources it was read from (see "Inferred knowledge" below), counted from `review.sources`, never written down as a number.

`review.stamp: { by, on }` records one person's call on a node: on confirmed knowledge, an override (`by` is then the author, and `bypass` holds the reason; no other source is needed); on known-false knowledge, who rejected it. A link can carry a `stamp` too, saying who confirmed or rejected it. See "Calls from the page" below.

Known false is usually a link, not a node: "Legacy cutoff check does not enforce *Late orders move to the next bake day*: it uses the server's clock." A contradicted link needs a `note`; a contradicted node needs `notes`. Known-false links, and links to known-false nodes, are never followed when tracing: nothing is justified through something recorded as wrong. They are shown first everywhere.

## Review rules

`orbit validate` checks a snapshot:

- Confirmed knowledge has an author, at least one source, and either a reviewer who is not the author or a `bypass` reason.
- The author is never a reviewer.
- A link can be confirmed only on a node whose own review is recorded.
- Ids, file names, required fields, link types and their endpoints are all valid.

`orbit diff --base <ref> --actor <user>` checks a change:

- New knowledge arrives as proposed. Nobody confirms their own knowledge, and nobody adds themselves as a reviewer.
- Confirming needs a new reviewer who is not the author. It may be the person making the change only when the change does nothing else to that node (a confirm from the page).
- A stamp, on a node or a link, names the person making the change. Editing overridden knowledge needs a new call, a new reviewer, or a step back to proposed.
- A substantive edit to confirmed knowledge (its title, summary, statement, definition, goal, measure, rationale, applies_when, caveats, the steps a person described, any fact about code, a server or a database, or its links) needs a new independent review, or the status goes back to proposed.
- What arrives with its own mark leaves the review of the node alone and is listed as "to confirm": an inferred step, and a proposed link beside the up/down chain, like another app a use case happens in (`happens_in`) or the use case it starts from (`comes_after`). `orbit confirm --link` or `--steps` settles it.
- Deleting confirmed knowledge is flagged: record it as contradicted instead.

With `--approved-by <user,user>` (the people who approved the pull request on the git host), every newly named reviewer must be among them. The approval is the review; `reviewed_by` records it. Without the flag, as on a laptop, the name is taken on trust.

### Calls from the page

A person can make three calls on a claim without a pull request, each one commit in their own name:

| Call | Command | Result | Trailer |
|---|---|---|---|
| Confirm | `orbit confirm <id> --by <user> [--link <type>><to>]` | Added to `reviewed_by` (a link: confirmed and stamped). Reviewed | `Reviewed-by` |
| Confirm the steps | `orbit confirm <use case> --by <user> --steps <app\|all>` | Each inferred step in that app, or in all of them, is stamped | `Reviewed-by` |
| Override | `orbit override <id> --by <user> --reason "…" [--set <field>=<text>] [--steps <app\|all>]` | New words; they become the author; `bypass` and `stamp`. Single source. With `--steps`, its steps are stamped too | `Overridden-by` |
| Reject | `orbit reject <id> --by <user> --reason "…" [--link <type>><to>]` | `notes` (a link: `note`) and `stamp`. Known false. A link that isn't there yet is added already known false, so a match nobody drew stops being proposed | `Rejected-by` |

Anyone signed in can make any of them; the name on the call is what it is worth. Each command writes the node's file, prints the commit message and lists who had vouched for what was overridden or rejected, so they can be told. A confirm is refused for your own claim and for one with no source; an override sets only the words of a claim (title, summary, statement, definition, goal, measure, applies_when, rationale), never code facts. A peer's confirm on an override makes it Reviewed. CI checks such a commit with `orbit diff --base HEAD~1 --actor <commit author> --approved-by ""`.

Reviewer names are the usernames people use on the git host, so the actor in CI and the names in YAML match.

`review.verified_at` is the day the knowledge was last checked against its code and, after an `@`, the commit that was read: `2026-12-20@3f2a9c1d20`. A survey writes it on the code it reads, and `orbit survey` prints it for the copy it is looking at. `orbit drift` compares that commit with the code you give it and lists what isn't the same, reviewed or not, with the use cases and rules that rest on it and the steps in the files that changed. With only a day, it looks for commits made after that day. Code with neither is listed as not compared, and a folder with no git history has nothing to compare with, so commit old code as it stands before you survey it. Nothing is written: `stale` is still set by a person.

When an app has two copies, like production and a staging site that has moved ahead of it, keep both in one repo: production as the first commit, staging on a branch from it. The commit on a claim then says which copy it was read from.

- `orbit drift --code-dir <production> --repo <name>` lists what was read from staging and is different in production.
- `orbit affected --from-git <production branch> --code-dir <staging> --repo <name>` lists the use cases and steps that staging's changes touch.

## Gaps

An open question is a file in `gaps/`:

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

Draft mode is where this matters most, since reading code to guess who uses it raises both at once. A question that needs both people is written as two. Left out, the side comes from what the question is about when that settles it: anything about a persona, objective, use case, rule or concept is business, and anything only about servers, databases and third parties is technical. Code and apps settle nothing, so a question about those alone is listed as "Not sorted yet" and `orbit validate` warns about it.

A code survey raises questions: what the code does that the map cannot explain becomes a gap with the code it was seen in, for a person to answer. In draft mode it also writes Inferred drafts beside those questions; the questions stay open until someone answers them.

Name the person who knows the work in an app as its `owner`, and every business question about its use cases, steps, rules and terms goes to them unless the claim names someone itself. When a claim is in two apps with different owners, nobody is picked.

`orbit gaps` sorts every question by side, business first, then by kind, and says who each side's questions go to. `--category` gives one side and `--for <person>` one person (theirs, and the ones nobody is named for). `orbit agenda` takes the same two, and Home's "To confirm" page is laid out the same way with a "Who to ask" filter. `orbit gaps` adds the questions the map's shape raises: dark code, use cases nothing implements, objectives nothing advances, rules no code enforces, use cases with no rules or no objective, single-source and stale knowledge. `orbit agenda` turns them into an interview plan.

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

A report needs `found`, `about` and at least one source. It changes no status and no trust word: the node keeps what it says until a person decides. Until then `orbit context` shows it right after the known-false claims, and `orbit gaps` and `orbit agenda` list it first on its side.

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

A type's `layer` is one of `objectives`, `roles`, `use_cases`, `implementation` or `rules_and_concepts`; it decides where the type sorts on the map and Home. Left out, it is `use_cases`. The older ids `behaviors` and `terms` still load, with a warning to rename them; anything else is an error.
