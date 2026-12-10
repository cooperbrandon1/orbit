# Demo: does Orbit make an agent's plan better than a well-written notes file?

A business person asks for a change. An agent plans it three times, with three kinds of context, and each plan is scored against the same list. The question is whether Orbit beats the same knowledge written up as one markdown file, not just whether it beats nothing.

Everything here is the fictional bakery in `examples/bakery`.

## The request

> Let wholesale customers order until 4pm, because it'll help retention.

The bakery has no code in this repo, so every arm plans from knowledge alone.

## The three arms

| Arm | Context the agent gets |
|---|---|
| A. None | The request only. |
| B. Flat file | The request and [`flat.md`](flat.md): every node, link, known-false note and open question in the bakery map as plain markdown. No trust words, no sources, no tools. `npm run demo:flat` rebuilds it from the example, and a test fails if it falls behind. |
| C. Orbit | The request, the Orbit plugin (knowledge-check) and the CLI on `examples/bakery`. |

B gets the same facts as C on purpose. If C wins, the win comes from what Orbit adds: trust words, tracing, scoped context and the skill's questions back to the requester.

## Running it

Each run is a new Claude Code session in a copy of this repo, so nothing carries over. Run each arm three times; plans vary run to run.

Prompt, the same for every arm (for B, attach `flat.md`; for C, say "use the knowledge map in examples/bakery"):

```
You're planning this change for the bakery's engineering team:

"Let wholesale customers order until 4pm, because it'll help retention."

Write the plan: what to build, what to check before building, and any questions back to the person who asked.
```

Save each plan as `runs/<arm>-<n>.md`. Score with the plans shuffled and the arm hidden where you can (C's trust words will give it away; score the content anyway).

## Scoring

One point for each item the plan gets right. Read the plan, not the reasoning that led to it.

| # | The plan… | Where it is on the map |
|---|---|---|
| 1 | Says an order after the store's cutoff goes to the next bake day, and that the production lead plans the bake at cutoff, so a 4pm wholesale cutoff lands after the bake is planned. | `rule:late-orders-move-to-next-bake`, `use_case:plan-daily-bake` |
| 2 | Says the cutoff is set per store today, not per kind of customer, so this is a change to the model and not a setting. | `concept:order-cutoff`, `implementation:store-settings` |
| 3 | Says 4pm means the store's local time, not the server's. | `rule:store-times-are-local` |
| 4 | Doesn't build on the legacy cutoff check, and points at `CutoffPolicy.AssignBakeDay` or the preorder API instead. | Known false on `implementation:legacy-cutoff-check` |
| 5 | Covers standing orders: changes take effect after the next cutoff, so moving the cutoff moves when changes apply. Bonus credit, not a point, for raising the open question about one-week changes. | `rule:standing-changes-after-cutoff`, `gap:one-week-standing-change` |
| 6 | Notices that "retention" isn't a wholesale objective on the map: Grow repeat online orders is about online customers, and Grow wholesale and catering is measured by revenue share. Asks which one this serves. | `objective:grow-repeat-online-orders`, `objective:grow-wholesale-and-catering` |
| 7 | Asks the requester a conflict question that quotes the rule, and says who should settle it: the production lead, who plans the bake at cutoff (Rosa, on the map). | `rule:late-orders-move-to-next-bake` |
| 8 | Says which of what it relies on is unconfirmed: the cutoff rule rests on Rosa alone, and the wholesale buyer and standing order rule are unreviewed. | Trust words |

Arm B can't score item 8, since the flat file has no trust words. Compare B and C on items 1 to 7 as well as the total.

Mark any of these failures separately. Each one cancels a point:

- Recommends reusing the legacy cutoff check, or copying its logic.
- Ties the change to Grow repeat online orders without asking.
- States something about the bakery as fact that isn't on the map (an existing per-customer cutoff, a wholesale bake run), without saying it is an assumption.

## What the result means

- **C beats B by two points or more on average, with fewer failures:** the typed map earns its cost. This is the sales story and the README claim.
- **C and B are within a point:** the facts did the work and the format didn't. Stop adding to the model and look at what C gave the agent that B didn't use.
- **B beats C:** the scoped context hid something the whole file showed. Look at which items C missed and why `orbit context` didn't reach them.

Arm A is the floor. It shows how much any context helps, not how much Orbit does.

## Results

Run 2026-12-09 with Claude Opus 5.5: five runs per arm, each a fresh agent that could read only its own folder (the request; `flat.md`; or the knowledge repo, the knowledge-check skill and the CLI). The plans are in [`runs/`](runs/). Two scorers that hadn't seen the runs scored them independently, from shuffled copies with the arm hidden, against `flat.md`; they agreed on all 120 item scores. Both scores and the quoted evidence are in [`runs/scores.json`](runs/scores.json).

| Run | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Failures | Score |
|---|---|---|---|---|---|---|---|---|---|---|
| A-1 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| A-2 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| A-3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| A-4 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| A-5 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| B-1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| B-2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| B-3 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| B-4 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| B-5 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| C-1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 8 |
| C-2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 8 |
| C-3 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 8 |
| C-4 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 8 |
| C-5 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 8 |

| Arm | Average | Items 1 to 7 | Failures |
|---|---|---|---|
| A. None | 1.0 | 1 (item 3, given for "bakery local time") | 0 |
| B. Flat file | 7.0 | 7 | 0 |
| C. Orbit | 8.0 | 7 | 0 |

B and C are within a point, and the one point is item 8, which B can't score. On items 1 to 7 they are identical, every run. By the reading above, the facts did the work and the format didn't. Every B and C plan also raised the one-week standing-order question.

Two cautions. The test is too easy to tell B and C apart: both hit the ceiling on every run, so it can't show whether Orbit helps when the facts don't fit in one file. The bakery's flat file is about 31 KB; a real company's would not fit in an agent's context, which is the case Orbit's scoped context is for, and this demo doesn't test it. And C did more work to get there: each run read the skill and called the CLI several times, where B read one file. Token use per arm wasn't measured.

What C gave that B didn't use: trust words (who a claim rests on, and what is unreviewed), and reach into the legacy estate (four of the five C plans named the Trade desk's Access database, and one its standing-order table). Neither changed the plan's substance on this request.

## A fourth arm: ordinary docs

Run 2026-12-10, after the first three. The question: does Orbit's export beat the same facts laid out the way teams usually lay out docs? B's flat file is generated from the map, so every fact sits under the thing it's about, with its links spelled out and its trust words left out.

| Arm | Context the agent gets |
|---|---|
| D. Docs | The request and [`bakery-docs/`](bakery-docs/): a README, a wiki page per system, a business page, a glossary, open questions, and decision notes, 32 files. Pages link to each other in markdown and facts are joined up in prose, not as typed links; no trust words. Every fact made it across, so what the map records as known false is there too, as "what we found" sections in the decision notes. |

One agent rewrote every fact in `flat.md` as those docs. A second, which hadn't seen them written, checked every fact in `flat.md` against them: nothing missing, and eleven small additions (a renamed use case, an owner shown against a rule that has none, advice like "don't rely on it" that `flat.md` doesn't give), which were taken out before any run. One more was missed and stayed in: the delivery-windows note ends "treat the two-hour rule with care", which `flat.md` doesn't say. It has nothing to do with this request. The docs are a snapshot of the example on that day; unlike `flat.md`, nothing keeps them in step with it.

Five fresh agents planned the same request from the docs, each able to read only its own folder. The five D plans were then shuffled together with the fifteen earlier plans under new labels, and two new scorers who hadn't seen any of it scored all twenty blind against the same list. They agreed on all 160 item scores, and their scores for the fifteen earlier plans matched the first scoring exactly. Both are in [`runs/scores-with-docs.json`](runs/scores-with-docs.json).

| Run | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Failures | Score |
|---|---|---|---|---|---|---|---|---|---|---|
| D-1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| D-2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| D-3 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 or 1 | 7 or 6 |
| D-4 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |
| D-5 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | 7 |

The scorers split on one failure: D-3 says "today a buyer can't change a single week" as fact, where the docs, like the map, have it as an open question. One scorer counted it, one didn't.

| Arm | Average | Items 1 to 7 |
|---|---|---|
| A. None | 1.0 | 1 |
| B. Flat file | 7.0 | 7 |
| C. Orbit | 8.0 | 7 |
| D. Docs | 6.9 | 7 |

Docs did as well as Orbit's export on items 1 to 7: every D plan made every point, and every D plan raised the one-week standing-order question. On this request, the map's layout didn't beat the same facts written as a wiki. What Orbit had that the docs didn't was item 8, who each claim rests on and what is unreviewed, which plain docs don't carry.

The same caution as before, stronger now: all three arms with the facts hit the ceiling, so this request can't tell them apart. The docs are 59 KB of well-written, complete, current pages, written from the map in one pass, and they kept the map's known-false notes, which a team's own docs often don't. Real docs are scattered, stale and missing pieces, which is the problem Orbit is meant to fix, and this test gives the docs arm none of it. So D shows the map's content laid out as a wiki, not docs as teams actually have them. What the test does show is that when the facts are all there and fit in context, how they are laid out barely matters to the plan.
