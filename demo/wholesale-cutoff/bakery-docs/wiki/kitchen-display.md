# Kitchen display

The screen in each store's kitchen showing what to bake next and what was thrown away. Runs on the **Store app host** (`apps.bakery.example`).

## Who uses it and for what

The **production lead**:

- **Plan the daily bake**: at cutoff, the production lead gets the final order list for the next bake day and works to produce exactly what was ordered plus walk-in stock, with no late surprises. (The planning itself also goes through the Back office and the Recipe book.)
- **Record waste**: unsold, damaged or rejected items are logged at the end of the day, to see what was overbaked and why. (Also in the Back office.)

## What it's built from

We have no code written up for it. The bake-planning and waste code we know about (Bake calendar, Waste log) belongs to the [Back office](back-office.md).

## Rules that apply here

- Orders placed after a store's cutoff, in that store's local time, go to the following bake day. The production lead plans the bake at cutoff and later orders can't be added to it.
- Pickup is only on a bake day for that store; a store closed on a weekday has no bake day that day.
- Waste is recorded as unsold, damaged, quality or staff meal; only unsold waste counts toward overbake reports.

## Open questions

- Do staff meals count against a store's waste budget?
- Does the cutoff move earlier on holidays when a store closes early?
