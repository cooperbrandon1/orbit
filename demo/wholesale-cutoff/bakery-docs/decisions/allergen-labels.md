# Allergen labels come from the current recipe

Every item sold must show the allergens from its **current recipe**. A recipe change re-labels the item before its next bake.

Why: it's a legal requirement, and the most serious way a bakery can hurt a customer.

Applies to placing a preorder, paying at the counter and quoting a catering event.

In code:

- **Allergen label printing** (`bakery-orders`, `src/Labels/**`) prints shelf and box labels from current recipes through LabelWise.
- **Catering quote builder** (`src/Catering/Quotes/**`) applies it to catering quotes.
- The Recipe book (`RecipeBook.Web`) shows the allergens in each recipe. It's built on `Bakery.Common`, which has an `AllergenLookup`.
