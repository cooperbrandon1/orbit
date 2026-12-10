# Waste categories: only unsold counts as overbake

Waste is recorded as one of four categories: **unsold, damaged, quality or staff meal**. Only **unsold** waste counts toward overbake reports.

This matters for "Bake what sells" (owner: rosa), measured as unsold waste as a share of each day's bake.

Applies to recording waste (production lead, on the Kitchen display and in the Back office). The **Waste log** (`bakery-orders`, `src/Production/Waste/**`) records waste by category at the end of each day.

## Open questions

- Do staff meals count against a store's waste budget?
