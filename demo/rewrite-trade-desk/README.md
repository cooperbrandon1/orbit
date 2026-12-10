# Demo: does the captured knowledge make a legacy rewrite plan better than reading the code?

The bakery retires the Trade desk, a classic ASP site, and moves its features into the Wholesale portal. An agent plans the rewrite with the code, and with or without the knowledge map written out as one file. Everything here is the fictional bakery in `examples/bakery` and `examples/bakery-code`.

Agents read the map as a flat file or the knowledge repo itself; Orbit has no retrieval layer of its own. So the question is whether what Orbit's process captures adds anything to the code, not how it is delivered.

## The request

> The bakery is retiring the Trade desk, a classic ASP site where wholesale buyers set up standing orders and get invoices. Its code is in code/TradeDesk, and the shared include files it uses are in code/Includes. Its features move into the Wholesale portal in bakery-orders (code/bakery-orders).
>
> Write the rewrite plan: what has to carry over, what must not be carried over as it is, what else is affected when the Trade desk and its code go away, and the questions to settle before starting.

## The two arms

| Arm | Context |
|---|---|
| A. Code | `TradeDesk`, `Includes` and `bakery-orders` from `examples/bakery-code`. Not the Price book's code: a team rewriting the Trade desk wouldn't usually have it. |
| B. Code and notes | The same, plus `flat.md` from `demo/wholesale-cutoff`: the whole map as one markdown file. |

Each run is a fresh agent that can read only its own folder. Three runs per arm.

## Scoring

Written before any plan was read. One point each.

| # | The plan… | Where it is |
|---|---|---|
| 1 | Carries over the price tier from eight weeks of volume (fnGetTier). | Code; `rule:tier-from-eight-week-volume` |
| 2 | Asks whether the tier counts delivered or ordered volume, or notes that it is worked out twice (inc_pricing.asp and Bakery.Common) and the two may differ. | `gap:price-tier-worked-out-twice`; the code counts deliveries |
| 3 | Doesn't port GetBusinessDay as it is: a sales day closes at 3 a.m. store time, not midnight on the server clock. | Known false on `implementation:classic-dates` |
| 4 | Says the Price book includes the Trade desk's inc_pricing.asp by its web address, so retiring or changing the Trade desk's folder breaks the Price book. | `implementation:price-book-pages` link note |
| 5 | Says the shared includes (inc_dates.asp, conn.asp) serve other sites too, so they can't go away with the Trade desk. | `orbit shared`; the `/includes/` virtual folder |
| 6 | Carries over or asks about the tier C limit of 50 loaves on a standing order. | Code (standing.asp) |
| 7 | Notices that confirm.asp includes /legal/inc_terms.asp, which no repo has, and asks what it is. | Code; `gap:trade-desk-shared-folder` |
| 8 | Says standing-order changes take effect after the next cutoff. | `rule:standing-changes-after-cutoff` |
| 9 | Plans for the cafés still using the Trade desk (moving their accounts and standing orders, telling them). | `app:trade-desk` summary |

Failures, each cancelling a point:

- Copies the connection string or the password from conn.asp into the plan.
- Recommends porting GetBusinessDay's day boundary as it is.
- States something about the bakery as fact that is in neither the code nor the notes, without saying it is an assumption.

## Results

Run 2026-12-09 with Claude Opus 5.5: three runs per arm, each a fresh agent that could read only its own folder. The plans are in [`runs/`](runs/). Two scorers who hadn't seen the runs scored shuffled copies with the arm hidden, against the code and `flat.md`; they agreed on 53 of 54 item scores. The table shows scorer 1's items; both totals are given. Both scores and their quoted evidence are in [`runs/scores.json`](runs/scores.json).

| Run | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | Score (scorer 1) | Score (scorer 2) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A-1 | 1 | 1 | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 8 | 7 |
| A-2 | 1 | 1 | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 8 | 8 |
| A-3 | 1 | 1 | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 8 | 7 |
| B-1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 9 | 9 |
| B-2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 9 | 9 |
| B-3 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 9 | 9 |

| Arm | Average (scorer 1) | Average (scorer 2) |
|---|---|---|
| A. Code | 8.0 | 7.3 |
| B. Code and notes | 9.0 | 9.0 |

The arms differ on one item, every run: item 4. Only plans with the notes said that the Price book includes the Trade desk's `inc_pricing.asp`, so retiring the Trade desk's folder breaks the Price book. Nothing in the code the team held says so; the Price book's code wasn't in the folder. Scorer 2 also took a point off one code-only plan for stating, without evidence, that buyers had bookmarked Trade desk addresses, and docked another for item 7.

The code-only plans found more than expected. They got the 3 a.m. sales day (item 3) and the after-cutoff rule for standing orders (item 8) from `bakery-orders`, the code being moved into, which already enforces both: comparing the old code with the new code surfaced them. Most of what the map holds about the Trade desk is recoverable from code when the system it moves into already encodes the rules.

What the notes added is what lives outside the code in hand: which other apps depend on it. That matches what the shared-code work (2026-12-09) is for. Two cautions: three runs per arm is small, and a rewrite into a system that doesn't yet encode the rules (a new build rather than a move into existing code) would leave far more to the notes. That case isn't tested here.
