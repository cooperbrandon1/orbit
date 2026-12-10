namespace BakeryOrders.Delivery.Routing;

// Deliveries are promised as a two-hour window, never an exact time.
public sealed record DeliveryWindow(DateTimeOffset Start)
{
    public static readonly TimeSpan Length = TimeSpan.FromHours(2);

    public DateTimeOffset End => Start + Length;

    public bool Contains(DateTimeOffset at) => at >= Start && at <= End;
}
