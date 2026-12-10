namespace BakeryOrders.Production.BakeCalendar;

public interface IBakeCalendar
{
    Task<StoreBakeSchedule> ScheduleAsync(string storeId, CancellationToken ct);

    // The order list for one bake: everything preordered for that store and day, summed by item.
    Task<IReadOnlyList<OrderListLine>> OrderListAsync(string storeId, DateOnly bakeDay, CancellationToken ct);

    Task<IReadOnlyList<ItemPlan>> ItemPlansAsync(string storeId, DateOnly bakeDay, CancellationToken ct);

    Task<BakeCapacity> CapacityAsync(string storeId, DateOnly day, CancellationToken ct);
}
