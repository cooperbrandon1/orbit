using BakeryOrders.Production.BakeCalendar;
using Npgsql;

namespace BakeryOrders.Catering.Quotes;

public sealed class QuoteBuilder(IBakeCalendar calendar, NpgsqlDataSource db, TimeProvider clock)
{
    public async Task<CateringQuote> BuildAsync(QuoteRequest request, CancellationToken ct)
    {
        if (!LeadTime.IsEnough(clock.GetUtcNow(), request.EventStarts, request.ShortLeadApprovedBy))
            throw new QuoteProblem("Catering needs 72 hours' notice unless the production lead approves a shorter lead time.");

        var store = await calendar.ScheduleAsync(request.StoreId, ct);
        var eventDay = DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(request.EventStarts, store.Zone).DateTime);
        var lines = QuotePricing.Lines(request, await CurrentMenuAsync(request.Items.Keys, ct));
        return new CateringQuote(Guid.NewGuid(), request.StoreId, request.EventStarts, store.LastBakeDayOnOrBefore(eventDay), lines);
    }

    // Allergens come from each item's current recipe version, not from a copy kept with the menu.
    async Task<IReadOnlyDictionary<string, MenuItem>> CurrentMenuAsync(IEnumerable<string> skus, CancellationToken ct)
    {
        await using var cmd = db.CreateCommand(
            "select m.sku, m.name, m.catering_price, r.allergens from catering_menu m " +
            "join recipe_versions r on r.sku = m.sku and r.is_current where m.sku = any($1)");
        cmd.Parameters.Add(new NpgsqlParameter { Value = skus.ToArray() });
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var menu = new Dictionary<string, MenuItem>();
        while (await r.ReadAsync(ct))
            menu[r.GetString(0)] = new MenuItem(r.GetString(0), r.GetString(1), r.GetDecimal(2), r.GetFieldValue<string[]>(3));
        return menu;
    }
}
