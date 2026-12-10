using BakeryOrders.Production.BakeCalendar;

namespace BakeryOrders.Orders.Preorders;

public static class CutoffPolicy
{
    // An order placed after its store's cutoff, measured in the store's own time zone, goes to the following bake day.
    // The cutoff for a bake day is the store's cutoff time on the day before it.
    public static DateOnly AssignBakeDay(DateTimeOffset orderedAt, DateOnly requested, StoreBakeSchedule store)
    {
        var local = TimeZoneInfo.ConvertTime(orderedAt, store.Zone).DateTime;
        var day = requested;
        while (local >= CutoffFor(day, store.Cutoff)) day = store.NextBakeDay(day);
        return day;
    }

    public static DateTime CutoffFor(DateOnly bakeDay, TimeOnly cutoff) => bakeDay.AddDays(-1).ToDateTime(cutoff);
}
