namespace BakeryOrders.Loyalty.Service;

public sealed record PurchaseLine(decimal PaidAfterDiscounts, bool IsGiftCard);

public static class PointsRules
{
    // One point per whole dollar paid after discounts. Gift card purchases earn nothing; the card earns when it is spent.
    public static int Earned(IEnumerable<PurchaseLine> lines) =>
        (int)Math.Floor(lines.Where(l => !l.IsGiftCard).Sum(l => l.PaidAfterDiscounts));

    // Points expire 12 months after the customer's last purchase, however long ago they were earned.
    public static bool HaveExpired(DateTimeOffset lastPurchaseAt, DateTimeOffset now) => now >= lastPurchaseAt.AddMonths(12);

    public static int Spendable(int balance, DateTimeOffset? lastPurchaseAt, DateTimeOffset now) =>
        lastPurchaseAt is { } last && HaveExpired(last, now) ? 0 : balance;
}
