namespace BakeryOrders.Finance.Reconcile;

// Kind is Goods or GiftCard.
public sealed record SaleLine(string Kind, decimal Amount);

// Kind is Card, Cash, GiftCard or Points.
public sealed record TenderLine(string Kind, decimal Amount);

public sealed record StoreDay(string StoreId, DateOnly SalesDay, decimal Revenue, decimal GiftCardLiability, decimal CardTaken, decimal CardSettled)
{
    public decimal Difference => CardSettled - CardTaken;
}

public static class Reconciliation
{
    // Gift card money is a liability until the card is spent: a card sold adds to it and is never revenue,
    // and a card spent moves that amount out of it.
    public static StoreDay Match(string storeId, DateOnly day, IReadOnlyList<SaleLine> lines, IReadOnlyList<TenderLine> tenders, decimal settled) =>
        new(storeId, day,
            Revenue: lines.Where(l => l.Kind == "Goods").Sum(l => l.Amount),
            GiftCardLiability: lines.Where(l => l.Kind == "GiftCard").Sum(l => l.Amount) - tenders.Where(t => t.Kind == "GiftCard").Sum(t => t.Amount),
            CardTaken: tenders.Where(t => t.Kind == "Card").Sum(t => t.Amount),
            CardSettled: settled);
}
