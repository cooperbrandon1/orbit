---
name: knowledge-reconcile
description: Find things on the Orbit knowledge map that were written twice (two personas, use cases or concepts for one thing) and rules that disagree, ask the right person in plain words, and record their answer as a merge, a "these are different" note, or a fix to the rule, always as a change someone approves. Use when someone asks to "check for duplicates", "clean up the map", "true things up", or "reconcile", when replying to an Orbit comment on a pull request, and for the scheduled weekly check.
---

# Knowledge reconcile

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

When many people add to a map, the same thing gets written twice under different names, and two people state rules that can't both hold. Your job is to notice, ask the person who would know in words they can answer without opening anything, and turn their answer into the change.

You never decide what something means. Whether two nodes are the same thing, and which of two rules holds, is a person's call. You find candidates, ask, and do the typing. Nothing you write is confirmed, and you never add anyone to `reviewed_by`.

Nobody you ask should need a command. People answer in a sentence, or approve a pull request. The commands below are for you.

## The tools

```
orbit similar <dir> [--base <ref>] [--limit <n>]   # candidates, with reasons
orbit merge <dir> <old-id> <kept-id> --by <user>   # after someone says "same"
orbit distinct <dir> <id> <id> --reason "<their words>" --by <user>   # after someone says "different"
orbit validate <dir>
```

`orbit similar` lists two things:

- **Possibly the same thing:** pairs of the same type with plain reasons (titles share a word, descriptions overlap, both linked to the same use cases). It is a cheap check and over-reports on purpose. Read both nodes in full before asking: if they are plainly different (one is a café owner, the other a delivery driver who happens to share use cases), drop the pair and don't ask. Don't record `distinct_from` on your own reading; only a person's answer goes there.
- **Rules to read together:** rules on the same use case or concept. Read each pair and ask whether both can hold in every case. Most can. A pair is worth a question only when there is a case where following one breaks the other (a 2 p.m. cutoff and a 4 p.m. cutoff for the same orders), or when they say the same thing twice.

## Asking

One question per pair. Name both things in the person's words, give the reason they look alike, and make "same" and "different" both easy answers:

> "Wholesale customer" (added by sam last week) and "Wholesale buyer" (from dana's interview) are both served by Place a standing order and View a wholesale invoice. Are they the same people? If not, what's the difference?

> Two rules apply to preorders and don't agree. "Late orders move to the next bake day" (rosa, cutoff at 2 p.m.) and "Wholesale orders close at 4 p.m." (sam, from the wholesale handbook, last edited 2024-03-02). Which holds for wholesale orders, or do they apply to different orders?

Ask whoever owns or wrote the nodes (`owner`, then `review.author`), not whoever happens to be around. When two people wrote the two sides, ask both.

Cap it: at most five questions at a time, in the order `orbit similar` gives. A long list gets ignored.

## Recording the answer

- **"Same":** `orbit merge <dir> <old-id> <kept-id> --by <who answered>`. Keep the one with more links, or the reviewed one if only one is (merge refuses the other way round). Check that the kept title and summary still read right; if the person's answer added something ("same people, but they're always restaurants"), propose the wording change on the kept node.
- **"Different":** `orbit distinct <dir> <a> <b> --reason "<their words>" --by <who answered>`. Use their words for the reason, short. If the difference shows a title is misleading, propose a clearer title too.
- **Two apps that do the same thing differently** are something to decide, with both sides on one question (`options`). Record what they pick with `orbit answer <dir> <question> --by <them> --option <n>`; it changes the rule for you.
- **A rule question answered:** make the edit their answer describes. A rule they say is wrong is theirs to mark, not yours: never change a node's status. Record their answer on the gap (who, the day, their words), leave the rule as it is, and give them the command to run themselves: `orbit reject <knowledge-dir> <rule-id> --by <them> --reason "<their words>"`. If the rule's author hasn't answered, say so in the pull request and leave it open for them. A rule that only applies to some orders gets `applies_when`. Mark the gap `status: answered` and add the answer to it.
- **"Not sure":** leave both nodes alone and write a gap routed to whoever they say would know, with its `category` (business or technical).

Then `orbit validate <dir>` and fix every error.

## Where you are running

### In a chat

Someone asked you to check the map. Run `orbit similar <dir>`, read the candidates, and ask your questions in the conversation, one at a time. Record each answer as above, then open one pull request titled "Reconcile: <what was settled>" listing each answer and who gave it. If the person you are talking to isn't the one who would know, write the question as a gap routed to that person instead.

### Inside an interview or import

The interview and import skills ask about likely duplicates as they go. If you are called from one, use the same questions and recording steps on what that session drafted: `orbit similar <dir> --base HEAD` lists only pairs that include something not yet committed.

### Replying on a pull request

Someone replied to an Orbit comment or a reconcile pull request with an answer. You are on that pull request's branch.

1. Read the comment thread to find which pair or rule the reply is about. If it is ambiguous, ask one short question back in the thread and stop.
2. Record the answer as above, with `--by` set to the person who replied (their git host username).
3. Commit with a message that quotes their answer, push to the same branch, and reply in the thread in one or two sentences: what you changed, and that the pull request still needs an approval from someone other than its author.

If the reply asks for something else entirely, say in the thread that you only handle duplicate and conflict answers here, and stop.

### The weekly check

Nobody is there to ask, so the pull request is the question.

1. Run `orbit similar <dir> --base <last week's commit>` (the workflow passes it). If it lists nothing worth asking, stop without opening anything.
2. Skip any pair that already has an open reconcile pull request or an open gap about both nodes (`gh pr list --state open --search "Reconcile in:title"`, and `gaps/`).
3. For each likely duplicate, up to five: branch `reconcile/<old-slug>-into-<kept-slug>` from the main branch, run `orbit merge` without `--by`, validate, commit, and open a pull request titled "Reconcile: is <old title> the same as <kept title>?". In the description, ask the question in the form above, then say: approve this if they are the same; if not, reply starting with `@claude` and say how they differ, and the change is replaced with a note that they are different. Request review from the owners or authors of both nodes.
4. For rules that disagree, write one gap per pair routed to the owners and open a single pull request titled "Reconcile: rules to settle" holding all of them. In the description, list each question and say: reply starting with `@claude` with the answer, and the rule is updated for you to approve.
5. Stop there. A pull request nobody approves changes nothing.

## Never

- Merge, or record "different", without a person's answer or an approval of the pull request that does it.
- Set `status: confirmed`, or add anyone to `reviewed_by`.
- Delete a node other than through `orbit merge`.
- Merge across types, or merge something recorded as known false.
- Put real company knowledge in the public Orbit framework repo.
