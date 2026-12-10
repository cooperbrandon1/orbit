namespace BakeryOrders.Orders.Preorders;

public enum OrderStatus { Placed, Baking, Ready, Collected, Cancelled }

public sealed record PreorderLine(string Sku, int Quantity);

// A wholesale account is billed monthly, so its preorders carry no card.
public sealed record PreorderRequest(
    string StoreId,
    DateOnly PickupDay,
    IReadOnlyList<PreorderLine> Lines,
    string CustomerEmail,
    string? CustomerPhone,
    string? CardToken,
    string? WholesaleAccountId,
    string? ApprovedByManagerId);

public sealed record Order(
    Guid Id,
    string StoreId,
    DateOnly BakeDay,
    DateTimeOffset BakeStartsAt,
    IReadOnlyList<PreorderLine> Lines,
    decimal Total,
    string CustomerEmail,
    string? CustomerPhone,
    string? WholesaleAccountId,
    string? PaymentId,
    string? SmsMessageId,
    OrderStatus Status,
    DateTimeOffset PlacedAt)
{
    public bool CanBeCancelled => Status is not (OrderStatus.Collected or OrderStatus.Cancelled);
}

public sealed record PlaceResult(Order? Order, string? Problem)
{
    public static PlaceResult Placed(Order order) => new(order, null);

    public static PlaceResult Rejected(string problem) => new(null, problem);
}

public sealed record PreorderView(Guid Id, string StoreId, DateOnly BakeDay, decimal Total, string Status, string? SmsMessageId)
{
    public static PreorderView From(Order order) =>
        new(order.Id, order.StoreId, order.BakeDay, order.Total, order.Status.ToString(), order.SmsMessageId);
}
