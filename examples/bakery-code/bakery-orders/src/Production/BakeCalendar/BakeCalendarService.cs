using Npgsql;

namespace BakeryOrders.Production.BakeCalendar;

public sealed class BakeCalendarService(NpgsqlDataSource db) : IBakeCalendar
{
    public async Task<StoreBakeSchedule> ScheduleAsync(string storeId, CancellationToken ct)
    {
        var store = (await ReadAsync(
            "select time_zone, cutoff_local, bake_starts_local, bake_ends_local, closed_weekdays from stores where id = $1",
            r => (Zone: r.GetString(0), Cutoff: r.GetFieldValue<TimeOnly>(1), Starts: r.GetFieldValue<TimeOnly>(2),
                  Ends: r.GetFieldValue<TimeOnly>(3), Closed: r.GetFieldValue<int[]>(4)),
            ct, storeId)).SingleOrDefault();
        if (store.Zone is null) throw new KeyNotFoundException($"There is no store '{storeId}'.");

        var closedDates = await ReadAsync("select day from store_closed_dates where store_id = $1",
            r => r.GetFieldValue<DateOnly>(0), ct, storeId);
        return new StoreBakeSchedule(storeId, TimeZoneInfo.FindSystemTimeZoneById(store.Zone), store.Cutoff, store.Starts,
            store.Ends, store.Closed.Select(d => (DayOfWeek)d).ToHashSet(), closedDates.ToHashSet());
    }

    public Task<IReadOnlyList<OrderListLine>> OrderListAsync(string storeId, DateOnly bakeDay, CancellationToken ct) =>
        ReadAsync(
            "select l.sku, sum(l.quantity)::int from preorder_lines l join preorders p on p.id = l.order_id " +
            "where p.store_id = $1 and p.bake_day = $2 and p.status <> 'Cancelled' group by l.sku order by l.sku",
            r => new OrderListLine(r.GetString(0), r.GetInt32(1)), ct, storeId, bakeDay);

    public async Task<IReadOnlyList<ItemPlan>> ItemPlansAsync(string storeId, DateOnly bakeDay, CancellationToken ct)
    {
        var planned = await ReadAsync("select sku, planned from bake_plans where store_id = $1 and bake_day = $2",
            r => (r.GetString(0), r.GetInt32(1)), ct, storeId, bakeDay);
        return BakeDayPlan.ItemPlans(planned, await OrderListAsync(storeId, bakeDay, ct));
    }

    public async Task<BakeCapacity> CapacityAsync(string storeId, DateOnly day, CancellationToken ct)
    {
        var slots = (await ReadAsync("select oven_slots from stores where id = $1", r => r.GetInt32(0), ct, storeId)).Single();
        return BakeDayPlan.Capacity(await ScheduleAsync(storeId, ct), day, slots, await ItemPlansAsync(storeId, day, ct));
    }

    async Task<IReadOnlyList<T>> ReadAsync<T>(string sql, Func<NpgsqlDataReader, T> read, CancellationToken ct, params object[] args)
    {
        await using var cmd = db.CreateCommand(sql);
        foreach (var arg in args) cmd.Parameters.Add(new NpgsqlParameter { Value = arg });
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var rows = new List<T>();
        while (await r.ReadAsync(ct)) rows.Add(read(r));
        return rows;
    }
}
