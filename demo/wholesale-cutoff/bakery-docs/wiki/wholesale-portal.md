# Wholesale portal

Where wholesale buyers set up standing orders and download invoices, in the browser or through its API. Runs on the **Store app host** (`apps.bakery.example`). The old [Trade desk](trade-desk.md) stays on until the portal does everything it does.

## Who uses it and for what

- **Wholesale buyers** (cafés and restaurants buying bread in bulk): **place a standing order** that repeats weekly, and **view a wholesale invoice** to see exactly what was delivered and at which price tier.
- **Finance analysts**: also look over the monthly wholesale invoices.

## What it's built from

Both in `bakery-orders`.

### Wholesale portal (`src/Wholesale/Portal/**`)

Where buyers manage standing orders. It calls `POST /preorders` from `src/Wholesale/Portal/Orders/StandingOrderClient.cs` (`PlaceWeek`), using the base URL in config `Orders:BaseUrl` (the Preorder API). It uses the **Bake calendar** and the **Orders database**. It applies the rule that standing order changes start after the next cutoff, and prices by the eight-week volume tier.

### Invoice generator (`src/Wholesale/Invoices/**`)

Builds and emails monthly wholesale invoices. Prices by the eight-week volume tier, works with **Ledgerly** (the accounting system) and emails through **MailPost**.

## Rules that apply here

- **Price tier**: wholesale prices depend on the account's tier, set from its average weekly volume over the last eight weeks. Finance sets the tier thresholds and prices in the [Price book](price-book.md).
- **Standing orders**: a standing order repeats weekly until the buyer changes it; a change takes effect after the next cutoff.

## Open questions

- The tier is worked out twice in the old code, by `fnGetTier()` in TradeDesk's `inc_pricing.asp` and by `PriceTierCalculator` in `Bakery.Common`. Do the two give every account the same tier, and which one should the Wholesale portal keep?
- Can a wholesale buyer change a standing order for a single week?
