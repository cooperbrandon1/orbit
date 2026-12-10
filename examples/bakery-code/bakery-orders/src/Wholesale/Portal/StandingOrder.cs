namespace BakeryOrders.Wholesale.Portal;

public sealed record StandingLine(string Sku, int Quantity);

// One version of a buyer's weekly order. A change is saved as a new version with the bake day it starts on.
public sealed record StandingOrder(
    string AccountId,
    string StoreId,
    string BuyerEmail,
    IReadOnlySet<DayOfWeek> Days,
    IReadOnlyList<StandingLine> Lines,
    DateOnly EffectiveFrom);
