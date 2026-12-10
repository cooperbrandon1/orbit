using BakeryOrders.Orders.Preorders;

namespace BakeryOrders.Web.Cancel;

public enum CancelOutcome { RefundedInFull, NeedsStoreManager, NotFound, AlreadyClosed }

public static class CancelDecision
{
    // A customer can cancel online for a full refund until the order's bake starts.
    // After that only a store manager can approve a refund, so the website sends them to the store.
    public static CancelOutcome Decide(Order? order, string customerEmail, DateTimeOffset now) =>
        order is null || !string.Equals(order.CustomerEmail, customerEmail, StringComparison.OrdinalIgnoreCase) ? CancelOutcome.NotFound
        : !order.CanBeCancelled ? CancelOutcome.AlreadyClosed
        : now < order.BakeStartsAt ? CancelOutcome.RefundedInFull
        : CancelOutcome.NeedsStoreManager;
}
