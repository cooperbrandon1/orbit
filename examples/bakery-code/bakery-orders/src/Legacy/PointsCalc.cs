using System;
using System.Collections.Generic;

namespace BakeryOrders.Legacy
{
    public class PointsSale
    {
        public decimal Subtotal { get; set; }
        public decimal Discount { get; set; }
        public bool IsGiftCard { get; set; }
    }

    public static class PointsCalc
    {
        // Total points earned on a set of sales, for the finance exports.
        public static int TotalPoints(IEnumerable<PointsSale> sales)
        {
            var points = 0;
            foreach (var sale in sales)
            {
                if (sale.IsGiftCard) continue;
                points += (int)Math.Floor(sale.Subtotal);
            }
            return points;
        }
    }
}
