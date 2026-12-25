<p><img src="assets/orbit-logo.svg" alt="Orbit" height="56"></p>

Orbit is a map of what a business's software does and why. It links what the business needs (objectives, the people it serves, what they do, the rules they follow) to the apps, code, databases and servers that deliver it. The map is plain YAML in git, so people read it in the browser and agents read it as files.

See it on a fictional bakery chain: [the example map](https://cooperbrandon1.github.io/orbit/), and [how it works, with what blind-scored tests showed](https://cooperbrandon1.github.io/orbit/how-it-works.html).

## What it does

- **Reads what the software does.** An agent goes through an app's code and writes down what people can do in it, step by step, with the files each step runs and the tables it reads and changes. Nobody has to describe that or sign it off. When the code changes, `orbit drift` says what to read again.
- **Asks people only what the code can't settle.** Where the code goes against what somebody said, or two apps do the same thing differently, there is one question with both sides, and a person picks. Where nobody has said why the business wants something, the map guesses and a person says yes or puts it right. Everything nobody asks about stays the way it is.
- **Links it all to why it exists.** Every piece of code traces up to what it is run for, who that serves and the objective it advances. Code nobody's work leads to shows up as dark.
- **Shows the blast radius.** Pick a server, a database, an app or an include several apps share, and the map lights everything a change or an outage reaches: the apps, what people do in them, and who. For a legacy rewrite it lists the code other apps build in and the order to move it.
- **Gives agents both halves.** An agent building the new version of an app is told what the old one does, what nobody has decided yet and must not be guessed, and what the old code does that somebody decided is wrong. Each thing people said carries who said it (Reviewed, Single source, Unreviewed, Inferred, Needs re-check, Known false).

## How knowledge gets in

- **Code.** The survey skill reads an app a use case at a time, then reads its own sentences back against the files. `orbit survey --strict` fails when a file, function or table it names isn't in the code, and `--schema` finds code that saves into columns the database dropped. What builds what in (classic ASP includes, JS and TS imports, project references) is read straight from the code's own lines, with no model. So is what a stored procedure sets off inside the database, triggers included (`orbit procs`).
- **People talk.** The interview skill goes through what is waiting on somebody, then lets them talk, writes down what they said and turns it into proposed knowledge for someone else to confirm. They can also pick on the map's page and send what they picked.
- **Documents.** The import skill records what existing documents state, each claim citing the document and the day it was last edited.
- **Work.** Corrections and mismatches found while working are recorded as the person's word or as a report, never as fact.

Anything that disagrees (two apps, two documents, a document and the code) becomes a question for a person.

## What stays out

Everything on the map passes through an AI model. Check your AI policy and data classification first. Secrets, connection strings, personal data and security details never go on the map. A server needs only a name, which can be an alias: names and links say what runs where. `orbit validate` refuses network addresses and anything that looks like a credential. See [What stays out of a map](docs/model.md#what-stays-out-of-a-map).

## Does it help?

Three tests on the fictional example, each scored blind by two scorers ([charts](https://cooperbrandon1.github.io/orbit/how-it-works.html#tested)):

- **Planning a change** ([`demo/wholesale-cutoff`](demo/wholesale-cutoff)): plans written with no knowledge of the business scored 1 of 8; with the facts, about 7, whether they came as the map in one file, as a 32-page team wiki, or through Orbit's tools. Orbit's extra point was saying who stands behind each claim. How the facts were laid out made almost no difference, so agents read the map as files.
- **A legacy rewrite** ([`demo/rewrite-trade-desk`](demo/rewrite-trade-desk)): with only the code, every plan missed that another app builds in the old app's pricing include and breaks when it goes. With the map, every plan caught it.
- **Stopping on a bad ticket** ([`demo/defensive`](demo/defensive)): given eight tickets, four of which go against what the team knows, agents with and without the map caught all four conflicts, since this code shows them. With the map they also said who settles each one (9 of 12 against 5); without it, one run changed a pricing rule everywhere before asking. Neither refused an ordinary ticket.

## Install

```sh
git clone -b release https://github.com/cooperbrandon1/orbit.git ~/tools/orbit
npm --prefix ~/tools/orbit ci --omit=dev --ignore-scripts
npm install -g ~/tools/orbit
orbit viz ~/tools/orbit/examples/bakery --out bakery-map.html
```

`release` is the latest build that passed CI, already compiled. Keep the folder; update with `git -C ~/tools/orbit pull`, and rerun the `npm ci` line if `package-lock.json` changed. On Windows the same lines work in PowerShell with `$HOME\tools\orbit`. Don't install from a `git+https://` URL: npm links it into a temp folder it later empties.

[`examples/bakery`](examples/bakery) is a fictional bakery chain with eleven apps, including an old classic ASP and VB.NET estate; [`examples/bakery-code`](examples/bakery-code) is its code. Every company, person and system in them is made up.

## Plugins for Claude Code and Codex

In Claude Code:

```
/plugin marketplace add cooperbrandon1/orbit
/plugin install orbit@orbit
```

In Codex:

```
codex plugin marketplace add cooperbrandon1/orbit
codex plugin add orbit@orbit
```

Each carries its own copy of the CLI and needs only git and Node.js 20 or later. To update, run `claude plugin marketplace update orbit` and `claude plugin update orbit@orbit`, or `codex plugin marketplace upgrade orbit` and `codex plugin add orbit@orbit`. Then restart the tool.

### The map in every repo

Nobody has to clone the knowledge repo to work with it. The plugin runs a small server on the dev's own machine and gives their agent the map as tools. Say once, in any session, which map to use:

> Use the Orbit map at https://github.com/example-bakery/knowledge

From then on it fetches the map by itself and keeps it current, in every code repo and in both tools, with the git sign-in already on the machine. The agent is told to look up the files it is about to change before it writes code: what they do, what nobody has decided yet, which rules apply, and what else the change reaches. When it finds the map is wrong, it can send a report to a branch of the knowledge repo, for a person to look at. [How it works](docs/commands.md#the-map-in-every-repo).

An agent can forget to look. So when it starts changing a file it hasn't looked up, the plugin holds that first edit once and shows it what the map says: anything nobody has decided, what is known to be wrong, who else uses the code, and the rules. The same edit then goes through. Codex asks each dev to approve this when it first starts with the plugin, and again after an update.

### Skills

| Skill | Use it to |
|---|---|
| knowledge-discover | Get an old system's code, logs and database structure off its servers once, without slowing them down. |
| knowledge-survey | Read an app: what people do in it, the rules it follows, and what there is to decide. |
| knowledge-interview | Answer what is waiting on you, and talk about what you know. |
| knowledge-import | Bring in what documents already say, with their dates. |
| knowledge-check | Check a requirement or a change against the rules before building. |
| knowledge-rewrite | Build the new version of an old app from the map, one use case at a time. |
| knowledge-answer | Ask the map a question; every claim comes with who stands behind it. |
| knowledge-reconcile | Sort out what was written twice and rules that disagree, by asking. |
| knowledge-publish | Build the map as one HTML file. |

## The map

`orbit viz` writes one HTML file that opens one level at a time:

- **People** comes first, with a tile for each kind of person your software serves. A tile opens into their journeys, in order, through whatever apps they cross. Each stop opens into what the software does there, drawn step by step with the code each one runs and the data it touches; then what there is to decide about it, what it should do and why.
- **Apps** is the same knowledge from the other side: who uses each app and for what, what it is built from, and who knows how it works.
- **Questions** has everything to decide, by who it is for, each with both sides and a button to pick one. What you pick stays in your browser until you copy it and send it.
- **System** draws what runs where. Pick anything to light up what it touches. **If it goes down** (or **If it breaks**, for shared code) shows everything that stops with it, in red.

`orbit viz --results <file>` adds what your automated tests last said about each use case ([the file](docs/commands.md#test-results)). Everything else on the map has a page too, with its sources and why it exists, a search away.

## A knowledge repo

```
orbit.config.yaml   name, extra types, and which repo each web address points to
nodes/<type>/<slug>.yaml
read/<use case>.yaml  what the code does, as last read. Written by the survey, never by hand
gaps/<slug>.yaml    what to decide, guesses at why, questions, and their answers
transcripts/        what was said in interviews
```

`orbit init` lays it out. A node:

```yaml
id: rule:late-orders-move-to-next-bake
type: rule
title: Late orders move to the next bake day
status: confirmed
statement: An order placed after its store's cutoff, in the store's local time, goes to the following bake day.
review:
  author: rosa
  sources: [interview:2026-10-14-rosa]
  bypass: Rosa set the cutoff policy and is the only person who plans bakes from it.
links:
  - to: use_case:place-preorder
    type: constrains
    status: confirmed
```

The model and the review rules: [docs/model.md](docs/model.md). Every command: [docs/commands.md](docs/commands.md).

## CI

Recipes in [`ci/`](ci) for GitHub Actions and Azure DevOps: validate every change to a knowledge repo and enforce its review rules, comment on code pull requests with what the change reaches, and an optional weekly check for duplicates. Don't publish a company's map to public GitHub Pages.

## Development

```sh
npm install
npm run check      # build, test, validate the example
```

TypeScript, Node 20+, one runtime dependency (`yaml`). License: Apache 2.0; the logo is drawn from Barlow Semi Condensed (SIL Open Font License).
