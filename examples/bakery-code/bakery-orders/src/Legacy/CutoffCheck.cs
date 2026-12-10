using System;

namespace BakeryOrders.Legacy
{
    public static class CutoffCheck
    {
        // True when the order came in after the cutoff time of day.
        public static bool IsLate(DateTime orderedAt, TimeSpan cutoff)
        {
            return orderedAt.ToLocalTime().TimeOfDay > cutoff;
        }

        // True when it is already past the cutoff time today.
        public static bool IsPastCutoff(TimeSpan cutoff)
        {
            return DateTime.Now.TimeOfDay > cutoff;
        }
    }
}
