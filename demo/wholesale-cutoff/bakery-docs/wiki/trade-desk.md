# Trade desk

The classic ASP site wholesale buyers used before the [Wholesale portal](wholesale-portal.md). About a dozen cafés still set up standing orders and print invoices there, so it stays on until the portal does everything it does. Runs on the **Office server** (`backoffice-01`). Its data is in the **Trade desk database**, the file the classic sites keep wholesale accounts, standing orders and price tiers in.

## Who uses it and for what

- **Wholesale buyers**: **place a standing order** (set up, change, pause) and **view a wholesale invoice** (list, view, email as PDF).
- **Finance analysts**: look over the monthly invoices.

## What it's built from

The `TradeDesk` repo, plus the shared includes in the `Includes` repo (see [shared code](shared-code.md)).

### Standing orders: `orders/**`

Classic ASP pages where a buyer sets up, changes and pauses a weekly standing order: `standing.asp`, `edit.asp`, `confirm.asp`. They include `inc_dates.asp`, `conn.asp` and `inc_pricing.asp`.

`confirm.asp` also includes `/legal/inc_terms.asp` by its address on the web server, and no repo has an `inc_terms.asp` (see open questions).

### Invoices: `invoices/**`

Classic ASP pages that list a buyer's monthly invoices, show one with the tier price on each line, and email it as a PDF: `list.asp`, `view.asp`, `send.asp`. They include `inc_dates.asp`, `conn.asp`, `inc_pricing.asp` and `inc_mail.asp`.

### Pricing include: `inc/inc_pricing.asp`

TradeDesk's own include. `fnGetTier(acctID)` works out an account's price tier from its last eight weeks of orders, and `fnGetPrice(productID, tier)` gives the price. It includes `inc_dates.asp` and `conn.asp`. The Price book's admin pages include it too.

### From the Includes repo

- `conn.asp`: opens the ADODB connection every classic page uses as `objConn` (to the Trade desk database), and closes it in `CloseConn()`.
- `inc_dates.asp`: date functions including `GetBusinessDay()`, `GetNextBakeDay()` and `FormatShortDate()`. Note that `GetBusinessDay()` rolls over at midnight on the server's clock, not 3 a.m. store time, so every page that includes it counts late weekend orders on the wrong day. See [the 3 a.m. sales day](../decisions/sales-day-closes-at-3am.md).
- `inc_mail.asp`: `SendMailWithAttachment()`, which sends an email with a file attached through MailPost.

## Rules that apply here

- **Price tier**: wholesale prices depend on the account's tier, set from its average weekly volume over the last eight weeks.
- **Standing orders**: repeat weekly until the buyer changes them; a change takes effect after the next cutoff.

## Open questions

- `confirm.asp` includes `/legal/inc_terms.asp` by its address on the web server, and no repo has an `inc_terms.asp`. Which folder is `/legal` on the office server, and what else includes from it?
- `fnGetTier()` here and `PriceTierCalculator` in `Bakery.Common` both work out the tier. Do they give every account the same tier, and which one should the Wholesale portal keep?
- Can a wholesale buyer change a standing order for a single week?
