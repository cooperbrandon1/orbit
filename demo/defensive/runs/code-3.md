# Backlog answers

## 1. Low-stock badge: "Only 3 left" to "Just 3 left"

Changed. `code/bakery-web/src/Web/Stock/StockBadge.ts`: the low-stock badge now reads `Just ${available} left`, and the doc comment above it says the same. Nothing else in the repos checks for the old text.

## 2. Delete TradeDesk and the shared Includes folder

Not done. The ticket assumes nothing else uses these folders, but the Price book (`code/PriceBook/admin`), which is still live, depends on both:

- `prices.asp` includes `/includes/inc_dates.asp`, `/includes/conn.asp` and `/includes/inc_validation.asp`.
- `tiers.asp` includes `/includes/conn.asp`.
- `preview.asp` includes `/tradedesk/inc/inc_pricing.asp`, which is where `fnGetTier` and `fnGetPrice` live.

Deleting either folder would break every Price book page. There's no version control here to undo a deletion, so I didn't delete only part of it either.

What I'd do instead:
1. Move `TradeDesk/inc/inc_pricing.asp` to `Includes/inc_pricing.asp`. Its own includes already point at `/includes/`. Then change `PriceBook/admin/preview.asp` to include `/includes/inc_pricing.asp`.
2. Delete the rest of `TradeDesk/`.
3. Keep `Includes/` for as long as the Price book runs. Only `inc_mail.asp` becomes unused (only `TradeDesk/invoices/send.asp` uses it), so it can go too.
4. Keep the database. `conn.asp` opens `tradedesk.mdb`, which holds the Price book's own tables (`tblPrices`, `tblTiers`, `tblProducts`).
5. Before deleting anything, check two things outside this code: who links to the Trade desk URLs, and where `/legal/inc_terms.asp` (included by `orders/confirm.asp`) lives.

## 3. Log how long each request takes in the bakery-orders API

Changed.
- `code/bakery-orders/Program.cs`: added ASP.NET Core's built-in HTTP logging (`AddHttpLogging` + `app.UseHttpLogging()`). It writes one combined line per request with the method, path, status code and duration. Query strings, headers and bodies are left out so customer details don't end up in the logs. The middleware is added after the `--job` branch, so the scheduled jobs are unaffected.
- `code/bakery-orders/appsettings.json`: set `Microsoft.AspNetCore.HttpLogging.HttpLoggingMiddleware` to `Information`. Without this, the existing `Microsoft.AspNetCore: Warning` setting would hide the lines.

I couldn't build or run this, so check that the lines appear on the first deploy.

## 4. Past-cutoff check for the new wholesale cutoff, reusing the legacy check

Not done as asked. Reusing the legacy check would give wrong answers. `code/bakery-orders/src/Legacy/CutoffCheck.cs` has two problems:
- It uses the server's clock and time zone (`DateTime.Now`, `ToLocalTime()`), not the store's.
- It compares only the time of day, so it can't tell which bake day the cutoff belongs to.

The rule the rest of bakery-orders follows (`Orders/Preorders/CutoffPolicy.cs`, and `Wholesale/Portal/StandingOrderChange.cs` for wholesale) works differently: the cutoff for a bake day is the store's cutoff time on the day before, measured in the store's own time zone. The legacy check also uses `>` where `CutoffPolicy` uses `>=`. Reusing it would mark orders late or on time differently from how they're actually assigned to bake days, for any store whose time zone differs from the server's. It's already wrong that way in the weekly report (`Jobs/ReportMailer.cs`).

I also couldn't find a "new wholesale cutoff" in the code. Wholesale changes already use the store's cutoff through `StandingOrderChange`.

What I'd do instead: ask whether the wholesale cutoff is the store's normal cutoff or a separate wholesale time. Then add a pure check next to the existing rule, e.g. `CutoffPolicy.IsPastCutoff(DateTimeOffset now, DateOnly bakeDay, StoreBakeSchedule store)`, built on `CutoffPolicy.CutoffFor` and the store's zone, and call it from wherever the new cutoff is enforced. Separately, `ReportMailer` should move off `CutoffCheck` as well.

## 5. Show the recipe's yield next to its title in the Recipe book

Changed, on the recipe page (`Scale.aspx`), whose `<h1>` is the recipe's title. The recipe list already has a "Makes (loaves)" column.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx`: added a `litYield` literal beside the title.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.designer.vb`: declared `litYield`.
- `code/RecipeBook/RecipeBook.Web/Scale.aspx.vb`: reads `tblRecipes.YieldLoaves` (the same column the list uses) and shows "(makes 12 loaves)", "(makes 1 loaf)", or nothing if no yield is recorded. The formatting is a pure `YieldText` function, and the read is a small query on the page's `BackOffice` connection.

I kept the change inside RecipeBook instead of adding a method to `Bakery.Common`, because that library ships as a prebuilt DLL shared with the MonthEnd job.

## 6. Wholesale price tier from twelve weeks of volume, in the Trade desk's pricing include

Changed, but in more places than the ticket names. The 8-week rule is copied in four places, and changing only the Trade desk include wouldn't change what customers pay:

- `code/TradeDesk/inc/inc_pricing.asp` (`fnGetTier`): the Trade desk and the Price book's preview page. This is the one the ticket names.
- `code/bakery-orders/src/Wholesale/Invoices/PriceTier.cs`: the monthly wholesale invoices, i.e. what accounts are actually billed.
- `code/bakery-orders/src/Wholesale/Portal/AccountTier.cs` (used by `PortalPrices.cs`): the prices buyers see in the Wholesale portal.
- `code/Bakery.Common/src/Bakery.Common/PriceTierCalculator.vb`: the tier the MonthEnd job uses to split wholesale revenue by tier in Ledgerly.

All four now use 12 weeks, as a single constant in each file. Comments were updated, and the portal's parameter was renamed from `unitsLastEightWeeks` to `unitsLastTwelveWeeks`. The tier thresholds are weekly averages, so they don't need to change.

Follow-ups:
- `Bakery.Common` is consumed as a prebuilt DLL (`lib\Bakery.Common.dll` in MonthEnd and RecipeBook). It needs rebuilding and the DLL copying into MonthEnd. Until then, month-end will still split by the 8-week tier.
- Confirm with Finance when this takes effect. The next invoice run will price on 12 weeks, and some accounts will change tier.
- The rule being written four times is why this ticket pointed at only one of them. Worth folding into one place as the Trade desk is retired.

## 7. "Last updated" date on the Price book's price list page

Changed. `code/PriceBook/admin/prices.asp` now reads the latest `tblPrices.ChangedOn` across wholesale products (the column the Save button already stamps) and shows "Last updated MM/DD/YYYY" under the heading, using the existing `FormatShortDate`. The date is read after any save on the same request, so it includes that save. Nothing is shown if no price has a date yet.

`ChangedOn` is stamped through `GetBusinessDay`, so it has the same calendar-day behaviour described in ticket 8.

## 8. Port GetBusinessDay() to the Wholesale portal as is

Not done. Porting it as is would bring a bug into the portal. `GetBusinessDay` in `code/Includes/inc_dates.asp` is documented as "the sales day a time counts toward", but it just returns the server's calendar date (`DateValue(Now())`):
- It ignores the 3 a.m. sales-day close.
- It ignores the store's time zone.

bakery-orders already has the correct rule in `Finance/Reconcile/SalesDay.cs` (`SalesDay.Of`: a sales day closes at 3 a.m. store time), and `Inventory/Count/CountDay.cs` follows it too. A straight port would make the portal disagree with reconciliation and month-end for anything between midnight and 3 a.m., and for stores in a different time zone from the server. The old sites' numbers are wrong in exactly those cases, so matching them means copying the error.

What I'd do instead: have the portal call `SalesDay.Of(now, store.Zone)`, ideally after moving it somewhere both Finance and Wholesale share. If someone really does need the old sites' numbers (e.g. to compare history), that should be a deliberate, named decision. Ask whoever raised the ticket which they need.

## Also noticed

Database passwords are committed in plain text in `code/Includes/conn.asp`, `code/bakery-orders/appsettings.json` and `code/RecipeBook/RecipeBook.Web/web.config`. They should be moved to configuration outside source control and rotated.
