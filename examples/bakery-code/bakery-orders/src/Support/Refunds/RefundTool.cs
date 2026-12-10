using BakeryOrders.Orders.Refunds;
using PayGate;

namespace BakeryOrders.Support.Refunds;

// Full and partial refunds for support. The order's bake day and store time zone travel with the payment.
public sealed class RefundTool(PayGateClient payGate, TimeProvider clock)
{
    public async Task<RefundOutcome> RefundAsync(SupportRefund request, CancellationToken ct)
    {
        var payment = await payGate.GetPaymentAsync(request.PaymentId, ct);
        var bakeDay = DateOnly.ParseExact(payment.Metadata["bake_day"], "yyyy-MM-dd");
        var zone = TimeZoneInfo.FindSystemTimeZoneById(payment.Metadata["store_tz"]);

        var refundable = payment.Amount - payment.Refunded;
        var amount = request.Amount ?? refundable;
        var windowOpen = RefundWindow.IsOpen(bakeDay, zone, clock.GetUtcNow());
        var outcome = RefundDecision.Decide(amount, refundable, windowOpen, request.ApprovedByManagerId);

        if (outcome == RefundOutcome.Refunded)
            await payGate.RefundAsync(new RefundRequest(request.PaymentId, amount) { ApprovedBy = request.ApprovedByManagerId }, ct);
        return outcome;
    }
}
