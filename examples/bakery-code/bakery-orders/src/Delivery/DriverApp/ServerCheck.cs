namespace BakeryOrders.Delivery.DriverApp;

public sealed class ServerCheck(HttpClient http)
{
    // Whether the bakery server answers, so the app can say it is working offline.
    public async Task<bool> IsUpAsync(CancellationToken ct)
    {
        try
        {
            using var response = await http.GetAsync("/health", ct);
            return response.IsSuccessStatusCode;
        }
        catch (Exception e) when (e is HttpRequestException or InvalidOperationException or TaskCanceledException)
        {
            return false;
        }
    }
}
