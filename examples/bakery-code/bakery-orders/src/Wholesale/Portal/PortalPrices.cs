using Npgsql;

namespace BakeryOrders.Wholesale.Portal;

// The prices a buyer sees in the portal, at the account's current tier.
public sealed class PortalPrices(NpgsqlDataSource db, TimeProvider clock)
{
    public async Task<(string Tier, IReadOnlyDictionary<string, decimal> Prices)> ForAccountAsync(string accountId, CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        var units = (await ReadAsync(
            "select coalesce(sum(l.quantity), 0)::int from preorders p join preorder_lines l on l.order_id = p.id " +
            "where p.wholesale_account_id = $1 and p.status <> 'Cancelled' and p.bake_day >= $2 and p.bake_day < $3",
            r => r.GetInt32(0), ct, accountId, today.AddDays(-7 * AccountTier.Weeks), today)).Single();
        var tiers = await ReadAsync("select tier, from_weekly_units from price_tiers", r => (r.GetString(0), r.GetDecimal(1)), ct);
        var tier = AccountTier.From(units, tiers);
        var prices = await ReadAsync("select sku, price from tier_prices where tier = $1", r => (r.GetString(0), r.GetDecimal(1)), ct, tier);
        return (tier, prices.ToDictionary(p => p.Item1, p => p.Item2));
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
