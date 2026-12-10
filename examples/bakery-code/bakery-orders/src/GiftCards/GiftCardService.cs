using PayGate;

namespace BakeryOrders.GiftCards;

public sealed record GiftCardSale(string CardNumber, decimal Amount, string PaymentId, IReadOnlyList<Posting> Postings);

public sealed record GiftCardRedemption(string CardNumber, decimal Amount, decimal Remaining, IReadOnlyList<Posting> Postings);

// Cards are held at PayGate. Selling one books the money as a liability; spending one turns it into revenue.
public sealed class GiftCardService(PayGateClient payGate)
{
    public async Task<GiftCardSale> SellAsync(decimal amount, string cardToken, CancellationToken ct)
    {
        var charge = await payGate.ChargeAsync(new ChargeRequest(amount, cardToken) { Description = "Gift card" }, ct);
        if (!charge.Approved) throw new InvalidOperationException("The card was declined.");
        var card = await payGate.GiftCards.IssueAsync(amount, charge.PaymentId, ct);
        return new GiftCardSale(card.Number, amount, charge.PaymentId, GiftCardPosting.ForSale(amount));
    }

    public async Task<GiftCardRedemption> RedeemAsync(string cardNumber, decimal amount, CancellationToken ct)
    {
        var result = await payGate.GiftCards.RedeemAsync(cardNumber, amount, ct);
        return new GiftCardRedemption(cardNumber, amount, result.RemainingBalance, GiftCardPosting.ForRedemption(amount));
    }

    public async Task<decimal> BalanceAsync(string cardNumber, CancellationToken ct) =>
        (await payGate.GiftCards.GetBalanceAsync(cardNumber, ct)).Balance;
}
