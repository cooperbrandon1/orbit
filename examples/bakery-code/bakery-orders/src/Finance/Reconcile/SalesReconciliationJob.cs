using Ledgerly;
using Npgsql;
using PayGate;

namespace BakeryOrders.Finance.Reconcile;

// Each morning, matches every store's sales for the sales day that just closed against what PayGate settled.
public sealed class SalesReconciliationJob(NpgsqlDataSource db, PayGateClient payGate, LedgerlyClient ledgerly, TimeProvider clock)
{
    public async Task RunAsync(CancellationToken ct)
    {
        foreach (var (storeId, zoneId) in await ReadAsync("select id, time_zone from stores", r => (r.GetString(0), r.GetString(1)), ct))
        {
            var zone = TimeZoneInfo.FindSystemTimeZoneById(zoneId);
            var day = SalesDay.Of(clock.GetUtcNow(), zone).AddDays(-1);
            var (from, to) = SalesDay.Bounds(day, zone);

            var lines = await ReadAsync(
                "select kind, amount from sales where store_id = $1 and sold_at >= $2 and sold_at < $3 union all " +
                "select 'Goods', total from preorders where store_id = $1 and placed_at >= $2 and placed_at < $3 and payment_id is not null",
                r => new SaleLine(r.GetString(0), r.GetDecimal(1)), ct, storeId, from, to);
            var tenders = await ReadAsync(
                "select kind, amount from sale_tenders where store_id = $1 and sold_at >= $2 and sold_at < $3 union all " +
                "select 'Card', total from preorders where store_id = $1 and placed_at >= $2 and placed_at < $3 and payment_id is not null",
                r => new TenderLine(r.GetString(0), r.GetDecimal(1)), ct, storeId, from, to);
            var settled = await payGate.ListSettlementsAsync(new SettlementQuery(storeId, from, to), ct);

            var result = Reconciliation.Match(storeId, day, lines, tenders, settled.Sum(s => s.Amount));
            await ledgerly.PostJournalAsync(new LedgerlyJournal(day, $"sales-{storeId}-{day:yyyy-MM-dd}",
            [
                new LedgerlyLine("Sales", -result.Revenue),
                new LedgerlyLine("GiftCardLiability", -result.GiftCardLiability),
                new LedgerlyLine("CardClearing", result.Difference),
            ]), ct);
        }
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
