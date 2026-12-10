using Bakery.Common;
using Ledgerly;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace BakeryOrders.Finance.MonthEnd;

// Exports a month's totals to Ledgerly and keeps a copy of the figures in the back office database.
public static class MonthEndJob
{
    // A sales day closes at 3 a.m. store time.
    const string SalesDay = "(s.sold_at at time zone st.time_zone - interval '3 hours')::date";

    public static async Task<int> Main(string[] args)
    {
        var config = new ConfigurationBuilder().AddEnvironmentVariables("BAKERY_").AddCommandLine(args).Build();
        var previous = DateTime.Today.AddMonths(-1);
        var month = config["month"] is { } m ? DateOnly.Parse(m) : new DateOnly(previous.Year, previous.Month, 1);
        var next = month.AddMonths(1);

        await using var orders = new NpgsqlConnection(config.GetConnectionString("Orders"));
        await orders.OpenAsync();
        var lines = await ReadAsync(orders,
            $"select s.kind, s.amount, s.discount from sales s join stores st on st.id = s.store_id where {SalesDay} >= $1 and {SalesDay} < $2",
            r => new MonthLine(r.GetString(0), r.GetDecimal(1), r.GetDecimal(2)), month, next);
        var tenders = await ReadAsync(orders,
            $"select s.kind, s.amount from sale_tenders s join stores st on st.id = s.store_id where {SalesDay} >= $1 and {SalesDay} < $2",
            r => new MonthTender(r.GetString(0), r.GetDecimal(1)), month, next);
        var wholesale = await ReadAsync(orders,
            "select a.trade_desk_acct_id, sum(p.total) from preorders p join wholesale_accounts a on a.id = p.wholesale_account_id " +
            "where p.status = 'Collected' and p.bake_day >= $1 and p.bake_day < $2 group by a.trade_desk_acct_id",
            r => (Account: r.GetInt32(0), Amount: r.GetDecimal(1)), month, next);

        var byTier = wholesale.GroupBy(w => PriceTierCalculator.GetTierForAccount(w.Account))
            .ToDictionary(g => g.Key, g => g.Sum(w => w.Amount));
        var totals = MonthTotals.From(month, lines, tenders, byTier);

        var ledgerly = new LedgerlyClient(new LedgerlyOptions { ApiKey = config["Ledgerly:ApiKey"] });
        await ledgerly.PostJournalAsync(new LedgerlyJournal(next.AddDays(-1), $"month-end-{month:yyyy-MM}",
        [
            new LedgerlyLine("Sales", -totals.Revenue),
            new LedgerlyLine("GiftCardLiability", -totals.GiftCardLiabilityChange),
            new LedgerlyLine("LoyaltyLiabilityPoints", totals.LoyaltyPointsEarned) { Statistical = true },
            .. totals.WholesaleByTier.Select(t => new LedgerlyLine($"Wholesale:{t.Key}", -t.Value)),
        ]));

        await using var backOffice = new SqlConnection(config.GetConnectionString("BackOffice"));
        await backOffice.OpenAsync();
        await using var save = new SqlCommand(
            "INSERT INTO MonthEndRuns (Month, Revenue, GiftCardLiabilityChange, LoyaltyPointsEarned, RunAt) " +
            "VALUES (@month, @revenue, @giftCards, @points, SYSDATETIME())", backOffice);
        save.Parameters.AddWithValue("@month", month.ToDateTime(TimeOnly.MinValue));
        save.Parameters.AddWithValue("@revenue", totals.Revenue);
        save.Parameters.AddWithValue("@giftCards", totals.GiftCardLiabilityChange);
        save.Parameters.AddWithValue("@points", totals.LoyaltyPointsEarned);
        await save.ExecuteNonQueryAsync();
        return 0;
    }

    static async Task<IReadOnlyList<T>> ReadAsync<T>(NpgsqlConnection db, string sql, Func<NpgsqlDataReader, T> read, params object[] args)
    {
        await using var cmd = new NpgsqlCommand(sql, db);
        foreach (var arg in args) cmd.Parameters.Add(new NpgsqlParameter { Value = arg });
        await using var r = await cmd.ExecuteReaderAsync();
        var rows = new List<T>();
        while (await r.ReadAsync()) rows.Add(read(r));
        return rows;
    }
}
