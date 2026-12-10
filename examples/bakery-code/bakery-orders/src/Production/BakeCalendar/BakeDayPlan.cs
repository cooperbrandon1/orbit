namespace BakeryOrders.Production.BakeCalendar;

public sealed record OrderListLine(string Sku, int Quantity);

public sealed record ItemPlan(string Sku, int Planned, int Reserved);

public sealed record BakeCapacity(
    DateOnly Date, string StoreId, bool IsBakeDay, int OvenSlots, int PlannedUnits, int ReservedUnits, TimeOnly BakeStarts, TimeOnly BakeEnds);

public static class BakeDayPlan
{
    public static IReadOnlyList<ItemPlan> ItemPlans(IEnumerable<(string Sku, int Planned)> planned, IEnumerable<OrderListLine> reserved)
    {
        var p = planned.ToDictionary(x => x.Sku, x => x.Planned);
        var r = reserved.ToDictionary(x => x.Sku, x => x.Quantity);
        return p.Keys.Union(r.Keys).Order()
            .Select(sku => new ItemPlan(sku, p.GetValueOrDefault(sku), r.GetValueOrDefault(sku)))
            .ToList();
    }

    public static BakeCapacity Capacity(StoreBakeSchedule store, DateOnly day, int ovenSlots, IReadOnlyList<ItemPlan> items) =>
        store.IsBakeDay(day)
            ? new(day, store.StoreId, true, ovenSlots, items.Sum(i => i.Planned), items.Sum(i => i.Reserved), store.BakeStarts, store.BakeEnds)
            : new(day, store.StoreId, false, 0, 0, 0, default, default);
}
