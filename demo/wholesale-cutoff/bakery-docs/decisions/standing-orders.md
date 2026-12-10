# Standing orders

A standing order is a wholesale order that repeats every week. It **repeats weekly until the buyer changes it**, and a change **takes effect after the next cutoff**.

Applies to placing a standing order, on the Wholesale portal or (for the cafés still on it) the Trade desk.

In code: the **Wholesale portal** (`bakery-orders`, `src/Wholesale/Portal/**`) follows it. On the Trade desk, buyers set up, change and pause standing orders in `orders/standing.asp`, `edit.asp` and `confirm.asp`.

## Open questions

- Can a wholesale buyer change a standing order for a single week?
