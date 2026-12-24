<p><img src="assets/orbit-logo.svg" alt="Orbit" height="56"></p>

Orbit is a map of what a business's software does and why. It links what the business needs (objectives, the people it serves, what they do, the rules they follow) to the apps, code, databases and servers that deliver it. The map is plain YAML in git, so people read it in the browser and agents read it as files.

See it on a fictional bakery chain: [the example map](https://cooperbrandon1.github.io/orbit/), and [how it works, with what blind-scored tests showed](https://cooperbrandon1.github.io/orbit/how-it-works.html).

## What it does

- **Links what a team knows into one map.** Every piece of code traces up to the use case it delivers, who that serves and the objective it advances, with the rules that apply beside it. Ask why something exists and the map answers in a sentence: "TradeDesk/orders delivers Place a standing order, which advances Grow wholesale and catering." Code that traces to nothing shows up as dark. Every claim carries who stands behind it (Reviewed, Single source, Unreviewed, Inferred, Needs re-check), and what turned out to be false stays on the map, marked Known false, so nobody builds on it again.
- **Shows the blast radius.** Pick a server, a database, an app or an include several apps share, and the map lights everything a change or an outage reaches: the apps, what people do in them, and who. For a legacy rewrite it lists the code other apps build in and the order to move it.
- **Says who stands behind every claim.** People settle what the business means, in a sentence or a pull request, and someone other than the author confirms it. Agents only record what the code proves (code, includes, imports, dependencies), and `orbit survey --strict` fails when a file or function the map names is no longer in the code. When an agent's work shows the map is wrong, it files a report on that spot for a person to settle; it never edits the knowledge itself.

## How knowledge gets in

- **People talk.** The interview skill lets someone who knows the business talk, writes down what they said, and turns it into proposed knowledge for someone else to confirm.
- **Documents.** The import skill records what existing documents state, each claim citing the document and the day it was last edited.
- **Code.** The survey skill reads a repo against the map: what builds what in (classic ASP includes, JS and TS imports, project references) is read straight from the code's own lines, with no model and no file content printed. Code is tied to knowledge that already exists. Everything else becomes a question, because code can't say what the business wants.
- **Starting blind.** For a system nobody wrote down, the survey and import skills have a draft mode: they read personas, use cases and rules out of the code and documents, each marked **Inferred** with the places it was read from, so people have something to react to. A guess stays a guess until someone who knows says it in their own words; it never counts toward coverage, and an agent reading the map is told to treat it as one.
- **Work.** Corrections and mismatches found while working are recorded as the person's word or as a report, never as fact.

Anything that disagrees (two documents, a document and the code) becomes a question for a person.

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

## Claude Code plugin

```
/plugin marketplace add cooperbrandon1/orbit
/plugin install orbit@orbit
```

The plugin carries its own copy of the CLI; it needs only Node.js 20 or later. Update with `claude plugin marketplace update orbit`, then `claude plugin update orbit@orbit`, and restart Claude Code.

| Skill | Use it to |
|---|---|
| knowledge-interview | Talk about what you know; it becomes proposed knowledge for someone else to confirm. |
| knowledge-import | Bring in what documents already say, with their dates. |
| knowledge-survey | Add a folder of code to the map. |
| knowledge-check | Check a requirement or a change against the rules before building. |
| knowledge-rewrite | Build the new version of an old app from the map, one use case at a time. |
| knowledge-answer | Ask the map a question; every claim comes with who stands behind it. |
| knowledge-reconcile | Sort out what was written twice and rules that disagree, by asking. |
| knowledge-publish | Build the map as one HTML file. |

## The map

`orbit viz` writes one HTML file with three views:

- **Home** opens first: a page per node with its why sentences and sources, and a "To confirm" page with every open question, business and technical apart, filtered by who to ask.
- **System** is the blast radius: each server is a ring with its apps, with databases and third parties outside. Pick anything and its footprint lights up; **Also show** adds use cases, servers, calls, databases or shared code. **If it goes down** (or **If it breaks**, for shared code) shows everything that stops with it, in red.
- **Path** draws one thing's chain from objectives and people through use cases and apps to code and servers.

## A knowledge repo

```
orbit.config.yaml   name, extra types, and which repo each web address points to
nodes/<type>/<slug>.yaml
gaps/<slug>.yaml    open questions, and reports that the map doesn't match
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
