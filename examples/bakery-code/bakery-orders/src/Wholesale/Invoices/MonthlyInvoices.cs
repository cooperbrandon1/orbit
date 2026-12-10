using Ledgerly;
using MailPost;
using Npgsql;

namespace BakeryOrders.Wholesale.Invoices;

public sealed class MonthlyInvoices(NpgsqlDataSource db, LedgerlyClient ledgerly, MailPostClient mail)
{
    // Invoices one month for every wholesale account: each delivery at the account's tier price, filed in Ledgerly and emailed.
    public async Task RunAsync(DateOnly month, CancellationToken ct)
    {
        var end = month.AddMonths(1);
        var thresholds = await ReadAsync("select tier, from_weekly_units from price_tiers",
            r => new TierThreshold(r.GetString(0), r.GetDecimal(1)), ct);
        var accounts = await ReadAsync("select id, ledgerly_ref, billing_email from wholesale_accounts where active",
            r => (Id: r.GetString(0), LedgerlyRef: r.GetString(1), Email: r.GetString(2)), ct);

        foreach (var account in accounts)
        {
            var units = (await ReadAsync(
                "select coalesce(sum(l.quantity), 0)::int from preorders p join preorder_lines l on l.order_id = p.id " +
                "where p.wholesale_account_id = $1 and p.status <> 'Cancelled' and p.bake_day >= $2 and p.bake_day < $3",
                r => r.GetInt32(0), ct, account.Id, PriceTier.WindowStart(end), end)).Single();
            var tier = PriceTier.For(units, thresholds);
            var prices = (await ReadAsync("select sku, price from tier_prices where tier = $1",
                r => (Sku: r.GetString(0), Price: r.GetDecimal(1)), ct, tier)).ToDictionary(p => p.Sku, p => p.Price);
            var deliveries = await ReadAsync(
                "select p.bake_day, l.sku, l.quantity from preorders p join preorder_lines l on l.order_id = p.id " +
                "where p.wholesale_account_id = $1 and p.status = 'Collected' and p.bake_day >= $2 and p.bake_day < $3",
                r => new Delivery(r.GetFieldValue<DateOnly>(0), r.GetString(1), r.GetInt32(2)), ct, account.Id, month, end);

            var lines = InvoiceLines.Build(deliveries, prices);
            if (lines.Count == 0) continue;
            var invoice = await ledgerly.CreateInvoiceAsync(new LedgerlyInvoice(account.LedgerlyRef, end,
                lines.Select(l => new LedgerlyInvoiceLine($"{l.Day:d MMM} {l.Sku}", l.Quantity, l.UnitPrice)).ToList()), ct);
            await mail.SendAsync(new MailPostMessage
            {
                To = account.Email,
                Subject = $"Your invoice for {month:MMMM yyyy}",
                Body = $"{lines.Sum(l => l.Amount):C} at {tier} prices. View or download it: {invoice.Url}",
            }, ct);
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
