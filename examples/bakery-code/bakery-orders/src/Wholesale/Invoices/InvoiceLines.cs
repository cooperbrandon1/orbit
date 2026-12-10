namespace BakeryOrders.Wholesale.Invoices;

public sealed record Delivery(DateOnly Day, string Sku, int Quantity);

public sealed record InvoiceLine(DateOnly Day, string Sku, int Quantity, decimal UnitPrice)
{
    public decimal Amount => UnitPrice * Quantity;
}

public static class InvoiceLines
{
    // One line per delivery, at the price of the account's tier.
    public static IReadOnlyList<InvoiceLine> Build(IEnumerable<Delivery> deliveries, IReadOnlyDictionary<string, decimal> tierPrices) =>
        deliveries
            .OrderBy(d => d.Day).ThenBy(d => d.Sku)
            .Select(d => new InvoiceLine(d.Day, d.Sku, d.Quantity, tierPrices[d.Sku]))
            .ToList();
}
