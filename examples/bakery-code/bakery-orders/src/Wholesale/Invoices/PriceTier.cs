namespace BakeryOrders.Wholesale.Invoices;

public sealed record TierThreshold(string Tier, decimal FromWeeklyUnits);

public static class PriceTier
{
    public const int Weeks = 8;

    public static DateOnly WindowStart(DateOnly endExclusive) => endExclusive.AddDays(-7 * Weeks);

    // An account's tier is set from its average weekly volume over the last eight weeks.
    public static string For(int unitsInWindow, IReadOnlyList<TierThreshold> thresholds)
    {
        var averageWeekly = unitsInWindow / (decimal)Weeks;
        return thresholds.Where(t => averageWeekly >= t.FromWeeklyUnits).MaxBy(t => t.FromWeeklyUnits)?.Tier
            ?? thresholds.MinBy(t => t.FromWeeklyUnits)!.Tier;
    }
}
