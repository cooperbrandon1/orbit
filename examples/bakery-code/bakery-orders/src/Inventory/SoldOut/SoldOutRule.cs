using BakeryOrders.Production.BakeCalendar;

namespace BakeryOrders.Inventory.SoldOut;

public static class SoldOutRule
{
    // An item is sold out for a bake day once reserved preorders equal the planned quantity.
    // Shelf stock doesn't enter into it: on a bake day it is already promised to preorders.
    public static bool IsSoldOut(ItemPlan item) => item.Reserved >= item.Planned;

    public static IReadOnlyList<string> SoldOutSkus(IEnumerable<ItemPlan> items) =>
        items.Where(IsSoldOut).Select(i => i.Sku).ToList();
}
