using BakeryOrders.Staff.Planning;
using BakeryOrders.Stores;
using Shiftly;

namespace BakeryOrders.Staff;

public sealed class WeeklySchedule(IStoreSettings stores, ShiftSizer sizer, ShiftlyClient shiftly)
{
    // Next week's shifts from the store's hours and each day's bake, published to Shiftly.
    public async Task<IReadOnlyList<Shift>> BuildAsync(string storeId, DateOnly weekStarts, CancellationToken ct)
    {
        var store = await stores.GetAsync(storeId, ct);
        var shifts = new List<Shift>();
        for (var day = weekStarts; day < weekStarts.AddDays(7); day = day.AddDays(1))
            shifts.AddRange(ShiftPlan.ForDay(day, await sizer.Load(storeId, day, ct), store));

        await shiftly.PublishWeekAsync(new ShiftlyWeek(storeId, weekStarts,
            shifts.Select(s => new ShiftlyShift(s.Day, s.Role.ToString(), s.Starts, s.Ends)).ToList()), ct);
        return shifts;
    }
}
