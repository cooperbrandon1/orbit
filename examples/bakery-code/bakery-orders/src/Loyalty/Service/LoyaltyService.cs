using Npgsql;

namespace BakeryOrders.Loyalty.Service;

public sealed class LoyaltyService(NpgsqlDataSource db, TimeProvider clock)
{
    // The balance comes back as what can be spent now: lapsed points count as none.
    public async Task<LoyaltyAccount?> GetAccountAsync(VerifiedEmail email, CancellationToken ct)
    {
        await using var cmd = db.CreateCommand("select balance, last_purchase_at from loyalty_accounts where email = $1");
        cmd.Parameters.Add(new NpgsqlParameter { Value = email.Value });
        await using var r = await cmd.ExecuteReaderAsync(ct);
        if (!await r.ReadAsync(ct)) return null;
        DateTimeOffset? last = r.IsDBNull(1) ? null : r.GetFieldValue<DateTimeOffset>(1);
        return new LoyaltyAccount(email.Value, PointsRules.Spendable(r.GetInt32(0), last, clock.GetUtcNow()), last);
    }

    public async Task<int> EarnAsync(VerifiedEmail email, IReadOnlyList<PurchaseLine> lines, CancellationToken ct)
    {
        var balance = (await GetAccountAsync(email, ct))?.Balance ?? 0;
        var earned = PointsRules.Earned(lines);
        await SaveAsync(email, balance + earned, clock.GetUtcNow(), ct);
        return earned;
    }

    public async Task<bool> SpendAsync(VerifiedEmail email, int points, CancellationToken ct)
    {
        var account = await GetAccountAsync(email, ct);
        if (account is null || account.Balance < points) return false;
        await SaveAsync(email, account.Balance - points, account.LastPurchaseAt, ct);
        return true;
    }

    async Task SaveAsync(VerifiedEmail email, int balance, DateTimeOffset? lastPurchaseAt, CancellationToken ct)
    {
        await using var cmd = db.CreateCommand(
            "insert into loyalty_accounts (email, balance, last_purchase_at) values ($1, $2, $3) " +
            "on conflict (email) do update set balance = excluded.balance, last_purchase_at = excluded.last_purchase_at");
        cmd.Parameters.Add(new NpgsqlParameter { Value = email.Value });
        cmd.Parameters.Add(new NpgsqlParameter { Value = balance });
        cmd.Parameters.Add(new NpgsqlParameter { Value = (object?)lastPurchaseAt?.ToUniversalTime() ?? DBNull.Value });
        await cmd.ExecuteNonQueryAsync(ct);
    }
}
