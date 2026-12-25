---
name: knowledge-answer
description: Answer a question about the business or the system from the Orbit knowledge map, with a trust word on every claim: why something exists, what rules apply, who needs it, what depends on it, what a term means. Use for questions like "why does X do Y", "who uses this", "what happens if this changes", or "what does this word mean here", and for new people learning the system.
---

# Knowledge answer

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

Answer from the map, show how far each claim can be believed, and say plainly when the map doesn't know.

## Steps

1. **Get to the map.** If you have Orbit's own tools (`search`, `context`, `affected`), use them wherever a command below has the same name: they fetch the map and keep it current. When they say no map is set, ask the person for their knowledge repo's git address once and call `use_map` with it. Otherwise find the knowledge repo on this machine (`orbit.config.yaml` and `nodes/`).
2. Find the nodes the question is about:
   ```
   orbit search <knowledge-dir> <words>
   ```
   The question can go in as it was asked. A result ending in "Doesn't mention: …" is a near miss: check that it is what the person meant before you answer from it. If none of them is, the map doesn't cover the question.
3. Gather what bears on them:
   ```
   orbit context <knowledge-dir> <id> [...]        # rules, terms, people, objectives, known false
   orbit trace <knowledge-dir> <id>                # why it exists: paths up to people and objectives
   orbit trace <knowledge-dir> <id> --down         # what it is built on
   ```
   For "what would this change touch" or "what depends on this", use `orbit affected <knowledge-dir> <file>`: it lists the code that depends on the change, in any repo, with the requests it makes. For "what calls this API" when some calls aren't linked yet, `orbit calls <knowledge-dir>` lists the possible connections nobody has confirmed.
4. Read a node's own file only when you need text `orbit context` left out, and only that file. Don't read `nodes/` or `gaps/` folder by folder: the commands above already follow the links for you, at a fraction of the reading.

## Answer

- Answer the question first, in a sentence or two.
- Keep what the software does apart from what it should do. **What it does** was read from the code: give the day it was read, and no more. **What it should do, and why,** came from people: say who said it, and put the trust word after it: **Reviewed**, **Single source**, **Unreviewed**, **Inferred**, **Needs re-check** or **Known false**. Name the node id once so the reader can open it.
- If anything known-false bears on the question, say it before anything else: "The Legacy cutoff check goes by the server's clock. Rosa decided on November 10 it should be the store's."
- If nobody has decided something the question turns on, say that next, with both sides and who does each, and who can settle it. Never pick one: "Nobody has decided. Rosa said after the next cutoff, and the Trade desk does it straight away."
- If `orbit context` lists a report under "Reported as not matching", say so next: the claim may be out of date and nobody has decided yet.
- When the best answer rests on Unreviewed knowledge, say so: "Recorded but not yet checked by a second person."
- When it rests on Inferred knowledge, say so more plainly: "Nobody has said this. It was read out of the code (`ReportMailer.cs`), so it's a guess." Never pass an inferred persona, use case or rule on as how the business works, and suggest who could settle it.
- Use plain words: "code" not "implementation", "third party" not "integration". For "what runs on X" or "where does X run", `orbit servers` lists every server with its apps, code and databases. For "which apps use this database", `orbit databases` lists each database with the apps that share it. For "how do people do X", `orbit context` on the use case gives its steps in each app, the day they were read, and counts with the days they cover. For "what happens after X" or "what has to happen first", the same command lists what comes before and after, in every app. For "who else changes standing orders" or "what do these two apps share", `orbit data <knowledge-dir> [concept]` lists what reads and writes each kind of data, by database; the same data in two databases may be two copies. For "what breaks if X goes down" or "what does X rely on", `orbit blast <knowledge-dir> <id>` (a server, database, third party, app or use case).
- Questions about an app or system by name ("what is the Trade desk for?", "what does the trade API do?"): `orbit search` finds it by any of its names, and `orbit context <knowledge-dir> app:<slug>` gives what people use it for, what it's built from and the rules in play. Answer with the use cases first, then the code.

## When the map doesn't know

Say "The knowledge map doesn't cover this." Don't fill the gap from general knowledge or from reading code and presenting it as recorded knowledge. You can add what the code shows, labeled as your own reading.

Then offer one of: record the question as a gap file (`gaps/<slug>.yaml` with `question`, `category`, `status: open`, `route_to` if you know who would know, and `about`), or run a knowledge-interview with someone who knows.

## While you work: when the map is wrong, or someone corrects you

You are often the first to see that the map has fallen behind. Record it so the next person or agent doesn't build on it. Write files in the knowledge repo, say in one line what you wrote, and don't commit or push unless asked.

**What you find doesn't match a node** (code, a screen, data, a document newer than the node): write a report. Never edit the node or change its status yourself; a person decides, and the trust word stays until they do.

```yaml
# gaps/<slug>.yaml
id: gap:<slug>
kind: report
question: <the one thing a person has to settle>
category: <business: how people work and what should hold. technical: how it is built and where it runs>
found: <what you actually saw, with the specific value>
status: open
about: [<node id>]
raised_by: <the person you are working for, as their git host username>
route_to: <the node's owner, or its review.author>
sources: [<where you saw it: code:<repo>/<path>#<symbol>, doc:…, or session:<YYYY-MM-DD>-<slug>>]
```

Report a specific mismatch you can point to, not a hunch, and one report per mismatch. Check `gaps/` first so you don't file the same one twice. Then carry on, treat that node as unsettled, and mention the report in your answer.

**A person corrects you about how the business works:**

- If it contradicts a node, write a report with their words in `found`, `raised_by` set to them and `session:<YYYY-MM-DD>-<slug>` as the source.
- If it is new, propose it as a node with `status: proposed`, `review.author` set to them and the same `session:` source. Read it back in one sentence first. Their yes means "that's what I said", not a review, and nobody confirms it in the same session.
- Corrections to your own output (wording, format, which file) are not business knowledge. Don't record them.
