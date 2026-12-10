namespace BakeryOrders.Wholesale.Portal;

public static class AccountTier
{
    public const int Weeks = 8;

    // Wholesale prices depend on the account's tier, set from its average weekly volume over the last eight weeks.
    public static string From(int unitsLastEightWeeks, IReadOnlyList<(string Tier, decimal FromWeeklyUnits)> tiers)
    {
        var weekly = unitsLastEightWeeks / (decimal)Weeks;
        var reached = tiers.Where(t => weekly >= t.FromWeeklyUnits).ToList();
        return (reached.Count > 0 ? reached.MaxBy(t => t.FromWeeklyUnits) : tiers.MinBy(t => t.FromWeeklyUnits)).Tier;
    }
}
