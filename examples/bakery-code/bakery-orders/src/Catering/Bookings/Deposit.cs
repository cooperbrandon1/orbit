namespace BakeryOrders.Catering.Bookings;

public enum BookingStatus { AwaitingDeposit, Confirmed }

public sealed record CateringBooking(Guid Id, Guid QuoteId, string ContactEmail, decimal QuoteTotal, decimal DepositPaid, BookingStatus Status);

public static class Deposit
{
    public const decimal Share = 0.30m;

    public static decimal Required(decimal quoteTotal) => Math.Round(quoteTotal * Share, 2, MidpointRounding.AwayFromZero);

    // A catering booking is not confirmed until a 30% deposit is paid.
    public static BookingStatus StatusFor(decimal paid, decimal quoteTotal) =>
        paid >= Required(quoteTotal) ? BookingStatus.Confirmed : BookingStatus.AwaitingDeposit;
}
