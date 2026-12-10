# Bake days, pickup days and sold out

A bake day is a day a store's ovens run. The **Bake calendar** (`bakery-orders`, `src/Production/BakeCalendar/**`) knows which days each store bakes and builds the order list for each bake.

## Pickup only on a bake day

An order's pickup day must be a bake day for that store. A store closed on a weekday has no bake day that day.

Why: stores set their own closed days, so "tomorrow" is not always a bake day.

Applies to placing a preorder and planning the daily bake. The Bake calendar and the Preorder API enforce it.

## Sold out when preorders reach the plan

An item is sold out for a bake day once reserved preorders equal the planned quantity, **even if the shelf still has stock**.

Why: shelf stock on a bake day is already promised to preorders.

Applies to marking an item sold out (store managers, on the Store till) and placing a preorder. The **Sold-out sync** (`src/Inventory/SoldOut/**`) marks items unavailable when preorders reach the planned quantity.
