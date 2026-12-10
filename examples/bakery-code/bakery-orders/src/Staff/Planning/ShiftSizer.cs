using System.Net.Http.Json;

namespace BakeryOrders.Staff.Planning;

public sealed record DayCapacity(DateOnly Date, bool IsBakeDay, int PlannedUnits, TimeOnly BakeStarts, TimeOnly BakeEnds);

public sealed class ShiftSizer(HttpClient http, IHttpContextAccessor context)
{
    // How big the bake is on a day, and when it runs.
    public async Task<DayCapacity> Load(string storeId, DateOnly day, CancellationToken ct)
    {
        var request = context.HttpContext?.Request ?? throw new InvalidOperationException("Shift sizing runs inside a request.");
        var site = new Uri($"{request.Scheme}://{request.Host}");
        var url = new Uri(site, $"/bake-days/{day:yyyy-MM-dd}/capacity?storeId={Uri.EscapeDataString(storeId)}");
        return await http.GetFromJsonAsync<DayCapacity>(url, ct)
            ?? throw new InvalidOperationException($"No bake capacity came back for {day}.");
    }
}
