# Store till

What counter staff use to take payment, look up a customer, give refunds and mark items sold out. Runs on the **Store app host** (the rented VM at `apps.bakery.example`).

## Who uses it and for what

- **Walk-in customers** (via the cashier): **pay at the counter** by card, cash, gift card or points; **check a gift card balance**; **earn** and **redeem loyalty points**.
- **Support agents**: **look up a customer** and their orders; **refund an order** (all or part of it) for an online customer.
- **Store managers**: **mark an item sold out** for a bake day.

## What it's built from

All in `bakery-orders`.

### Counter checkout (`src/Pos/**`)

The point-of-sale app cashiers use to take payment. Uses the Loyalty service and the Gift card service, takes card payments through **PayGate**, works out sales tax with **TaxCalc**, and uses the **Orders database**.

### Customer lookup (`src/Support/Customers/**`)

Support's search across customers, orders and loyalty accounts. Uses the Loyalty service. Finds people by verified email, never by phone number alone (see [customer identity](../decisions/customer-identity.md)).

### Refund tool (`src/Support/Refunds/**`)

Support's tool for full and partial refunds, through **PayGate**. Follows the refund window: full refund until the bake starts, then only with a store manager's approval.

### Sold-out sync (`src/Inventory/SoldOut/**`)

Marks items unavailable when preorders reach the planned quantity. Uses the **Bake calendar**.

### Gift card service and Loyalty service

Shared with the Online shop; see [Online shop](online-shop.md). Gift card service: `src/GiftCards/**`, sells, redeems and reports balances. Loyalty service: `src/Loyalty/Service/**`, adds and spends points and applies expiry.

## Rules that apply here

- **Paying at the counter**: every item sold must show the allergens from its current recipe. Points are one per whole dollar paid after discounts; buying a gift card earns no points.
- **Looking up a customer / earning points**: identify by verified email. Phone numbers can be shared within a household and are never used alone to find someone.
- **Refunds**: full refund until the bake starts; after that only a store manager can approve one, because the ingredients are spent.
- **Sold out**: an item is sold out for a bake day once reserved preorders equal the planned quantity, even if the shelf still has stock, because that shelf stock is already promised to preorders.
- **Redeeming points**: points expire 12 months after the last purchase, not 12 months after earning.
