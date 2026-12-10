namespace BakeryOrders.Promotions.HolidayBundle;

public static class HolidayBundlePricer
{
    // The discount the bundles running on a day give a basket. Each full set of a bundle's items is discounted once,
    // and an item counts toward one bundle only.
    public static decimal Apply(IReadOnlyList<BundleLine> lines, DateOnly day) => Apply(lines, day, HolidayBundles.Season);

    public static decimal Apply(IReadOnlyList<BundleLine> lines, DateOnly day, IEnumerable<BundleOffer> offers)
    {
        var left = lines.GroupBy(l => l.Sku).ToDictionary(g => g.Key, g => g.Sum(l => l.Quantity));
        var price = lines.GroupBy(l => l.Sku).ToDictionary(g => g.Key, g => g.First().UnitPrice);
        var discount = 0m;
        foreach (var offer in offers.Where(o => o.RunsOn(day)))
        {
            var sets = offer.Contents.Min(c => left.GetValueOrDefault(c.Key) / c.Value);
            if (sets == 0) continue;
            var setPrice = offer.Contents.Sum(c => price[c.Key] * c.Value);
            discount += Math.Round(sets * setPrice * offer.PercentOff / 100m, 2);
            foreach (var c in offer.Contents) left[c.Key] -= sets * c.Value;
        }
        return discount;
    }
}
