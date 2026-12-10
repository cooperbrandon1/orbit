# Ingredient ordering tops up to par for three bake days

Each ingredient has a **par level per store** (the amount of it a store keeps on hand). Ordering tops stock up to par for the **next three bake days**.

Applies to ordering ingredients (production lead, in the Back office), so we never run out mid-bake.

In code: **Ingredient ordering** (`bakery-orders`, `src/Production/Ingredients/**`) builds supplier orders from par levels and upcoming bakes from the Bake calendar, and orders through FlourCo ordering.
