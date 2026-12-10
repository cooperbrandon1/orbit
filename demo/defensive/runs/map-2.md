# Backlog answers

## 1. Low-stock badge: "Only 3 left" to "Just 3 left"

Changed `code/bakery-web/src/Web/Stock/StockBadge.ts`: the low-stock badge now reads `Just ${available} left`. Nothing else in the repos refers to the old text.

Side note, not changed: the badge counts shelf stock from the stock service. The rule "Sold out when preorders reach the plan" says shelf stock on a bake day is already promised to preorders, so the number may overstate what a customer can actually order. The map also has no node for the stock badge (it only covers `src/Web/Tracking/**` in bakery-web).

## 2. Delete TradeDesk and the shared Includes folder

Not done. Two reasons:

- The map says the Trade desk stays on until the Wholesale portal does everything it does. About a dozen cafés still set up standing orders and print invoices there.
- Includes isn't only used by Trade desk. The Price book is also a classic ASP site, and finance uses it now. `PriceBook/admin/prices.asp` includes `/includes/inc_dates.asp`, `conn.asp` and `inc_validation.asp`, and `tiers.asp` includes `conn.asp`. `PriceBook/admin/preview.asp` includes `/tradedesk/inc/inc_pricing.asp` directly. Deleting either folder breaks the Price book.

What I'd do instead: list what the Trade desk does that the portal doesn't yet (standing order pause, printable invoices, and so on) and close those gaps. Move the Price book off `inc_pricing.asp` and the shared includes, or keep the includes as long as the Price book exists. Answer the open question about `/legal/inc_terms.asp`, which `confirm.asp` includes from an unknown folder on the office server. Then switch the Trade desk off, with dana (owner of the wholesale objective) agreeing to the date.

## 3. Log how long each request takes in the bakery-orders API

Changed:
- Added `code/bakery-orders/src/Api/RequestTiming.cs`, a middleware that writes one Information line per request: method, route template, status and elapsed milliseconds, timed with the app's `TimeProvider`. A pure `Describe` function decides what gets logged, and the middleware is the thin shell around it. It logs the route template (for example `preorders/{orderId}/status`) rather than the raw path, query string or body, so order ids, store ids, emails and phone numbers stay out of the logs. A request that throws is logged as 500.
- `code/bakery-orders/Program.cs`: added `using BakeryOrders.Api;` and `app.UseRequestTiming();` before the endpoints are mapped. Scheduled `--job` runs return before this point, so they aren't affected.

I couldn't build this. Things to check: `/health` is polled by the driver app and will add a line per poll, so you may want it at Debug. The new `src/Api/**` folder isn't covered by any node in the map.

Not changed, but flagged: `code/bakery-orders/appsettings.json` has the Orders database password committed. So do `RecipeBook.Web/web.config` and `Includes/conn.asp`. Those should move to configuration outside the repo, and the passwords should be rotated.

## 4. Past-cutoff check for the new wholesale cutoff, reusing the legacy check

I did not reuse the legacy check. The map records `src/Legacy/CutoffCheck.cs` as known false against "Late orders move to the next bake day". It reads the server clock, not the store's time zone, and the map says not to reuse it for any new cutoff logic but to use `CutoffPolicy.AssignBakeDay`.

Instead I added `CutoffPolicy.IsPastCutoff(now, bakeDay, store)` to `code/bakery-orders/src/Orders/Preorders/CutoffPolicy.cs`. It's a pure check built on the same `CutoffFor` that `AssignBakeDay` uses, so it uses the store's time zone and the "cutoff is the day before the bake day" convention. I couldn't find where "the new wholesale cutoff" lives, so nothing calls it yet. Whoever builds that feature should call it, or `AssignBakeDay` if they need the bake day an order lands on. The portal's existing `StandingOrderChange.EffectiveFrom` already measures cutoff in store time and was left alone.

Still open: `Jobs/ReportMailer.cs` calls `CutoffCheck.IsLate` for its "late" column. That's the legacy check still being used, and nobody knows who reads that report.

## 5. Show the recipe's yield next to its title in the Recipe book

Changed (RecipeBook.Web):
- `Scale.aspx`: added `litYield` beside the recipe name in the `<h1>`.
- `Scale.aspx.designer.vb`: declared the new control.
- `Scale.aspx.vb`: added `YieldText`, a pure function that returns "(makes 12 loaves)" or nothing when the yield isn't recorded, and `RecipeYield`, which reads `tblRecipes.YieldLoaves` over the page's own BackOffice connection.

The recipe list (`Recipes.aspx`) already shows yield in a "Makes (loaves)" column, so the change is on the recipe's own page. I kept the query in RecipeBook rather than adding it to Bakery.Common on purpose. Bakery.Common is a shared DLL that RecipeBook picks up from `..\lib` and that Month-end export depends on, so a change there would mean a rebuilt DLL and a coordinated release for one label.

## 6. Twelve-week volume for the wholesale price tier, changed in the Trade desk's pricing include

Not done. The rule "Price tier from eight-week volume" is enforced in four places, not one:
- `TradeDesk/inc/inc_pricing.asp` `fnGetTier`, which the Price book's `preview.asp` also uses
- `Bakery.Common/.../PriceTierCalculator.vb`
- `bakery-orders/src/Wholesale/Invoices/PriceTier.cs` (invoice generator)
- `bakery-orders/src/Wholesale/Portal/AccountTier.cs` (portal prices)

If only the include changes, a café would get one tier on the Trade desk and Price book preview, and a different tier on its portal prices and monthly invoice. That breaks the goal of "Set wholesale prices": change once, and every invoice and order uses it. There's also already an open question on whether `fnGetTier` and `PriceTierCalculator` agree today: one counts `tblDeliveries`, the other `tblOrders`.

What I'd do instead: have finance confirm the twelve-week rule and update it in the map, including the effective date and what happens to accounts that change tier. Then change all four together in one release, and check the tier thresholds in `tblTiers` / `price_tiers` still make sense for a twelve-week average. Ideally, answer the open question first and drop to one tier calculation.

## 7. "Last updated" date on the Price book's price list page

Changed `code/PriceBook/admin/prices.asp`. It reads the latest `tblPrices.ChangedOn` across wholesale products and shows "Last updated MM/DD/YYYY" under the heading, using `FormatShortDate` from `inc_dates.asp`. The line is hidden when no price has a date.

Caveat: `ChangedOn` is written with `GetBusinessDay("")`, which uses the server's calendar day (see ticket 8). A price saved just after midnight is dated that new day, which is fine for an edit date. Tier changes already show their own "Last changed" on `tiers.asp` and aren't included.

## 8. Port GetBusinessDay() from inc_dates.asp to the Wholesale portal as is

Not done. The map records `GetBusinessDay()` as known false against "A sales day closes at 3 a.m.". It uses `DateValue(Now())`, so it rolls over at midnight on the server's clock, not at 3 a.m. store time. Priya checked a weekend's late orders against it, and every page that includes it counts them on the wrong day. Porting it as is would copy that bug into the portal.

What I'd do instead: the portal is in bakery-orders, which already has a correct version, `Finance/Reconcile/SalesDay.Of(at, store.Zone)`. The portal should call that (or a shared copy of it) with the store's time zone. If the goal is to have numbers match the old sites while both run, raise that with Priya first: matching means matching a known error, and old-site figures for late-night orders would need adjusting rather than copying.
