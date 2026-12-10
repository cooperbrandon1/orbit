# Glossary

Words we use in the bakery and in the code.

- **Allergen labeling**: the allergen information printed on shelf and box labels. See [allergen labels](../decisions/allergen-labels.md).
- **Bake day**: a day a store's ovens run. The Bake calendar code in the Back office is what knows which days those are. See [bake days](../decisions/bake-days-pickup-and-sold-out.md).
- **Business day**: the span of time a store's sales are counted against. It ties to the store's time zone. In the classic sites, `inc_dates.asp` (`GetBusinessDay()`) is where it's worked out. See [the 3 a.m. sales day](../decisions/sales-day-closes-at-3am.md).
- **Catering deposit**: the up-front payment that secures a catering booking.
- **Catering lead time**: the notice a catering order needs before its event; it's about bake days.
- **Customer identity**: how the bakery knows which person a customer is. See [customer identity](../decisions/customer-identity.md).
- **Delivery window**: the span of time a delivery is promised to arrive in.
- **Gift card liability**: money paid for gift cards that the bakery still owes in goods.
- **Loyalty accrual**: how customers earn loyalty points.
- **Order cutoff**: a store's daily time after which new orders go to a later bake. It ties to the store's time zone and to bake days. The Store settings code in the Back office holds it.
- **Par level**: the amount of an ingredient a store keeps on hand.
- **Points expiry**: when unused loyalty points stop being spendable.
- **Refund window**: the period in which an order can be refunded without a manager.
- **Sold out**: the state of an item that can no longer be ordered for a bake day.
- **Standing order**: a wholesale order that repeats every week. Changes to it are tied to the order cutoff.
- **Store time zone**: the local time zone of a store. The Store settings code in the Back office holds it.
- **Waste category**: the reason an item was thrown away: unsold, damaged, quality or staff meal.
- **Wholesale price tier**: the price level a wholesale account buys at.
