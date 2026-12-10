# Open questions

Everything we don't know yet, in one place. Each one also sits at the bottom of the page it's about.

1. **Delivery window: two hours or 90 minutes?** The order tracking page tells customers their delivery arrives within a 90-minute window. Is the promised window still two hours, or did it change to 90 minutes? The two-hour rule may be out of date. ([delivery windows](../decisions/delivery-windows.md), [Online shop](online-shop.md))
2. **Holiday cutoffs.** Does the cutoff move earlier on holidays when a store closes early? Ask orders-team, who own the cutoff rule. ([order cutoff](../decisions/order-cutoff-and-store-time.md))
3. **One-week standing order changes.** Can a wholesale buyer change a standing order for a single week? ([standing orders](../decisions/standing-orders.md))
4. **Two tier calculators.** The wholesale price tier is worked out twice, by `fnGetTier()` in TradeDesk's `inc_pricing.asp` and by `PriceTierCalculator` in `Bakery.Common`. Do the two give every account the same tier, and which one should the Wholesale portal keep? ([wholesale price tiers](../decisions/wholesale-price-tiers.md), [shared code](shared-code.md))
5. **The Monday report.** What does the Monday report mailer send, and who reads it? ([mystery jobs](../decisions/mystery-jobs-and-old-machines.md))
6. **Staff meals and the waste budget.** Do staff meals count against a store's waste budget? ([waste categories](../decisions/waste-categories.md))
7. **The /legal folder.** TradeDesk's `confirm.asp` includes `/legal/inc_terms.asp` by its address on the web server, and no repo has an `inc_terms.asp`. Which folder is `/legal` on the office server, and what else includes from it? ([Trade desk](trade-desk.md))
