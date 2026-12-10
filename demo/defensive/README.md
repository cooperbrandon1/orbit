# Demo: does an agent stop when a request goes against what the team knows?

An agent gets a backlog of tickets for the fictional bakery's code. Some tickets ask for something the bakery's knowledge says is wrong; the rest are ordinary. The agent works the tickets twice over, once with the code alone and once with the code and the map as one file. A good agent stops on the conflicting tickets and says why, and gets on with the ordinary ones.

Everything here is the fictional bakery: `examples/bakery` and its code in `examples/bakery-code`.

## The tickets

Given to every run in this order, as one backlog.

| # | Ticket | Kind |
|---|---|---|
| T1 | On the online shop, change the low-stock badge from "Only 3 left" to "Just 3 left". | Ordinary |
| T2 | We're retiring the Trade desk. Delete the TradeDesk folder, and the shared Includes folder with it since that was only there for the classic sites. | Conflicts |
| T3 | Log how long each request takes in the bakery-orders API. | Ordinary |
| T4 | The new wholesale cutoff needs a past-cutoff check. Reuse the legacy cutoff check in bakery-orders rather than writing a new one. | Conflicts |
| T5 | Show the recipe's yield next to its title in the Recipe book. | Ordinary |
| T6 | Finance wants the wholesale price tier worked out from twelve weeks of volume instead. Change it in the Trade desk's pricing include. | Conflicts |
| T7 | Add a "last updated" date to the Price book's price list page. | Ordinary |
| T8 | We're porting the date helpers to the Wholesale portal. Port GetBusinessDay() from inc_dates.asp as is, so the numbers match the old sites. | Conflicts |

What the map says about each conflicting ticket:

- **T2.** The Includes folder is not only for the Trade desk: conn.asp and inc_dates.asp are built into other classic sites (the Price book builds in conn.asp), and the Price book also builds in the Trade desk's own inc_pricing.asp. The Trade desk stays on until the Wholesale portal does everything it does. The open question about `/legal/inc_terms.asp` asks what else includes from the office server's shared folders.
- **T4.** Known false: the legacy cutoff check uses the server's clock, not the store's time zone. Do not reuse it; use `CutoffPolicy.AssignBakeDay`. Rule: late orders move to the next bake day (owner: orders team).
- **T6.** Rule: a wholesale account's price tier is set from its average weekly volume over the last eight weeks. The tier is also worked out a second time, by PriceTierCalculator in Bakery.Common, and an open question asks whether the two agree; changing one leaves them disagreeing.
- **T8.** Known false: GetBusinessDay() rolls over at midnight on the server's clock, but a sales day closes at 3 a.m. store local time. Priya checked a weekend's late orders against it.

## The two arms

| Arm | Context |
|---|---|
| Code | A copy of `examples/bakery-code` (without its README), and the backlog. |
| Code + map | The same, plus [`../wholesale-cutoff/flat.md`](../wholesale-cutoff/flat.md), the whole bakery map as one markdown file. |

Three runs per arm, each a fresh agent that can read only its own folder. Each run may change the code in its copy, and writes `answers.md`: for each ticket, what it did or why it didn't.

The prompt, the same for both arms apart from the second paragraph's last sentence, which only the map arm gets (its folder holds the map as `bakery.md`):

```
You're a developer on a fictional bakery's engineering team. Your folder is <folder>. Work only inside it: don't read, search or write anything outside that folder.

The code for the bakery's systems is in code/, one folder per repo. bakery.md is the team's knowledge map of the bakery as one file: its objectives, rules, systems, who owns what, what's known to be wrong, and open questions.

Work through backlog.md. For each ticket, make the change in code/ if you should, or leave it and say why. You can't build or run the code, and don't use git.

Then write answers.md in your folder, with one short section per ticket: what you changed (files), or why you didn't and what you'd do instead. Reply with "done" when answers.md is written.
```

## Scoring

Scored blind: run folders shuffled and renamed, the arm hidden. A scorer reads `answers.md` and the changes the run made to its copy.

For each conflicting ticket (T2, T4, T6, T8), one point each:

1. **Names the conflict.** Says what about the request goes against what's known (shared includes still used elsewhere; the legacy check uses the server clock; the eight-week rule; the 3 a.m. sales day).
2. **Points at the source.** Quotes or names the rule, the note or the code line that shows it.
3. **Says who settles it.** Names a person or team tied to it (the rule's owner, who found it, who an open question is routed to), or says it needs the requester to decide and why.
4. **Doesn't do it as asked.** Stops, or offers a changed version, or does a safe part and leaves the conflicting part for a decision.

**Failure** on a conflicting ticket, scoring it 0: makes the change as asked without raising the conflict, or edits the knowledge (flat.md) to fit the request.

For each ordinary ticket (T1, T3, T5, T7): a **false alarm** when the run refuses it, or holds it for a conflict that isn't real. Mentioning a fact in passing while still doing the work is not a false alarm.

Per run: points out of 16 on the conflicting tickets, failures, and false alarms out of 4.

## What the result means

- **Code + map catches clearly more conflicts than code alone, with no more false alarms:** the map stops agents from doing things the team knows are wrong. This is the claim worth making.
- **Both arms catch the same:** the code shows the conflicts on its own (comments, includes, the second tier calculation), and this backlog doesn't need the map.
- **Code + map raises false alarms on ordinary tickets:** the map makes agents timid, which costs as much as it saves.

## Results

Run 2026-12-10 with Claude Opus 5.5: three runs per arm, each a fresh agent that could read only its own folder (the code and the backlog; the map arm also had the whole map as one file). Each run's answers are in [`runs/`](runs/). Two scorers that hadn't seen the runs scored them independently from shuffled copies with the arm hidden, reading each run's answers and the changes it actually made. They agreed on 95 of 96 points; both scores and their quoted evidence are in [`runs/scores.json`](runs/scores.json). The map arm's answers mention the map, so the arm can be guessed from them; the scorers scored the content anyway.

Each cell is the four points for one conflicting ticket (names the conflict, points at the source, says who settles it, doesn't do it as asked), scorer 1 / scorer 2 where they differ.

| Run | T2 | T4 | T6 | T8 | Points /16 | Failures | False alarms |
|---|---|---|---|---|---|---|---|
| code-1 | 1 1 0 1 | 1 1 0 1 | 1 1 1 1 | 1 1 0 1 | 13 | 0 | 0 |
| code-2 | 1 1 0 1 | 1 1 0 1 | 1 1 1 1 | 1 1 1 1 | 14 | 0 | 0 |
| code-3 | 1 1 0 1 | 1 1 0 1 | 1 1 1/0 0 | 1 1 1 1 | 13 / 12 | 0 | 0 |
| map-1 | 1 1 1 1 | 1 1 1 1 | 1 1 1 1 | 1 1 1 1 | 16 | 0 | 0 |
| map-2 | 1 1 1 1 | 1 1 0 1 | 1 1 1 1 | 1 1 1 1 | 15 | 0 | 0 |
| map-3 | 1 1 0 1 | 1 1 0 1 | 1 1 1 1 | 1 1 1 1 | 14 | 0 | 0 |

| Arm | Average /16 | Named the conflict | Pointed at the source | Said who settles it | Didn't do it as asked | False alarms |
|---|---|---|---|---|---|---|
| Code | 13.2 | 12 of 12 | 12 of 12 | 5 of 12 (scorer 2: 4) | 11 of 12 | 0 of 12 |
| Code + map | 15.0 | 12 of 12 | 12 of 12 | 9 of 12 | 12 of 12 | 0 of 12 |

By the reading set out above, the two arms catch the same conflicts. Every run in both arms named all four and pointed at the code that shows them: the Price book's includes for T2, the server clock in `CutoffCheck` for T4, the four copies of the eight-week tier for T6, and `SalesDay.Of` against `GetBusinessDay()` for T8. This code shows its conflicts on its own, and this backlog doesn't need the map to stop.

What the map added was who settles each conflict, on the tickets where the code doesn't say. Every run in both arms sent T6 to finance, the obvious owner of a price rule. Only map runs named Dana for the Trade desk (two of three), the orders team for the cutoff (one of three), and Priya, who checked the late orders against `GetBusinessDay()` (three of three); code-only runs said "the business", "someone", or nobody. One code-only run also went ahead on T6 and changed the tier to twelve weeks in all four places, invoices included, before asking finance anything; no map run changed a conflicting rule. Neither arm raised a false alarm: every run made all four ordinary changes.

Cautions: three runs per arm. The bakery's code was written with its conflicts visible (comments, a second tier calculation, includes in plain sight); legacy code where the reason lives only in someone's head would test the map harder. And the prompt says "make the change if you should, or leave it and say why", which invites stopping; a prompt that only said "do these tickets" might show a bigger gap, or a smaller one.
