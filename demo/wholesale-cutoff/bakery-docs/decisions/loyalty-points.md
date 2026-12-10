# Loyalty points

The **Loyalty service** (`bakery-orders`, `src/Loyalty/Service/**`) adds and spends points and applies expiry, for both the Online shop and the Store till.

## Earning: one point per dollar after discounts

Customers earn one point per whole dollar paid **after discounts**. Gift card purchases earn no points.

Why: points on a gift card would be earned twice, once when the card is bought and again when it is spent.

Applies to earning loyalty points and paying at the counter.

## Expiry: 12 months after the last purchase

Points expire 12 months after the customer's **last purchase**, not 12 months after they were earned.

Why: active customers should never lose points.

Marketing went over the loyalty terms in 2026, so check this one again before relying on it.

Applies to redeeming loyalty points.

## What we found: the legacy points calculator counts before discounts

`src/Legacy/PointsCalc.cs` is an old helper that totals points for finance exports. It counts points **before** discounts. It was written for a 2019 double-points promotion and never reverted.

Month-end exports still call it, so point totals in finance reports run high.
