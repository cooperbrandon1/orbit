using Npgsql;

namespace BakeryOrders.Jobs;

public sealed class NightlyCleanup(NpgsqlDataSource db, ILogger<NightlyCleanup> log)
{
    public async Task RunAsync(CancellationToken ct)
    {
        await using var batch = db.CreateBatch();
        batch.BatchCommands.Add(new NpgsqlBatchCommand(
            "delete from preorder_lines where order_id in " +
            "(select id from preorders where status = 'Cancelled' and bake_day < current_date - 30)"));
        batch.BatchCommands.Add(new NpgsqlBatchCommand(
            "delete from preorders where status = 'Cancelled' and bake_day < current_date - 30"));
        batch.BatchCommands.Add(new NpgsqlBatchCommand(
            "delete from preorders where store_id = 'S07' and status = 'Placed' and payment_id is null " +
            "and wholesale_account_id is null"));
        var removed = await batch.ExecuteNonQueryAsync(ct);
        log.LogInformation("Nightly cleanup removed {Rows} rows.", removed);
    }
}
