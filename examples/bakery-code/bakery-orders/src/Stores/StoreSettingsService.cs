using Npgsql;

namespace BakeryOrders.Stores;

public sealed class StoreSettingsService(NpgsqlDataSource db) : IStoreSettings
{
    public async Task<StoreSettings> GetAsync(string storeId, CancellationToken ct)
    {
        var closedDates = (await ReadAsync("select day from store_closed_dates where store_id = $1",
            r => r.GetFieldValue<DateOnly>(0), ct, storeId)).ToHashSet();
        var stores = await ReadAsync(
            "select time_zone, opens_local, closes_local, closed_weekdays, cutoff_local from stores where id = $1",
            r => new StoreSettings(storeId, r.GetString(0), r.GetFieldValue<TimeOnly>(1), r.GetFieldValue<TimeOnly>(2),
                r.GetFieldValue<int[]>(3).Select(d => (DayOfWeek)d).ToHashSet(), closedDates, r.GetFieldValue<TimeOnly>(4)),
            ct, storeId);
        return stores.SingleOrDefault() ?? throw new KeyNotFoundException($"There is no store '{storeId}'.");
    }

    // Kept as the manager set it: a time of day in the store's zone, not converted to UTC or the server's clock.
    public Task SetCutoffAsync(string storeId, TimeOnly cutoffLocal, CancellationToken ct) =>
        ExecuteAsync("update stores set cutoff_local = $2 where id = $1", ct, storeId, cutoffLocal);

    public Task SetHoursAsync(string storeId, TimeOnly opens, TimeOnly closes, IReadOnlySet<DayOfWeek> closedWeekdays, CancellationToken ct) =>
        ExecuteAsync("update stores set opens_local = $2, closes_local = $3, closed_weekdays = $4 where id = $1",
            ct, storeId, opens, closes, closedWeekdays.Select(d => (int)d).ToArray());

    public Task SetTimeZoneAsync(string storeId, string timeZoneId, CancellationToken ct) =>
        ExecuteAsync("update stores set time_zone = $2 where id = $1", ct, storeId, TimeZoneInfo.FindSystemTimeZoneById(timeZoneId).Id);

    public Task AddClosedDateAsync(string storeId, DateOnly day, CancellationToken ct) =>
        ExecuteAsync("insert into store_closed_dates (store_id, day) values ($1, $2) on conflict do nothing", ct, storeId, day);

    async Task ExecuteAsync(string sql, CancellationToken ct, params object[] args)
    {
        await using var cmd = Command(sql, args);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    async Task<IReadOnlyList<T>> ReadAsync<T>(string sql, Func<NpgsqlDataReader, T> read, CancellationToken ct, params object[] args)
    {
        await using var cmd = Command(sql, args);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var rows = new List<T>();
        while (await r.ReadAsync(ct)) rows.Add(read(r));
        return rows;
    }

    NpgsqlCommand Command(string sql, object[] args)
    {
        var cmd = db.CreateCommand(sql);
        foreach (var arg in args) cmd.Parameters.Add(new NpgsqlParameter { Value = arg });
        return cmd;
    }
}
