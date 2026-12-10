using BakeryOrders.Orders.Preorders;
using Npgsql;

namespace BakeryOrders.Orders.Data;

public sealed class OrderRepository(IConfiguration configuration)
{
    async Task<NpgsqlConnection> OpenAsync(CancellationToken ct)
    {
        var connection = new NpgsqlConnection(configuration.GetConnectionString("Orders"));
        await connection.OpenAsync(ct);
        return connection;
    }

    static NpgsqlCommand Command(NpgsqlConnection db, string sql, params object?[] values)
    {
        var cmd = new NpgsqlCommand(sql, db);
        foreach (var value in values) cmd.Parameters.Add(new NpgsqlParameter { Value = value ?? DBNull.Value });
        return cmd;
    }

    static string? Text(NpgsqlDataReader r, int i) => r.IsDBNull(i) ? null : r.GetString(i);

    public async Task InsertAsync(Order o, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await using (var cmd = Command(db,
            "insert into preorders (id, store_id, bake_day, bake_starts_at, total, customer_email, customer_phone, " +
            "wholesale_account_id, payment_id, status, placed_at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
            o.Id, o.StoreId, o.BakeDay, o.BakeStartsAt.ToUniversalTime(), o.Total, o.CustomerEmail, o.CustomerPhone,
            o.WholesaleAccountId, o.PaymentId, o.Status.ToString(), o.PlacedAt.ToUniversalTime()))
            await cmd.ExecuteNonQueryAsync(ct);
        foreach (var line in o.Lines)
        {
            await using var cmd = Command(db, "insert into preorder_lines (order_id, sku, quantity) values ($1, $2, $3)",
                o.Id, line.Sku, line.Quantity);
            await cmd.ExecuteNonQueryAsync(ct);
        }
        await tx.CommitAsync(ct);
    }

    public async Task<Order?> GetAsync(Guid id, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        var lines = new List<PreorderLine>();
        await using (var cmd = Command(db, "select sku, quantity from preorder_lines where order_id = $1", id))
        await using (var r = await cmd.ExecuteReaderAsync(ct))
            while (await r.ReadAsync(ct)) lines.Add(new PreorderLine(r.GetString(0), r.GetInt32(1)));

        await using var get = Command(db,
            "select store_id, bake_day, bake_starts_at, total, customer_email, customer_phone, wholesale_account_id, " +
            "payment_id, sms_message_id, status, placed_at from preorders where id = $1", id);
        await using var o = await get.ExecuteReaderAsync(ct);
        if (!await o.ReadAsync(ct)) return null;
        return new Order(id, o.GetString(0), o.GetFieldValue<DateOnly>(1), o.GetFieldValue<DateTimeOffset>(2), lines,
            o.GetDecimal(3), o.GetString(4), Text(o, 5), Text(o, 6), Text(o, 7), Text(o, 8),
            Enum.Parse<OrderStatus>(o.GetString(9)), o.GetFieldValue<DateTimeOffset>(10));
    }

    public async Task SetStatusAsync(Guid id, OrderStatus status, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var cmd = Command(db, "update preorders set status = $2 where id = $1", id, status.ToString());
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task<IReadOnlyDictionary<string, decimal>> PricesAsync(IEnumerable<string> skus, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var cmd = Command(db, "select sku, price from products where sku = any($1)", (object)skus.ToArray());
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var prices = new Dictionary<string, decimal>();
        while (await r.ReadAsync(ct)) prices[r.GetString(0)] = r.GetDecimal(1);
        return prices;
    }
}
