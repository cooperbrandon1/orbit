namespace BakeryOrders.Orders.Refunds;

// How long an order can still be refunded without a manager.
public static class RefundWindow
{
    public static readonly TimeSpan AfterBakeDayStarts = TimeSpan.FromHours(24);

    // Open until 24 hours after the bake day starts, at midnight in the store's time zone.
    public static bool IsOpen(DateOnly bakeDay, TimeZoneInfo storeZone, DateTimeOffset now)
    {
        var start = bakeDay.ToDateTime(TimeOnly.MinValue);
        var bakeDayStarts = new DateTimeOffset(start, storeZone.GetUtcOffset(start));
        return now < bakeDayStarts + AfterBakeDayStarts;
    }
}
