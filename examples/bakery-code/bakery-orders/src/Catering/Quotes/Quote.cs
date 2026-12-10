namespace BakeryOrders.Catering.Quotes;

public sealed record QuoteRequest(string StoreId, DateTimeOffset EventStarts, IReadOnlyDictionary<string, int> Items, string? ShortLeadApprovedBy);

// A catering item at its catering price, with the allergens of its current recipe.
public sealed record MenuItem(string Sku, string Name, decimal UnitPrice, IReadOnlyList<string> Allergens);

public sealed record QuoteLine(string Sku, string Name, int Quantity, decimal UnitPrice, IReadOnlyList<string> Allergens)
{
    public decimal Amount => UnitPrice * Quantity;
}

public sealed record CateringQuote(Guid Id, string StoreId, DateTimeOffset EventStarts, DateOnly BakeDay, IReadOnlyList<QuoteLine> Lines)
{
    public decimal Total => Lines.Sum(l => l.Amount);

    public IReadOnlyList<string> Allergens => Lines.SelectMany(l => l.Allergens).Distinct().Order().ToList();
}

public sealed class QuoteProblem(string message) : Exception(message);

public static class QuotePricing
{
    public static IReadOnlyList<QuoteLine> Lines(QuoteRequest request, IReadOnlyDictionary<string, MenuItem> menu) =>
        request.Items
            .Select(i => menu.TryGetValue(i.Key, out var item)
                ? new QuoteLine(item.Sku, item.Name, i.Value, item.UnitPrice, item.Allergens)
                : throw new QuoteProblem($"{i.Key} isn't on the catering menu."))
            .ToList();
}
