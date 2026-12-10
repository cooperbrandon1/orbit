using Microsoft.Data.SqlClient;

namespace BakeryOrders.Production.Waste;

public sealed class WasteLog(IConfiguration configuration)
{
    async Task<SqlConnection> OpenAsync(CancellationToken ct)
    {
        var connection = new SqlConnection(configuration.GetConnectionString("BackOffice"));
        await connection.OpenAsync(ct);
        return connection;
    }

    // End of day: one row per item and reason.
    public async Task RecordAsync(string storeId, DateOnly day, IReadOnlyList<WasteEntry> entries, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        foreach (var entry in entries)
        {
            await using var cmd = new SqlCommand(
                "INSERT INTO Waste (StoreId, Day, Sku, Quantity, Category) VALUES (@store, @day, @sku, @qty, @category)", db);
            cmd.Parameters.AddWithValue("@store", storeId);
            cmd.Parameters.AddWithValue("@day", day.ToDateTime(TimeOnly.MinValue));
            cmd.Parameters.AddWithValue("@sku", entry.Sku);
            cmd.Parameters.AddWithValue("@qty", entry.Quantity);
            cmd.Parameters.AddWithValue("@category", entry.Category.ToString());
            await cmd.ExecuteNonQueryAsync(ct);
        }
    }

    public async Task<IReadOnlyDictionary<string, int>> OverbakeAsync(string storeId, DateOnly from, DateOnly to, CancellationToken ct)
    {
        await using var db = await OpenAsync(ct);
        await using var cmd = new SqlCommand(
            "SELECT Sku, Quantity, Category FROM Waste WHERE StoreId = @store AND Day BETWEEN @from AND @to", db);
        cmd.Parameters.AddWithValue("@store", storeId);
        cmd.Parameters.AddWithValue("@from", from.ToDateTime(TimeOnly.MinValue));
        cmd.Parameters.AddWithValue("@to", to.ToDateTime(TimeOnly.MinValue));
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var entries = new List<WasteEntry>();
        while (await r.ReadAsync(ct))
            entries.Add(new WasteEntry(r.GetString(0), r.GetInt32(1), Enum.Parse<WasteCategory>(r.GetString(2))));
        return Overbake.BySku(entries);
    }
}
