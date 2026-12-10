# Infrastructure

Servers, databases, third-party services and jobs.

## Servers

### Office server (`backoffice-01`)

The machine in the main store's back office that runs the manager tools and the overnight jobs. On it:

- Apps: [Back office](back-office.md), [Price book](price-book.md), [Recipe book](recipe-book.md), [Trade desk](trade-desk.md)
- Jobs: Month-end export, Nightly cleanup job
- Databases: Back office database, Trade desk database

### Shop web host (`web.bakery.example`)

The rented cloud web host the online shop and the ordering services run on. On it:

- [Online shop](online-shop.md)
- Preorder API (reached at `orders.bakery.example`)
- Orders database

### Store app host (`apps.bakery.example`, `10.20.0.15`)

The rented virtual machine that runs the apps stores and trade customers use day to day:

- [Store till](store-till.md)
- [Kitchen display](kitchen-display.md)
- [Catering portal](catering-portal.md)
- [Staff rota](staff-rota.md)
- [Wholesale portal](wholesale-portal.md)

### Old reports box

A small machine under the stairs that used to send the weekly reports. Sam thinks it is still switched on. See [mystery jobs and old machines](../decisions/mystery-jobs-and-old-machines.md).

The [Driver app](driver-app.md) is a phone app; no server is listed for it.

## Databases

### Orders database (on the Shop web host)

Every order, preorder and standing order, whether it came from the shop, a till or a trade customer. Used by the Preorder API, Counter checkout, the Wholesale portal, the Sales reconciliation job and the Month-end export.

### Back office database (on the Office server)

Shifts, waste and the month-end figures the manager tools keep between runs. Used by the Staff rota, the Month-end export and `Bakery.Common`.

### Trade desk database (on the Office server)

The file the classic sites keep wholesale accounts, standing orders and price tiers in. Opened by `conn.asp`, so every classic page (Trade desk, Price book) goes through it.

## Third parties

| Service | What it is | Who calls it |
|---|---|---|
| **FlourCo ordering** | Supplier's ordering API for flour, butter and dairy | Ingredient ordering |
| **LabelWise** | Cloud service that drives the stores' label printers | Allergen label printing |
| **Ledgerly** | Accounting system finance closes the books in | Invoice generator, Month-end export, Sales reconciliation job |
| **MailPost** | Email delivery service | Catering booking, Invoice generator, Report mailer, `inc_mail.asp` |
| **MapGrid** | Routing service that orders delivery stops | Route planner |
| **PayGate** | Card processor that authorizes and captures preorder payments | Preorder API, Cancel flow, Counter checkout, Gift card service, Refund tool, Catering booking, Sales reconciliation job |
| **Shiftly** | Shift-scheduling service staff use on their phones | Staff scheduler |
| **TaxCalc** | Sales tax calculation service | Counter checkout |
| **TextBell** | SMS provider that sends order confirmations | Preorder API, Driver app |

## Jobs

- **Sales reconciliation job** (`bakery-orders`, `src/Finance/Reconcile/**`): every morning, matches each store's sales to payments. See [Back office](back-office.md).
- **Month-end export** (`bakery-orders`, `src/Finance/MonthEnd/**`): on the Office server; exports monthly totals, including loyalty liability, to Ledgerly.
- **Nightly cleanup job** (`bakery-orders`, `src/Jobs/NightlyCleanup.cs`): on the Office server. Deletes some order records every night. Nobody currently on the team knows which or why.
- **Report mailer** (`bakery-orders`, `src/Jobs/ReportMailer.cs`): emails a spreadsheet somewhere every Monday at 6 a.m., through MailPost. Nobody on the team knows who reads it.

## Open questions

- What does the Monday report mailer send, and who reads it?
