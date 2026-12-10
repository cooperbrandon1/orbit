using BakeryOrders.Loyalty.Service;
using Npgsql;

namespace BakeryOrders.Support.Customers;

public sealed record CustomerOrder(Guid Id, DateOnly BakeDay, string Status, decimal Total);

public sealed record CustomerView(string Email, string Name, IReadOnlyList<CustomerOrder> Orders, LoyaltyAccount? Loyalty);

public sealed class CustomerLookup(NpgsqlDataSource db, LoyaltyService loyalty)
{
    public async Task<CustomerView?> FindAsync(string? email, string? phone, CancellationToken ct)
    {
        var query = CustomerQuery.From(email, phone) ?? throw new ArgumentException(CustomerQuery.EmailRequired);

        string? name;
        await using (var cmd = db.CreateCommand(
            "select name from customers where email = $1 and email_verified and ($2::text is null or phone = $2)"))
        {
            cmd.Parameters.Add(new NpgsqlParameter { Value = query.Email });
            cmd.Parameters.Add(new NpgsqlParameter { Value = (object?)query.Phone ?? DBNull.Value });
            name = await cmd.ExecuteScalarAsync(ct) as string;
        }
        if (name is null) return null;

        var orders = new List<CustomerOrder>();
        await using (var cmd = db.CreateCommand(
            "select id, bake_day, status, total from preorders where customer_email = $1 order by placed_at desc"))
        {
            cmd.Parameters.Add(new NpgsqlParameter { Value = query.Email });
            await using var r = await cmd.ExecuteReaderAsync(ct);
            while (await r.ReadAsync(ct))
                orders.Add(new CustomerOrder(r.GetGuid(0), r.GetFieldValue<DateOnly>(1), r.GetString(2), r.GetDecimal(3)));
        }

        var account = await loyalty.GetAccountAsync(VerifiedEmail.From(query.Email, isVerified: true), ct);
        return new CustomerView(query.Email, name, orders, account);
    }
}
