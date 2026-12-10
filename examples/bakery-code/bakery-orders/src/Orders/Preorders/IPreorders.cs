namespace BakeryOrders.Orders.Preorders;

public interface IPreorders
{
    Task<PlaceResult> PlaceAsync(PreorderRequest request, CancellationToken ct);

    Task<Order?> GetAsync(Guid orderId, CancellationToken ct);

    // Null when there is no such order, or it was already collected or cancelled.
    Task<Order?> CancelAsync(Guid orderId, CancellationToken ct);
}
