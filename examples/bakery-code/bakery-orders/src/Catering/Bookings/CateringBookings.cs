using BakeryOrders.Catering.Quotes;
using MailPost;
using Npgsql;
using PayGate;

namespace BakeryOrders.Catering.Bookings;

public sealed class CateringBookings(QuoteBuilder quotes, PayGateClient payGate, MailPostClient mail, NpgsqlDataSource db)
{
    public async Task<CateringBooking> BookAsync(QuoteRequest request, string contactEmail, string cardToken, CancellationToken ct)
    {
        var quote = await quotes.BuildAsync(request, ct);
        var deposit = Deposit.Required(quote.Total);
        var charge = await payGate.ChargeAsync(new ChargeRequest(deposit, cardToken) { Description = $"Catering deposit {quote.Id}" }, ct);
        var paid = charge.Approved ? deposit : 0m;

        var booking = new CateringBooking(Guid.NewGuid(), quote.Id, contactEmail, quote.Total, paid, Deposit.StatusFor(paid, quote.Total));
        await SaveAsync(booking, quote, ct);

        if (booking.Status == BookingStatus.Confirmed)
            await mail.SendAsync(new MailPostMessage
            {
                To = contactEmail,
                Subject = $"Catering confirmed for {quote.EventStarts:dddd d MMMM}",
                Body = $"Deposit received: {paid:C}. Balance due: {quote.Total - paid:C}. Contains: {string.Join(", ", quote.Allergens)}.",
            }, ct);
        return booking;
    }

    async Task SaveAsync(CateringBooking booking, CateringQuote quote, CancellationToken ct)
    {
        await using var cmd = db.CreateCommand(
            "insert into catering_bookings (id, quote_id, store_id, event_starts, bake_day, contact_email, total, deposit_paid, status) " +
            "values ($1, $2, $3, $4, $5, $6, $7, $8, $9)");
        foreach (var value in new object[] { booking.Id, quote.Id, quote.StoreId, quote.EventStarts.ToUniversalTime(), quote.BakeDay,
                     booking.ContactEmail, booking.QuoteTotal, booking.DepositPaid, booking.Status.ToString() })
            cmd.Parameters.Add(new NpgsqlParameter { Value = value });
        await cmd.ExecuteNonQueryAsync(ct);
    }
}
