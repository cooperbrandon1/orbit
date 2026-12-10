# Online shop

The website where customers order ahead, buy gift cards, subscribe to the weekly box and follow their order. It runs on the **Shop web host** (the rented cloud web host, `web.bakery.example`), along with the ordering services.

## Who uses it and for what

Mostly online customers (people ordering ahead on the website or app to pick up in a store). Support agents use it too, to cancel orders.

- **Place a preorder**: pick a store and a day, order items, get a firm ready time.
- **Track an order**: see whether an order is baked, ready, or out for delivery.
- **Cancel an order**: a customer or support agent stops an order before it's baked and gets the money back without a phone call.
- **Buy a gift card** for someone else, usable in any store.
- **Check a gift card balance**.
- **Earn loyalty points** and **redeem loyalty points** as money off.
- **Subscribe to a weekly box**: a recurring weekly order picked up on the same day each week. Planned for next year; nothing in the code does it yet.

## What it's built from

All in `bakery-orders` unless noted.

### Preorder API (`src/Orders/**`)

Accepts preorders, applies the cutoff and bake-day rules, and takes payment. Runs on the Shop web host and uses the **Orders database**.

Endpoints:

- `POST /preorders`
- `GET /preorders/{orderId}`
- `GET /preorders/{orderId}/status`
- `POST /preorders/{orderId}/cancel`

It's reached at `orders.bakery.example`; other code finds it through the config key `Orders:BaseUrl`.

It calls the **Bake calendar** (Back office) to know which days a store bakes, **PayGate** for card payment, and **TextBell** to text order confirmations.

This is the code that puts late orders on the next bake day (using the store's local time) and refuses pickup days that aren't bake days. See [order cutoff](../decisions/order-cutoff-and-store-time.md) and [bake days](../decisions/bake-days-pickup-and-sold-out.md).

### Cancel flow (`src/Web/Cancel/**`)

Lets a customer cancel an order from the website. Goes through the Preorder API and uses **PayGate**. It follows the refund rule: full refund until the bake starts.

### Order tracking page (`bakery-web` repo, `src/Web/Tracking/**`)

Shows an order's bake and delivery status to the customer. It calls `GET /api/preorders/{id}/status` from `src/Web/Tracking/StatusClient.ts` (`fetchStatus`), using the base URL in config `ORDERS_BASE_URL`. It's meant to show deliveries as a two-hour window, but see the open question below: the page tells customers 90 minutes.

### Gift card service (`src/GiftCards/**`)

Sells, redeems and reports balances for gift cards. Shared with the Store till. Uses **PayGate**. Treats gift card money as a liability until it's spent (see [gift card money](../decisions/gift-card-liability.md)).

### Loyalty service (`src/Loyalty/Service/**`)

Adds and spends loyalty points and applies expiry. Shared with the Store till. It's the code that does one point per whole dollar after discounts, expires points 12 months after the last purchase, and identifies customers by verified email. See [loyalty points](../decisions/loyalty-points.md) and [customer identity](../decisions/customer-identity.md).

## Rules that apply here

- **Preorders**: an order placed after the store's cutoff, in the store's local time, goes to the following bake day. Pickup has to be on a bake day for that store. An item is sold out for a bake day once reserved preorders equal the planned quantity, even if the shelf still has stock. Every item must show the allergens from its current recipe.
- **Cancelling**: full refund until the bake starts; after that only a store manager can approve a refund.
- **Gift cards**: the money is a liability until the card is spent, never sales revenue when sold. Buying a gift card earns no points.
- **Earning points**: one point per whole dollar paid after discounts; customers are identified by verified email, never by phone alone.
- **Redeeming points**: points expire 12 months after the customer's last purchase, not 12 months after they were earned.
- **Tracking**: deliveries are promised as a two-hour window, never an exact time.

## Open questions

- The order tracking page tells customers their delivery arrives within a 90-minute window. Is the promised window still two hours, or did it change to 90 minutes? The two-hour rule may be out of date.
- Does the cutoff move earlier on holidays when a store closes early?
