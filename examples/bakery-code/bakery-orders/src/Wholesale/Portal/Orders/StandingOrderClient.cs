using System.Net.Http.Json;

namespace BakeryOrders.Wholesale.Portal.Orders;

public sealed record PlacedPreorder(Guid Id, DateOnly BakeDay, string Status);

public sealed class StandingOrderClient(HttpClient http, IConfiguration configuration)
{
    // Places one week of a standing order as preorders, one for each of the buyer's delivery days, billed to the account.
    public async Task<IReadOnlyList<PlacedPreorder>> PlaceWeek(StandingOrder order, IReadOnlyList<DateOnly> bakeDays, CancellationToken ct)
    {
        var baseUrl = new Uri(configuration["Orders:BaseUrl"]!);
        var placed = new List<PlacedPreorder>();
        foreach (var day in bakeDays.Where(d => order.Days.Contains(d.DayOfWeek)))
        {
            using var response = await http.PostAsJsonAsync(new Uri(baseUrl, "/preorders"), new
            {
                storeId = order.StoreId,
                pickupDay = day,
                lines = order.Lines.Select(l => new { sku = l.Sku, quantity = l.Quantity }),
                customerEmail = order.BuyerEmail,
                wholesaleAccountId = order.AccountId,
            }, ct);
            response.EnsureSuccessStatusCode();
            placed.Add((await response.Content.ReadFromJsonAsync<PlacedPreorder>(ct))!);
        }
        return placed;
    }
}
