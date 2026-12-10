namespace BakeryOrders.Production.BakeCalendar;

// Which days a store bakes. A store closed on a weekday, or on one of its closed dates, has no bake day then.
public sealed record StoreBakeSchedule(
    string StoreId,
    TimeZoneInfo Zone,
    TimeOnly Cutoff,
    TimeOnly BakeStarts,
    TimeOnly BakeEnds,
    IReadOnlySet<DayOfWeek> ClosedWeekdays,
    IReadOnlySet<DateOnly> ClosedDates)
{
    public bool IsBakeDay(DateOnly day) => !ClosedWeekdays.Contains(day.DayOfWeek) && !ClosedDates.Contains(day);

    public DateOnly NextBakeDay(DateOnly after) => Step(after, 1);

    public DateOnly LastBakeDayOnOrBefore(DateOnly day) => IsBakeDay(day) ? day : Step(day, -1);

    public IReadOnlyList<DateOnly> NextBakeDays(DateOnly after, int count)
    {
        var days = new List<DateOnly>();
        for (var day = NextBakeDay(after); days.Count < count; day = NextBakeDay(day)) days.Add(day);
        return days;
    }

    public IReadOnlyList<DateOnly> BakeDaysBetween(DateOnly from, DateOnly to)
    {
        var days = new List<DateOnly>();
        for (var day = from; day <= to; day = day.AddDays(1))
            if (IsBakeDay(day)) days.Add(day);
        return days;
    }

    public DateTimeOffset BakeStartsAt(DateOnly day)
    {
        var local = day.ToDateTime(BakeStarts);
        return new DateTimeOffset(local, Zone.GetUtcOffset(local));
    }

    DateOnly Step(DateOnly from, int direction)
    {
        var day = from.AddDays(direction);
        for (var i = 0; i < 366 && !IsBakeDay(day); i++) day = day.AddDays(direction);
        return day;
    }
}
