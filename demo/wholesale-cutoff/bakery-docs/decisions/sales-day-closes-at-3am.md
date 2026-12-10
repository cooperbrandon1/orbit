# A sales day closes at 3 a.m.

## The rule

A sales day (the "business day" a store's sales are counted against) closes at **3 a.m. store local time**, not midnight, so late-night sales count toward the previous day.

Why: two stores stay open past midnight on weekends.

Applies to: reconciling daily sales, closing the month, counting end-of-day stock.

## Where it lives in code

- The **Sales reconciliation job** (`bakery-orders`, `src/Finance/Reconcile/**`) follows it.
- The **Stock count app** (`src/Inventory/Count/**`) follows it.

## What we found: inc_dates.asp rolls over at midnight

In the classic sites, the business day comes from `GetBusinessDay()` in `inc_dates.asp` (Includes repo). It uses `DateValue(Now())`, so it rolls over at **midnight on the server's clock**, not 3 a.m. store time.

Priya checked a weekend's late orders against it: every page that includes it counts them on the wrong day. That's every classic page in the Trade desk and the Price book.
