namespace BakeryOrders.Promotions.HolidayBundle;

public sealed record BundleLine(string Sku, int Quantity, decimal UnitPrice);

// A set of items sold together at a discount for part of each year. From and To are (month, day), inclusive.
public sealed record BundleOffer(
    string Name,
    IReadOnlyDictionary<string, int> Contents,
    decimal PercentOff,
    (int Month, int Day) From,
    (int Month, int Day) To)
{
    public bool RunsOn(DateOnly day)
    {
        var d = (day.Month, day.Day);
        return Compare(d, From) >= 0 && Compare(d, To) <= 0;
    }

    static int Compare((int Month, int Day) a, (int Month, int Day) b) =>
        a.Month != b.Month ? a.Month.CompareTo(b.Month) : a.Day.CompareTo(b.Day);
}
