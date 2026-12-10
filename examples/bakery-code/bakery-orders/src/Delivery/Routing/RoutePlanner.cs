using MapGrid;

namespace BakeryOrders.Delivery.Routing;

public sealed class RoutePlanner(MapGridClient mapGrid)
{
    // Asks MapGrid how long each leg takes, then orders the stops so each lands inside its window.
    public async Task<IReadOnlyList<PlannedStop>> PlanAsync(DeliveryRun run, CancellationToken ct)
    {
        var points = run.Stops.Select(s => new GeoPoint(s.Latitude, s.Longitude))
            .Prepend(new GeoPoint(run.StartLatitude, run.StartLongitude))
            .ToList();
        var matrix = await mapGrid.TravelMatrixAsync(points, ct);
        return StopOrder.Arrange(run, (from, to) => matrix.Between(from, to));
    }
}
