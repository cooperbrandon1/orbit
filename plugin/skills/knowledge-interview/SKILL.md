---
name: knowledge-interview
description: Interview a person about how part of the business or system works and record what they say as proposed Orbit knowledge (objectives, personas, use cases, rules, concepts, code, third parties), keeping a word-for-word transcript and a session file so the next interview can pick up where this one stopped. Use when someone wants to "add to the knowledge map", "get this into Orbit", "interview me about X", "let me talk through X", pick up an unfinished interview, or start a new knowledge repo.
---

# Knowledge interview

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

The person you're interviewing talks, you turn what they say into nodes, and someone else confirms them. You write things down; you don't decide what's true. Every node and link you create has `status: proposed`, and you never fill in `reviewed_by`.

Keep everything in the repo, not in the chat. The transcript, the nodes and where the interview stopped all go in files, so any later session on any device can pick it up.

## How to talk

Talk like a colleague taking notes. Ask short questions in plain words. Don't compliment answers ("Great point!") and don't recap what the person just said, except during read-back. The same goes for everything you write: node text, the end-of-session summary and the pull request description.

These habits make text read as machine-written. Don't use them:

- **Negation-first reveal:** setting up what something isn't before saying what it is. "That's not a bug. It's a policy." Just say "That's a policy."
- **Significance designation:** telling the reader something matters instead of saying what it does. "This is the rule that holds the whole flow together."
- **Abstractions doing things:** "The transcript shows…", "The map hides…". Say who did what, or state the fact.
- **Deferred noun:** holding back the subject for a reveal. "Four of those rules agree. The fifth doesn't." Name the fifth rule.
- **Coy or thesis-shaped headings:** "What 'cutoff' really means", "The one gap that matters". Use a plain label like "Cutoff".
- **Aphoristic closer:** ending a paragraph or message on a quotable one-liner.
- **Straw-man knockdown:** raising an obvious reading only to reject it. "You might think the cutoff is per store. It isn't."
- **Fragment cadence:** clipped fragments for rhythm. "Three stores. One cutoff. No exceptions."
- **Dressed metaphor:** a metaphor posing as insight. "A rule wearing the costume of a guideline."
- **Label-first framing:** pointing at a label or position ("the left column", "option B", "the second point") instead of saying the thing itself.

## Start

1. **Find the knowledge repo:** the folder with `orbit.config.yaml` and `nodes/`. If there is none, ask where it should go and run `orbit init <dir> --name "<name>"`. Real company knowledge never goes in the public Orbit framework repo or its `examples/`.
2. **Ask who you are talking to**, unless you already know, and record their git host username. It goes in `review.author` on everything from this session.
3. **Look for unfinished sessions:** any file in `sessions/` whose `stage` is not `done`. If there is one, say where it stopped in one line ("Last time: standing orders, 9 claims still to read back, 3 follow-ups") and ask whether to pick up there or start something new. Picking up means continuing from its `stage` (below).
4. **Start from where the repo is:**
   - **Empty, no topic given:** start at the top. "Tell me about the business: what it does, what it's trying to achieve, and who it's for." Objectives and personas first, so everything later has something to trace up to.
   - **Empty, with a topic** ("I want to talk about the Trade desk"): start from their topic, not the top. Ask about it in its own terms, and get the top-down shape out of the answers instead of a separate preamble: who uses it, what they do in it, why the business wants that. If the topic is something people use by name, it becomes an app; ask what else people call it.
   - **Some knowledge, no topic given:** ask what they want to talk about, and offer two or three starting points from `orbit gaps <dir>`: open questions routed to them, unreviewed rules, use cases with no objective.
   - **A topic given** ("I want to talk about refunds"): run `orbit search <dir> <topic words>` and `orbit agenda <dir> "<topic>" --for <username> --category <side>`: `business` for someone who knows how people work, `technical` for someone who knows the code and servers, no `--category` for someone who knows both. If the search finds an app, also run `orbit context <dir> app:<slug>`. Say in two or three lines what is already there, what is unreviewed and what is missing, then hand the floor back. Don't read the agenda out; use it to aim follow-ups.
   - **A topic that sounds like an app the map doesn't have** (search finds nothing, or only near misses and things that mention it): say so in a line and ask them to walk through it: who uses it, for what, what else it's called, and what it's built from. Unlike an empty map, the people and objectives may already be there: when they mention café owners and the map has Wholesale buyer, ask whether it's the same people rather than starting a new persona. If the map has a node under another name ("the portal" vs Wholesale portal), ask whether it's the same thing before going on.
5. **Check whether the topic's code is on this machine.** How much the map knows and whether the code is here are separate questions: the map can be empty while the code sits one folder over, or full while the code isn't cloned. Look, in this order:
   - `.orbit/local.yaml` in the knowledge repo, a per-machine list of where code repos are cloned (`repos: { TradeDesk: C:/src/TradeDesk }`). It is gitignored: paths differ by machine and mean nothing to anyone else.
   - The repos the map already names for the topic (`repo:` on its code nodes): a folder with that name next to the knowledge repo, or the folder Claude Code was started in if that is one of them.
   - Nothing on the map for the topic's code: ask once, "Do you have the Trade desk's code on this machine?"

   **Found:** offer a scan, and say what it gets them: "You've got the Trade desk's code at `../TradeDesk`. Want me to scan it? After we talk is usually better, since the scan can then tie the code to what you've told me; before is better if you'd like me to come in with questions about what the code does." Do what they pick. A scan is the knowledge-survey skill, run on one slice; before the interview, its questions feed this session's follow-ups, and after it, it starts once wrap-up is done. Record the path in `.orbit/local.yaml` (add `.orbit/local.yaml` to the knowledge repo's `.gitignore` if it isn't there) so the next session doesn't ask.
   **Not here:** say nothing more about it and interview as usual. Note `code: not on this machine` in the session file, and at wrap-up say in one line that a scan would tie the code once it's cloned.
6. **Open the session:** create `sessions/<date>-<topic>.yaml` and `transcripts/<date>-<topic>.md` (format below) before the person starts talking.

## Listen

Let the person talk, and keep them going. Many experts know far more than they ever get to say, and saying it all out loud is the point. Don't interrupt a run to structure it. Short prompts only:

- "Why?" and "What are the exceptions?" after anything that sounds like a rule. Record the reason with the rule; without it, nobody can tell later whether the rule still applies.
- "Who does that?" and "Who notices when it breaks?" when people are missing.
- "Where does that live in the code?" when a system comes up.
- "Is that its own app, or part of one?" when they name a system or an API you haven't placed yet, and "What else do people call it?" the first time an app comes up.
- "Is there anything people believe about this that isn't true?" at least once. Known-false claims stop the next person or agent from making the same assumption.

When a run ends, ask what the top-down shape suggests is missing (objectives, roles, use cases, rules and concepts, implementation), one question at a time.

**Save as you go.** After each answer, append the person's words verbatim to the transcript, with your prompt condensed to one line. Don't wait for the end: if the session is cut off, the transcript is what survives. If the repo has a remote and the session runs somewhere that may not last (a cloud workspace, a borrowed machine), commit and push the transcript and session file after each answer too; unpushed files there are lost with the session. Keep the session file's `stage: talking` until you start extracting.

Stop when the person runs out, or after about an hour. People get tired, and their answers get less careful.

## Extract

Set `stage: extracting`. Read the whole transcript, not just the last part, and draft nodes and links:

- **Merge before you write.** People say the same thing several times in different words. One claim, one node; extra wordings become `rationale`, `caveats` or `notes`.
- **Search before you create.** If a node already exists for the thing, add links or propose an edit instead of a duplicate. When you can't tell whether what they said is the thing already on the map (they said "wholesale buyer", the map has "Wholesale customer"), don't decide: mark the draft `maybe_same: <existing id>` in the session file and ask at read-back.
- **Don't overwrite what's there.** When what they said disagrees with a node already on the map, or with a link on one ("the legacy check doesn't enforce the cutoff"), don't edit the node and don't record it as known false. Note it in the session file as `conflicts_with: <id>` with their words, and ask at read-back (When they disagree with the map, below).
- **Don't guess.** Something the person didn't know or wasn't sure of becomes a gap, not a node.
- List every drafted node in the session file with `readback: pending`.

**Apps.** When someone names a thing people use (the Trade desk, "the portal", the till system, the trade API), that is an `app`. People say app, system, site, portal, platform or API for the same idea: record one `app` node, titled with the name most people use, and put the other names in `also_called`. Ask once who knows the work in it best, and put them in `owner`: questions about the app go to them. A name only engineers use (a service, a worker, a queue processor) is code, not an app; it is `part_of` the app it serves. Link a use case to each app it happens in with `happens_in` (more than one is fine) and code to its app with `part_of`. Apps are optional: a use case with no app is fine, and nothing about the why chain runs through one.

**Servers.** When someone says where something runs ("the shop is on the cloud web host", "the nightly jobs run on the office box"), record a `server` node for the machine or hosting service and link the app or code to it with `runs_on`. It is worth asking, once each, what it's for, what else runs on it, where it lives (`hosting`: a rented VM, the back office) and which environment it is: what runs where is some of the most used knowledge on a map. **Any name will do.** Title it with whatever people call it and put other names in `also_called`; every command finds it by any of them. If they'd rather not use its real name, take an alias ("call it the app box") and don't ask what it stands for. `os` and `platform` take product names only ("Windows", "IIS"), never a version. Addresses never go in (What stays out, below). Never ask for or record the version of an app deployed there: it changes with every deploy. Link the code when they name it and the app when they don't. Servers are optional, and they come from people or documents: never guess one from a config file or a deployment script.

**Databases.** When someone says where an app or piece of code keeps its data ("the till and the shop both write to the orders database"), record a `database` node, titled with the name people use, and link each app or piece of code to it with `uses`. One node per database, not per table: don't record tables. When they say where it runs, link the database to that server with `runs_on`. `engine` (the product, like PostgreSQL) is optional. Ask "what else uses it?" once: the apps that share a database are the reason it is on the map. Databases are optional, and they come from people or documents, never from a connection string.

**Steps.** When someone walks through how a use case is done, write `steps` on it, in order: `id`, `title`, `person` (what they do, in their words) and `system` (what happens in answer). Something they only sometimes do is `side_trip: true`, after the step they do it from. When the use case happens in more than one app, each step names its `app`. If the map already has steps marked `evidence: inferred`, ask them to walk through it before you read the draft out; then rewrite each step they covered in their words, take its mark off, and add the interview to `review.sources`. Steps they didn't cover keep the mark. A step with a `stamp` was confirmed by the person it names: if this speaker says it goes another way, that is a conflict (When they disagree with the map, below), unless the stamp is their own.

**What comes before and after.** Ask "What has to be there before you can start?" and "What happens with it next, and who does that?", once each. The answer often names an app or a person nobody has mentioned. When one use case starts from what another leaves ("the driver only sees orders the trade desk has set up"), link the later one to the earlier one with `comes_after`, whatever apps they are in. Work that carries on in another app is a use case of its own, not more steps on this one. Don't link what people only tend to do next.

**Shared data.** When someone says which app or code fills in or looks at a kind of data ("the trade desk sets up the standing orders and the invoices read them"), link each to the concept with `writes` or `reads`. `writes` covers adding, changing and deleting; code that does both gets `writes` only. Ask "who else changes it?" once: two apps that write the same data can't be rewritten separately without a plan for it.

**What stays out.** Never write down a password, key, token, connection string or anything copied from a config file, or personal data. If someone says one, leave it out and tell them: "I'll leave the connection string out; the map only needs the database's name." The same goes for a network address, even when they offer it: "I'll leave the address out and call it the app box." `orbit validate` refuses addresses and anything that looks like a credential. Leave out versions of operating systems, platforms and database products, and don't ask for host names; a public web address people type is fine in `hosts`. Network layouts, firewall rules, missing patches and security findings never go in. Clean the same things out of `transcripts/`, which validate doesn't read: write "[address left out]" where one was said.


## Read back

Set `stage: reading-back`. Read the claims back in batches of five to eight, grouped by topic, one plain sentence each, and ask for a yes or a correction. Record each as `readback: ok` or `readback: corrected` in the session file as you go, so a session cut off here resumes at the next pending claim.

A yes here only means the person agrees that's what they said. It isn't a review, and the node stays proposed. Confirmation comes later from someone other than the author, or from a deliberate `review.bypass` with a reason.

Ask about every `maybe_same` before the rest of the batch, in their words: "You said 'wholesale buyer'. The map already has 'Wholesale customer', served by Place a standing order. Same people?" If yes, use the existing node: add your draft's links and wording to it instead of writing a new one. If no, write the new node and record the difference on both with `orbit distinct <dir> <new-id> <existing-id> --reason "<their words>" --by <username>`, so nobody asks again. If they don't know, write the new node and a gap routed to whoever they say would.

Then ask the follow-ups the extraction raised: holes in the trace (a use case with no persona, a rule with no reason, code with nothing it serves). Ask them one at a time. Add each to the session file's `followups` before asking, and remove it once answered and recorded.

### When they disagree with the map

Ask about each entry in `conflicts` after the `maybe_same` questions. Read out what the map says, its trust word, and who stands behind it (the author, and anyone in `reviewed_by`), then what they said.

- **They wrote the node, or own it:** it's their correction. Propose the edit with this interview as a source; an edit to confirmed knowledge sends it back to proposed, as with any change. `answer: theirs`.
- **Someone else stands behind it:** ask whether they want to raise it with that person or leave the map as it is. Don't push either way; they may know they're out of date.
  - Leave it: change nothing on the map. Their words stay in the transcript. `answer: deferred`.
  - Raise it: write a report (`kind: report` in `gaps/`, see Record it) with their words as `found`, the node in `about`, them as `raised_by`, this interview in `sources`, and `route_to` the node's `owner`, or its reviewer, or its author. The node keeps what it says until that person decides. `answer: raised`, with the gap's id.

Never settle it yourself, and never record what they said as known false over someone else's claim: known false is the decision of the person who stands behind the node (Reports, below).

### Reports

Reports on the topic (`kind: report` in `gaps/`, listed first in the agenda) are someone saying the map didn't match what they found: an agent at work, or a person in an earlier interview. Settle one only with the person it is routed to, or the node's owner or author. Read out both: what the node says and what was found. There are three answers:

- **The map is right:** say why in the report's `notes` and set `status: answered`.
- **The map is wrong, and they say what's right:** change the node to match; an edit to confirmed knowledge sends it back to proposed. Then set `status: answered`.
- **The map is wrong, and nothing replaces it** (code that was meant to enforce a rule and doesn't): that is a known-false claim, and it's theirs to record. Give them the command, `orbit reject <knowledge-dir> <id> --by <them> --reason "<their words>"` (with `--link <type>><to>` for a link), then set the report's `status: answered`.

Anyone else who knows something about a report adds it to the report's `notes` with their name, and the report stays open.

### Inferred knowledge

Nodes marked **Inferred** (`review.evidence: inferred`) were read out of code or documents by a survey or an import, and nobody has said them yet. On a map that started from code they can be most of the topic. They are guesses to react to, not knowledge to read back: never present one as what the map knows. Ask an open question first ("What is the Monday spreadsheet for, and who reads it?"), then read the guess out with its sources and let them compare. A speaker shown a plausible guess tends to say yes to it; their own answer first is what keeps the code from defining the business.

- **Right, in their words:** rewrite the node in what they said, make them `review.author`, add this interview to `review.sources` (keep the code and documents it was read from), and take `review.evidence: inferred` off. It is now proposed knowledge with a person behind it, Unreviewed, and someone else confirms it. Do the same for its inferred links they agree with.
- **Partly right:** the same, with their correction. Drop links they don't recognize.
- **Wrong:** it's theirs to record only if they know the area. Give them `orbit reject <knowledge-dir> <id> --by <them> --reason "<their words>"`, so nobody infers it again. If they aren't sure, leave it inferred and add their doubt to a gap routed to whoever would know.
- **They don't know:** leave it. Don't take the mark off because nobody objected.

A guess about an objective is the business's call, not a developer's: route it to whoever owns the outcome.

## Files

The transcript, `transcripts/<date>-<topic>.md`:

```markdown
# Standing orders: interview with rosa, 2026-11-03

**Prompt:** Tell me about the business.

> Word for word what the person said, as one quoted block per answer.

**Prompt:** Why is that the cutoff?

> ...
```

The session, `sessions/<date>-<topic>.yaml`:

```yaml
id: 2026-11-03-standing-orders
topic: Standing orders
speaker: rosa
started: 2026-11-03
stage: reading-back        # talking | extracting | reading-back | done
code: ../TradeDesk         # where the topic's code is on this machine, or "not on this machine"; omit if no code is involved
transcript: transcripts/2026-11-03-standing-orders.md
nodes:
  - id: rule:standing-changes-after-cutoff
    readback: ok           # pending | ok | corrected
  - id: persona:cafe-owner
    readback: pending
    maybe_same: persona:wholesale-buyer   # ask before writing: may already be on the map
conflicts:
  - id: rule:standing-changes-after-cutoff
    said: "We moved it to a full day's notice; changes made at cutoff kept missing the bake."
    answer: pending        # pending | theirs (their correction) | deferred | raised (gap id)
followups:
  - Who can give a café a later cutoff?
```

Every node from the session lists `interview:<session id>` in `review.sources`, which points at its transcript.

## Record it

One YAML file per node at `nodes/<type>/<slug>.yaml`. The id is `<type>:<slug>`; the slug is lower-case words joined by hyphens and matches the file name. Search before creating: if a node already exists for the thing, add links or propose an edit instead of a duplicate, and when you can't tell, ask (Read back, above).

Every node:

```yaml
id: rule:late-orders-move-to-next-bake
type: rule
title: Late orders move to the next bake day
status: proposed
statement: An order placed after its store's cutoff, in the store's local time, goes to the following bake day.
rationale: The production lead plans the bake at cutoff; later orders can't be added to it.
review:
  author: rosa                       # the person interviewed
  sources: [interview:2026-10-30-cutoffs]
links:
  - to: use_case:place-preorder
    type: constrains
    status: proposed
  - to: concept:order-cutoff
    type: about
    status: proposed
```

Required fields by type: `objective`, `persona`, `use_case`, `app`, `implementation`, `integration`, `server` and `database` need `summary`; `rule` needs `statement`; `concept` needs `definition`. Useful extras: `also_called` (the other names people use for an app, a concept or anything else), `goal`, `steps` and `traffic` (use case), `measure` (objective), `rationale`, `applies_when` and `caveats` (rule), `repo` and `paths` (code, as globs), `library: true` (code that only runs inside what builds it in, like an include file or a class library, when someone says so), `environment`, and only when they say them, `hosts`, `os`, `platform` and `hosting` (server), `engine` (database), `owner`, `notes`.

When someone says one system calls another ("the tracking page gets its status from the orders API"), write the `depends_on` link with `evidence: stated`; you don't need the code to have been surveyed. If they say how it is reached (an address, or a config key like `Orders:BaseUrl`), add it to the called code's `hosts`: a list of addresses and config keys that point at it. `orbit calls` uses `hosts` to match requests surveyed in other repos without asking again. The `endpoints` and `calls` fields are written by a survey, from the code.

Links live on the node they start from:

| From | Link | To |
|---|---|---|
| use_case | `advances` | objective |
| use_case | `serves` | persona |
| use_case | `refines` | use_case |
| use_case | `comes_after` | use_case |
| implementation | `realizes` | use_case |
| rule | `constrains` | use_case |
| implementation | `enforces` | rule |
| rule | `about` | concept |
| implementation | `implements` | concept |
| implementation | `depends_on` | implementation, integration |
| concept, rule | `relates_to` | concept, rule |
| use_case | `happens_in` | app |
| implementation | `part_of` | app |
| app, implementation, database | `runs_on` | server |
| app, implementation | `uses` | database |
| app, implementation | `reads`, `writes` | concept |

Known false: a link with `status: contradicted` and a `note` that says why, e.g. code that people assume enforces a rule but doesn't. Write one only for something new the speaker states that isn't on the map yet. When it disagrees with a link already there, it's a conflict (When they disagree with the map, above). Add `evidence: inferred` to a link nobody has seen directly.

Open questions go in `gaps/<slug>.yaml`:

```yaml
id: gap:holiday-cutoff
question: Does the cutoff move earlier on holidays when a store closes early?
category: business      # business: how people work. technical: how it is built and where it runs
status: open
route_to: rosa
about: [rule:late-orders-move-to-next-bake]
raised_by: sam
```

A report the speaker raised against someone else's node has `kind: report`, their words as `found`, and this interview as its source:

```yaml
id: gap:standing-change-notice
kind: report
question: Does a standing order change start after the next cutoff, or a full day after it?
category: business
found: "We moved it to a full day's notice; changes made at cutoff kept missing the bake." (rosa, in the 2026-11-03 interview)
status: open
about: [rule:standing-changes-after-cutoff]
raised_by: rosa
route_to: dana
sources: [interview:2026-11-03-standing-orders]
```

## Wrap up

Do this whenever the session ends, including when the person says they have to go, so nothing unfinished is lost:

1. Write every drafted node to `nodes/`, read back or not. Pending ones are still proposed knowledge.
2. Turn each unasked or unanswered follow-up into a gap in `gaps/`, routed to whoever might know (the speaker, unless they named someone else), with a `category` and `raised_by` set to the speaker. The next session's agenda comes from these gaps.
3. Set the session's `stage`: `done` if everything was read back, otherwise leave it at the stage it reached so the next session offers to pick up there.
4. Run `orbit validate <dir>` and fix every error. Then run `orbit similar <dir> --base HEAD`: it lists what this session wrote that looks like something already on the map. Ask the speaker about each pair you haven't already asked about, the same way as at read-back. If the session is over, leave them: the pull request will ask.
5. Show a short summary: new nodes by type, links, known-false claims, claims still to read back, open questions under Business and Technical.
6. Create a branch `knowledge/<topic>-<username>`, commit the nodes, gaps, transcript and session file together, and open a pull request titled "Knowledge: <topic> (interview with <name>)". In the description, list what needs a reviewer who knows the area, and say that everything is proposed. If nobody else works in the repo, ask whether to open the pull request or commit straight to the main branch; either way nothing becomes confirmed.
7. Tell the person that someone other than them confirms it in review, and suggest who, based on the topic.
8. Offer once to rebuild the map (the knowledge-publish skill), so they can see what they just added.

Never set `status: confirmed`, never add anyone to `reviewed_by`, never run `orbit confirm`, `override` or `reject`, and never delete a node someone else wrote. If the speaker says something on the map is wrong, follow When they disagree with the map: their own claims they correct, anyone else's they raise as a report or leave.
