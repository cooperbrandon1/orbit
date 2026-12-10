using System.Text.Json;
using BakeryOrders.Production.BakeCalendar;
using BakeryOrders.Wholesale.Portal.Orders;
using Npgsql;

namespace BakeryOrders.Wholesale.Portal;

public sealed class StandingOrders(IBakeCalendar calendar, NpgsqlDataSource db, StandingOrderClient preorders, TimeProvider clock)
{
    // Saves a buyer's change as a new version and returns the bake day it starts on.
    public async Task<DateOnly> ChangeAsync(StandingOrder order, CancellationToken ct)
    {
        var store = await calendar.ScheduleAsync(order.StoreId, ct);
        var from = StandingOrderChange.EffectiveFrom(clock.GetUtcNow(), store);
        await using var cmd = db.CreateCommand(
            "insert into standing_orders (account_id, store_id, buyer_email, days, lines, effective_from) values ($1, $2, $3, $4, $5::jsonb, $6)");
        foreach (var value in new object[] { order.AccountId, order.StoreId, order.BuyerEmail,
                     order.Days.Select(d => (int)d).ToArray(), JsonSerializer.Serialize(order.Lines), from })
            cmd.Parameters.Add(new NpgsqlParameter { Value = value });
        await cmd.ExecuteNonQueryAsync(ct);
        return from;
    }

    // Weekly: places the coming week's preorders for every standing order.
    public async Task PlaceNextWeekAsync(CancellationToken ct)
    {
        foreach (var versions in (await VersionsAsync(ct)).GroupBy(v => (v.AccountId, v.StoreId)))
        {
            var store = await calendar.ScheduleAsync(versions.Key.StoreId, ct);
            var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(clock.GetUtcNow(), store.Zone).DateTime);
            var days = store.BakeDaysBetween(today.AddDays(1), today.AddDays(7));
            foreach (var (version, itsDays) in StandingOrderChange.ByVersion(versions.ToList(), days))
                await preorders.PlaceWeek(version, itsDays, ct);
        }
    }

    async Task<IReadOnlyList<StandingOrder>> VersionsAsync(CancellationToken ct)
    {
        await using var cmd = db.CreateCommand(
            "select account_id, store_id, buyer_email, days, lines::text, effective_from from standing_orders order by effective_from");
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var versions = new List<StandingOrder>();
        while (await r.ReadAsync(ct))
            versions.Add(new StandingOrder(r.GetString(0), r.GetString(1), r.GetString(2),
                r.GetFieldValue<int[]>(3).Select(d => (DayOfWeek)d).ToHashSet(),
                JsonSerializer.Deserialize<List<StandingLine>>(r.GetString(4))!, r.GetFieldValue<DateOnly>(5)));
        return versions;
    }
}
