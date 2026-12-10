# Example Bakery: team docs

Example Bakery is a small bakery chain. Customers order ahead online and pick up in a store, walk in and buy at the counter, or (for cafés and restaurants) buy bread wholesale on a weekly standing order. We also do catering for events such as weddings and office breakfasts, with our own drivers delivering wholesale and catering orders. A third store is due to open next year, and the plan is for it to trade on the systems we already have.

This folder is where the software team keeps what we know about those systems.

## The systems at a glance

| System | What it's for | Runs on |
|---|---|---|
| [Online shop](wiki/online-shop.md) | Customers order ahead, buy gift cards, follow their order | Shop web host |
| [Store till](wiki/store-till.md) | Counter payment, customer lookup, refunds, sold-out | Store app host |
| [Back office](wiki/back-office.md) | Bake planning, stock counts, ingredients, staff, catering, finance jobs | Office server |
| [Kitchen display](wiki/kitchen-display.md) | What to bake next and what was thrown away | Store app host |
| [Catering portal](wiki/catering-portal.md) | Event planners ask for a quote and book | Store app host |
| [Driver app](wiki/driver-app.md) | Drivers follow routes and record drop-offs | (phone app) |
| [Wholesale portal](wiki/wholesale-portal.md) | Wholesale buyers' standing orders and invoices, browser or API | Store app host |
| [Trade desk](wiki/trade-desk.md) | The old classic ASP wholesale site, still used by about a dozen cafés | Office server |
| [Price book](wiki/price-book.md) | Finance sets wholesale tiers and prices (classic ASP) | Office server |
| [Recipe book](wiki/recipe-book.md) | Recipes, scaling, allergens (VB.NET Web Forms) | Office server |
| [Staff rota](wiki/staff-rota.md) | Next week's shifts | Store app host |

Most of the modern code lives in the `bakery-orders` repo; the order tracking page is in `bakery-web`. The older classic ASP and VB.NET sites live in `TradeDesk`, `PriceBook`, `RecipeBook`, `Includes` and `Bakery.Common`.

## Where to find things

- **The business side** (what we're trying to achieve, who owns it, who uses our systems and what they do): [wiki/business.md](wiki/business.md)
- **Words we use** (bake day, cutoff, par level and so on): [wiki/glossary.md](wiki/glossary.md)
- **One page per system**: the table above.
- **Shared code and the legacy includes** (`Bakery.Common`, `conn.asp`, `inc_dates.asp`, `inc_mail.asp`, `inc_pricing.asp`, old helpers in `bakery-orders`): [wiki/shared-code.md](wiki/shared-code.md)
- **Infrastructure** (servers, databases, third-party services, jobs): [wiki/infrastructure.md](wiki/infrastructure.md)
- **Business rules and things we've learned the hard way**: [decisions/](decisions/)
  - [Order cutoff and store local time](decisions/order-cutoff-and-store-time.md)
  - [The sales day closes at 3 a.m.](decisions/sales-day-closes-at-3am.md)
  - [Bake days, pickup days and sold out](decisions/bake-days-pickup-and-sold-out.md)
  - [Loyalty points](decisions/loyalty-points.md)
  - [Customer identity](decisions/customer-identity.md)
  - [Refunds and cancellations](decisions/refunds-and-cancellations.md)
  - [Gift card money](decisions/gift-card-liability.md)
  - [Allergen labels](decisions/allergen-labels.md)
  - [Catering deposit and notice](decisions/catering-deposit-and-notice.md)
  - [Wholesale price tiers](decisions/wholesale-price-tiers.md)
  - [Standing orders](decisions/standing-orders.md)
  - [Delivery windows](decisions/delivery-windows.md)
  - [Waste categories](decisions/waste-categories.md)
  - [Ingredient par levels](decisions/ingredient-par-levels.md)
  - [Mystery jobs and old machines](decisions/mystery-jobs-and-old-machines.md)
- **Open questions**: each page has its own at the bottom; they're all gathered in [wiki/open-questions.md](wiki/open-questions.md).
