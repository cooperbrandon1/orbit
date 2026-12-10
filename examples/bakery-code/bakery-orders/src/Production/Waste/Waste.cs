namespace BakeryOrders.Production.Waste;

public enum WasteCategory { Unsold, Damaged, Quality, StaffMeal }

public sealed record WasteEntry(string Sku, int Quantity, WasteCategory Category);

public static class Overbake
{
    // Waste is recorded as unsold, damaged, quality or staff meal. Only unsold waste counts toward overbake.
    public static bool Counts(WasteEntry entry) => entry.Category == WasteCategory.Unsold;

    public static IReadOnlyDictionary<string, int> BySku(IEnumerable<WasteEntry> entries) =>
        entries.Where(Counts).GroupBy(e => e.Sku).ToDictionary(g => g.Key, g => g.Sum(e => e.Quantity));
}
