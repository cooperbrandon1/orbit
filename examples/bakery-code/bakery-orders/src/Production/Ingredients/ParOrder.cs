namespace BakeryOrders.Production.Ingredients;

public sealed record ParLevel(string Ingredient, string Unit, decimal ParPerBakeDay, decimal OnHand);

public sealed record SupplyLine(string Ingredient, string Unit, decimal Quantity);

public static class ParOrder
{
    public const int BakeDaysCovered = 3;

    // Each ingredient has a par level per store. An order tops stock up to par for the next three bake days,
    // less what is already on hand.
    public static IReadOnlyList<SupplyLine> Lines(IEnumerable<ParLevel> levels, int bakeDays) =>
        levels
            .Select(l => new SupplyLine(l.Ingredient, l.Unit, Math.Max(0, l.ParPerBakeDay * bakeDays - l.OnHand)))
            .Where(l => l.Quantity > 0)
            .ToList();
}
