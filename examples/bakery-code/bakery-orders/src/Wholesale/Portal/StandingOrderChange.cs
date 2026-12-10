using BakeryOrders.Production.BakeCalendar;

namespace BakeryOrders.Wholesale.Portal;

public static class StandingOrderChange
{
    // A standing order repeats weekly until the buyer changes it, and a change takes effect after the next cutoff:
    // the bake that cutoff closes keeps the old order, and the new one starts with the bake day after it.
    public static DateOnly EffectiveFrom(DateTimeOffset now, StoreBakeSchedule store)
    {
        var local = TimeZoneInfo.ConvertTime(now, store.Zone).DateTime;
        var closing = store.NextBakeDay(DateOnly.FromDateTime(local).AddDays(-1));
        while (local >= closing.AddDays(-1).ToDateTime(store.Cutoff)) closing = store.NextBakeDay(closing);
        return store.NextBakeDay(closing);
    }

    // Which version applies on each day: the latest one in effect by then.
    public static IEnumerable<(StandingOrder Version, IReadOnlyList<DateOnly> Days)> ByVersion(
        IReadOnlyList<StandingOrder> versions, IEnumerable<DateOnly> days) =>
        days.Select(day => (Day: day, Version: versions.Where(v => v.EffectiveFrom <= day).MaxBy(v => v.EffectiveFrom)))
            .Where(x => x.Version is not null)
            .GroupBy(x => x.Version!)
            .Select(g => (g.Key, (IReadOnlyList<DateOnly>)g.Select(x => x.Day).ToList()));
}
