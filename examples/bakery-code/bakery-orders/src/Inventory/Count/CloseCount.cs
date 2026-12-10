using Npgsql;

namespace BakeryOrders.Inventory.Count;

public sealed class CloseCount(StockLookup stock, NpgsqlDataSource db, TimeProvider clock)
{
    // Staff count what is left at close. The count is filed under the sales day it belongs to.
    public async Task<IReadOnlyList<CountedLine>> RecordAsync(string storeId, IReadOnlyList<StockCount> counts, CancellationToken ct)
    {
        await using var zoneCmd = db.CreateCommand("select time_zone from stores where id = $1");
        zoneCmd.Parameters.Add(new NpgsqlParameter { Value = storeId });
        var zone = TimeZoneInfo.FindSystemTimeZoneById((string)(await zoneCmd.ExecuteScalarAsync(ct))!);
        var day = CountDay.For(clock.GetUtcNow(), zone);

        var expected = new Dictionary<string, int>();
        foreach (var count in counts)
            if (await stock.Find(count.Sku, ct) is { } level) expected[count.Sku] = level.OnHand;
        var lines = CountDay.Compare(counts, expected);

        await using var batch = db.CreateBatch();
        foreach (var line in lines)
        {
            var insert = new NpgsqlBatchCommand(
                "insert into stock_counts (store_id, sales_day, sku, counted, expected) values ($1, $2, $3, $4, $5)");
            foreach (var value in new object[] { storeId, day, line.Sku, line.Counted, line.Expected })
                insert.Parameters.Add(new NpgsqlParameter { Value = value });
            batch.BatchCommands.Add(insert);
        }
        await batch.ExecuteNonQueryAsync(ct);
        return lines;
    }
}
