# Recipe book

Where the production lead looks up recipes, scales them to the day's order and checks the allergens in each. Runs on the **Office server** (`backoffice-01`).

## Who uses it and for what

The **production lead**, as part of **planning the daily bake**: at cutoff they get the final order list for the next bake day and scale recipes to produce exactly what was ordered plus walk-in stock.

## What it's built from

### `RecipeBook` repo, `RecipeBook.Web/**`

A VB.NET Web Forms project that lists recipes, scales one to a number of loaves and shows the allergens in it. Pages: `Recipes.aspx`, `Scale.aspx`. It's built on `Bakery.Common` (which has `RecipeScaler` and `AllergenLookup`); see [shared code](shared-code.md).

## Rules that apply here

- Every item sold must show the allergens from its current recipe; a recipe change re-labels the item before its next bake. See [allergen labels](../decisions/allergen-labels.md).
- Orders after the store's cutoff go to the next bake day, and pickup is only on a bake day.
