using BakeryOrders.Stores;

namespace BakeryOrders.Staff.Planning;

public enum ShiftRole { Bake, Counter }

public sealed record Shift(DateOnly Day, ShiftRole Role, TimeOnly Starts, TimeOnly Ends);

public static class ShiftPlan
{
    // A bake shift on days the store bakes and has something planned, and a counter shift on days it opens.
    // Staff pick the shifts up in Shiftly.
    public static IReadOnlyList<Shift> ForDay(DateOnly day, DayCapacity bake, StoreSettings store)
    {
        var shifts = new List<Shift>();
        if (bake.IsBakeDay && bake.PlannedUnits > 0) shifts.Add(new Shift(day, ShiftRole.Bake, bake.BakeStarts, bake.BakeEnds));
        if (store.IsOpen(day)) shifts.Add(new Shift(day, ShiftRole.Counter, store.Opens, store.Closes));
        return shifts;
    }
}
