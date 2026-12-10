namespace BakeryOrders.Delivery.Routing;

public sealed record DeliveryStop(
    string OrderId, string Name, string Address, double Latitude, double Longitude, DeliveryWindow Window, string? CustomerPhone);

public sealed record DeliveryRun(
    string StoreId, DateTimeOffset LeavesAt, double StartLatitude, double StartLongitude, IReadOnlyList<DeliveryStop> Stops);

// Where a stop falls in the run. Drivers and customers only ever see the window, not the estimate.
public sealed record PlannedStop(DeliveryStop Stop, DateTimeOffset Estimate, bool InsideWindow, DateTimeOffset? DeliveredAt = null)
{
    public string Summary => $"{Stop.Name}, {Stop.Address}: {Stop.Window.Start:HH:mm}-{Stop.Window.End:HH:mm}";
}
