namespace BakeryOrders.Delivery.Routing;

public static class StopOrder
{
    // Visits stops by window, earliest first; a van that arrives early waits for the window to open.
    // travel(from, to) is the drive time between points: 0 is the store, and stop i is point i + 1.
    public static IReadOnlyList<PlannedStop> Arrange(DeliveryRun run, Func<int, int, TimeSpan> travel)
    {
        var planned = new List<PlannedStop>();
        var at = run.LeavesAt;
        var from = 0;
        foreach (var (stop, index) in run.Stops.Select((s, i) => (s, i)).OrderBy(x => x.s.Window.Start).ThenBy(x => x.s.Window.End))
        {
            var arrival = at + travel(from, index + 1);
            if (arrival < stop.Window.Start) arrival = stop.Window.Start;
            planned.Add(new PlannedStop(stop, arrival, stop.Window.Contains(arrival)));
            at = arrival;
            from = index + 1;
        }
        return planned;
    }
}
