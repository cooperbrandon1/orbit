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
Step in Back office: Pay the deposit. Gives a contact email and a card. The system: Prices the event again and charges 30% of it. Code: bakery-orders/src/Catering/Bookings/CateringBookings.cs, bakery-orders/src/Catering/Bookings/Deposit.cs, bakery-orders/src/Catering/Quotes/QuoteBuilder.cs. Calls: PayGate. Reads: orders-db.catering_menu, orders-db.recipe_versions.
Step in Back office: Get it confirmed. The system: Confirms the booking once the deposit goes through, and emails what's paid, what's due and the allergens. Code: bakery-orders/src/Catering/Bookings/CateringBookings.cs, bakery-orders/src/Catering/Bookings/Deposit.cs. Calls: MailPost. Changes: orders-db.catering_bookings.
Happens in Catering portal.
Serves Catering coordinator.
Refines Quote a catering event.
Advances Grow wholesale and catering.
Happens in Back office.

### Buy a gift card

A customer buys a gift card online for someone else.
Goal: Send a gift card that works in any store.
Step: Pay for the card. Chooses an amount and pays by card. Code: bakery-orders/src/GiftCards/GiftCardService.cs#SellAsync. Calls: PayGate.
Step: Get the card. The system: Issues a card for that amount. The money is booked as owed until the card is spent. Code: bakery-orders/src/GiftCards/GiftCardService.cs#SellAsync, bakery-orders/src/GiftCards/GiftCardPosting.cs. Calls: PayGate.
Serves Online customer.
Happens in Online shop.

### Cancel an order

A customer or support agent cancels an order before it is baked.
Goal: Stop an order and get the money back without a phone call.
Step: Ask to cancel. Gives the order and the email address it was placed with. The system: Checks that both match and that the bake hasn't started, then refunds the card in full. Code: bakery-orders/src/Web/Cancel/CancelOrderFlow.cs, bakery-orders/src/Web/Cancel/CancelDecision.cs, bakery-orders/src/Orders/Data/OrderRepository.cs#GetAsync. Calls: PayGate. Reads: orders-db.preorders, orders-db.preorder_lines.
Sometimes, when the bake has already started: Ask a store manager. Goes to the store for the refund, because the bake has already started. Code: bakery-orders/src/Web/Cancel/CancelDecision.cs.
Step: See the order cancelled. The system: Marks the order cancelled, so it can't be collected or cancelled again. Code: bakery-orders/src/Orders/Preorders/PreorderService.cs#CancelAsync, bakery-orders/src/Orders/Data/OrderRepository.cs#SetStatusAsync. Changes: orders-db.preorders.
Serves Online customer.
Serves Support agent.
Advances Resolve issues on first contact.
Happens in Online shop.
Comes after Place a preorder.

### Check a gift card balance

A customer or cashier checks how much is left on a card.
Goal: Know what a card is worth before paying.
Step in Online shop: Ask what's left. Gives the card's number. The system: Asks PayGate for the balance. Code: bakery-orders/src/GiftCards/GiftCardService.cs#BalanceAsync. Calls: PayGate.
Step in Store till: Ask what's left. Gives the card's number. The system: Asks PayGate for the balance. Code: bakery-orders/src/GiftCards/GiftCardService.cs#BalanceAsync. Calls: PayGate.
Serves Walk-in customer.
Advances Resolve issues on first contact.
Happens in Online shop.
Happens in Store till.

### Close the month

Finance closes the books and exports totals to accounting.
Goal: Close on time with numbers that agree across systems.
Step: Add up the month. The system: Adds up sales, gift cards, points, and wholesale by tier. Points are counted before discounts. Code: bakery-orders/src/Finance/MonthEnd/MonthEndJob.cs#Main, bakery-orders/src/Finance/MonthEnd/MonthTotals.cs#From, bakery-orders/src/Legacy/PointsCalc.cs#TotalPoints, Bakery.Common/src/Bakery.Common/PriceTierCalculator.vb#GetTierForAccount, Bakery.Common/src/Bakery.Common/Db.vb. Reads: orders-db.sales, orders-db.sale_tenders, orders-db.stores, orders-db.preorders, orders-db.wholesale_accounts, back-office-db.tblOrders, back-office-db.tblTiers.
Step: Send it to accounting. The system: Posts the totals as one journal. Code: bakery-orders/src/Finance/MonthEnd/MonthEndJob.cs#Main. Calls: Ledgerly.
Step: Keep a copy. The system: Saves the same figures. Code: bakery-orders/src/Finance/MonthEnd/MonthEndJob.cs#Main. Changes: back-office-db.MonthEndRuns.
Serves Finance analyst.
Advances Close the books on time.
Happens in Back office.

### Confirm a delivery

A driver records that an order was handed over.
Goal: Prove delivery and tell the customer it arrived.
Step: Mark it delivered. Taps the stop once it's handed over. The system: Notes the time on the phone. It isn't saved anywhere else. Code: bakery-orders/src/Delivery/DriverApp/RouteViewModel.cs#ConfirmDropOffAsync.
Step: The customer gets a text. The system: Texts them that the order was delivered, if there's a phone number. Code: bakery-orders/src/Delivery/DriverApp/RouteViewModel.cs#ConfirmDropOffAsync. Calls: TextBell.
Serves Delivery driver.
Advances Grow wholesale and catering.
Happens in Driver app.
Comes after Follow a delivery route.

### Count end-of-day stock

Staff count what is left on the shelves at close.
Goal: Record leftovers so tomorrow's bake and waste numbers are right.
Step: Count what's left. Types how many of each item are left. The system: Asks the stock service how many there should be. Code: bakery-orders/src/Inventory/Count/CloseCount.cs, bakery-orders/src/Inventory/Count/StockLookup.cs. Calls: Stock service.
Step: See the difference. The system: Saves the count under its sales day, beside what was expected. Code: bakery-orders/src/Inventory/Count/CloseCount.cs, bakery-orders/src/Inventory/Count/CountDay.cs. Reads: orders-db.stores. Changes: orders-db.stock_counts.
Serves Store manager.
Advances Bake what sells.
Happens in Back office.

### Earn loyalty points

Points are added for each purchase, online or at the counter.
Goal: Collect points on every purchase without extra steps.
Step in Store till: Give an email at the till. Gives the email address their points are kept under. Code: bakery-orders/src/Pos/CounterCheckout.cs#PayAsync, bakery-orders/src/Loyalty/Service/LoyaltyAccount.cs.
Step in Store till: Get points. The system: Adds a point for each whole dollar paid after discounts. Gift cards earn none. Code: bakery-orders/src/Pos/CounterCheckout.cs#PayAsync, bakery-orders/src/Loyalty/Service/LoyaltyService.cs#EarnAsync, bakery-orders/src/Loyalty/Service/PointsRules.cs#Earned. Changes: orders-db.loyalty_accounts.
Serves Walk-in customer.
Serves Online customer.
Advances Grow repeat online orders.
Happens in Online shop.
Happens in Store till.

### Follow a delivery route

A driver sees the stops for a run in order.
Goal: Reach every stop inside its promised window.
Step: Open the route. Opens today's run. The system: Asks how long each leg takes, and puts the stops in order of their two-hour windows. Code: bakery-orders/src/Delivery/DriverApp/RouteViewModel.cs#LoadAsync, bakery-orders/src/Delivery/Routing/RoutePlanner.cs, bakery-orders/src/Delivery/Routing/StopOrder.cs, bakery-orders/src/Delivery/Routing/DeliveryWindow.cs. Calls: MapGrid.
Step: Drive to each stop. Reads the name, the address and the window for each stop. Code: bakery-orders/src/Delivery/DriverApp/App.cs, bakery-orders/src/Delivery/Routing/DeliveryRun.cs.
Serves Delivery driver.
Advances Grow wholesale and catering.
Happens in Driver app.
Comes after Place a standing order.
Comes after Plan the daily bake.

### Look up a customer

A support agent finds a customer and their orders.
Goal: Find the right person on the first try.
Step: Search by email. Types the customer's email, and a phone number to narrow it. The system: Won't search by phone number alone. Code: bakery-orders/src/Support/Customers/CustomerQuery.cs.
Step: See who it is. The system: Shows their orders, newest first, and the points they can spend. Code: bakery-orders/src/Support/Customers/CustomerLookup.cs, bakery-orders/src/Loyalty/Service/LoyaltyService.cs#GetAccountAsync. Reads: orders-db.customers, orders-db.preorders, orders-db.loyalty_accounts.
Serves Support agent.
Advances Resolve issues on first contact.
Happens in Store till.

### Mark an item sold out

An item stops being orderable for a bake day.
Goal: Stop taking orders the bakery cannot fill.
Step: Compare orders with the plan. The system: Checks each item's preorders against what's planned for the day. Code: bakery-orders/src/Inventory/SoldOut/SoldOutSync.cs, bakery-orders/src/Inventory/SoldOut/SoldOutRule.cs, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#ItemPlansAsync. Reads: orders-db.bake_plans, orders-db.preorders, orders-db.preorder_lines.
Step: Take it off sale. The system: Once preorders reach the plan, marks the item unavailable for that store and day. Code: bakery-orders/src/Inventory/SoldOut/SoldOutSync.cs. Changes: orders-db.item_availability.
Serves Store manager.
Advances Bake what sells.
Happens in Store till.

### Order ingredients

The production lead orders flour, butter and other supplies.
Goal: Never run out of an ingredient mid-bake.
Step: Work out what's needed. The system: Tops each ingredient up to its level for the next three bake days, less what's on hand. Code: bakery-orders/src/Production/Ingredients/IngredientOrdering.cs, bakery-orders/src/Production/Ingredients/ParOrder.cs, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#ScheduleAsync. Reads: orders-db.ingredient_stock, orders-db.stores, orders-db.store_closed_dates.
Step: Send the order. The system: Sends it to FlourCo for the next bake day. Code: bakery-orders/src/Production/Ingredients/IngredientOrdering.cs. Calls: FlourCo ordering.
Serves Production lead.
Advances Bake what sells.
Happens in Back office.

### Pay at the counter

A walk-in customer pays by card, cash, gift card or points.
Goal: Pay in seconds with any method the store accepts.
Step: Ring it up. The system: Works out the tax and what's due. Code: bakery-orders/src/Pos/CounterCheckout.cs#PayAsync, bakery-orders/src/Pos/Basket.cs. Calls: TaxCalc.
Step: Pay. Pays by card, cash, gift card or points, in any mix. The system: Goes ahead once it covers what's due. Code: bakery-orders/src/Pos/CounterCheckout.cs#PayAsync, bakery-orders/src/Pos/Basket.cs, bakery-orders/src/GiftCards/GiftCardService.cs#RedeemAsync, bakery-orders/src/Loyalty/Service/LoyaltyService.cs#SpendAsync. Calls: PayGate. Changes: orders-db.loyalty_accounts.
Step: The sale is saved. The system: Saves what was sold and how it was paid, and adds points if there's an email on the sale. Code: bakery-orders/src/Pos/CounterCheckout.cs#PayAsync, bakery-orders/src/Loyalty/Service/LoyaltyService.cs#EarnAsync, bakery-orders/src/Loyalty/Service/PointsRules.cs#Earned. Changes: orders-db.sales, orders-db.sale_tenders, orders-db.loyalty_accounts.
Serves Walk-in customer.
Happens in Store till.

### Place a preorder

A customer orders items for pickup at a chosen store on a chosen day.
Goal: Order baked goods for pickup on a specific day and get a confirmed ready time.
Step: Choose what to order. Picks the items, a store and a pickup day. The system: Turns down a day the store doesn't bake, and more than 200 items without a manager's approval. Code: bakery-orders/src/Orders/Api/PreordersController.cs, bakery-orders/src/Orders/Preorders/PreorderService.cs#PlaceAsync, bakery-orders/src/Orders/Preorders/PreorderLimits.cs#Check, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#ScheduleAsync. Reads: orders-db.stores, orders-db.store_closed_dates.
Step: Get a bake day. The system: Moves the order to the next bake day if the store's cutoff has passed, by the store's own clock. Code: bakery-orders/src/Orders/Preorders/PreorderService.cs#PlaceAsync, bakery-orders/src/Orders/Preorders/CutoffPolicy.cs#AssignBakeDay, bakery-orders/src/Production/BakeCalendar/StoreBakeSchedule.cs.
Step: Pay. Pays by card. The system: Prices the order, takes off any holiday bundle, charges the card and saves the order. Code: bakery-orders/src/Orders/Preorders/PreorderService.cs#PlaceAsync, bakery-orders/src/Orders/Preorders/PreorderPricing.cs#Total, bakery-orders/src/Promotions/HolidayBundle/HolidayBundles.cs, bakery-orders/src/Orders/Data/OrderRepository.cs#InsertAsync. Calls: PayGate. Reads: orders-db.products. Changes: orders-db.preorders, orders-db.preorder_lines.
Serves Online customer.
Advances Grow repeat online orders.
Happens in Online shop.

### Place a standing order

A wholesale buyer sets up an order that repeats weekly.
Goal: Get the same bread every week without re-ordering.
Step in Trade desk: Set up the order. Picks a bread, how many loaves a week and a delivery day, and saves. The system: Shows the account's tier and prices, saves the order and starts it the next day. Code: TradeDesk/orders/standing.asp, TradeDesk/inc/inc_pricing.asp#fnGetTier, Includes/inc_dates.asp#GetNextBakeDay, Includes/conn.asp. Reads: trade-desk-db.tblProducts, trade-desk-db.tblPrices, trade-desk-db.tblTiers, trade-desk-db.tblDeliveries. Changes: trade-desk-db.tblStandingOrders.
Step in Trade desk: See that it was saved. Reads back the bread, the quantity, the day and when it starts. Code: TradeDesk/orders/confirm.asp, Includes/inc_dates.asp#FormatShortDate, Includes/conn.asp. Reads: trade-desk-db.tblStandingOrders, trade-desk-db.tblProducts.
Sometimes, when something about it has to change in Trade desk: Change or pause it. Changes the delivery day or the note, or ticks Paused. The system: Saves the change straight away. Code: TradeDesk/orders/edit.asp, Includes/inc_validation.asp#StripTags, Includes/inc_dates.asp#FormatShortDate, Includes/conn.asp. Reads: trade-desk-db.tblProducts. Changes: trade-desk-db.tblStandingOrders.
Step in Wholesale portal: Set up or change the order. Picks the breads, the quantities and the delivery days. The system: Shows prices at the account's tier. Saves a new version that starts after the next cutoff, on a day the store bakes. Code: bakery-orders/src/Wholesale/Portal/StandingOrders.cs#ChangeAsync, bakery-orders/src/Wholesale/Portal/StandingOrderChange.cs#EffectiveFrom, bakery-orders/src/Wholesale/Portal/PortalPrices.cs#ForAccountAsync, bakery-orders/src/Wholesale/Portal/AccountTier.cs#From, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#ScheduleAsync. Reads: orders-db.price_tiers, orders-db.tier_prices, orders-db.preorders, orders-db.preorder_lines, orders-db.stores, orders-db.store_closed_dates. Changes: orders-db.standing_orders.
Step in Wholesale portal: Get each week's bread ordered. The system: Once a week, places the coming week as preorders, one for each delivery day, billed to the account. Code: bakery-orders/src/Wholesale/Portal/StandingOrders.cs#PlaceNextWeekAsync, bakery-orders/src/Wholesale/Portal/StandingOrderChange.cs#ByVersion, bakery-orders/src/Wholesale/Portal/Orders/StandingOrderClient.cs#PlaceWeek, bakery-orders/src/Orders/Api/PreordersController.cs, bakery-orders/src/Orders/Preorders/PreorderService.cs#PlaceAsync, bakery-orders/src/Orders/Data/OrderRepository.cs#InsertAsync, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#ScheduleAsync. Reads: orders-db.standing_orders, orders-db.stores, orders-db.store_closed_dates, orders-db.products. Changes: orders-db.preorders, orders-db.preorder_lines.
Serves Wholesale buyer.
Advances Grow wholesale and catering.
Happens in Wholesale portal.
Happens in Trade desk.

### Plan the daily bake

At cutoff, the production lead gets the final order list for the next bake day.
Goal: Produce exactly what was ordered plus walk-in stock, with no late surprises.
Step in Back office: Open tomorrow's list. Opens the order list once the cutoff has passed. The system: Adds up every order for the day, bread by bread. Code: bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#OrderListAsync. Reads: orders-db.preorders, orders-db.preorder_lines.
Step in Recipe book: Pick a recipe. Goes down the list of recipes and opens one. Code: RecipeBook/RecipeBook.Web/Recipes.aspx. Reads: back-office-db.tblRecipes.
Step in Recipe book: Scale it to what's ordered. Presses Scale to orders. The system: Adds up tomorrow's loaves of that bread, works out each ingredient in grams and lists the allergens. Code: RecipeBook/RecipeBook.Web/Scale.aspx.vb, Bakery.Common/src/Bakery.Common/RecipeScaler.vb#ScaleTo, Bakery.Common/src/Bakery.Common/AllergenLookup.vb#ForRecipe, Bakery.Common/src/Bakery.Common/Db.vb. Reads: back-office-db.tblOrders, back-office-db.tblRecipes, back-office-db.tblRecipeIngredients, back-office-db.tblIngredients, back-office-db.tblIngredientAllergens, back-office-db.tblAllergens.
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
Step in Back office: Ask for a quote. Gives the store, the date and time, and how many of each item. The system: Turns it down with less than 72 hours to go, unless the production lead has approved it. Code: bakery-orders/src/Catering/Quotes/QuoteBuilder.cs, bakery-orders/src/Catering/Quotes/LeadTime.cs.
Step in Back office: Get a price and a bake day. The system: Prices each item with the allergens in its current recipe, and picks the last bake day up to the event. Code: bakery-orders/src/Catering/Quotes/QuoteBuilder.cs, bakery-orders/src/Catering/Quotes/Quote.cs, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#ScheduleAsync. Reads: orders-db.catering_menu, orders-db.recipe_versions, orders-db.stores, orders-db.store_closed_dates.
Happens in Catering portal.
Serves Catering coordinator.
Advances Grow wholesale and catering.
Happens in Back office.

### Reconcile daily sales

Finance matches each store's sales against payments received.
Goal: Find missing or duplicated payments within a day.
Step: Add up each store's day. The system: Takes the sales day that just closed, 3 a.m. to 3 a.m. store time. Code: bakery-orders/src/Finance/Reconcile/SalesReconciliationJob.cs, bakery-orders/src/Finance/Reconcile/SalesDay.cs. Reads: orders-db.stores, orders-db.sales, orders-db.sale_tenders, orders-db.preorders.
Step: Match it to what was paid. The system: Compares the card takings with what PayGate settled. Code: bakery-orders/src/Finance/Reconcile/SalesReconciliationJob.cs, bakery-orders/src/Finance/Reconcile/Reconciliation.cs. Calls: PayGate.
Step: Send it to accounting. The system: Posts sales, gift cards and any difference as one journal. Code: bakery-orders/src/Finance/Reconcile/SalesReconciliationJob.cs. Calls: Ledgerly.
Serves Finance analyst.
Advances Close the books on time.
Happens in Back office.

### Record waste

Unsold, damaged or rejected items are logged at the end of the day.
Goal: See what was overbaked and why.
Step in Back office: Log what's thrown away. Types each item, how many, and whether it was unsold, damaged, poor quality or a staff meal. Code: bakery-orders/src/Production/Waste/WasteLog.cs#RecordAsync. Changes: back-office-db.Waste.
Step in Back office: See what was overbaked. The system: Counts only what was unsold. Code: bakery-orders/src/Production/Waste/WasteLog.cs#OverbakeAsync, bakery-orders/src/Production/Waste/Waste.cs. Reads: back-office-db.Waste.
Happens in Kitchen display.
Serves Production lead.
Advances Bake what sells.
Happens in Back office.

### Redeem loyalty points

A customer spends points as a discount, online or at the counter.
Goal: Use points as money off an order.
Step in Store till: Pay with points. Asks to pay with points. The system: Checks there are enough and takes them off. Points are gone 12 months after the last purchase. Code: bakery-orders/src/Pos/CounterCheckout.cs#PayAsync, bakery-orders/src/Loyalty/Service/LoyaltyService.cs#SpendAsync, bakery-orders/src/Loyalty/Service/PointsRules.cs#Spendable. Changes: orders-db.loyalty_accounts.
Serves Online customer.
Serves Walk-in customer.
Advances Grow repeat online orders.
Happens in Online shop.
Happens in Store till.

### Refund an order

A support agent refunds all or part of an order.
Goal: Make it right for the customer without breaking the rules.
Step: Choose what to refund. Picks the payment, and an amount or all of it. The system: Won't refund more than was paid. Code: bakery-orders/src/Support/Refunds/RefundTool.cs, bakery-orders/src/Support/Refunds/RefundDecision.cs. Calls: PayGate.
Step: See if it needs a manager. The system: Says whether a store manager has to approve it. Code: bakery-orders/src/Support/Refunds/RefundDecision.cs, bakery-orders/src/Orders/Refunds/RefundWindow.cs.
Step: The money goes back. The system: Refunds the card. Code: bakery-orders/src/Support/Refunds/RefundTool.cs. Calls: PayGate.
Serves Support agent.
Serves Online customer.
Advances Resolve issues on first contact.
Happens in Store till.

### Review last week's preorders by store

Every Monday morning, someone gets a spreadsheet of the past seven days' preorders, store by store, with the late ones marked.
Step: The report gets made. The system: Every Monday at 6 a.m., lists the last seven days' preorders by store and marks the late ones. Code: bakery-orders/src/Jobs/ReportMailer.cs#ExecuteAsync, bakery-orders/src/Legacy/CutoffCheck.cs#IsPastCutoff. Reads: orders-db.preorders, orders-db.stores.
Step: It's emailed. The system: Sends it as a spreadsheet to one address, kept in a setting. Code: bakery-orders/src/Jobs/ReportMailer.cs#ExecuteAsync. Calls: MailPost.
Serves Store manager.

### Schedule staff

A store manager builds next week's shift schedule.
Goal: Cover every bake and counter shift without overtime surprises.
Step in Back office: Build next week. The system: Adds a bake shift on days with something to bake, and a counter shift on days the store opens. Code: bakery-orders/src/Staff/WeeklySchedule.cs, bakery-orders/src/Staff/Planning/ShiftPlan.cs, bakery-orders/src/Staff/Planning/ShiftSizer.cs, bakery-orders/src/Stores/StoreSettingsService.cs#GetAsync, bakery-orders/src/Production/BakeCalendar/BakeCalendarService.cs#CapacityAsync. Reads: orders-db.stores, orders-db.store_closed_dates, orders-db.bake_plans, orders-db.preorders, orders-db.preorder_lines.
Step in Back office: Publish it. The system: Sends the week to Shiftly, where staff pick up their shifts. Code: bakery-orders/src/Staff/WeeklySchedule.cs. Calls: Shiftly.
Happens in Staff rota.
Serves Store manager.
Happens in Back office.

### Set a store's order cutoff

A store manager changes the time after which new orders go to the following bake day.
Goal: Adjust the cutoff for one store without an engineering change.
Step: Set the time. Types the time the store stops taking orders for the next bake. The system: Keeps it as typed, in the store's own time zone. Code: bakery-orders/src/Stores/StoreSettingsService.cs#SetCutoffAsync. Changes: orders-db.stores.
Serves Store manager.
Happens in Back office.

### Set wholesale prices

A finance analyst sets the volume each wholesale tier starts at and what each product costs in it.
Goal: Change a price once and have every invoice and order use it from the next week.
Step: Set where each tier starts. Types how many loaves a week each of the three tiers starts at. The system: Saves them, with who changed them and when. Code: PriceBook/admin/tiers.asp, Includes/conn.asp. Changes: trade-desk-db.tblTiers.
Step: Set the prices. Types what each bread costs in each tier, with a note. The system: Saves them, dated with that sales day. Code: PriceBook/admin/prices.asp, Includes/inc_dates.asp#GetBusinessDay, Includes/inc_validation.asp#StripTags, Includes/conn.asp. Reads: trade-desk-db.tblProducts. Changes: trade-desk-db.tblPrices.
Sometimes, when finance wants to see what one account would pay: Preview an account. Types an account number. The system: Shows the account's tier and what it would pay. Code: PriceBook/admin/preview.asp, TradeDesk/inc/inc_pricing.asp#fnGetTier, Includes/inc_dates.asp#SqlDate, Includes/conn.asp. Reads: trade-desk-db.tblProducts, trade-desk-db.tblPrices, trade-desk-db.tblTiers, trade-desk-db.tblDeliveries.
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
Step: Open the tracking page. Follows the link with the order's number. The system: Asks the Preorder API where the order is. Code: bakery-web/src/Web/Tracking/StatusClient.ts#fetchStatus, bakery-orders/src/Orders/Api/PreordersController.cs, bakery-orders/src/Orders/Data/OrderRepository.cs#GetAsync. Reads: orders-db.preorders.
Step: Read where it is. The system: Says whether it's baking, ready or on its way. A delivery comes within 90 minutes of a start time. Code: bakery-web/src/Web/Tracking/TrackingPage.ts, bakery-web/src/Web/Tracking/TrackingCopy.ts#TRACKING_COPY.
Serves Online customer.
Advances Grow repeat online orders.
Happens in Online shop.

### View a wholesale invoice

A wholesale buyer or finance analyst reviews a monthly invoice.
Goal: See exactly what was delivered and at which price tier.
Step in Trade desk: Pick a month. Opens the list of invoices, one for each month. The system: Adds up the deliveries and loaves in each month. Code: TradeDesk/invoices/list.asp, Includes/inc_dates.asp#GetBusinessDay, Includes/conn.asp. Reads: trade-desk-db.tblDeliveries.
Step in Trade desk: Read what was delivered and what it cost. Goes through the month, a line for each delivery. The system: Prices each line at the tier it was delivered on, at what that tier costs now. Code: TradeDesk/invoices/view.asp, TradeDesk/inc/inc_pricing.asp#fnGetTier, Includes/inc_dates.asp#FormatMonth, Includes/conn.asp. Reads: trade-desk-db.tblDeliveries, trade-desk-db.tblProducts, trade-desk-db.tblPrices, trade-desk-db.tblTiers.
Sometimes, when they want it by email in Trade desk: Email it as a PDF. Asks for the invoice by email. The system: Sends the PDF to the account's invoice address, if it's ready. Code: TradeDesk/invoices/send.asp, Includes/inc_mail.asp#SendMailWithAttachment, Includes/inc_dates.asp#FormatMonth, Includes/conn.asp. Calls: MailPost. Reads: trade-desk-db.tblAccounts.
Step in Wholesale portal: The month gets invoiced. The system: Once a month, adds up what was delivered and prices all of it at the account's tier at the end of the month. Code: bakery-orders/src/Wholesale/Invoices/MonthlyInvoices.cs#RunAsync, bakery-orders/src/Wholesale/Invoices/PriceTier.cs#For, bakery-orders/src/Wholesale/Invoices/InvoiceLines.cs#Build. Reads: orders-db.wholesale_accounts, orders-db.price_tiers, orders-db.tier_prices, orders-db.preorders, orders-db.preorder_lines.
Step in Wholesale portal: Get it by email. Follows the link to view or download it. The system: Files the invoice in Ledgerly and emails the total with a link. Code: bakery-orders/src/Wholesale/Invoices/MonthlyInvoices.cs#RunAsync. Calls: Ledgerly, MailPost. Reads: orders-db.wholesale_accounts.
Serves Wholesale buyer.
Serves Finance analyst.
Advances Close the books on time.
Happens in Wholesale portal.
Happens in Trade desk.
Comes after Confirm a delivery.

## Rules

### A 30% deposit confirms catering

A catering booking is not confirmed until a 30% deposit is paid.
Constrains Book a catering event.
Concerns Catering deposit.

### A sale can be split

A sale can be split across card, cash, gift card and points.
Constrains Pay at the counter.

### A sales day closes at 3 a.m.

A sales day closes at 3 a.m. store local time, not midnight, so late-night sales count toward the previous day.
Why: Two stores stay open past midnight on weekends.
Constrains Reconcile daily sales.
Constrains Close the month.
Constrains Count end-of-day stock.
Concerns Business day.
Concerns Store time zone.

### An event's bake is the last one before it

The bake for an event is the last bake day up to it.
Constrains Quote a catering event.

### Big preorders need a manager

A preorder over 200 items needs a store manager's approval.
Constrains Place a preorder.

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
Owner: orders-team
Constrains Place a preorder.
Constrains Plan the daily bake.
Concerns Order cutoff.
Concerns Bake day.
Concerns Store time zone.

### No bake shift with nothing to bake

There's only a bake shift when something is planned.
Constrains Schedule staff.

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

### Refund no more than was paid

Support can't refund more than was paid.
Constrains Refund an order.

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

Prints shelf and box labels. Takes the allergens from the ingredients of the recipe an item is baked from now, never from an old label. Can print a new shelf label in every store when a recipe changes.
Repo: bakery-orders
Lives in: src/Labels/**
Enforces Label allergens from the current recipe.
Depends on LabelWise.
Belongs to Back office.

### Bake calendar

Knows which days each store bakes, skipping its closed weekdays and closed dates. Adds up what's been ordered for a bake, item by item. Says how big a day's bake is, for the Staff scheduler.
Repo: bakery-orders
Lives in: src/Production/BakeCalendar/**
Serves: GET /bake-days/{date}/capacity
Serves: GET /health
Enforces Pickup only on a bake day.
Implements Bake day.
Belongs to Back office.
Uses Orders database.

### Bakery.Common

Scales a recipe to a number of loaves (RecipeScaler). Lists a recipe's allergens from its ingredients (AllergenLookup). Works out an account's price tier from the loaves it ordered over the last eight weeks (PriceTierCalculator).
Repo: Bakery.Common
Lives in: src/Bakery.Common/**
Enforces Price tier from eight-week volume.
Uses Back office database.

### Cancel flow

Checks that the order and the email address match. Refunds the card in full if the bake hasn't started, and cancels the order. Once the bake has started, sends the customer to the store.
Repo: bakery-orders
Lives in: src/Web/Cancel/**
Enforces Full refunds until the bake starts.
Depends on PayGate.
Depends on Preorder API.
Belongs to Online shop.

### Catering booking

Charges 30% of the quote as a deposit. Confirms the booking once the deposit goes through, and emails the contact.
Repo: bakery-orders
Lives in: src/Catering/Bookings/**
Enforces A 30% deposit confirms catering.
Depends on PayGate.
Depends on Catering quote builder.
Depends on MailPost.
Belongs to Back office.

### Catering quote builder

Turns down an event less than 72 hours away, unless the production lead has approved it. Prices each item from the catering menu, with the allergens in its current recipe. Picks the last bake day up to the event.
Repo: bakery-orders
Lives in: src/Catering/Quotes/**
Enforces Catering needs 72 hours' notice.
Enforces Label allergens from the current recipe.
Depends on Bake calendar.
Belongs to Back office.
Enforces An event's bake is the last one before it.

### conn.asp

Opens the connection every classic page uses (objConn), and closes it (CloseConn).
Repo: Includes
Lives in: conn.asp
Uses Trade desk database.

### Counter checkout

Works out the tax and what's due. Takes card, cash, gift card or points, in any mix, once they cover what's due. Saves the sale and how it was paid, and adds points if there's an email on it.
Repo: bakery-orders
Lives in: src/Pos/**
Depends on Loyalty service.
Depends on Gift card service.
Depends on PayGate.
Depends on TaxCalc.
Belongs to Store till.
Uses Orders database.
Enforces A sale can be split.

### Customer lookup

Finds a customer by verified email. A phone number only narrows the search. Shows their orders, newest first, and the points they can spend.
Repo: bakery-orders
Lives in: src/Support/Customers/**
Enforces Identify customers by verified email.
Depends on Loyalty service.
Belongs to Store till.

### Driver app

Shows the day's stops in the order to drive them. Marks a stop delivered and texts the customer. The time stays on the phone. Checks whether the server answers.
Repo: bakery-orders
Lives in: src/Delivery/DriverApp/**
Calls: GET /health
Depends on Route planner.
Depends on TextBell.
Belongs to Driver app.

### Gift card service

Sells gift cards, takes payment with them and says what's left on one. Books the money as owed when a card is sold, and as a sale when it's spent.
Repo: bakery-orders
Lives in: src/GiftCards/**
Enforces Gift card money is a liability until spent.
Depends on PayGate.
Belongs to Online shop.
Belongs to Store till.

### inc_dates.asp

Says which sales day a time counts toward (GetBusinessDay). The day ends at midnight, by the server's clock. Gives the next bake day as the day after, whether or not the store bakes (GetNextBakeDay). Writes dates and months out, for pages and for the database (FormatShortDate, FormatMonth, SqlDate).
Repo: Includes
Lives in: inc_dates.asp
Implements Business day.

### inc_mail.asp

Sends an email through MailPost, with or without a file attached (SendMail, SendMailWithAttachment).
Repo: Includes
Lives in: inc_mail.asp
Depends on MailPost.

### inc_pricing.asp

Works out an account's price tier from what was delivered over the last eight weeks (fnGetTier). Looks up what a bread costs in a tier (fnGetPrice).
Repo: TradeDesk
Lives in: inc/inc_pricing.asp
Enforces Price tier from eight-week volume.
Belongs to Trade desk.
Depends on inc_dates.asp.
Depends on conn.asp.
Reads Wholesale price tier.

### Ingredient ordering

Tops each ingredient up to its level for the next three bake days, less what's on hand. Sends the order to FlourCo.
Repo: bakery-orders
Lives in: src/Production/Ingredients/**
Enforces Order up to par for three bake days.
Depends on FlourCo ordering.
Depends on Bake calendar.
Belongs to Back office.

### Invoice generator

Once a month, prices each account's deliveries at its tier and files an invoice. Emails the account the total and a link. Works the tier out from what was ordered in the eight weeks before the month ended.
Repo: bakery-orders
Lives in: src/Wholesale/Invoices/**
Enforces Price tier from eight-week volume.
Depends on Ledgerly.
Depends on MailPost.
Belongs to Wholesale portal.
Reads Wholesale price tier.

### Legacy cutoff check

Says whether an order came in after a time of day, by the server's clock. Only the Monday report uses it.
Repo: bakery-orders
Lives in: src/Legacy/CutoffCheck.cs

### Legacy points calculator

Adds up the points on some sales, before discounts. Gift cards earn none. Only the Month-end export uses it.
Repo: bakery-orders
Lives in: src/Legacy/PointsCalc.cs

### Loyalty service

Adds a point for each whole dollar paid after discounts. Gift cards earn none. Takes points off when they're spent. Counts points as gone 12 months after the last purchase. Turns down an email address that hasn't been verified.
Repo: bakery-orders
Lives in: src/Loyalty/Service/**
Enforces One point per dollar after discounts.
Enforces Points expire 12 months after the last purchase.
Enforces Identify customers by verified email.
Belongs to Online shop.
Belongs to Store till.

### Month-end export

Adds up a month's sales, gift cards, points, and wholesale by tier. Posts the totals to accounting and keeps a copy. Counts points before discounts, through an old helper.
Repo: bakery-orders
Lives in: src/Finance/MonthEnd/**
Enforces Gift card money is a liability until spent.
Depends on Ledgerly.
Depends on Legacy points calculator.
Belongs to Back office.
Runs on Office server.
Uses Orders database.
Uses Back office database.
Depends on Bakery.Common.
Enforces A sales day closes at 3 a.m..

### Nightly cleanup job

Every night, deletes cancelled orders whose bake day was more than 30 days ago.
Repo: bakery-orders
Lives in: src/Jobs/NightlyCleanup.cs
Runs on Office server.

### Order tracking page

Shows where an order is, from received to delivered, in the store's own time. Tells the customer a delivery comes within 90 minutes of a start time.
Repo: bakery-web
Lives in: src/Web/Tracking/**
Calls: GET /api/preorders/{id}/status at src/Web/Tracking/StatusClient.ts#fetchStatus to config:ORDERS_BASE_URL
Enforces Promise two-hour delivery windows.
Depends on Preorder API.
Belongs to Online shop.
Enforces Store times are in store local time.

### Preorder API

Takes orders from the shop and from the Wholesale portal. Turns down a pickup day the store doesn't bake, and more than 200 items without a manager's approval. Moves an order to the next bake day once the store's cutoff has passed, by the store's clock. Charges the card. Wholesale accounts are billed later.
Repo: bakery-orders
Lives in: src/Orders/**
Serves: POST /preorders
Serves: GET /preorders/{orderId}
Serves: GET /preorders/{orderId}/status
Serves: POST /preorders/{orderId}/cancel
Reached at: orders.bakery.example
Reached at: config:Orders:BaseUrl
Enforces Late orders move to the next bake day.
Enforces Pickup only on a bake day.
Depends on Bake calendar.
Depends on PayGate.
Depends on TextBell.
Belongs to Online shop.
Runs on Shop web host.
Uses Orders database.
Enforces Store times are in store local time.
Enforces Big preorders need a manager.

### PriceBook/admin

Sets how many loaves a week each tier starts at. Sets what each bread costs in each tier. Shows what an account would pay.
Repo: PriceBook
Lives in: admin/**
Belongs to Price book.
Depends on inc_pricing.asp.
Depends on inc_dates.asp.
Depends on conn.asp.
Writes Wholesale price tier.

### RecipeBook.Web

Lists the recipes in use. Scales one to tomorrow's orders, in grams, and shows its allergens.
Repo: RecipeBook
Lives in: RecipeBook.Web/**
Belongs to Recipe book.
Depends on Bakery.Common.

### Refund tool

Refunds all or part of an order, never more than was paid. Says whether a store manager has to approve it.
Repo: bakery-orders
Lives in: src/Support/Refunds/**
Enforces Full refunds until the bake starts.
Depends on PayGate.
Belongs to Store till.
Enforces Refund no more than was paid.

### Report mailer

Every Monday at 6 a.m., emails a spreadsheet of the last seven days' preorders, store by store. Marks the late ones, by the server's clock. Sends it to one address, kept in a setting.
Repo: bakery-orders
Lives in: src/Jobs/ReportMailer.cs
Depends on MailPost.

### Route planner

Asks MapGrid how long each leg takes. Puts the stops in order of their two-hour windows. A van that's early waits.
Repo: bakery-orders
Lives in: src/Delivery/Routing/**
Enforces Promise two-hour delivery windows.
Depends on MapGrid.
Belongs to Driver app.

### Sales reconciliation job

Each morning, adds up every store's sales for the day that closed at 3 a.m. Compares the card takings with what PayGate settled. Posts sales, gift cards and any difference to accounting.
Repo: bakery-orders
Lives in: src/Finance/Reconcile/**
Enforces A sales day closes at 3 a.m..
Enforces Gift card money is a liability until spent.
Depends on PayGate.
Depends on Ledgerly.
Belongs to Back office.
Uses Orders database.

### Sold-out sync

Takes an item off sale for a day once its preorders reach the plan, whatever is on the shelf.
Repo: bakery-orders
Lives in: src/Inventory/SoldOut/**
Enforces Sold out when preorders reach the plan.
Depends on Bake calendar.
Belongs to Store till.

### Staff scheduler

Builds a week of shifts: one to bake when something is planned, one at the counter when the store opens. Publishes the week to Shiftly.
Repo: bakery-orders
Lives in: src/Staff/**
Calls: GET /bake-days/{day}/capacity at src/Staff/Planning/ShiftSizer.cs#Load
Depends on Shiftly.
Depends on Store settings.
Belongs to Back office.
Enforces No bake shift with nothing to bake.

### Stock count app

Takes a count of what's left at close and compares it with what should be there. Files it under the sales day, which ends at 3 a.m. store time.
Repo: bakery-orders
Lives in: src/Inventory/Count/**
Calls: GET /stock/{sku} at src/Inventory/Count/StockLookup.cs#Find to config:Inventory:BaseUrl
Enforces A sales day closes at 3 a.m..
Belongs to Back office.

### Store settings

Keeps each store's hours, closed days, time zone and order cutoff. Keeps times as the store typed them, in its own time zone.
Repo: bakery-orders
Lives in: src/Stores/**
Implements Store time zone.
Implements Order cutoff.
Belongs to Back office.
Enforces Store times are in store local time.

### TradeDesk/invoices

Lists an account's invoices, one for each month with deliveries. Shows a month's deliveries, each at the tier it had that day and what that tier costs now. Emails the month's PDF, if there is one. Lets staff print a delivery's label.
Repo: TradeDesk
Lives in: invoices/**
Belongs to Trade desk.
Depends on inc_dates.asp.
Depends on conn.asp.
Depends on inc_pricing.asp.
Depends on inc_mail.asp.

### TradeDesk/orders

Sets up a weekly standing order that starts the next day. Changes the delivery day or the note, or pauses an order, straight away.
Repo: TradeDesk
Lives in: orders/**
Belongs to Trade desk.
Depends on inc_dates.asp.
Depends on conn.asp.
Depends on inc_pricing.asp.
Writes Standing order.
Reads Standing order.

### Waste log

Records what was thrown away, and whether it was unsold, damaged, poor quality or a staff meal. Counts only what was unsold as overbaked.
Repo: bakery-orders
Lives in: src/Production/Waste/**
Enforces Only unsold waste counts as overbake.
Belongs to Back office.

### Wholesale portal

Saves a standing order as a new version that starts after the next cutoff, on a day the store bakes. Each week, places the coming week's orders through the Preorder API. Shows prices at the account's tier, from the loaves it ordered over the last eight weeks.
Repo: bakery-orders
Lives in: src/Wholesale/Portal/**
Calls: POST /preorders at src/Wholesale/Portal/Orders/StandingOrderClient.cs#PlaceWeek to config:Orders:BaseUrl
Enforces Standing order changes start after the next cutoff.
Enforces Price tier from eight-week volume.
Depends on Bake calendar.
Belongs to Wholesale portal.
Uses Orders database.
Writes Standing order.
Reads Standing order.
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

## Decided

- Whose clock says an order is late? The store's. The old helper was a shortcut for the first test environment, which ran in a single time zone. New cutoff logic goes through CutoffPolicy.AssignBakeDay. Wrong in bakery-orders/src/Legacy/CutoffCheck.cs#IsPastCutoff: The server's. Wrong in bakery-orders/src/Jobs/ReportMailer.cs#ExecuteAsync: The server's.
- Do points count before or after a discount? After. The old helper was written for a 2019 double-points promotion and never changed back, so point totals in the month-end figures run high. Wrong in bakery-orders/src/Legacy/PointsCalc.cs#TotalPoints: Before. Wrong in bakery-orders/src/Finance/MonthEnd/MonthTotals.cs#From: Before.
- When does a sales day end? At 3 a.m., store time. Late sales belong to the night they were made on. Priya checked a weekend's late orders against GetBusinessDay(). Every page that includes it counts them on the wrong day. Wrong in Includes/inc_dates.asp#GetBusinessDay: At midnight, by the server's clock. Wrong in TradeDesk/invoices/list.asp: At midnight, by the server's clock. Wrong in PriceBook/admin/prices.asp: At midnight, by the server's clock.

## Not decided

- What price is a delivery billed at? The tier it had that day, at what that tier costs now (TradeDesk/invoices/view.asp), or The account's tier and prices when the month is billed (bakery-orders/src/Wholesale/Invoices/MonthlyInvoices.cs#RunAsync).
- Should a confirmed delivery be saved? Yes, as proof, or No, the text is enough (bakery-orders/src/Delivery/DriverApp/RouteViewModel.cs#ConfirmDropOffAsync).
- How long is a delivery window? Two hours (bakery-orders/src/Delivery/Routing/DeliveryWindow.cs), or 90 minutes (bakery-web/src/Web/Tracking/TrackingCopy.ts#TRACKING_COPY).
- Which day does a new standing order start? The store's next bake day (bakery-orders/src/Wholesale/Portal/StandingOrderChange.cs#EffectiveFrom), or The next day, even if the store doesn't bake (TradeDesk/orders/standing.asp, Includes/inc_dates.asp#GetNextBakeDay).
- Can customers earn and spend points online? Yes, online and at the counter, or Only at the counter (bakery-orders/src/Pos/CounterCheckout.cs#PayAsync).
- When finance changes a price, who should it reach? Every invoice and order, or Only the Trade desk (PriceBook/admin/prices.asp, PriceBook/admin/tiers.asp).
- When does a change to a standing order start? After the next cutoff (bakery-orders/src/Wholesale/Portal/StandingOrderChange.cs#EffectiveFrom), or Straight away (TradeDesk/orders/edit.asp).
- What sets an account's price tier: what was delivered, or what it ordered? The rule says eight weeks' volume. It doesn't say which. What was delivered (TradeDesk/inc/inc_pricing.asp#fnGetTier), or What it ordered (bakery-orders/src/Wholesale/Portal/PortalPrices.cs#ForAccountAsync, bakery-orders/src/Wholesale/Invoices/MonthlyInvoices.cs#RunAsync, bakery-orders/src/Finance/MonthEnd/MonthTotals.cs#From, Bakery.Common/src/Bakery.Common/PriceTierCalculator.vb#GetTierForAccount).

## Answered

- Does the cutoff move earlier on holidays when a store closes early? No. A store has one cutoff for every day of the year.
- Can a wholesale buyer change a standing order for a single week? No. In both apps a change lasts until the next one.
- Do staff meals count against a store's waste budget? The code has no waste budget. Staff meals are logged and don't count as overbaked.

## Why

- Why sell gift cards online? A guess: Somebody new comes in to spend it.
- Why send the weekly preorder report? A guess: So whoever runs the stores can see last week's orders, and how many came in late.
- Why build the week's shifts from the bake plan? A guess: So nobody is paid to bake on a day with nothing to bake.
- Why does each store set its own cutoff? A guess: Stores start baking at different times, so each one has to stop taking orders at its own.

## Open questions

- Possibly out of date (Plan the daily bake, Back office): They print the list the night before and work from paper. What does the code do here, and which is right?
- Who gets the Monday report? (Report mailer)
- What fills in the tables the code only reads? (Trade desk database, Orders database, Back office database)
- Which folder is /legal on the office server, and what else uses it? confirm.asp takes its terms from /legal/inc_terms.asp, and no repo has that file. (TradeDesk/orders)
