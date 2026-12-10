namespace BakeryOrders.Promotions.HolidayBundle;

public static class HolidayBundles
{
    public static readonly IReadOnlyList<BundleOffer> Season =
    [
        new("Pie night", new Dictionary<string, int> { ["PUMPKIN-PIE"] = 1, ["DINNER-ROLLS-12"] = 1 }, 12m, (11, 1), (11, 30)),
        new("Winter table", new Dictionary<string, int> { ["STOLLEN"] = 1, ["GINGERBREAD-6"] = 2 }, 15m, (12, 1), (12, 31)),
        new("Spring brunch", new Dictionary<string, int> { ["HOT-CROSS-6"] = 1, ["SOURDOUGH"] = 1, ["CROISSANT"] = 4 }, 10m, (3, 15), (4, 30)),
    ];
}
