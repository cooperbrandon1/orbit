# Back office

Where store managers and the production lead plan the bake, count stock, order ingredients, schedule staff and handle catering. Finance's daily and monthly jobs live here too. It runs on the **Office server** (`backoffice-01`, the machine in the main store's back office).

## Who uses it and for what

- **Production lead**: **plan the daily bake** (gets the final order list for the next bake day at cutoff), **record waste**, **order ingredients**.
- **Store manager**: **count end-of-day stock**, **schedule staff**, **set a store's order cutoff** (without an engineering change).
- **Catering coordinator**: **quote a catering event** and **book a catering event** (alongside the Catering portal).
- **Finance analyst**: **reconcile daily sales** and **close the month**.

## What it's built from

All in `bakery-orders`.

### Bake calendar (`src/Production/BakeCalendar/**`)

Knows which days each store bakes and builds the order list for each bake. This is where "bake day" is defined in code. Endpoints: `GET /bake-days/{date}/capacity` and `GET /health`. The Preorder API, Catering quote builder, Ingredient ordering, Sold-out sync and Wholesale portal all lean on it. It's the code that keeps pickup on bake days only.

### Store settings (`src/Stores/**`)

Stores each store's hours, closed days and cutoff time, and its time zone. Store managers set the cutoff here.

### Ingredient ordering (`src/Production/Ingredients/**`)

Builds supplier orders from par levels and upcoming bakes (from the Bake calendar), and sends them to **FlourCo ordering**. Orders top stock up to par for the next three bake days.

### Waste log (`src/Production/Waste/**`)

Records waste by category at the end of each day. Only unsold waste counts toward overbake.

### Stock count app (`src/Inventory/Count/**`)

Tablet app for counting leftovers at close. It calls `GET /stock/{sku}` from `src/Inventory/Count/StockLookup.cs` (`Find`), using the base URL in config `Inventory:BaseUrl`. It counts against the 3 a.m. sales day.

### Allergen label printing (`src/Labels/**`)

Prints shelf and box labels from current recipes, through **LabelWise** (the service that drives the stores' label printers).

### Catering quote builder (`src/Catering/Quotes/**`)

Prices catering orders and checks the lead time (72 hours' notice) against the **Bake calendar**. Also applies allergen labeling from the current recipe.

### Catering booking (`src/Catering/Bookings/**`)

Locks in catering events once the 30% deposit is paid. Builds on the Catering quote builder, and uses **PayGate** and **MailPost**.

### Staff scheduler (`src/Staff/**`)

Builds weekly shift schedules from store hours (Store settings) and bake plans. Calls `GET /bake-days/{day}/capacity` from `src/Staff/Planning/ShiftSizer.cs` (`Load`). Works with **Shiftly**, the shift-scheduling service staff use on their phones. See also [Staff rota](staff-rota.md).

### Sales reconciliation job (`src/Finance/Reconcile/**`)

Matches each store's sales to payments every morning, using **PayGate** and **Ledgerly**, reading the **Orders database**. Counts sales by the 3 a.m. sales day and treats gift card money as a liability.

### Month-end export (`src/Finance/MonthEnd/**`)

Exports monthly totals, including loyalty liability, to accounting (**Ledgerly**). Runs on the Office server. Uses the **Orders database** and the **Back office database**, and uses `Bakery.Common`. It treats gift card money as a liability until spent.

**Watch out:** it still calls the legacy points calculator (`src/Legacy/PointsCalc.cs`), which counts points before discounts, so point totals in finance reports run high. See [loyalty points](../decisions/loyalty-points.md).

### Other things on the same box

The Nightly cleanup job also runs on the Office server. It deletes some order records every night, and nobody currently on the team knows which or why; see [mystery jobs](../decisions/mystery-jobs-and-old-machines.md).

## Rules that apply here

- **Planning the bake**: orders after the store's cutoff (store local time) go to the next bake day, because the production lead plans the bake at cutoff. Pickup only on a bake day.
- **Setting the cutoff**: every time shown to or set by a store is in the store's local time zone, never the server's.
- **Counting stock, reconciling, closing the month**: a sales day closes at 3 a.m. store local time, not midnight.
- **Reconciling and closing the month**: gift card money is a liability until spent, never revenue when sold.
- **Recording waste**: categories are unsold, damaged, quality or staff meal; only unsold counts as overbake.
- **Ordering ingredients**: each ingredient has a par level per store; ordering tops stock up to par for the next three bake days.
- **Quoting and booking catering**: 72 hours' notice unless the production lead approves shorter; a booking isn't secured until a 30% deposit is paid; quotes show allergens from the current recipe.

## Open questions

- Does the cutoff move earlier on holidays when a store closes early?
- Do staff meals count against a store's waste budget?
