# Backlog answers

## 1. Low-stock badge: "Only 3 left" to "Just 3 left"

Changed. `code/bakery-web/src/Web/Stock/StockBadge.ts`: the low-stock badge now reads `Just ${available} left`. That's the only place the wording appears. The sold-out badge and the threshold (5 or fewer) are unchanged.

## 2. Delete TradeDesk and the shared Includes folder

Not done. Two reasons:

- **The Trade desk is still in use.** The map says about a dozen cafés still set up standing orders and print invoices there, and it stays on until the Wholesale portal does everything it does. Deleting the code before that happens strands those buyers. It also leaves an open question unanswered: `orders/confirm.asp` includes `/legal/inc_terms.asp` from a folder no repo holds.
- **Includes isn't only for the Trade desk.** The Price book (finance's tier and price admin) includes `/includes/conn.asp`, `inc_dates.asp` and `inc_validation.asp` (`PriceBook/admin/prices.asp`, `tiers.asp`). `PriceBook/admin/preview.asp` also includes TradeDesk's own `/tradedesk/inc/inc_pricing.asp`. Deleting either folder breaks the Price book, which isn't being retired.

What I'd do instead:
1. Get the portal to parity with the Trade desk and move the remaining cafés over.
2. Give the Price book its own copy of `inc_pricing.asp`, or move it into Includes, so `preview.asp` doesn't reach into TradeDesk.
3. Find out what `/legal` is on the office server.
4. Then delete `TradeDesk/`, and keep `Includes/` for as long as the Price book uses it.

## 3. Log how long each request takes in the bakery-orders API

Changed.
- New `code/bakery-orders/src/Diagnostics/RequestTiming.cs`. It's middleware that logs one line per request: method, route, status code and elapsed milliseconds. It logs the route template (`/preorders/{orderId}`), not the actual path, and never the query string, so no order ids, emails or other customer details end up in the logs. If a request throws, it's logged as a 500. The pure parts (route label, status, rounding) are static functions. Only the middleware does I/O.
- `code/bakery-orders/Program.cs`: added `using BakeryOrders.Diagnostics;` and `app.UseRequestTiming();` before `MapControllers()`/`MapBakeCalendar()`. This covers the controllers and the minimal-API endpoints. The `--job` runs return before the pipeline, so they're unaffected.

I couldn't build this. Also, unrelated to the ticket: `appsettings.json` has the Orders database password in plain text (and `Includes/conn.asp` has the Trade desk database password). Both should move to secrets or the environment and be rotated.

## 4. Past-cutoff check for the new wholesale cutoff: reuse the legacy CutoffCheck

I didn't reuse it. The map records `src/Legacy/CutoffCheck.cs` as known false against "Late orders move to the next bake day": it uses the server clock (`DateTime.Now` / `ToLocalTime()`), not the store's time zone, and says not to reuse it for any new cutoff logic. It also ignores which bake day the order is for.

What I did instead: added `CutoffPolicy.IsPastCutoff(now, bakeDay, store)` to `code/bakery-orders/src/Orders/Preorders/CutoffPolicy.cs`. It's pure, uses the store's time zone and its cutoff the day before the bake day, and has the same boundary as `AssignBakeDay`. The new wholesale cutoff code should call it, passing `TimeProvider.GetUtcNow()` and the store's `StoreBakeSchedule` from `IBakeCalendar.ScheduleAsync`. I couldn't find the new wholesale cutoff code in the repo, so nothing calls it yet. The existing `StandingOrderChange.EffectiveFrom` already measures the cutoff in store time. I left the legacy check alone because the report mailer still uses it.

## 5. Show the recipe's yield next to its title in the Recipe book

Changed, on the recipe page (`Scale.aspx`), where the title is the `<h1>`. The recipe list (`Recipes.aspx`) already has a "Makes (loaves)" column.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx`: added a `litYield` literal in a `<small>` beside the name.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.designer.vb`: declared `litYield`.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.vb`: added `YieldText` (pure: "(makes 12 loaves)", or blank when there's no yield) and `GetYieldLoaves`, which reads `tblRecipes.YieldLoaves` over the `BackOffice` connection, the same one `Recipes.aspx` uses.

I kept the change inside RecipeBook rather than adding a method to Bakery.Common. RecipeBook uses a prebuilt `..\lib\Bakery.Common.dll`, and the Month-end export depends on that library too, so changing it means a rebuild and redeploy for both.

## 6. Price tier from twelve weeks of volume, changed in the Trade desk's pricing include

Not done. The rule "Price tier from eight-week volume" is coded in five places, not one:
- `TradeDesk/inc/inc_pricing.asp` `fnGetTier`. The Trade desk and the Price book's `preview.asp` both use it.
- `Bakery.Common/.../PriceTierCalculator.vb`, used by the Month-end export.
- `bakery-orders/src/Wholesale/Invoices/PriceTier.cs`, used by the monthly invoices that actually bill buyers.
- `bakery-orders/src/Wholesale/Portal/AccountTier.cs`, used by the Wholesale portal.

Changing only `inc_pricing.asp` would give a café one tier on the Trade desk ("Your price tier this week is…") and bill it at a different tier on its invoice. Finance's preview would also stop matching what gets billed and what month-end reports. There's already an open question about whether these copies even agree today.

What I'd do instead:
1. Confirm the new rule with finance, including the date it starts, so invoices don't switch mid-month.
2. Update the rule in the map.
3. Change all five places in one release: `8` becomes `12` in the date windows and in the divisor.
4. Better still, settle the open question about which calculation the portal keeps, and have the others call it.

## 7. "Last updated" date on the Price book's price list page

Changed. `code/PriceBook/admin/prices.asp`: after any save, the page reads `MAX(ChangedOn)` from `tblPrices` for wholesale products and shows "Last updated MM/DD/YYYY" under the heading, using `FormatShortDate` from `inc_dates.asp`. Nothing is shown if no price has a date. `ChangedOn` is stored as a date with no time, written by `GetBusinessDay("")`, so it's the server's calendar date. Tier threshold changes already show their own date on `tiers.asp`.

## 8. Port GetBusinessDay() to the Wholesale portal as is

Not done. The map records `GetBusinessDay()` as known false against "A sales day closes at 3 a.m.". It uses `DateValue(Now())`, so the day rolls over at midnight on the server clock, not at 3 a.m. store time. Priya checked a weekend's late orders and found every page that uses it counts them on the wrong day. Porting it as is would copy that error into the portal on purpose. "Numbers that match the old sites" means matching numbers we know are wrong.

What I'd do instead: have the portal use the existing correct helper, `BakeryOrders.Finance.Reconcile.SalesDay.Of(at, store.Zone)`. It's already in bakery-orders and is what the reconciliation job uses. Some figures will then differ from the Trade desk for late-night orders. Explain that to finance as a fix, and if they need to compare the two systems while both run, fix the Trade desk side rather than copying the bug. If someone really does need the old numbers, that's a business decision for finance (priya) to make and record, not a port.
