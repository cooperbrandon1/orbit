using BakeryOrders.Legacy;

namespace BakeryOrders.Finance.MonthEnd;

// Kind is Goods or GiftCard. Paid is after discounts.
public sealed record MonthLine(string Kind, decimal Paid, decimal Discount);

public sealed record MonthTender(string Kind, decimal Amount);

public sealed record MonthTotals(
    DateOnly Month,
    decimal Revenue,
    decimal GiftCardsSold,
    decimal GiftCardsSpent,
    int LoyaltyPointsEarned,
    IReadOnlyDictionary<string, decimal> WholesaleByTier)
{
    // Gift cards are a liability until spent: cards sold are never revenue, and spending one moves it to revenue.
    public decimal GiftCardLiabilityChange => GiftCardsSold - GiftCardsSpent;

    public static MonthTotals From(
        DateOnly month, IReadOnlyList<MonthLine> lines, IReadOnlyList<MonthTender> tenders, IReadOnlyDictionary<string, decimal> wholesaleByTier) =>
        new(month,
            Revenue: lines.Where(l => l.Kind == "Goods").Sum(l => l.Paid),
            GiftCardsSold: lines.Where(l => l.Kind == "GiftCard").Sum(l => l.Paid),
            GiftCardsSpent: tenders.Where(t => t.Kind == "GiftCard").Sum(t => t.Amount),
            LoyaltyPointsEarned: PointsCalc.TotalPoints(lines.Select(l => new PointsSale
            {
                Subtotal = l.Paid + l.Discount,
                Discount = l.Discount,
                IsGiftCard = l.Kind == "GiftCard",
            })),
            WholesaleByTier: wholesaleByTier);
}
