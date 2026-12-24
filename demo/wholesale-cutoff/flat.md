# Example Bakery: how the business works

## Objectives

### Bake what sells

Each store bakes close to what it sells, with little left over and few sell-outs.
Measured by: Unsold waste as a share of each day's bake.
Owner: rosa

### Close the books on time

Finance closes each month within five working days, with numbers that agree.
Measured by: Working days from month end to a closed ledger.
Owner: priya

### Grow repeat online orders

More customers who order online come back and order again.
Measured by: Share of online customers who order again within 30 days.
Owner: dana

### Grow wholesale and catering

Wholesale and catering grow into a steady share of revenue.
Measured by: Wholesale and catering revenue as a share of the total.
Owner: dana

### Open a third store

A third store opens next year without a new set of systems.
Measured by: Third store trading on the existing ordering, production and finance systems.
Owner: dana

### Resolve issues on first contact

Customers who contact support get their problem fixed in one conversation.
Measured by: Share of support contacts closed without a follow-up.
Owner: dana

## People

### Catering coordinator

Quotes and books large orders for events such as weddings and office breakfasts.

### Delivery driver

Takes wholesale and catering orders from stores to customers' sites.

### Finance analyst

Reconciles each day's sales and closes the books every month.

### Online customer

Someone ordering baked goods ahead of time on the website or app, to pick up in a store.

### Production lead

Plans and runs each store's bake, deciding quantities from the orders in hand at cutoff.

### Store manager

Runs one store day to day, including its hours and order cutoff.

### Support agent

Answers customer emails and calls, fixes orders and issues refunds.

### Walk-in customer

Buys at the counter without ordering ahead, sometimes with a loyalty card or gift card.

### Wholesale buyer

Buys bread in bulk for a café or restaurant, usually on a standing weekly order.

## What they do

### Book a catering event

A quoted event is confirmed and scheduled into production.
Goal: Lock in the event and the bake that supports it.
Happens in Catering portal.
Serves Catering coordinator.
Refines Quote a catering event.
Advances Grow wholesale and catering.
Happens in Back office.

### Buy a gift card

A customer buys a gift card online for someone else.
Goal: Send a gift card that works in any store.
Serves Online customer.
Happens in Online shop.

### Cancel an order

A customer or support agent cancels an order before it is baked.
Goal: Stop an order and get the money back without a phone call.
Step: Ask to cancel. Gives the order and the email address it was placed with. The system: Checks that both match and that the bake hasn't started, then refunds the card in full. Code: bakery-orders/src/Web/Cancel/CancelOrderFlow.cs#CancelAsync.
Side trip: Ask a store manager. Goes to the store for the refund, because the bake has already started. Code: bakery-orders/src/Web/Cancel/CancelDecision.cs#Decide.
Step: See the order cancelled. The system: Marks the order cancelled, so it can't be collected or cancelled again. Code: bakery-orders/src/Orders/Preorders/PreorderService.cs#CancelAsync.
Serves Online customer.
Serves Support agent.
Advances Resolve issues on first contact.
Happens in Online shop.
Comes after Place a preorder.

### Check a gift card balance

A customer or cashier checks how much is left on a card.
Goal: Know what a card is worth before paying.
Serves Walk-in customer.
Advances Resolve issues on first contact.
Happens in Online shop.
Happens in Store till.

### Close the month

Finance closes the books and exports totals to accounting.
Goal: Close on time with numbers that agree across systems.
Serves Finance analyst.
Advances Close the books on time.
Happens in Back office.

### Confirm a delivery

A driver records that an order was handed over.
Goal: Prove delivery and tell the customer it arrived.
Serves Delivery driver.
Advances Grow wholesale and catering.
Happens in Driver app.
Comes after Follow a delivery route.

### Count end-of-day stock

Staff count what is left on the shelves at close.
Goal: Record leftovers so tomorrow's bake and waste numbers are right.
Serves Store manager.
Advances Bake what sells.
Happens in Back office.

### Earn loyalty points

Points are added for each purchase, online or at the counter.
Goal: Collect points on every purchase without extra steps.
Serves Walk-in customer.
Serves Online customer.
Advances Grow repeat online orders.
Happens in Online shop.
Happens in Store till.

### Follow a delivery route

A driver sees the stops for a run in order.
Goal: Reach every stop inside its promised window.
Serves Delivery driver.
Advances Grow wholesale and catering.
Happens in Driver app.
Comes after Place a standing order.

### Look up a customer

A support agent finds a customer and their orders.
Goal: Find the right person on the first try.
Serves Support agent.
Advances Resolve issues on first contact.
Happens in Store till.

### Mark an item sold out

An item stops being orderable for a bake day.
Goal: Stop taking orders the bakery cannot fill.
Serves Store manager.
Advances Bake what sells.
Happens in Store till.

### Order ingredients

The production lead orders flour, butter and other supplies.
Goal: Never run out of an ingredient mid-bake.
Serves Production lead.
Advances Bake what sells.
Happens in Back office.

### Pay at the counter

A walk-in customer pays by card, cash, gift card or points.
Goal: Pay in seconds with any method the store accepts.
Serves Walk-in customer.
Happens in Store till.

### Place a preorder

A customer orders items for pickup at a chosen store on a chosen day.
Goal: Order baked goods for pickup on a specific day and get a confirmed ready time.
Serves Online customer.
Advances Grow repeat online orders.
Happens in Online shop.

### Place a standing order

A wholesale buyer sets up an order that repeats weekly.
Goal: Get the same bread every week without re-ordering.
Step in Trade desk: Set up the order. Picks a bread, how many loaves a week and a delivery day, and saves. The system: Shows the account's price tier and prices, saves the order and starts it on the next bake day. Code: TradeDesk/orders/standing.asp.
Step in Trade desk: See that it was saved. Reads back the bread, the quantity, the delivery day and when it starts. Code: TradeDesk/orders/confirm.asp.
Side trip in Trade desk: Change or pause it. Changes the delivery day or the note, or ticks Paused. The system: Saves the change straight away. Code: TradeDesk/orders/edit.asp.
Step in Wholesale portal: Set up or change the order. Picks the breads, the quantities and the delivery days. The system: Saves a new version of the order that takes effect after the next cutoff. Code: bakery-orders/src/Wholesale/Portal/StandingOrders.cs#ChangeAsync.
Step in Wholesale portal: Get each week's bread ordered. The system: Places the coming week as preorders, one for each delivery day, billed to the account. Code: bakery-orders/src/Wholesale/Portal/Orders/StandingOrderClient.cs#PlaceWeek.
Serves Wholesale buyer.
Advances Grow wholesale and catering.
Happens in Wholesale portal.
Happens in Trade desk.

### Plan the daily bake

At cutoff, the production lead gets the final order list for the next bake day.
Goal: Produce exactly what was ordered plus walk-in stock, with no late surprises.
Happens in Kitchen display.
Serves Production lead.
Advances Bake what sells.
Happens in Back office.
Happens in Recipe book.
Comes after Place a preorder.
Comes after Place a standing order.

### Quote a catering event

A coordinator prices a large order for a date.
Goal: Give a price and date the bakery can meet.
Happens in Catering portal.
Serves Catering coordinator.
Advances Grow wholesale and catering.
Happens in Back office.

### Reconcile daily sales

Finance matches each store's sales against payments received.
Goal: Find missing or duplicated payments within a day.
Serves Finance analyst.
Advances Close the books on time.
Happens in Back office.

### Record waste

Unsold, damaged or rejected items are logged at the end of the day.
Goal: See what was overbaked and why.
Happens in Kitchen display.
Serves Production lead.
Advances Bake what sells.
Happens in Back office.

### Redeem loyalty points

A customer spends points as a discount, online or at the counter.
Goal: Use points as money off an order.
Serves Online customer.
Serves Walk-in customer.
Advances Grow repeat online orders.
Happens in Online shop.
Happens in Store till.

### Refund an order

A support agent refunds all or part of an order.
Goal: Make it right for the customer without breaking the rules.
Serves Support agent.
Serves Online customer.
Advances Resolve issues on first contact.
Happens in Store till.

### Review last week's preorders by store

Every Monday morning, someone gets a spreadsheet of the past seven days' preorders, store by store, with the late ones marked.
Serves Store manager.

### Schedule staff

A store manager builds next week's shift schedule.
Goal: Cover every bake and counter shift without overtime surprises.
Happens in Staff rota.
Serves Store manager.
Happens in Back office.

### Set a store's order cutoff

A store manager changes the time after which new orders go to the following bake day.
Goal: Adjust the cutoff for one store without an engineering change.
Serves Store manager.
Happens in Back office.

### Set wholesale prices

A finance analyst sets the volume each wholesale tier starts at and what each product costs in it.
Goal: Change a price once and have every invoice and order use it from the next week.
Serves Finance analyst.
Advances Grow wholesale and catering.
Happens in Price book.

### Subscribe to a weekly box

A customer signs up for a recurring weekly order picked up on the same day each week.
Goal: Get the same order every week without placing it each time.
Note: Planned for next year. Nothing implements it yet.
Serves Online customer.
Refines Place a preorder.
Advances Grow repeat online orders.
Happens in Online shop.

### Track an order

A customer checks whether an order is baked, ready, or out for delivery.
Goal: Know when to show up, or when the order will arrive.
Serves Online customer.
Advances Grow repeat online orders.
Happens in Online shop.

### View a wholesale invoice

A wholesale buyer or finance analyst reviews a monthly invoice.
Goal: See exactly what was delivered and at which price tier.
Serves Wholesale buyer.
Serves Finance analyst.
Advances Close the books on time.
Happens in Wholesale portal.
Happens in Trade desk.
Comes after Place a standing order.

## Rules

### A 30% deposit confirms catering

A catering booking is not confirmed until a 30% deposit is paid.
Constrains Book a catering event.
Concerns Catering deposit.

### A sales day closes at 3 a.m.

A sales day closes at 3 a.m. store local time, not midnight, so late-night sales count toward the previous day.
Why: Two stores stay open past midnight on weekends.
Constrains Reconcile daily sales.
Constrains Close the month.
Constrains Count end-of-day stock.
Concerns Business day.
Concerns Store time zone.

### Catering needs 72 hours' notice

Catering orders need 72 hours' notice unless the production lead approves a shorter lead time.
Why: Large orders displace a store's regular bake.
Constrains Quote a catering event.
Constrains Book a catering event.
Concerns Catering lead time.

### Full refunds until the bake starts

An order can be refunded in full until its bake starts; after that only a store manager can approve a refund.
Why: Once the bake starts the ingredients are spent.
Constrains Refund an order.
Constrains Cancel an order.
Concerns Refund window.

### Gift card money is a liability until spent

Money paid for a gift card is a liability until the card is spent; it is never counted as sales revenue when sold.
Why: Accounting rules: the bakery still owes the goods until the card is used.
Constrains Buy a gift card.
Constrains Reconcile daily sales.
Constrains Close the month.
Concerns Gift card liability.

### Identify customers by verified email

A customer is identified by verified email; phone numbers can be shared within a household and are never used alone to find someone.
Constrains Look up a customer.
Constrains Earn loyalty points.
Concerns Customer identity.

### Label allergens from the current recipe

Every item sold must show the allergens from its current recipe; a recipe change re-labels the item before its next bake.
Why: Legal requirement, and the most serious way a bakery can hurt a customer.
Constrains Place a preorder.
Constrains Pay at the counter.
Constrains Quote a catering event.
Concerns Allergen labeling.

### Late orders move to the next bake day

An order placed after its store's cutoff, measured in the store's local time zone, is assigned to the following bake day.
Why: The production lead plans the bake at cutoff. Orders that arrive later cannot be added to that bake.
Caveat: The legacy CutoffCheck uses the server clock and does not follow this rule. Recorded as known false.
Owner: orders-team
Constrains Place a preorder.
Constrains Plan the daily bake.
Concerns Order cutoff.
Concerns Bake day.
Concerns Store time zone.

### One point per dollar after discounts

Customers earn one point per whole dollar paid after discounts; gift card purchases earn no points.
Why: Points on a gift card would be earned twice: once when the card is bought and again when it is spent.
Caveat: The legacy points calculator counts points before discounts. Recorded as known false.
Constrains Earn loyalty points.
Constrains Pay at the counter.
Concerns Loyalty accrual.

### Only unsold waste counts as overbake

Waste is recorded as unsold, damaged, quality or staff meal; only unsold waste counts toward overbake reports.
Constrains Record waste.
Concerns Waste category.

### Order up to par for three bake days

Each ingredient has a par level per store; ordering tops stock up to par for the next three bake days.
Constrains Order ingredients.
Concerns Par level.
Concerns Bake day.

### Pickup only on a bake day

An order's pickup day must be a bake day for that store; stores closed on a weekday have no bake day that day.
Why: Stores set their own closed days, so "tomorrow" is not always a bake day.
Constrains Plan the daily bake.
Constrains Place a preorder.
Concerns Bake day.

### Points expire 12 months after the last purchase

Points expire 12 months after the customer's last purchase, not 12 months after they were earned.
Why: Active customers should never lose points.
Note: Marketing reviewed the loyalty terms in 2026. Re-check before relying on this.
Constrains Redeem loyalty points.
Concerns Points expiry.

### Price tier from eight-week volume

Wholesale prices depend on the account's tier, set from its average weekly volume over the last eight weeks.
Constrains Place a standing order.
Constrains View a wholesale invoice.
Concerns Wholesale price tier.
Constrains Set wholesale prices.

### Promise two-hour delivery windows

Deliveries are promised as a two-hour window, never an exact time.
Constrains Follow a delivery route.
Constrains Confirm a delivery.
Constrains Track an order.
Concerns Delivery window.

### Sold out when preorders reach the plan

An item is sold out for a bake day once reserved preorders equal the planned quantity, even if the shelf still has stock.
Why: Shelf stock on a bake day is already promised to preorders.
Constrains Mark an item sold out.
Constrains Place a preorder.
Concerns Sold out.
Concerns Bake day.

### Standing order changes start after the next cutoff

A standing order repeats weekly until the buyer changes it; a change takes effect after the next cutoff.
Constrains Place a standing order.
Concerns Standing order.
Concerns Order cutoff.

### Store times are in store local time

Every time shown to or set by a store, including cutoff and pickup times, is in that store's local time zone, never the server's.
Constrains Set a store's order cutoff.
Concerns Store time zone.

## Concepts

### Allergen labeling

The allergen information printed on shelf and box labels.

### Bake day

A day a store's ovens run.

### Business day

The span of time a store's sales are counted against.
Relates to Store time zone.

### Catering deposit

The up-front payment that secures a catering booking.

### Catering lead time

The notice a catering order needs before its event.
Relates to Bake day.

### Customer identity

How the bakery knows which person a customer is.

### Delivery window

The span of time a delivery is promised to arrive in.

### Gift card liability

Money paid for gift cards that the bakery still owes in goods.

### Loyalty accrual

How customers earn loyalty points.

### Order cutoff

A store's daily time after which new orders go to a later bake.
Relates to Store time zone.
Relates to Bake day.

### Par level

The amount of an ingredient a store keeps on hand.
Relates to Bake day.

### Points expiry

When unused loyalty points stop being spendable.

### Refund window

The period in which an order can be refunded without a manager.

### Sold out

The state of an item that can no longer be ordered for a bake day.
Relates to Bake day.

### Standing order

A wholesale order that repeats every week.
Relates to Order cutoff.

### Store time zone

The local time zone of a store.

### Waste category

The reason an item was thrown away: unsold, damaged, quality or staff meal.

### Wholesale price tier

The price level a wholesale account buys at.

## Code

### Allergen label printing

Prints shelf and box labels from current recipes.
Repo: bakery-orders
Lives in: src/Labels/**
Enforces Label allergens from the current recipe.
Depends on LabelWise.
Belongs to Back office.

### Bake calendar

Knows which days each store bakes and builds the order list for each bake.
Repo: bakery-orders
Lives in: src/Production/BakeCalendar/**
Serves: GET /bake-days/{date}/capacity
Serves: GET /health
Realizes Plan the daily bake.
Enforces Pickup only on a bake day.
Implements Bake day.
Belongs to Back office.

### Bakery.Common

VB.NET class library with RecipeScaler, AllergenLookup and its own copy of the tier calculation, PriceTierCalculator.
Repo: Bakery.Common
Lives in: src/Bakery.Common/**
Enforces Price tier from eight-week volume.
Uses Back office database.

### Cancel flow

Lets a customer cancel an order from the website.
Repo: bakery-orders
Lives in: src/Web/Cancel/**
Realizes Cancel an order.
Enforces Full refunds until the bake starts.
Depends on PayGate.
Depends on Preorder API.
Belongs to Online shop.

### Catering booking

Confirms catering events once the deposit is paid.
Repo: bakery-orders
Lives in: src/Catering/Bookings/**
Realizes Book a catering event.
Enforces A 30% deposit confirms catering.
Depends on PayGate.
Depends on Catering quote builder.
Depends on MailPost.
Belongs to Back office.

### Catering quote builder

Prices catering orders and checks the lead time.
Repo: bakery-orders
Lives in: src/Catering/Quotes/**
Realizes Quote a catering event.
Enforces Catering needs 72 hours' notice.
Enforces Label allergens from the current recipe.
Depends on Bake calendar.
Belongs to Back office.

### conn.asp

Opens the ADODB connection every classic page uses as objConn, and closes it in CloseConn().
Repo: Includes
Lives in: conn.asp
Uses Trade desk database.

### Counter checkout

The point-of-sale app cashiers use to take payment.
Repo: bakery-orders
Lives in: src/Pos/**
Realizes Pay at the counter.
Depends on Loyalty service.
Depends on Gift card service.
Depends on PayGate.
Depends on TaxCalc.
Belongs to Store till.
Uses Orders database.

### Customer lookup

Support search across customers, orders and loyalty accounts.
Repo: bakery-orders
Lives in: src/Support/Customers/**
Realizes Look up a customer.
Enforces Identify customers by verified email.
Depends on Loyalty service.
Belongs to Store till.

### Driver app

Mobile app drivers use to follow routes and confirm drop-offs.
Repo: bakery-orders
Lives in: src/Delivery/DriverApp/**
Calls: GET /health
Realizes Confirm a delivery.
Realizes Follow a delivery route.
Depends on Route planner.
Depends on TextBell.
Belongs to Driver app.

### Gift card service

Sells, redeems and reports balances for gift cards.
Repo: bakery-orders
Lives in: src/GiftCards/**
Realizes Buy a gift card.
Realizes Check a gift card balance.
Enforces Gift card money is a liability until spent.
Depends on PayGate.
Belongs to Online shop.
Belongs to Store till.

### inc_dates.asp

VBScript date functions every classic site includes, among them GetBusinessDay(), GetNextBakeDay() and FormatShortDate().
Repo: Includes
Lives in: inc_dates.asp
Implements Business day.
Does not actually enforce A sales day closes at 3 a.m.: GetBusinessDay() uses DateValue(Now()), so it rolls over at midnight on the server's clock, not 3 a.m. store time. Priya checked a weekend's late orders against it; every page that includes it counts them on the wrong day.

### inc_mail.asp

SendMailWithAttachment(), which sends an email with a file attached through MailPost.
Repo: Includes
Lives in: inc_mail.asp
Depends on MailPost.

### inc_pricing.asp

TradeDesk's own include with fnGetTier(acctID), which works out an account's price tier from its last eight weeks of orders, and fnGetPrice(productID, tier).
Repo: TradeDesk
Lives in: inc/inc_pricing.asp
Enforces Price tier from eight-week volume.
Belongs to Trade desk.
Depends on inc_dates.asp.
Depends on conn.asp.
Reads Wholesale price tier.

### Ingredient ordering

Builds supplier orders from par levels and upcoming bakes.
Repo: bakery-orders
Lives in: src/Production/Ingredients/**
Realizes Order ingredients.
Enforces Order up to par for three bake days.
Depends on FlourCo ordering.
Depends on Bake calendar.
Belongs to Back office.

### Invoice generator

Builds and emails monthly wholesale invoices.
Repo: bakery-orders
Lives in: src/Wholesale/Invoices/**
Realizes View a wholesale invoice.
Enforces Price tier from eight-week volume.
Depends on Ledgerly.
Depends on MailPost.
Belongs to Wholesale portal.
Reads Wholesale price tier.

### Legacy cutoff check

An old helper that decides whether an order is past cutoff. Still called from reporting.
Repo: bakery-orders
Lives in: src/Legacy/CutoffCheck.cs
Does not actually enforce Late orders move to the next bake day: Uses the server's clock, not the store's time zone. It was a shortcut for the first test environment, which ran in a single time zone. Do not reuse it for any new cutoff logic; use CutoffPolicy.AssignBakeDay.

### Legacy points calculator

An old helper that totals points for finance exports.
Repo: bakery-orders
Lives in: src/Legacy/PointsCalc.cs
Does not actually enforce One point per dollar after discounts: Counts points before discounts. It was written for a 2019 double-points promotion and never reverted. Month-end exports still call it, so point totals in finance reports run high.

### Loyalty service

Adds and spends loyalty points and applies expiry.
Repo: bakery-orders
Lives in: src/Loyalty/Service/**
Realizes Earn loyalty points.
Realizes Redeem loyalty points.
Enforces One point per dollar after discounts.
Enforces Points expire 12 months after the last purchase.
Enforces Identify customers by verified email.
Belongs to Online shop.
Belongs to Store till.

### Month-end export

Exports monthly totals, including loyalty liability, to accounting.
Repo: bakery-orders
Lives in: src/Finance/MonthEnd/**
Realizes Close the month.
Enforces Gift card money is a liability until spent.
Depends on Ledgerly.
Depends on Legacy points calculator.
Belongs to Back office.
Runs on Office server.
Uses Orders database.
Uses Back office database.
Depends on Bakery.Common.

### Nightly cleanup job

Deletes some order records every night. Nobody currently on the team knows which or why.
Repo: bakery-orders
Lives in: src/Jobs/NightlyCleanup.cs
Runs on Office server.

### Order tracking page

Shows an order's bake and delivery status to the customer.
Repo: bakery-web
Lives in: src/Web/Tracking/**
Calls: GET /api/preorders/{id}/status at src/Web/Tracking/StatusClient.ts#fetchStatus to config:ORDERS_BASE_URL
Realizes Track an order.
Enforces Promise two-hour delivery windows.
Depends on Preorder API.
Belongs to Online shop.

### Preorder API

Accepts preorders, applies the cutoff and bake-day rules, and takes payment.
Repo: bakery-orders
Lives in: src/Orders/**
Serves: POST /preorders
Serves: GET /preorders/{orderId}
Serves: GET /preorders/{orderId}/status
Serves: POST /preorders/{orderId}/cancel
Reached at: orders.bakery.example
Reached at: config:Orders:BaseUrl
Realizes Place a preorder.
Enforces Late orders move to the next bake day.
Enforces Pickup only on a bake day.
Depends on Bake calendar.
Depends on PayGate.
Depends on TextBell.
Belongs to Online shop.
Runs on Shop web host.
Uses Orders database.

### PriceBook/admin

Classic ASP pages where finance edits tier thresholds and the price of each product in each tier (tiers.asp, prices.asp, preview.asp).
Repo: PriceBook
Lives in: admin/**
Realizes Set wholesale prices.
Belongs to Price book.
Depends on inc_pricing.asp.
Depends on inc_dates.asp.
Depends on conn.asp.
Writes Wholesale price tier.

### RecipeBook.Web

VB.NET Web Forms project that lists recipes, scales one to a number of loaves and shows the allergens in it (Recipes.aspx, Scale.aspx).
Repo: RecipeBook
Lives in: RecipeBook.Web/**
Realizes Plan the daily bake.
Belongs to Recipe book.
Depends on Bakery.Common.

### Refund tool

Support's tool for full and partial refunds.
Repo: bakery-orders
Lives in: src/Support/Refunds/**
Realizes Refund an order.
Enforces Full refunds until the bake starts.
Depends on PayGate.
Belongs to Store till.

### Report mailer

Emails a spreadsheet somewhere every Monday at 6 a.m. Nobody on the team knows who reads it.
Repo: bakery-orders
Lives in: src/Jobs/ReportMailer.cs
Depends on MailPost.
Realizes Review last week's preorders by store.

### Route planner

Orders delivery stops so each lands inside its window.
Repo: bakery-orders
Lives in: src/Delivery/Routing/**
Realizes Follow a delivery route.
Enforces Promise two-hour delivery windows.
Depends on MapGrid.
Belongs to Driver app.

### Sales reconciliation job

Matches each store's sales to payments every morning.
Repo: bakery-orders
Lives in: src/Finance/Reconcile/**
Realizes Reconcile daily sales.
Enforces A sales day closes at 3 a.m..
Enforces Gift card money is a liability until spent.
Depends on PayGate.
Depends on Ledgerly.
Belongs to Back office.
Uses Orders database.

### Sold-out sync

Marks items unavailable when preorders reach the planned quantity.
Repo: bakery-orders
Lives in: src/Inventory/SoldOut/**
Realizes Mark an item sold out.
Enforces Sold out when preorders reach the plan.
Depends on Bake calendar.
Belongs to Store till.

### Staff scheduler

Builds weekly shift schedules from store hours and bake plans.
Repo: bakery-orders
Lives in: src/Staff/**
Calls: GET /bake-days/{day}/capacity at src/Staff/Planning/ShiftSizer.cs#Load
Realizes Schedule staff.
Depends on Shiftly.
Depends on Store settings.
Belongs to Back office.

### Stock count app

Tablet app for counting leftovers at close.
Repo: bakery-orders
Lives in: src/Inventory/Count/**
Calls: GET /stock/{sku} at src/Inventory/Count/StockLookup.cs#Find to config:Inventory:BaseUrl
Realizes Count end-of-day stock.
Enforces A sales day closes at 3 a.m..
Belongs to Back office.

### Store settings

Stores each store's hours, closed days and cutoff time.
Repo: bakery-orders
Lives in: src/Stores/**
Realizes Set a store's order cutoff.
Implements Store time zone.
Implements Order cutoff.
Belongs to Back office.

### TradeDesk/invoices

Classic ASP pages that list a buyer's monthly invoices, show one with the tier price on each line, and email it as a PDF (list.asp, view.asp, send.asp).
Repo: TradeDesk
Lives in: invoices/**
Realizes View a wholesale invoice.
Belongs to Trade desk.
Depends on inc_dates.asp.
Depends on conn.asp.
Depends on inc_pricing.asp.
Depends on inc_mail.asp.

### TradeDesk/orders

Classic ASP pages where a buyer sets up, changes and pauses a weekly standing order (standing.asp, edit.asp, confirm.asp).
Repo: TradeDesk
Lives in: orders/**
Realizes Place a standing order.
Belongs to Trade desk.
Depends on inc_dates.asp.
Depends on conn.asp.
Depends on inc_pricing.asp.
Writes Standing order.

### Waste log

Records waste by category at the end of each day.
Repo: bakery-orders
Lives in: src/Production/Waste/**
Realizes Record waste.
Enforces Only unsold waste counts as overbake.
Belongs to Back office.

### Wholesale portal

Where wholesale buyers manage standing orders.
Repo: bakery-orders
Lives in: src/Wholesale/Portal/**
Calls: POST /preorders at src/Wholesale/Portal/Orders/StandingOrderClient.cs#PlaceWeek to config:Orders:BaseUrl
Realizes Place a standing order.
Enforces Standing order changes start after the next cutoff.
Enforces Price tier from eight-week volume.
Depends on Bake calendar.
Belongs to Wholesale portal.
Uses Orders database.
Writes Standing order.
Reads Wholesale price tier.

## Third parties

### FlourCo ordering

Fictional supplier's ordering API for flour, butter and dairy.

### LabelWise

Fictional cloud service that drives the stores' label printers.

### Ledgerly

Fictional accounting system finance closes the books in.

### MailPost

Fictional email delivery service.

### MapGrid

Fictional routing service that orders delivery stops.

### PayGate

Fictional card processor that authorizes and captures preorder payments.

### Shiftly

Fictional shift-scheduling service staff use on their phones.

### TaxCalc

Fictional sales tax calculation service.

### TextBell

Fictional SMS provider that sends order confirmations.

## Apps

### Back office

Where store managers and the production lead plan the bake, count stock, order ingredients, schedule staff and handle catering.
Owner: rosa
Runs on Office server.

### Catering portal

Where event planners ask for a quote and book a catering order.
Runs on Store app host.

### Driver app

The phone app drivers use to follow their route and confirm each delivery.

### Kitchen display

The screen in each store's kitchen showing what to bake next and what was thrown away.
Runs on Store app host.

### Online shop

The website where customers order ahead, buy gift cards, subscribe to the weekly box and follow their order.
Owner: dana
Runs on Shop web host.

### Price book

Where finance sets the wholesale price tiers and the price of each product in each tier. A classic ASP site only finance uses.
Runs on Office server.

### Recipe book

Where the production lead looks up recipes, scales them to the day's order and checks the allergens in each.
Runs on Office server.

### Staff rota

Where managers build next week's shifts and staff check theirs.
Runs on Store app host.
Uses Back office database.

### Store till

What counter staff use to take payment, look up a customer, give refunds and mark items sold out.
Runs on Store app host.

### Trade desk

The classic ASP site wholesale buyers used before the Wholesale portal. About a dozen cafés still set up standing orders and print invoices there, so it stays on until the portal does everything it does.
Owner: dana
Runs on Office server.

### Wholesale portal

Where wholesale buyers set up standing orders and download invoices, in the browser or through its API.
Runs on Store app host.

## Databases

### Back office database

Shifts, waste and the month-end figures the manager tools keep between runs.
Runs on Office server.

### Orders database

Every order, preorder and standing order, whether it came from the shop, a till or a trade customer.
Runs on Shop web host.

### Trade desk database

The file the classic sites keep wholesale accounts, standing orders and price tiers in.
Runs on Office server.

## Servers

### Office server

The machine in the main store's back office that runs the manager tools and the overnight jobs.
Reached at: backoffice-01

### Old reports box

A small machine under the stairs that used to send the weekly reports. Sam thinks it is still switched on.

### Shop web host

The rented cloud web host the online shop and the ordering services run on.
Reached at: web.bakery.example

### Store app host

The rented virtual machine that runs the apps stores and trade customers use day to day.
Reached at: apps.bakery.example

## Open questions

- Possibly out of date (Promise two-hour delivery windows): The order tracking page tells customers their delivery arrives within a 90-minute window. Is the promised window still two hours, or did it change to 90 minutes?
- Does the cutoff move earlier on holidays when a store closes early? (Late orders move to the next bake day)
- Can a wholesale buyer change a standing order for a single week? (Standing order changes start after the next cutoff)
- The wholesale price tier is worked out twice, by fnGetTier() in TradeDesk's inc_pricing.asp and by PriceTierCalculator in Bakery.Common. Do the two give every account the same tier, and which one should the Wholesale portal keep? (inc_pricing.asp, Bakery.Common)
- What does the Monday report mailer send, and who reads it? (Report mailer)
- Do staff meals count against a store's waste budget? (Only unsold waste counts as overbake)
- TradeDesk's confirm.asp includes /legal/inc_terms.asp by its address on the web server, and no repo has an inc_terms.asp. Which folder is /legal on the office server, and what else includes from it? (TradeDesk/orders)
