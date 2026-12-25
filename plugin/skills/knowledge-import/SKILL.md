---
name: knowledge-import
description: Read existing documents (wiki pages, Word and PDF files, READMEs and docs folders, policies, runbooks, pasted text) and record what they state as proposed Orbit knowledge, each claim citing its document and the day that document was last edited, with disagreements between documents, the map and the code raised as questions. In draft mode it also drafts what documents imply but don't state (the personas a user guide is written for, the objectives behind a statement of work), marked Inferred. Use when someone wants to "import our docs", "pull this from Confluence", "load the wiki into Orbit", "start from what's already written", "draft personas and use cases from the docs", or point Orbit at a folder of documentation.
---

# Knowledge import

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

A document is a person's statement, written down. That is why it can put knowledge on the map when code cannot: someone meant it. It is also why everything you import is **Unreviewed**: the person may have been wrong, the page may be years out of date, and nobody has checked. Import, say where it came from and how old it is, and flag it for a double-check. You never mark anything confirmed and never fill in `reviewed_by`.

There is no confidence score. You record facts a reader can judge for themselves: which document, which section, when it was last edited, who wrote it. Old is not the same as wrong, and a guessed number would look more certain than it is. What a document only implies is weaker again: in draft mode it goes on the map marked **Inferred**, never as if the document said it.

## Start

1. **Find the knowledge repo** (`orbit.config.yaml` and `nodes/`). Real company documents and knowledge never go in the public Orbit framework repo.
2. **Ask what to read:** a folder of files, pages reachable through a connector this session has, or pasted text. Don't go looking through places you weren't pointed at.
3. **Agree a slice:** one document, or one section of a wiki, per session. To see what an earlier session already took from a document, search `nodes/` and `gaps/` for its `doc:` reference.
4. **Read the map first:** `orbit coverage <knowledge-dir>`, and `orbit search <knowledge-dir> <words>` for the document's main terms. What is already there decides whether a claim is new, a second source, or a disagreement.
5. **Keep the reading cheap.** Reading is most of what an import costs, and every page you read stays in the session and is paid for again on each later turn.
   - Turn each file into plain text before reading it: `pandoc file.docx -t gfm -o file.md`, `pdftotext -layout file.pdf`. Don't read PDFs as page images unless the text extraction is unusable.
   - Look at the outline first (the headings, or `grep -n '^#'` on the converted text) and read the sections that state how things work: rules, definitions, who does what, limits and dates. Skip the table of contents, revision history, sign-off blocks, screenshots and step-by-step UI walkthroughs.
   - Before reading a document at all, check whether it is a copy or an older version of one already imported (same title, same headings). Ask which one the person stands behind and import only that one.
   - Finish the slice in this session and open the pull request. Start the next document in a new session, not this one.

## For each document, before you read for claims

Write down three facts. They go into every source you cite.

- **Where it is**, in a form someone can follow. For anything on the web, that is its full address, so the map can link to it: `https://example.com/guides/ordering-guide.pdf`, never just the file name you saved it as. Otherwise a wiki path or a file in a repo: `wiki/Ordering/Cutoffs`, `bakery-orders/docs/refunds.md`. A file that exists only on someone's machine can't be followed; ask where it came from.
- **When it was last edited**, as a day. Use the page's own history, the file's document properties (`pdfinfo file.pdf` for a PDF's ModDate), or `git log -1 --format=%cs -- <file>` for a file in a repo. A date typed in the text is weaker than any of those. If you cannot find one, leave it off; the map will say "undated".
- **Who stands behind it:** the author or owner, as a git host username if you can match one.

Then decide whether the document may state claims at all:

- **A person stands behind it** (a policy, a handbook, a design someone owns, a runbook in use): import its claims.
- **Nobody does:** generated text nobody reviewed, a brainstorm, meeting notes full of options, an abandoned draft. Treat it the way a survey treats code: raise questions from it, write no nodes. If you can't tell, ask the person you are working with. Don't try to detect machine-written text from its style.

## Read for claims

Take only what the document states outright:

- **Rules:** what must always or never happen. One testable sentence, close to the document's own words. `rationale` only if the document gives the reason; never supply one.
- **Concepts:** words the document defines.
- **Use cases and the people in them:** who does what, and what they are trying to get done.
- **What a use case starts from**, when the document says one can't begin until another is done, linked from the later one to the earlier with `comes_after`.
- **Objectives:** what the business is trying to achieve, when the document says so.
- **Apps** the document names as something people use, with the other names it gives them in `also_called`, and which use cases happen in them (`happens_in`). A system, portal, site or API people use is an app; a component only engineers name is code.
- **Code and third parties** the document names, with `paths` only if it gives them.
- **Servers** the document says an app or code runs on (a server inventory, a runbook, a deployment page), linked with `runs_on`, with `environment` and `hosting` when it says so. Any name the document uses for one is fine; put the others in `also_called`. Leave out addresses, versions of operating systems and platforms, and the versions of apps deployed there: an inventory is full of them, and none belong on the map.
- **Databases** the document says an app or code keeps its data in, linked with `uses`, and the server a database runs on (`runs_on`). One node per database; leave out tables. When the document says what an app or code reads or changes, link it to that concept with `reads` or `writes`.
- **Values meant to change** (thresholds, prices, times someone can set) from an older document are a claim about the past: write them, and ask whether they still hold.
- **Don't link a claim to a node a question is still asking about** ("is this the same cutoff?"): add the link when someone answers.
- **The person whose document it is wrote these claims**, so they can't be the one to confirm them. Say who else could.
- **Never copy** passwords, keys, connection strings, config file contents, personal data, network layouts or security findings, even when the document has them. When a document holds a credential, tell the person it is there and that it should be changed and taken off the page. Never say it has been changed unless they told you so. Leave out host names, addresses and operating system and platform versions too, unless the person running the import says the map should hold them: some AI policies treat them as restricted. Before you start, ask whether the document's classification lets it go into this AI tool at all; if they don't know, stop and say so.

Leave out narrative, history and how-to steps. A document that implies something without stating it gets a question, unless the person chose draft mode (below).

## Draft mode: what documents imply

For a system nobody has written down plainly, when the person running the import chooses it. Some documents describe a business without stating it: a user guide is written for someone, its screens are things they do, a statement of work or a strategy deck names what the business is paying for. In draft mode you may draft those as **Inferred** knowledge:

- Personas from who a guide or a page is addressed to; use cases from the tasks it walks through; objectives from what a contract, a plan or a strategy document says the business is after (the only place an objective may be drafted from); rules and concepts a document implies without stating.
- `status: proposed`, `review.evidence: inferred`, every document you read it from in `review.sources` with its date, and `review.author` the person running the import, not the document's author: the document's author didn't say this, you read it in. Links are `evidence: inferred`, each with a `note` saying what tied them.
- What a document states outright is still imported as stated, as above. Never mark a stated claim inferred, and never mark an inferred one stated.
- The more documents agree, the better the draft: cite each. Code a survey has read that agrees is a source too.
- At most fifteen drafts per slice, best supported first. Everything past that stays a question.
- In the summary and the pull request, list drafts apart from what the documents stated, as guesses that need someone who knows the area.

## Hold each claim against the map

Search before you write. Then:

- **New:** write the node, `status: proposed`, with the document as its source.
- **Already on the map and they agree:** add the document to that node's `review.sources`. Don't create a second node and don't touch its status.
- **Possibly already on the map under another name** (the document says "trade account", the map has "Wholesale customer"): don't decide. Ask the person you are working with in one sentence: "The handbook's 'trade account' sounds like 'Wholesale customer' on the map. Same thing?" Same: treat it as already on the map. Different: write the node and record the difference on both with `orbit distinct <dir> <new-id> <existing-id> --reason "<their words>" --by <username>`. They don't know: write the node, and the pull request will ask its owner.
- **Already on the map and they disagree:** change nothing on the map. Raise a question that quotes both sides.
- **Two documents disagree with each other:** write neither. Raise a question citing both, with their dates.
- **The document disagrees with what the code does** (you have the code open, or a survey has read it): write the document's claim as a proposed rule, since it is what a person said should hold, and one question with both sides: `options`, the document's as what the rule says now and the code's with its `code` and a `rule` of its own. Do not drop the claim and do not record anything as known false. The document may be out of date, or the code may be wrong, and a person picks. The knowledge-survey skill has the format under "Differences are decisions".

## Record it

```yaml
id: rule:promise-two-hour-windows
type: rule
title: Promise two-hour delivery windows
status: proposed
statement: Deliveries are promised as a two-hour window, never an exact time.
review:
  author: rosa                 # the document's author or owner; leave out if unknown
  sources:
    - doc:driver-handbook/deliveries#windows@2023-02-14
links:
  - to: use_case:track-order
    type: constrains
    status: proposed
```

The source is `doc:<where>#<section>@<last-edited day>`. The date on the end is what `orbit context`, `orbit gaps` and `orbit agenda` read to show the claim's age, so keep that exact form. For a PDF, the section is the page as `page=<n>`, which also opens the PDF at that page: `doc:https://example.com/guides/ordering-guide.pdf#page=12@2025-03-01`. The map shows a source given as a web address as a link.

Every node you write or touch carries the document in `review.sources`. `orbit validate` warns about any proposed objective, persona, use case, rule or concept with no source.

**Fixing sources from an earlier import:** when the person asks, or `orbit validate` warns, find the nodes (search `nodes/` for the old `doc:` reference, or take the validate warnings) and ask which document each came from if it isn't clear. Write the full source on each. This records where a claim came from and doesn't change what it says, so its status stays as it is. Do it in one pull request.

`review.author` is the person the knowledge came from: the document's author, not you and not the person running the import. If you can't name one, leave it out and say so in the pull request; someone has to own a claim before it can be confirmed.

Questions go in `gaps/<slug>.yaml`, written so the document's owner can answer without opening anything. `category` says who can: `business` for how people work and what should hold, `technical` for how it is built and where it runs. A question that needs both people is two questions.

```yaml
id: gap:cutoff-clock
question: The ordering wiki says the cutoff is in store local time; the preorder code compares against the server clock. Which is right?
category: business
status: open
about: [rule:late-orders-move-to-next-bake]
sources:
  - doc:wiki/Ordering/Cutoffs#timing@2024-06-03
  - code:bakery-orders/src/Orders/Cutoff.cs#IsLate
raised_by: sam
route_to: rosa
```

## Hand it over

1. Run `orbit validate <knowledge-dir>` and fix every error. Then `orbit similar <knowledge-dir> --base HEAD`, and ask about any pair you haven't asked about yet, as above.
2. Summarize, oldest first: how many claims from how many documents, the edit date of each document, how many matched what was already on the map, and every disagreement.
3. Branch `knowledge/import-<slice>`, commit, and open a pull request titled "Import: <slice>". Say that everything is Unreviewed and taken from documents, and list any claim with no named author. In draft mode, list the Inferred drafts on their own.
4. Point at the next step: `orbit gaps <knowledge-dir>` now lists these under "From a document", oldest first, ten at a time (`--limit 0` for all). Ten minutes with each document's owner, reading the list, is usually enough to confirm most of it and catch what has changed.
