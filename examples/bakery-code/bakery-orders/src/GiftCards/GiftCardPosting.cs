namespace BakeryOrders.GiftCards;

public enum LedgerAccount { GiftCardLiability, SalesRevenue }

public sealed record Posting(LedgerAccount Account, decimal Amount);

public static class GiftCardPosting
{
    // Money paid for a gift card is owed in goods until the card is spent. It is never counted as a sale.
    public static IReadOnlyList<Posting> ForSale(decimal amount) => [new(LedgerAccount.GiftCardLiability, amount)];

    // Spending a card moves that amount out of the liability and into revenue.
    public static IReadOnlyList<Posting> ForRedemption(decimal amount) =>
        [new(LedgerAccount.GiftCardLiability, -amount), new(LedgerAccount.SalesRevenue, amount)];
}
