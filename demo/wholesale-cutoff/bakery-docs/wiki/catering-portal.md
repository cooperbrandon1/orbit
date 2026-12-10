# Catering portal

Where event planners ask for a quote and book a catering order (weddings, office breakfasts and the like). Runs on the **Store app host** (`apps.bakery.example`).

## Who uses it and for what

The **catering coordinator**, who quotes and books large orders for events:

- **Quote a catering event**: price a large order for a date, giving a price and date the bakery can meet.
- **Book a catering event**: once quoted, lock in the event and schedule its bake into production.

Both also go through the Back office.

## What it's built from

The catering code sits in the Back office (`bakery-orders`):

- **Catering quote builder** (`src/Catering/Quotes/**`): prices catering orders and checks the lead time, using the Bake calendar.
- **Catering booking** (`src/Catering/Bookings/**`): locks in events once the deposit is paid; uses the quote builder, PayGate and MailPost.

Details on the [Back office](back-office.md) page.

## Rules that apply here

- Catering orders need **72 hours' notice** unless the production lead approves a shorter lead time, because large orders displace a store's regular bake.
- A booking isn't secured until a **30% deposit** is paid.
- Quotes must show the allergens from each item's current recipe.

See [catering deposit and notice](../decisions/catering-deposit-and-notice.md).
