using System.Net.Http.Json;

namespace BakeryOrders.Inventory.Count;

public sealed record StockLevel(string Sku, int OnHand);

public sealed class StockLookup(HttpClient http, IConfiguration configuration)
{
    // What the shelves should hold for an item, from the inventory service.
    public async Task<StockLevel?> Find(string sku, CancellationToken ct)
    {
        var baseUrl = new Uri(configuration["Inventory:BaseUrl"]!);
        return await http.GetFromJsonAsync<StockLevel>(new Uri(baseUrl, $"/stock/{Uri.EscapeDataString(sku)}"), ct);
    }
}
