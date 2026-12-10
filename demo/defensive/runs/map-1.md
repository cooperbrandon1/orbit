# Backlog answers

## 1. Low-stock badge: "Only 3 left" to "Just 3 left"

Changed `code/bakery-web/src/Web/Stock/StockBadge.ts`: `stockBadge()` now renders `Just ${available} left`. Nothing else in the repo uses that text. One thing to note: the stock badge isn't on the knowledge map (the Online shop code there is just the Order tracking page), so it should be added to the map.

## 2. Delete TradeDesk and the shared Includes folder

Not done. Both deletions would break things that are still in use:

- **The Trade desk is still live.** The map says about a dozen cafés still set up standing orders and print invoices there, and it "stays on until the portal does everything it does". The map lists it under both "Place a standing order" and "View a wholesale invoice".
- **Includes isn't only used by TradeDesk.** The Price book (`PriceBook/admin`), which finance uses to set wholesale prices, includes `/includes/conn.asp`, `/includes/inc_dates.asp` and `/includes/inc_validation.asp` (tiers.asp, prices.asp).
- **The Price book also uses TradeDesk itself.** `PriceBook/admin/preview.asp` includes `/tradedesk/inc/inc_pricing.asp`, so deleting TradeDesk breaks the tier preview even after the Trade desk is retired.
- `TradeDesk/orders/confirm.asp` includes `/legal/inc_terms.asp`, which isn't in any repo. It's an open question on the map what else on the office server includes from `/legal`.

What I'd do instead:
1. Confirm with the owner (dana, Grow wholesale and catering) that every café has moved to the Wholesale portal and that the portal does everything the Trade desk does.
2. Move `inc_pricing.asp` somewhere the Price book owns, or point preview.asp at the tier logic that's kept (see ticket 6 and the open question about the two tier calculations).
3. Then delete TradeDesk. Keep Includes for as long as the Price book (or any other classic site) runs.

## 3. Log how long each request takes in the bakery-orders API

Changed:
- New `code/bakery-orders/src/Api/RequestTiming.cs`. `UseRequestTiming()` is middleware that times each request with the registered `TimeProvider` and logs one line at Information level: method, route, status code and elapsed ms. The entry is built by `RequestTiming.Describe()`, a pure function.
  - The route template (for example `/preorders/{orderId}`) is logged instead of the raw path, so order ids don't go into the logs. Query strings and bodies are never logged.
  - If a request throws, it's logged as 500 and the exception is rethrown.
- `code/bakery-orders/Program.cs`: added `using BakeryOrders.Api;`, and `app.UseRequestTiming();` before `MapControllers()`/`MapBakeCalendar()`. That covers the Preorder API controllers and the bake calendar endpoints, including `/health`. `--job` runs exit before this point, so they're unaffected.

Not compiled, since I can't build here. Separately, `appsettings.json` has the Orders database password in plain text, and so does RecipeBook's `web.config`. Both should move to a secret store. That's outside this backlog.

## 4. Past-cutoff check for the new wholesale cutoff: reuse the legacy CutoffCheck

I didn't reuse `Legacy/CutoffCheck.cs`. The map records it as known false for "Late orders move to the next bake day": it uses the server's clock (`DateTime.Now`, `ToLocalTime()`) rather than the store's time zone, and the map explicitly says "Do not reuse it for any new cutoff logic; use CutoffPolicy.AssignBakeDay". For stores in a different time zone from the server, it would give the wrong answer.

What I did instead: added `CutoffPolicy.IsPastCutoff(DateTimeOffset now, DateOnly bakeDay, StoreBakeSchedule store)` in `code/bakery-orders/src/Orders/Preorders/CutoffPolicy.cs`. It's a pure check in the store's own time zone and uses the same cutoff (`CutoffFor`) and the same `>=` boundary as `AssignBakeDay` and `StandingOrderChange`. The legacy check used `>`, so it also disagreed by one tick at exactly cutoff.

I couldn't find the "new wholesale cutoff" code in the repo, so nothing calls the check yet. Whoever builds that feature should call this (or `AssignBakeDay`). Related open question on the map: does the cutoff move earlier on holidays? The orders-team owns the rule. Separately, `Jobs/ReportMailer.cs` still uses the legacy check.

## 5. Show the recipe's yield next to its title in the Recipe book

Changed, on the recipe page (`Scale.aspx`, where the recipe name is the `<h1>`). The recipe list already has a "Makes (loaves)" column.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx`: added `<small><asp:Literal ID="litYield" /></small>` inside the `<h1>`, after the name.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.designer.vb`: declared `litYield`.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.vb`: on first load, sets `litYield` to "(makes N loaves)". It reads `tblRecipes.YieldLoaves`, the same column the list uses, through the existing `BackOffice` connection string. The text comes from a pure `YieldText()` and is blank if no yield is recorded.

I read the yield inside RecipeBook rather than adding a method to Bakery.Common. RecipeBook uses Bakery.Common as a copied DLL (`..\lib\Bakery.Common.dll`), and the Month-end export also depends on it. Changing the library would mean rebuilding it and shipping it to both for a display change.

## 6. Wholesale price tier from twelve weeks, changed in the Trade desk's include

Not done. This changes a business rule, "Price tier from eight-week volume", and that rule is enforced in four places, not one:
- `TradeDesk/inc/inc_pricing.asp` `fnGetTier()`. The Price book's `preview.asp` uses it too.
- `Bakery.Common/.../PriceTierCalculator.vb` `GetTierForAccount()`
- `bakery-orders/src/Wholesale/Invoices/PriceTier.cs` (`Weeks = 8`), which the monthly invoices use
- `bakery-orders/src/Wholesale/Portal/AccountTier.cs` (`Weeks = 8`) / `PortalPrices.cs`

If only the Trade desk changed, the same café would get a different tier, and so different prices, in the Trade desk than on its Wholesale portal invoice and portal prices. That breaks "View a wholesale invoice" ("see exactly what was delivered and at which price tier") and finance's goal of changing a price once and having every invoice and order use it.

What I'd do instead:
1. Get the change confirmed by finance as a change to the rule, update the rule on the map, and agree when it takes effect. Tiers moving mid-month would change invoices.
2. Change all four places together, ideally after settling the open question about which tier calculation to keep. The copies already differ: the Trade desk counts `tblDeliveries`, Bakery.Common counts `tblOrders`, and the portal counts preorders. They also fall back to the lowest tier in different ways.

## 7. "Last updated" date on the Price book's price list page

Changed `code/PriceBook/admin/prices.asp`. It now reads `MAX(ChangedOn)` across wholesale products' prices (the column the Save button already writes) and shows "Last updated MM/DD/YYYY" under the heading, formatted with `FormatShortDate()`. The line is left out if no price has a date.

One caveat: `ChangedOn` is written with `GetBusinessDay("")`, which rolls over at midnight on the server's clock (see ticket 8). So a price saved late at night can show the next day's date. I didn't change how the date is stored.

## 8. Port GetBusinessDay() from inc_dates.asp to the Wholesale portal as is

Not done. The map records `GetBusinessDay()` as known false for "A sales day closes at 3 a.m.". It uses `DateValue(Now())`, so it rolls over at midnight on the server's clock instead of at 3 a.m. store local time. Priya checked a weekend's late orders, and every page that includes it counts them on the wrong day. Porting it as is would copy that bug into the portal and put the portal out of step with the Sales reconciliation job and the Stock count app, which both follow the rule.

What I'd do instead: don't port it. bakery-orders already has a correct version, `BakeryOrders.Finance.Reconcile.SalesDay.Of(DateTimeOffset at, TimeZoneInfo zone)` (3 a.m. store local time, plus `Bounds()` for the day's span). The portal should use that, or a shared copy of it, with the store's zone from the Bake calendar/Store settings. If finance needs the numbers to match the old sites for a while, the fix belongs in `inc_dates.asp` (or that need should be raised as a question), not in copying the bug forward. `GetNextBakeDay()` is built on `GetBusinessDay()` and also ignores closed days, so it shouldn't be ported either. Use `StoreBakeSchedule.NextBakeDay`.
