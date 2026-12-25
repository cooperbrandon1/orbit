---
name: knowledge-check
description: Check a requirement, ticket, design or planned change against the Orbit knowledge map before code is written: the rules that apply, who it affects, known-false claims nearby, conflicts with how the business works, and questions to settle first. Use when starting a feature or bug fix, reviewing a ticket, or asking "what am I missing" or "what could this break".
---

# Knowledge check

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

Catch the conflict between a requirement and how the business works while it is still cheap: before the code.

## Steps

1. **Get to the map.** If you have Orbit's own tools (`search`, `context`, `affected`, `report`), use them wherever a command below has the same name. They fetch the map and keep it current, so nobody needs a copy of the knowledge repo. When they say no map is set, ask the person for their knowledge repo's git address once and call `use_map` with it. Without the tools, find the knowledge repo on this machine (`orbit.config.yaml` and `nodes/`). If there is neither, say so and stop: there is nothing to check against.
2. Pull out of the requirement the people, actions, terms and systems it mentions. Find each on the map:
   ```
   orbit search <knowledge-dir> <words>
   ```
   A result ending in "Doesn't mention: …" is a near miss, not proof the map covers it.
3. Gather context for what you found, and for any files the change will touch:
   ```
   orbit context <knowledge-dir> <node-id or file path> [...]
   orbit affected <knowledge-dir> <file> [...]          # when you know the files
   ```
4. Compare the requirement with every rule in play, sentence by sentence. Look for:
   - **Not decided:** the change touches something under "Nobody has decided these yet". Building it picks a side for somebody, so it waits for their answer.
   - **Conflicts:** the requirement asks for something a rule forbids, or ignores a condition a rule depends on.
   - **Known false:** the change would build on code recorded as not doing what it seems to do.
   - **Reach:** use cases, personas and objectives the change touches that the requirement doesn't mention, and code in other repos that depends on what changes ("Code that depends on it" in `orbit affected`, with the requests it makes). A change to a route that code elsewhere calls can break it without touching its repo. So can a change to what a use case leaves behind: read what comes after it.
   - **Shaky ground:** rules the requirement leans on that are Unreviewed, Single source, Inferred or Needs re-check. An Inferred rule says what the code does, not that the business wants it: a conflict with one is a question about the code, not a reason to refuse the requirement.
   - **Missing knowledge:** the requirement touches something the map doesn't cover.

## Report

Lead with what could go wrong, then what to confirm. Keep it short:

1. **To decide first** (if any): each question with both sides, who says and does each, and who to ask. Then **conflicts:** the requirement's words, the rule's statement, its trust word and node id, and why they clash.
2. **Known false nearby:** what the code does, what somebody decided it should do, and who. Then any open reports on the rules in play ("Reported as not matching" in `orbit context`).
3. **Rules that apply:** title, trust word, one-line statement.
4. **Who it reaches:** personas and objectives, and the code elsewhere that depends on it, with each link's trust word. An unreviewed or inferred link is a dependency to confirm with whoever owns that code before changing a route it calls.
5. **Questions to settle before building**, business ones first, then technical, each with who to ask (`owner` or `review.author`).

Always show trust words. Treat Unreviewed knowledge as a lead, not a fact, and Inferred knowledge as a guess. If the map says nothing about part of the requirement, say so plainly rather than filling the gap from general knowledge.

## While you work: when the map is wrong, or someone corrects you

You are often the first to see that the map has fallen behind. Record it so the next person or agent doesn't build on it. With a working copy of the knowledge repo, write files there, say in one line what you wrote, and don't commit or push unless asked. Without one, show the person the report you would send, and call the `report` tool once they say yes: it goes to the knowledge repo as a branch.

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

## Don't

Don't edit nodes during a check; reports and a person's own corrections, above, are the only files you write. For something missing that a person needs to explain at length, offer a knowledge-interview session.
