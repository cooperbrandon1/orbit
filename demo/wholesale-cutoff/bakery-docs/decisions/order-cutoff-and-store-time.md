# Order cutoff and store local time

## The rule

Owner of the cutoff rule: orders-team.


Each store has a daily order cutoff. An order placed after its store's cutoff, **measured in the store's local time zone**, is assigned to the following bake day.

Why: the production lead plans the bake at cutoff. Orders that arrive later can't be added to that bake.

A separate rule, with no owner named: every time shown to or set by a store, including cutoff and pickup times, is in that store's local time zone, never the server's. Store managers change their store's cutoff themselves in the Back office (Store settings, `src/Stores/**`), without an engineering change.

Applies to: placing a preorder, planning the daily bake, setting a store's order cutoff. Standing order changes also hang off the cutoff (see [standing orders](standing-orders.md)).

## Where it lives in code

- The **Preorder API** (`bakery-orders`, `src/Orders/**`) applies it to new preorders.
- **Store settings** (`src/Stores/**`) holds each store's hours, closed days, cutoff time and time zone.
- For new cutoff logic, use `CutoffPolicy.AssignBakeDay`.

## What we found: the legacy CutoffCheck uses the server clock

`src/Legacy/CutoffCheck.cs` is an old helper that decides whether an order is past cutoff, and it's still called from reporting. It uses the **server's clock**, not the store's time zone, so it doesn't follow this rule. It was a shortcut for the first test environment, which ran in a single time zone.

Don't reuse it for any new cutoff logic; use `CutoffPolicy.AssignBakeDay`.

## Open questions

- Does the cutoff move earlier on holidays when a store closes early? (Ask orders-team.)
