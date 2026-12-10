namespace BakeryOrders.Orders.Preorders;

public static class PreorderLimits
{
    public const int MaxItemsWithoutApproval = 200;

    // Preorders over 200 items need a store manager's approval before they are taken.
    // Returns what is wrong, or null when the preorder can go ahead.
    public static string? Check(IReadOnlyList<PreorderLine> lines, string? approvedByManagerId)
    {
        var items = lines.Sum(l => l.Quantity);
        if (items <= MaxItemsWithoutApproval || !string.IsNullOrWhiteSpace(approvedByManagerId)) return null;
        return $"This preorder has {items} items. Preorders over {MaxItemsWithoutApproval} items need a store manager's approval.";
    }
}
