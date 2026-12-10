namespace BakeryOrders.Inventory.Count;

public sealed record StockCount(string Sku, int Counted);

public sealed record CountedLine(string Sku, int Counted, int Expected)
{
    public int Variance => Counted - Expected;
}

public static class CountDay
{
    public static readonly TimeOnly SalesDayCloses = new(3, 0);

    // A count taken after midnight but before 3 a.m. store time belongs to the sales day before.
    public static DateOnly For(DateTimeOffset countedAt, TimeZoneInfo zone)
    {
        var local = TimeZoneInfo.ConvertTime(countedAt, zone).DateTime;
        var day = DateOnly.FromDateTime(local);
        return TimeOnly.FromDateTime(local) < SalesDayCloses ? day.AddDays(-1) : day;
    }

    public static IReadOnlyList<CountedLine> Compare(IEnumerable<StockCount> counts, IReadOnlyDictionary<string, int> expected) =>
        counts.Select(c => new CountedLine(c.Sku, c.Counted, expected.GetValueOrDefault(c.Sku))).ToList();
}
