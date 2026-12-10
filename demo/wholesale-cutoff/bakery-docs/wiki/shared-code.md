# Shared code and legacy includes

Code that more than one system builds in, plus the old helpers in `bakery-orders` that don't belong to any one app but are still called.

## Bakery.Common (VB.NET class library)

Repo `Bakery.Common`, `src/Bakery.Common/**`.

Contains:

- `RecipeScaler`
- `AllergenLookup`
- `PriceTierCalculator`: its own copy of the wholesale tier calculation (tier from the account's average weekly volume over the last eight weeks).

It uses the **Back office database**.

Built in by:

- `RecipeBook.Web` (the [Recipe book](recipe-book.md))
- the Month-end export in the [Back office](back-office.md)

## The Includes repo (classic ASP)

Shared by every classic site: the [Trade desk](trade-desk.md) and the [Price book](price-book.md).

### `conn.asp`

Opens the ADODB connection every classic page uses as `objConn`, and closes it in `CloseConn()`. It connects to the **Trade desk database**.

### `inc_dates.asp`

VBScript date functions every classic site includes, among them `GetBusinessDay()`, `GetNextBakeDay()` and `FormatShortDate()`. `GetBusinessDay()` is where the classic sites work out the business day.

**Known problem:** `GetBusinessDay()` uses `DateValue(Now())`, so it rolls over at midnight on the server's clock, not at 3 a.m. store time as the sales-day rule requires. Priya checked a weekend's late orders against it; every page that includes it counts them on the wrong day. See [the 3 a.m. sales day](../decisions/sales-day-closes-at-3am.md).

### `inc_mail.asp`

`SendMailWithAttachment()`, which sends an email with a file attached through **MailPost**. The Trade desk invoice pages use it.

## `inc_pricing.asp` (lives in TradeDesk, used by the Price book too)

Repo `TradeDesk`, `inc/inc_pricing.asp`. TradeDesk's own include with `fnGetTier(acctID)`, which works out an account's price tier from its last eight weeks of orders, and `fnGetPrice(productID, tier)`. It includes `inc_dates.asp` and `conn.asp`. Included by TradeDesk's `orders/` and `invoices/` pages and by PriceBook's `admin/` pages.

The tier is therefore calculated in two places: here and in `PriceTierCalculator` in `Bakery.Common`. See open questions.

## Legacy helpers in bakery-orders

### Legacy cutoff check (`src/Legacy/CutoffCheck.cs`)

An old helper that decides whether an order is past cutoff. Still called from reporting. It uses the server's clock, not the store's time zone, so it does **not** follow the rule that late orders go to the next bake day by store local time. It was a shortcut for the first test environment, which ran in a single time zone. Don't reuse it for any new cutoff logic; use `CutoffPolicy.AssignBakeDay`. See [order cutoff](../decisions/order-cutoff-and-store-time.md).

### Legacy points calculator (`src/Legacy/PointsCalc.cs`)

An old helper that totals points for finance exports. It counts points **before** discounts, so it doesn't follow the one-point-per-dollar-after-discounts rule. It was written for a 2019 double-points promotion and never reverted. Month-end exports still call it, so point totals in finance reports run high. See [loyalty points](../decisions/loyalty-points.md).

## Open questions

- The wholesale price tier is worked out twice, by `fnGetTier()` in TradeDesk's `inc_pricing.asp` and by `PriceTierCalculator` in `Bakery.Common`. Do the two give every account the same tier, and which one should the Wholesale portal keep?
- TradeDesk's `confirm.asp` includes `/legal/inc_terms.asp` by its address on the web server, and no repo has an `inc_terms.asp`. Which folder is `/legal` on the office server, and what else includes from it?
