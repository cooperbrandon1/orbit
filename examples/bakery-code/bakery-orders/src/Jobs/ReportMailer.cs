using System.Text;
using BakeryOrders.Legacy;
using MailPost;
using Npgsql;

namespace BakeryOrders.Jobs;

public sealed class ReportMailer(NpgsqlDataSource db, MailPostClient mail, IConfiguration configuration, TimeProvider clock)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            var now = clock.GetLocalNow();
            await Task.Delay(NextRun(now) - now, clock, stoppingToken);
            await SendAsync(stoppingToken);
        }
    }

    // Mondays at 6 a.m.
    public static DateTimeOffset NextRun(DateTimeOffset now)
    {
        var days = ((int)DayOfWeek.Monday - (int)now.DayOfWeek + 7) % 7;
        var run = new DateTimeOffset(now.Date.AddDays(days).AddHours(6), now.Offset);
        return run > now ? run : run.AddDays(7);
    }

    async Task SendAsync(CancellationToken ct)
    {
        var csv = new StringBuilder("store,order,placed_at,bake_day,total,late\n");
        await using var cmd = db.CreateCommand(
            "select p.store_id, p.id, p.placed_at, p.bake_day, p.total, s.cutoff_local from preorders p " +
            "join stores s on s.id = p.store_id where p.placed_at >= now() - interval '7 days' order by p.store_id, p.placed_at");
        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
        {
            var placedAt = r.GetDateTime(2);
            var late = CutoffCheck.IsLate(placedAt, r.GetFieldValue<TimeSpan>(5));
            csv.Append($"{r.GetString(0)},{r.GetGuid(1)},{placedAt:O},{r.GetFieldValue<DateOnly>(3):yyyy-MM-dd},{r.GetDecimal(4)},{(late ? "Y" : "N")}\n");
        }

        await mail.SendAsync(new MailPostMessage
        {
            To = configuration["Reports:WeeklyTo"],
            Subject = "Weekly orders",
            Body = "Attached.",
            Attachments = { new MailPostAttachment("weekly-orders.csv", Encoding.UTF8.GetBytes(csv.ToString())) },
        }, ct);
    }
}
