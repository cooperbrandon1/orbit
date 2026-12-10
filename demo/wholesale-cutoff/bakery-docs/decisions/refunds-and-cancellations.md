# Refunds and cancellations

An order can be refunded **in full until its bake starts**. After that, only a store manager can approve a refund.

Why: once the bake starts, the ingredients are spent.

This is the "refund window": the period in which an order can be refunded without a manager.

Applies to refunding an order (support agents) and cancelling an order (customers or support agents, before it's baked).

In code (`bakery-orders`):

- **Cancel flow** (`src/Web/Cancel/**`): customers cancel from the website; uses the Preorder API and PayGate.
- **Refund tool** (`src/Support/Refunds/**`): support's tool for full and partial refunds, through PayGate.
