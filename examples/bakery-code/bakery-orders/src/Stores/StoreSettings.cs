namespace BakeryOrders.Stores;

// A store's hours, closed days and order cutoff. Every time here is local to the store, in its own time zone.
public sealed record StoreSettings(
    string StoreId,
    string TimeZoneId,
    TimeOnly Opens,
    TimeOnly Closes,
    IReadOnlySet<DayOfWeek> ClosedWeekdays,
    IReadOnlySet<DateOnly> ClosedDates,
    TimeOnly Cutoff)
{
    public bool IsOpen(DateOnly day) => !ClosedWeekdays.Contains(day.DayOfWeek) && !ClosedDates.Contains(day);
}

public interface IStoreSettings
{
    Task<StoreSettings> GetAsync(string storeId, CancellationToken ct);

    // The local time after which new orders go to the following bake day.
    Task SetCutoffAsync(string storeId, TimeOnly cutoffLocal, CancellationToken ct);

    Task SetHoursAsync(string storeId, TimeOnly opens, TimeOnly closes, IReadOnlySet<DayOfWeek> closedWeekdays, CancellationToken ct);

    Task SetTimeZoneAsync(string storeId, string timeZoneId, CancellationToken ct);

    Task AddClosedDateAsync(string storeId, DateOnly day, CancellationToken ct);
}
