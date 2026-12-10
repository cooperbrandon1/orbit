namespace BakeryOrders.Finance.Reconcile;

public static class SalesDay
{
    public static readonly TimeOnly Closes = new(3, 0);

    // A sales day closes at 3 a.m. store local time, not midnight, so late-night sales count toward the day before.
    public static DateOnly Of(DateTimeOffset at, TimeZoneInfo zone)
    {
        var local = TimeZoneInfo.ConvertTime(at, zone).DateTime;
        var day = DateOnly.FromDateTime(local);
        return TimeOnly.FromDateTime(local) < Closes ? day.AddDays(-1) : day;
    }

    public static (DateTimeOffset From, DateTimeOffset To) Bounds(DateOnly day, TimeZoneInfo zone) =>
        (Start(day, zone), Start(day.AddDays(1), zone));

    static DateTimeOffset Start(DateOnly day, TimeZoneInfo zone)
    {
        var local = day.ToDateTime(Closes);
        return new DateTimeOffset(local, zone.GetUtcOffset(local)).ToUniversalTime();
    }
}
