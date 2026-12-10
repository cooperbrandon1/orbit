# Wholesale price tiers

## The rule

Wholesale prices depend on the account's tier, set from its **average weekly volume over the last eight weeks**. Finance sets the volume each tier starts at and what each product costs in it, in the Price book, and wants a price change to reach every invoice and order from the next week.

Applies to placing a standing order, viewing a wholesale invoice and setting wholesale prices.

## Where it lives in code

It's in four places:

- **Wholesale portal** (`bakery-orders`, `src/Wholesale/Portal/**`)
- **Invoice generator** (`bakery-orders`, `src/Wholesale/Invoices/**`)
- `fnGetTier(acctID)` in TradeDesk's `inc/inc_pricing.asp`, which works out the tier from the account's last eight weeks of orders (with `fnGetPrice(productID, tier)` alongside). The Trade desk and the Price book both include it.
- `PriceTierCalculator` in `Bakery.Common`, its own copy of the calculation.

## What we don't know yet

The tier is worked out twice in the old code, by `fnGetTier()` and by `PriceTierCalculator`. Do the two give every account the same tier, and which one should the Wholesale portal keep?
