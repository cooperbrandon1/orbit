namespace BakeryOrders.Labels;

public enum LabelKind { Shelf, Box }

public sealed record Ingredient(string Name, IReadOnlyList<string> Allergens);

// The recipe an item is baked from now. Changing a recipe makes a new version.
public sealed record RecipeVersion(string Sku, string ItemName, int Version, IReadOnlyList<Ingredient> Ingredients);

public sealed record LabelText(string Sku, string Title, string AllergenLine, int RecipeVersion);

public static class AllergenLabel
{
    // A label shows the allergens of the item's current recipe, read from its ingredients, never copied from an older label.
    public static LabelText For(RecipeVersion current)
    {
        var allergens = current.Ingredients.SelectMany(i => i.Allergens)
            .Select(a => a.Trim().ToLowerInvariant()).Distinct().Order().ToList();
        var line = allergens.Count == 0 ? "No allergens in this recipe" : $"Contains: {string.Join(", ", allergens)}";
        return new LabelText(current.Sku, current.ItemName, line, current.Version);
    }
}
