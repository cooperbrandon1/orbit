---
name: knowledge-rewrite
description: Build the new version of an app from the Orbit knowledge map, one use case at a time: get the decisions it needs, take the tests that pass on the old version as the target, write the new code, and put it on the map in the same piece of work. Use when someone says "rewrite this app", "build the new version of X", "modernize X" or "move this use case over", or asks what to do next in a rewrite. Building the map file itself is knowledge-publish.
---

# Knowledge rewrite

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

Three things say what to build. The map says what people do, which rules hold and who else depends on it. The old code has the details. The tests say whether the new version does the same. Take one use case through to the end before you start the next.

## Find the pieces

1. **The knowledge repo** (`orbit.config.yaml` and `nodes/`), **the old code, the new code** if there is any yet, and **the tests** that run against the old version. Ask once for what you can't find. This writes to the knowledge repo, so it needs a working copy: if there is none here, `~/.orbit/settings.json` may have its address, and you can clone it beside the code. Ask for the git host username of the person you are working with too: they are the author of what you write on the map.
2. **Is the map about this code?**
   ```
   orbit drift <knowledge-dir> --code-dir <old-code> --repo <old-repo>
   ```
   Code that changed since it was read, was read from another copy, or wasn't compared because nobody recorded what was read, gets read again first (the knowledge-survey skill, on this use case's files). Skip that and you build what the app used to do, or what a staging site does and production doesn't.
3. **Which use case?** If they haven't picked one:
   ```
   orbit parity <knowledge-dir> --from <old-repo> --to <new-repo>   # what hasn't been carried over yet
   orbit shared <knowledge-dir>                                     # shared code, in the order to move it
   ```
   Suggest one that others start from. Once it is built, every use case after it can be tried against it.
4. **Read what bears on it:**
   ```
   orbit context <knowledge-dir> <use-case-id>      # steps, what nobody has decided, known false, rules, what comes before and after
   orbit affected <knowledge-dir> <old files its steps name> --repo <old-repo>   # who else uses that code and data
   ```

## Get the decisions it needs

`orbit context` lists them under "Nobody has decided these yet": each is a question where the old code goes against what somebody said, or does the same thing two ways. **Ask only the ones on this use case, and don't build it until they are answered.** The rest can wait for their own screen.

- **Ask whoever each is for**, in the question's own words, with both sides. When the person you are working with is the one, ask now and write it down: `orbit answer <knowledge-dir> <question> --by <them> --option <n>`, or `--says "<their words>"` when neither side is right. Only what they said, never what you expect them to say.
- **When it's somebody else**, send them the map's page for their questions (`#questions/<name>`), or write the message for the person to send. Take a use case with nothing to decide meanwhile.
- **When the person tells you to go on without an answer**, build what the old version does there, keep it in one place that is easy to change, and list it in the pull request as undecided.

**Everything nobody asks about carries over as the old code has it**: every rule marked Inferred, every limit, every odd special case. You don't need anybody's yes for those, and you don't leave one out because it looks wrong. If one does look wrong, it is something to decide: write the question with both sides (the knowledge-survey skill has the format), ask, and wait.

Guesses at why don't hold up a build. Mention the ones on this use case once, so whoever knows can say.

## The tests are the target

- **Use the tests that pass on the old version, and never change what one checks to get a pass.** Each check stands for a step or a rule. When the new version fails one, the new version is wrong until someone with a say in it decides otherwise.
- **Each app switches between its old and new version on its own.** A journey through two apps has to run with the first one new and the second one still old. Give each app a driver with the same actions for both versions (sign in, set up an order, read it back) and keep the checks out of the drivers.
- **A step or rule with no test:** write one and see it pass on the old version first. A check that has never passed anywhere proves nothing.
- **Somebody picked the side the old version doesn't do:** the rule on the map already says so. Write the new check from its statement. It should fail on the old version, and that is right: say in the results which version each test ran on, so nobody reads it as a break.
- Name the use case and the step a test covers, so a failure says what stopped working. Tests stay off the map.
- Run them only where the old version's tests already run, never against production.

## Build it

- Read the old code the steps name (`code`) and what it leads to, for what the map leaves out: field lengths, formats, wording, what happens with bad input.
- **Something the old code does that neither the map nor a test mentions:** carry it over, and put it on the map as a rule read from the code. The steps are a guide to the code, never a full description of it.
- **Known false** names old code on the side somebody turned down. Build from what was decided, never from that code.
- **Leave what the next use case starts from.** An app under "What comes after" that is still on its old version has to find the same thing in the same place: the record, the status, the number. Keeping data somewhere new is a person's decision, and `orbit data <knowledge-dir> "<concept>"` lists every app it reaches.
- Follow the new repo's own conventions. Never copy a password, key or connection string out of the old code.

## Put it on the map

In the same piece of work, on a branch of the knowledge repo. Everything is `status: proposed`, and `review.author` is the person you are working with.

- **The app.** If the new version isn't on the map, ask what people will call it and who knows the work in it (`owner`). While both run they are two apps. Add `happens_in` from the use case to the new one; that leaves a Reviewed use case Reviewed.
- **The code:** one node per coherent piece, with `repo`, `paths` and `review.verified_at` as `orbit survey` prints it for the new repo. Link it `part_of` the app, `enforces` each rule it holds to with the file in `at`, and `depends_on` what it uses.
- **The reading:** add the new app's steps to `read/<use-case-slug>.yaml`, each with its `app`, `code`, `reads`, `changes` and `at`, and leave the old app's steps alone. Update `read` and `commits`.
- **Where the map turns out to be wrong,** write a report (below). Don't edit somebody's claim to match what you built.

```yaml
# read/place-standing-order.yaml, after the Trade desk's steps
  - id: set-up-in-portal
    app: app:wholesale-portal
    title: Set up or change the order
    person: Picks the breads, the quantities and the delivery days.
    system: Saves a new version that starts after the next cutoff, on a day the store bakes.
    code: [code:bakery-orders/src/Wholesale/Portal/StandingOrders.cs#ChangeAsync]
    changes: [orders-db.standing_orders]
    at: [/wholesale/standing-orders]
```

## Check it

```
orbit validate <knowledge-dir>
orbit survey <knowledge-dir> --code-dir <new-code> --repo <new-repo> --strict
orbit parity <knowledge-dir> --from <old-repo> --to <new-repo>
orbit diff <knowledge-dir> --base <main branch> --actor <their username>
```

Run the tests for this use case on the new version. Then run each use case under "What comes after" with the new version in front and the later app still on its old one. That is what shows the old app can pick up what the new one leaves; no test of this use case alone can.

## Hand it over

Open two pull requests that name each other, one for the code and one for the knowledge repo, and leave merging to a person. The code one says:

- which use case, by id, and which tests ran, with the version of each app they ran on
- what was decided for it, and who decided
- anything built without a decision, and who can settle it
- what the old version did that this one doesn't, and why

The knowledge one says what was read and what was decided. Nothing in `read/` or on code needs a review. If the team squashes pull requests, the branch's commits are gone once the code is merged, so put the merged commit in `verified_at` then.

Then name the use case that could come next and the ones waiting for an answer.

## When the map is wrong, or someone corrects you

Write files in the knowledge repo and say in one line what you wrote.

**What you find doesn't match a node:** write a report. Never edit the node or change its status; the trust word stays until a person decides.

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
sources: [<where you saw it: code:<repo>/<path>#<symbol>, or session:<YYYY-MM-DD>-<slug>>]
```

**A person corrects you about how the business works:** if it contradicts a node, write a report with their words in `found`. If it is new, propose it as a node with `review.author` set to them and `session:<YYYY-MM-DD>-<slug>` as the source, and read it back in one sentence first.

## Never

- Pick a side yourself, or write down an answer nobody gave.
- Set `confirmed`, fill in `reviewed_by`, take an Inferred mark off, or run `orbit confirm`, `override` or `reject`.
- Change what a test checks so the new version passes.
- Retire the old app, its data or its code. When the last use case has moved, say so, and list what `orbit affected` still finds using it.
