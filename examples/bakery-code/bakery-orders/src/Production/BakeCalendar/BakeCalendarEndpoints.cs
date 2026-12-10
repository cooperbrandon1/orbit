namespace BakeryOrders.Production.BakeCalendar;

public static class BakeCalendarEndpoints
{
    public static IEndpointRouteBuilder MapBakeCalendar(this IEndpointRouteBuilder app)
    {
        app.MapGet("/bake-days/{date}/capacity",
            (DateOnly date, string storeId, IBakeCalendar calendar, CancellationToken ct) => calendar.CapacityAsync(storeId, date, ct));

        app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

        return app;
    }
}
