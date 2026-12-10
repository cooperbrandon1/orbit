namespace BakeryOrders.Pos;

public enum TenderKind { Card, Cash, GiftCard, Points }

// Reference is the card terminal token or the gift card number. A points tender also carries the points spent.
public sealed record Tender(TenderKind Kind, decimal Amount, string? Reference = null, int Points = 0);

public sealed record BasketLine(string Sku, int Quantity, decimal UnitPrice, decimal Discount, bool IsGiftCard)
{
    public decimal Paid => UnitPrice * Quantity - Discount;
}

public static class Basket
{
    public static decimal Due(IEnumerable<BasketLine> lines, decimal tax) => lines.Sum(l => l.Paid) + tax;

    public static bool Covers(IEnumerable<Tender> tenders, decimal due) => tenders.Sum(t => t.Amount) >= due;
}
