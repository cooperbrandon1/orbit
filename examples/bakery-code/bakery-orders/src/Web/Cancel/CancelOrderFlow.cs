using BakeryOrders.Orders.Preorders;
using PayGate;

namespace BakeryOrders.Web.Cancel;

// What the website does when a customer cancels an order.
public sealed class CancelOrderFlow(IPreorders preorders, PayGateClient payGate, TimeProvider clock)
{
    public async Task<CancelOutcome> CancelAsync(Guid orderId, string customerEmail, CancellationToken ct)
    {
        var order = await preorders.GetAsync(orderId, ct);
        var outcome = CancelDecision.Decide(order, customerEmail, clock.GetUtcNow());
        if (outcome != CancelOutcome.RefundedInFull) return outcome;

        if (order!.PaymentId is { } paymentId)
            await payGate.RefundAsync(new RefundRequest(paymentId, order.Total), ct);
        await preorders.CancelAsync(orderId, ct);
        return outcome;
    }
}
