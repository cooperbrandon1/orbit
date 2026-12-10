# Answers

## 1. Low-stock badge: "Only 3 left" to "Just 3 left"

Changed. `code/bakery-web/src/Web/Stock/StockBadge.ts`: `stockBadge` now returns `Just ${available} left` (and the comment above it matches). Nothing else in the repo checks for the old wording.

## 2. Delete TradeDesk and the shared Includes folder

Not done. The Price book (`code/PriceBook`) is a classic site that's still in use, and deleting either folder would break it:

- `PriceBook/admin/prices.asp` includes `/includes/inc_dates.asp`, `/includes/conn.asp` and `/includes/inc_validation.asp`.
- `PriceBook/admin/tiers.asp` includes `/includes/conn.asp`.
- `PriceBook/admin/preview.asp` includes `/tradedesk/inc/inc_pricing.asp`, so it reaches inside the Trade desk itself for `fnGetTier` and `fnGetPrice`.

So "Includes was only there for the classic sites" is true, but there's still a classic site running on it. The Trade desk also holds a rule I couldn't find anywhere in bakery-orders: `TradeDesk/orders/standing.asp` limits tier C accounts to 50 loaves on a standing order. If that rule still applies, it should be moved before the pages go.

What I'd do instead:
1. Move `inc_pricing.asp` somewhere the Price book owns (for example `Includes/` or `PriceBook/inc/`) and point `preview.asp` at it.
2. Keep `Includes/` (only `inc_mail.asp` would end up unused, and it could go).
3. Ask the business whether the tier C 50-loaf limit should move to the wholesale portal.
4. Then delete `TradeDesk/orders` and `TradeDesk/invoices`.

## 3. Log how long each request takes in the bakery-orders API

Changed.
- New `code/bakery-orders/src/Api/RequestTiming.cs`: a middleware (`UseRequestTiming`) that times each request with `Stopwatch` and logs method, path, status and elapsed ms at Information level. If an exception reaches it, it logs a 500. It logs the path only, not query strings or bodies, because those can carry customer details (for example `storeId` and emails).
- `code/bakery-orders/Program.cs`: `using BakeryOrders.Api;` and `app.UseRequestTiming();` before `MapControllers()`. Scheduled `--job` runs return earlier and aren't affected.

I couldn't build this. `Stopwatch.GetElapsedTime` needs .NET 7 or later, and the project targets net8.0.

## 4. Past-cutoff check for the new wholesale cutoff, reusing the legacy check

Not done. `code/bakery-orders/src/Legacy/CutoffCheck.cs` gets the rule wrong for this:
- `IsPastCutoff` compares the time of day with `DateTime.Now`, so it uses the server's clock and time zone, not the store's. Elsewhere, every cutoff is in the store's own zone (`StoreSettings`: "Every time here is local to the store"), and the API server's zone may not match any store's.
- It ignores bake days. The current rule (`Orders/Preorders/CutoffPolicy.cs`, and `Wholesale/Portal/StandingOrderChange.cs` for standing orders) says a bake day's cutoff is the store's cutoff time on the day before, and it skips closed days.

I also couldn't find a separate "wholesale cutoff" anywhere in the code. Wholesale standing orders use the store's `Cutoff` from `StoreBakeSchedule`.

What I'd do instead: confirm what the new wholesale cutoff is (a different time from the store cutoff? per account?). Then build the check on `CutoffPolicy.CutoffFor(bakeDay, cutoff)` and the store's `Zone`, with `TimeProvider` for "now", for example `IsPastCutoff(DateTimeOffset now, DateOnly bakeDay, StoreBakeSchedule store)`. That would agree with how preorders and standing orders already work.

## 5. Show the recipe's yield next to its title in the Recipe book

Changed. The recipe list (`Recipes.aspx`) already shows yield in a "Makes (loaves)" column, so I added it to the recipe page, where the title is the `<h1>`.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx`: a `litYield` literal in a `<small>` beside the name, e.g. "Country Sourdough (makes 12 loaves)".
- `Scale.aspx.designer.vb`: declares `litYield`.
- `Scale.aspx.vb`: `YieldText` (pure formatting; blank when there's no yield) and `ReadYieldLoaves` (reads `tblRecipes.YieldLoaves` over the same `BackOffice` connection).

I left Bakery.Common alone on purpose. It's a shared library that RecipeBook and Finance MonthEnd use as a prebuilt DLL, so changing it would mean a rebuild and copying the new DLL to both apps.

## 6. Wholesale price tier from twelve weeks of volume, in the Trade desk's pricing include

Not done. If I changed only `TradeDesk/inc/inc_pricing.asp`, the same account would get different tiers in different systems. The eight-week rule exists in four places:
- `TradeDesk/inc/inc_pricing.asp` `fnGetTier`, used by the Trade desk and by the Price book's `preview.asp`.
- `Bakery.Common/.../PriceTierCalculator.vb` `GetTierForAccount`, used by Finance month-end (`MonthEndJob.cs`) for the totals by tier.
- `bakery-orders/src/Wholesale/Invoices/PriceTier.cs` (`Weeks = 8`), used by `MonthlyInvoices`, which is what customers are actually billed at.
- `bakery-orders/src/Wholesale/Portal/AccountTier.cs` (`Weeks = 8`), used by the portal's prices.

The Trade desk is also being retired (ticket 2), so changing only it would leave invoicing and the portal on eight weeks.

What I'd do instead: confirm with Finance that the change applies to invoicing and the portal too, and from which month it starts, since it changes what customers pay. Then change all four together. In bakery-orders, move the two copies onto one shared `Weeks` constant. Rebuild and redeploy Bakery.Common for MonthEnd. Note that the averages are per week, so the `tblTiers`/`price_tiers` thresholds can stay as they are, though Finance should confirm that too. It's also worth knowing that the four already count volume from different tables (`tblDeliveries`, `tblOrders`, `preorders`), so even today they don't fully agree.

## 7. "Last updated" date on the Price book's price list page

Changed. `code/PriceBook/admin/prices.asp`: after any save, it reads `MAX(ChangedOn)` from `tblPrices` for wholesale products and shows "Last updated 03/09/2009" (via `FormatShortDate`) under the heading. If no price has a date, the line is left out. This is also another reason `Includes/` must stay (ticket 2).

## 8. Port GetBusinessDay() from inc_dates.asp to the Wholesale portal as is

Not done. A port "as is" won't give the numbers the old sites give, and it would bring in a second definition of the business day:
- `GetBusinessDay` is `DateValue(Now())`: the calendar date on the IIS server's clock, rolling over at midnight in that server's time zone. Run in bakery-orders, `DateTime.Now` uses that server's zone, so close to midnight the date can differ from what the classic sites give.
- Its own comment calls it "the sales day a time counts toward". In bakery-orders, the sales day closes at 3 a.m. store local time, not midnight (`Finance/Reconcile/SalesDay.cs`, `Inventory/Count/CountDay.cs`, and the SQL in `Finance/MonthEnd/MonthEndJob.cs`). The portal already works in store local time (`TimeProvider` plus the store's `Zone`).

So the old sites and the newer code disagree about when a business day ends. Someone in the business needs to say which one is right before the portal gets either.

What I'd do instead: ask what the portal uses the business day for. If it's the sales day, reuse `SalesDay.Of(clock.GetUtcNow(), store.Zone)`. If it really must match the old sites, write it as the store-local calendar date from an injected `TimeProvider` (not `DateTime.Now`), and write down that it differs from `SalesDay` between midnight and 3 a.m.

## Also noticed (not changed)

Several files have passwords written into them: `Includes/conn.asp`, `bakery-orders/appsettings.json` and `RecipeBook/RecipeBook.Web/web.config`. They should be moved to configuration or a secret store and rotated.
