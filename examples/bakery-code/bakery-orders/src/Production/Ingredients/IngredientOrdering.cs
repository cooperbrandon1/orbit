using BakeryOrders.Production.BakeCalendar;
using FlourCo;
using Npgsql;

namespace BakeryOrders.Production.Ingredients;

public sealed class IngredientOrdering(IBakeCalendar calendar, NpgsqlDataSource db, FlourCoClient flourCo, TimeProvider clock)
{
    // Builds the store's supplier order from its par levels and its next bake days, and sends it to FlourCo.
    public async Task<IReadOnlyList<SupplyLine>> OrderAsync(string storeId, CancellationToken ct)
    {
        var store = await calendar.ScheduleAsync(storeId, ct);
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(clock.GetUtcNow(), store.Zone).DateTime);
        var bakeDays = store.NextBakeDays(today, ParOrder.BakeDaysCovered);

        var lines = ParOrder.Lines(await ParLevelsAsync(storeId, ct), bakeDays.Count);
        if (lines.Count > 0)
            await flourCo.PlaceOrderAsync(new FlourCoOrder(storeId, bakeDays[0],
                lines.Select(l => new FlourCoLine(l.Ingredient, l.Unit, l.Quantity)).ToList()), ct);
        return lines;
    }

    async Task<IReadOnlyList<ParLevel>> ParLevelsAsync(string storeId, CancellationToken ct)
    {
        await using var cmd = db.CreateCommand(
            "select ingredient, unit, par_per_bake_day, on_hand from ingredient_stock where store_id = $1");
        cmd.Parameters.Add(new NpgsqlParameter { Value = storeId });
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var levels = new List<ParLevel>();
        while (await r.ReadAsync(ct)) levels.Add(new ParLevel(r.GetString(0), r.GetString(1), r.GetDecimal(2), r.GetDecimal(3)));
        return levels;
    }
}
