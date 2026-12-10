# Price book

Where finance sets the wholesale price tiers and the price of each product in each tier. A classic ASP site only finance uses. Runs on the **Office server** (`backoffice-01`).

## Who uses it and for what

**Finance analysts**, to **set wholesale prices**: the volume each wholesale tier starts at, and what each product costs in it. The aim is to change a price once and have every invoice and order use it from the next week.

## What it's built from

### `PriceBook` repo, `admin/**`

Classic ASP pages where finance edits tier thresholds and the price of each product in each tier:

- `tiers.asp`
- `prices.asp`
- `preview.asp`

They include `inc_pricing.asp` (from TradeDesk), plus `inc_dates.asp` and `conn.asp` from the Includes repo; `conn.asp` is the connection to the Trade desk database. See [shared code](shared-code.md).

## Rules that apply here

- Wholesale prices depend on the account's tier, set from its average weekly volume over the last eight weeks. See [wholesale price tiers](../decisions/wholesale-price-tiers.md).
