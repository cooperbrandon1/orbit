# Backlog answers

## 1. Low-stock badge: "Only 3 left" to "Just 3 left"

Changed. `code/bakery-web/src/Web/Stock/StockBadge.ts`: the low badge now reads `Just ${available} left`. That was the only place the wording appears; the "Sold out" badge and the threshold (5 or fewer) are unchanged.

## 2. Delete TradeDesk and Includes

Not done. Both folders are still in use by the Price book, which is a live classic site:

- `PriceBook/admin/prices.asp` includes `/includes/inc_dates.asp`, `/includes/conn.asp` and `/includes/inc_validation.asp`.
- `PriceBook/admin/tiers.asp` includes `/includes/conn.asp`.
- `PriceBook/admin/preview.asp` includes `/tradedesk/inc/inc_pricing.asp` (fnGetTier and fnGetPrice) straight out of the Trade desk folder.

Deleting either folder would break every Price book page. `conn.asp` also opens the Trade desk's own Access database (`tradedesk.mdb`), and the Price book reads and writes prices and tiers in it, so the database has to stay too.

What I'd do instead:
1. Move what the Price book needs from `TradeDesk/inc/inc_pricing.asp` into the Price book (or into Includes) and point `preview.asp` at it. Check on a test server, because the virtual include paths depend on how IIS maps `/includes` and `/tradedesk`.
2. Once the Trade desk site is switched off, delete `TradeDesk/`. `TradeDesk/orders/old_standing.asp` looks dead already.
3. Keep `Includes/`, `inc_mail.asp` aside, for as long as the Price book runs. Only the Trade desk uses `inc_mail.asp`, so it can go with it.
4. Confirm nothing else still sends people to Trade desk URLs. `confirm.asp` also includes `/legal/inc_terms.asp`, which isn't in these repos, so other sites may share that path.

## 3. Log how long each request takes in the bakery-orders API

Changed. `code/bakery-orders/Program.cs`: I added a middleware before `MapControllers`/`MapBakeCalendar` that times each request with `Stopwatch`. It logs at Information level under the `BakeryOrders.Requests` category, like `POST /preorders answered 201 in 42.3 ms`. A request that throws is logged as failed, with its time, and the exception is re-thrown. It logs only the method and path: no query string, headers or body, so customer emails, phones and card tokens stay out of the logs. Paths carry order GUIDs and dates only. The `--job` runs return before this point, so they aren't affected. I couldn't build it here. It uses `Stopwatch.GetElapsedTime`, which needs .NET 7 or later; the project is on net8.0.

## 4. Past-cutoff check for the new wholesale cutoff, reusing the legacy check

I didn't reuse `Legacy/CutoffCheck.cs`. It doesn't follow the cutoff rule the rest of bakery-orders uses:
- It reads the server's local clock (`DateTime.Now` / `ToLocalTime()`), not the store's time zone.
- It compares only the time of day. It has no idea which bake day the cutoff is for, and a bake day's cutoff is the store's cutoff time on the day *before* it.
- It uses `>` where the current rule uses `>=`, so an order at exactly the cutoff time counts differently.

Instead I added `CutoffPolicy.IsPastCutoff(now, bakeDay, store)` to `code/bakery-orders/src/Orders/Preorders/CutoffPolicy.cs`. It's a pure check built on the existing rule (store time zone, day before the bake day, `>=`). `AssignBakeDay` now calls it, with no change in behaviour, so preorders and the new check can't drift apart. If wholesale gets a cutoff time of its own, call it with `store with { Cutoff = wholesaleCutoff }`. I didn't wire it into anything because nothing in the code defines the new wholesale cutoff yet. Someone needs to confirm whether it is the store cutoff (which `StandingOrderChange` already uses) or a separate time.

Separately: `Jobs/ReportMailer.cs` uses `CutoffCheck.IsLate` for the "late" column of the weekly orders report, so that column has the same flaws. I left it alone because it wasn't asked for, but it's worth a ticket.

## 5. Show the recipe's yield next to its title in the Recipe book

Changed. On the recipe page (`Scale.aspx`), the title now reads like "Sourdough (makes 12 loaves)".
- `code/RecipeBook/RecipeBook.Web/Scale.aspx`: a `litYield` literal next to the name in the `<h1>`.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.designer.vb`: the control's field.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.vb`: reads `tblRecipes.YieldLoaves` (the column the recipe list already shows). A small pure `YieldText` function formats it, with "loaf" for 1, and shows nothing when the yield is missing.

I read the yield inside RecipeBook instead of adding a function to `Bakery.Common`. Bakery.Common is a compiled DLL copied into both RecipeBook and the MonthEnd job (`lib\Bakery.Common.dll`), so changing it would mean rebuilding and redeploying a shared library for a page tweak. The recipe list (`Recipes.aspx`) already has a "Makes (loaves)" column beside each name, so I left it alone.

## 6. Wholesale price tier from twelve weeks instead of eight, in the Trade desk's pricing include

Not done. Changing only `TradeDesk/inc/inc_pricing.asp` would leave the bakery charging and showing different tiers in different places. The 8-week rule is written four times:

- `TradeDesk/inc/inc_pricing.asp` `fnGetTier`: the Trade desk pages and the Price book's `preview.asp`.
- `bakery-orders/src/Wholesale/Invoices/PriceTier.cs` (`Weeks = 8`): the monthly wholesale invoices, which set what accounts are billed.
- `bakery-orders/src/Wholesale/Portal/AccountTier.cs` (`Weeks = 8`): the prices buyers see in the Wholesale portal.
- `Bakery.Common/.../PriceTierCalculator.vb` `GetTierForAccount`: the MonthEnd job's wholesale-by-tier lines posted to Ledgerly.

The Trade desk is also being retired (ticket 2), so on its own that change would barely reach anyone, while invoices stayed on eight weeks.

What I'd do: confirm with Finance that the rule applies everywhere and from which date or invoice month. A switch mid-month would make portal prices disagree with that month's invoice. Then change all four together: `Weeks = 12` in both C# files (and their "eight weeks" comments), `-12`/`/ 12` in the VB and the ASP, and rebuild `Bakery.Common.dll` for MonthEnd and RecipeBook. Better still, have the invoice and the portal share one `PriceTier` so there are fewer copies.

## 7. "Last updated" date on the Price book's price list page

Changed. `code/PriceBook/admin/prices.asp`: after any save, the page reads `MAX(ChangedOn)` across wholesale products' prices and shows "Last updated MM/DD/YYYY" under the heading, using the existing `FormatShortDate`. If no price has a `ChangedOn` yet (rows that haven't been saved since the column started being filled), the line is hidden instead of showing a blank date. Because it reads after the save, a price saved just now shows straight away.

## 8. Port GetBusinessDay() from inc_dates.asp to the Wholesale portal as is

Not done. `GetBusinessDay` says it returns "the sales day a time counts toward", but it actually returns the calendar date on the web server's clock (midnight, server time zone). bakery-orders already defines the sales day differently: it closes at 3 a.m. store local time (`Finance/Reconcile/SalesDay.cs`, `Inventory/Count/CountDay.cs`, `Finance/MonthEnd/MonthEndJob.cs`). A straight port would match the old sites but disagree with reconciliation, stock counts and month end inside the same app, for anything between midnight and 3 a.m. and for any store whose time zone differs from the server's. `GetNextBakeDay` (business day + 1) would also ignore closed days and the order cutoff, which `StoreBakeSchedule` and `CutoffPolicy` already handle.

What I'd do: use `SalesDay.Of(now, store.Zone)` in the portal for the sales day, and `StoreBakeSchedule.NextBakeDay` / `StandingOrderChange.EffectiveFrom` for "next bake day". If someone does need figures that match the old sites (say, to compare during the switch-over), get that decided explicitly. Then add it as a clearly named legacy-compatible function rather than as the portal's business day.

## Other things I noticed (not changed)

- Passwords are committed in plain text in `Includes/conn.asp`, `bakery-orders/appsettings.json` and `RecipeBook/RecipeBook.Web/web.config`. They should move to configuration kept outside the repos, and the passwords should be changed.
- `TradeDesk/inc/inc_pricing.asp` and the Price book pages build SQL by joining strings. Most values go through `CLng`/`CCur`/`Replace`, but it's worth knowing before anything else gets ported.
