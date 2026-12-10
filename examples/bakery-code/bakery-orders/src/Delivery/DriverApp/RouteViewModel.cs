using System.Collections.ObjectModel;
using BakeryOrders.Delivery.Routing;
using TextBell;

namespace BakeryOrders.Delivery.DriverApp;

public sealed class RouteViewModel(RoutePlanner planner, ServerCheck server, TextBellClient textBell)
{
    public ObservableCollection<PlannedStop> Stops { get; } = [];

    public bool Offline { get; private set; }

    // Follow a route: the run's stops, in the order to drive them.
    public async Task LoadAsync(DeliveryRun run, CancellationToken ct)
    {
        Offline = !await server.IsUpAsync(ct);
        Stops.Clear();
        foreach (var stop in await planner.PlanAsync(run, ct)) Stops.Add(stop);
    }

    // Confirm a drop-off: mark the stop delivered and text the customer.
    public async Task ConfirmDropOffAsync(PlannedStop stop, CancellationToken ct)
    {
        var index = Stops.IndexOf(stop);
        if (index < 0) return;
        Stops[index] = stop with { DeliveredAt = DateTimeOffset.Now };
        if (stop.Stop.CustomerPhone is { } phone)
            await textBell.SendSmsAsync(phone, $"Your bakery order {stop.Stop.OrderId} has been delivered.", ct);
    }
}
