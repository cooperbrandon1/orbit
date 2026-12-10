using BakeryOrders.Production.BakeCalendar;
using Npgsql;

namespace BakeryOrders.Inventory.SoldOut;

public sealed class SoldOutSync(IBakeCalendar calendar, NpgsqlDataSource db)
{
    // Marks every item whose preorders have reached the plan as unavailable for that store and bake day.
    public async Task<IReadOnlyList<string>> RunAsync(string storeId, DateOnly bakeDay, CancellationToken ct)
    {
        var soldOut = SoldOutRule.SoldOutSkus(await calendar.ItemPlansAsync(storeId, bakeDay, ct));
        if (soldOut.Count == 0) return soldOut;

        await using var cmd = db.CreateCommand(
            "insert into item_availability (store_id, bake_day, sku, available) " +
            "select $1, $2, sku, false from unnest($3::text[]) as sku " +
            "on conflict (store_id, bake_day, sku) do update set available = false");
        cmd.Parameters.Add(new NpgsqlParameter { Value = storeId });
        cmd.Parameters.Add(new NpgsqlParameter { Value = bakeDay });
        cmd.Parameters.Add(new NpgsqlParameter { Value = soldOut.ToArray() });
        await cmd.ExecuteNonQueryAsync(ct);
        return soldOut;
    }
}
