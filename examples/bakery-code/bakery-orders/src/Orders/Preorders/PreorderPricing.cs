using BakeryOrders.Promotions.HolidayBundle;

namespace BakeryOrders.Orders.Preorders;

public static class PreorderPricing
{
    // List price for each line, less any holiday bundle running on the bake day.
    public static decimal Total(IReadOnlyList<PreorderLine> lines, IReadOnlyDictionary<string, decimal> prices, DateOnly bakeDay)
    {
        var priced = lines.Select(l => new BundleLine(l.Sku, l.Quantity, prices[l.Sku])).ToList();
        return priced.Sum(l => l.UnitPrice * l.Quantity) - HolidayBundlePricer.Apply(priced, bakeDay);
    }
}
