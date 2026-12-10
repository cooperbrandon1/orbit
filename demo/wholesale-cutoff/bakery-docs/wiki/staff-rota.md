# Staff rota

Where managers build next week's shifts and staff check theirs. Runs on the **Store app host** (`apps.bakery.example`) and uses the **Back office database** (which holds shifts, among other things).

## Who uses it and for what

**Store managers**, to **schedule staff**: build next week's shift schedule so every bake and counter shift is covered without overtime surprises. Staff check their own shifts here. The scheduling also goes through the Back office.

## What it's built from

The scheduling code is the **Staff scheduler** in the Back office (`bakery-orders`, `src/Staff/**`). It builds weekly shift schedules from store hours (from Store settings) and bake plans, calling `GET /bake-days/{day}/capacity` from `src/Staff/Planning/ShiftSizer.cs` (`Load`), and works with **Shiftly**, the shift-scheduling service staff use on their phones. See [Back office](back-office.md).
