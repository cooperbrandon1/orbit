namespace BakeryOrders.Support.Refunds;

public enum RefundOutcome { Refunded, NeedsStoreManager, MoreThanPaid }

// Amount is null for a full refund.
public sealed record SupportRefund(string PaymentId, decimal? Amount, string? ApprovedByManagerId);

public static class RefundDecision
{
    // Inside the refund window support refunds on its own; outside it a store manager has to approve.
    public static RefundOutcome Decide(decimal amount, decimal refundable, bool windowOpen, string? approvedByManagerId) =>
        amount > refundable ? RefundOutcome.MoreThanPaid
        : windowOpen || !string.IsNullOrWhiteSpace(approvedByManagerId) ? RefundOutcome.Refunded
        : RefundOutcome.NeedsStoreManager;
}
