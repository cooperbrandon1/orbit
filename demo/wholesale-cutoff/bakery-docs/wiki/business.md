# The business side

What the bakery is trying to achieve, who owns each goal, and the people who use our systems day to day.

## Objectives

**Bake what sells** (owner: rosa)
Each store bakes close to what it sells, with little left over and few sell-outs. We measure it as unsold waste as a share of each day's bake.

**Close the books on time** (owner: priya)
Finance closes each month within five working days, with numbers that agree. Measured as the number of working days from month end to a closed ledger.

**Grow repeat online orders** (owner: dana)
More customers who order online come back and order again. Measured as the share of online customers who order again within 30 days.

**Grow wholesale and catering** (owner: dana)
Wholesale and catering grow into a steady share of revenue. Measured as wholesale and catering revenue as a share of the total.

**Open a third store** (owner: dana)
A third store opens next year without a new set of systems. Measured by the third store trading on the existing ordering, production and finance systems.

**Resolve issues on first contact** (owner: dana)
Customers who contact support get their problem fixed in one conversation. Measured as the share of support contacts closed without a follow-up.

## Who uses our systems

- **Online customer**: someone ordering baked goods ahead of time on the website or app, to pick up in a store.
- **Walk-in customer**: buys at the counter without ordering ahead, sometimes with a loyalty card or gift card.
- **Wholesale buyer**: buys bread in bulk for a café or restaurant, usually on a standing weekly order.
- **Catering coordinator**: quotes and books large orders for events such as weddings and office breakfasts.
- **Store manager**: runs one store day to day, including its hours and order cutoff.
- **Production lead**: plans and runs each store's bake, deciding quantities from the orders in hand at cutoff.
- **Support agent**: answers customer emails and calls, fixes orders and issues refunds.
- **Finance analyst**: reconciles each day's sales and closes the books every month.
- **Delivery driver**: takes wholesale and catering orders from stores to customers' sites.

## What they do, and where

Grouped by objective. The system each one is done in is named at the end.

### Bake what sells (rosa)

- **Plan the daily bake** (production lead). At cutoff, the production lead gets the final order list for the next bake day. The aim is to produce exactly what was ordered plus walk-in stock, with no late surprises. Kitchen display, Back office and Recipe book.
- **Count end-of-day stock** (store manager). Staff count what is left on the shelves at close, so tomorrow's bake and the waste numbers are right. Back office.
- **Record waste** (production lead). Unsold, damaged or rejected items are logged at the end of the day, so we can see what was overbaked and why. Kitchen display and Back office.
- **Order ingredients** (production lead). The production lead orders flour, butter and other supplies, and should never run out of an ingredient mid-bake. Back office.
- **Mark an item sold out** (store manager). An item stops being orderable for a bake day, so we stop taking orders we can't fill. Store till.

### Close the books on time (priya)

- **Reconcile daily sales** (finance analyst). Finance matches each store's sales against payments received, to find missing or duplicated payments within a day. Back office.
- **Close the month** (finance analyst). Finance closes the books and exports totals to accounting, on time and with numbers that agree across systems. Back office.
- **View a wholesale invoice** (wholesale buyer, finance analyst). A buyer or finance analyst looks over a monthly invoice to see exactly what was delivered and at which price tier. Wholesale portal and Trade desk.

### Grow repeat online orders (dana)

- **Place a preorder** (online customer). A customer orders items for pickup at a chosen store on a chosen day and gets a firm ready time back. Online shop.
- **Track an order** (online customer). A customer checks whether an order is baked, ready, or out for delivery, so they know when to show up or when it will arrive. Online shop.
- **Earn loyalty points** (walk-in and online customers). Points are added for each purchase, online or at the counter, without extra steps. Online shop and Store till.
- **Redeem loyalty points** (online and walk-in customers). A customer spends points as money off an order, online or at the counter. Online shop and Store till.
- **Subscribe to a weekly box** (online customer). A customer signs up for a recurring weekly order picked up on the same day each week, so they don't have to place it each time. This builds on placing a preorder. It is planned for next year; nothing in the code does it yet. Online shop.

### Grow wholesale and catering (dana)

- **Place a standing order** (wholesale buyer). A buyer sets up an order that repeats weekly, to get the same bread every week without re-ordering. Wholesale portal and Trade desk.
- **Set wholesale prices** (finance analyst). Finance sets the volume each wholesale tier starts at and what each product costs in it. The goal is to change a price once and have every invoice and order use it from the next week. Price book.
- **Quote a catering event** (catering coordinator). A coordinator prices a large order for a date, giving a price and date the bakery can meet. Catering portal and Back office.
- **Book a catering event** (catering coordinator). A quoted event is locked in and scheduled into production, together with the bake that supports it. This is the step after quoting. Catering portal and Back office.
- **Follow a delivery route** (delivery driver). A driver sees the stops for a run in order, to reach every stop inside its promised window. Driver app.
- **Confirm a delivery** (delivery driver). A driver records that an order was handed over, which proves delivery and tells the customer it arrived. Driver app.

### Resolve issues on first contact (dana)

- **Look up a customer** (support agent). A support agent finds a customer and their orders, and should find the right person on the first try. Store till.
- **Cancel an order** (online customer, support agent). A customer or support agent cancels an order before it is baked, stopping it and getting the money back without a phone call. Online shop.
- **Refund an order** (support agent, online customer). A support agent refunds all or part of an order, making it right for the customer without breaking the rules. Store till.
- **Check a gift card balance** (walk-in customer). A customer or cashier checks how much is left on a card before paying. Online shop and Store till.

### Not tied to a particular objective

- **Buy a gift card** (online customer). A customer buys a gift card online for someone else; it should work in any store. Online shop.
- **Pay at the counter** (walk-in customer). A walk-in customer pays by card, cash, gift card or points, in seconds, with any method the store accepts. Store till.
- **Schedule staff** (store manager). A store manager builds next week's shift schedule, covering every bake and counter shift without overtime surprises. Staff rota and Back office.
- **Set a store's order cutoff** (store manager). A store manager changes the time after which new orders go to the following bake day, for one store, without an engineering change. Back office.

The rules that apply to each of these are in [decisions/](../decisions/) and on each system's page.
