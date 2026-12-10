using LabelWise;

namespace BakeryOrders.Labels;

public sealed class LabelPrinting(LabelWiseClient labelWise)
{
    // Prints shelf or box labels for an item from the recipe version it is baked from now.
    public Task PrintAsync(string storeId, RecipeVersion current, LabelKind kind, int copies, CancellationToken ct)
    {
        var label = AllergenLabel.For(current);
        return labelWise.PrintAsync(new LabelJob
        {
            Location = storeId,
            Template = kind == LabelKind.Shelf ? "shelf-label" : "box-label",
            Copies = copies,
            Fields = { ["title"] = label.Title, ["allergens"] = label.AllergenLine, ["recipe"] = $"v{label.RecipeVersion}" },
        }, ct);
    }

    // A recipe change re-labels the item in every store that sells it, before its next bake.
    public async Task RelabelAsync(RecipeVersion changed, IEnumerable<string> storeIds, CancellationToken ct)
    {
        foreach (var storeId in storeIds)
            await PrintAsync(storeId, changed, LabelKind.Shelf, copies: 1, ct);
    }
}
