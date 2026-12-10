# Gift card money is a liability until spent

Money paid for a gift card is a **liability until the card is spent**. It is never counted as sales revenue when the card is sold.

Why: accounting rules. The bakery still owes the goods until the card is used.

Applies to buying a gift card, reconciling daily sales and closing the month.

In code (`bakery-orders`), all three of these follow it:

- **Gift card service** (`src/GiftCards/**`)
- **Sales reconciliation job** (`src/Finance/Reconcile/**`)
- **Month-end export** (`src/Finance/MonthEnd/**`)

Related: buying a gift card earns no loyalty points (see [loyalty points](loyalty-points.md)).
