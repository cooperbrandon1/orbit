using BakeryOrders.Orders.Data;
using BakeryOrders.Production.BakeCalendar;
using PayGate;

namespace BakeryOrders.Orders.Preorders;

public sealed class PreorderService(IBakeCalendar calendar, OrderRepository orders, PayGateClient payGate, TimeProvider clock)
    : IPreorders
{
    public async Task<PlaceResult> PlaceAsync(PreorderRequest request, CancellationToken ct)
    {
        if (PreorderLimits.Check(request.Lines, request.ApprovedByManagerId) is { } tooBig)
            return PlaceResult.Rejected(tooBig);

        var store = await calendar.ScheduleAsync(request.StoreId, ct);
        if (!store.IsBakeDay(request.PickupDay))
            return PlaceResult.Rejected("Pickup has to be on a day this store bakes.");

        var now = clock.GetUtcNow();
        var bakeDay = CutoffPolicy.AssignBakeDay(now, request.PickupDay, store);
        var prices = await orders.PricesAsync(request.Lines.Select(l => l.Sku), ct);
        var total = PreorderPricing.Total(request.Lines, prices, bakeDay);
        var id = Guid.NewGuid();

        string? paymentId = null;
        if (request.WholesaleAccountId is null)
        {
            var auth = await payGate.AuthorizeAsync(new AuthorizeRequest(total, request.CardToken ?? "", id.ToString())
            {
                Metadata = { ["bake_day"] = bakeDay.ToString("yyyy-MM-dd"), ["store_tz"] = store.Zone.Id },
            }, ct);
            if (!auth.Approved) return PlaceResult.Rejected("The card was declined.");
            paymentId = (await payGate.CaptureAsync(auth.Id, ct)).PaymentId;
        }

        var order = new Order(id, store.StoreId, bakeDay, store.BakeStartsAt(bakeDay), request.Lines, total,
            request.CustomerEmail, request.CustomerPhone, request.WholesaleAccountId, paymentId, null, OrderStatus.Placed, now);
        await orders.InsertAsync(order, ct);
        return PlaceResult.Placed(order);
    }

    public Task<Order?> GetAsync(Guid orderId, CancellationToken ct) => orders.GetAsync(orderId, ct);

    public async Task<Order?> CancelAsync(Guid orderId, CancellationToken ct)
    {
        var order = await orders.GetAsync(orderId, ct);
        if (order is not { CanBeCancelled: true }) return null;
        await orders.SetStatusAsync(orderId, OrderStatus.Cancelled, ct);
        return order with { Status = OrderStatus.Cancelled };
    }
}
