using BakeryOrders.GiftCards;
using BakeryOrders.Loyalty.Service;
using Npgsql;
using PayGate;
using TaxCalc;

namespace BakeryOrders.Pos;

public sealed record CounterSale(string StoreId, IReadOnlyList<BasketLine> Lines, IReadOnlyList<Tender> Tenders, string? VerifiedCustomerEmail);

public sealed class CounterCheckout(
    PayGateClient payGate, TaxCalcClient taxCalc, GiftCardService giftCards, LoyaltyService loyalty, NpgsqlDataSource db, TimeProvider clock)
{
    // Takes payment at the counter by card, cash, gift card or points, records the sale and adds the customer's points.
    public async Task<decimal> PayAsync(CounterSale sale, CancellationToken ct)
    {
        var tax = await taxCalc.CalculateAsync(new TaxRequest(sale.StoreId, sale.Lines.Select(l => new TaxLine(l.Sku, l.Paid)).ToList()), ct);
        var due = Basket.Due(sale.Lines, tax.Total);
        if (!Basket.Covers(sale.Tenders, due)) throw new InvalidOperationException("The tenders don't cover what is due.");

        VerifiedEmail? customer = sale.VerifiedCustomerEmail is { } email ? VerifiedEmail.From(email, isVerified: true) : null;
        foreach (var tender in sale.Tenders)
        {
            switch (tender.Kind)
            {
                case TenderKind.Card:
                    await payGate.ChargeAsync(new ChargeRequest(tender.Amount, tender.Reference!) { CardPresent = true }, ct);
                    break;
                case TenderKind.GiftCard:
                    await giftCards.RedeemAsync(tender.Reference!, tender.Amount, ct);
                    break;
                case TenderKind.Points when customer is { } who:
                    if (!await loyalty.SpendAsync(who, tender.Points, ct)) throw new InvalidOperationException("Not enough points.");
                    break;
            }
        }

        await RecordAsync(sale, ct);
        if (customer is { } buyer)
            await loyalty.EarnAsync(buyer, sale.Lines.Select(l => new PurchaseLine(l.Paid, l.IsGiftCard)).ToList(), ct);
        return due;
    }

    async Task RecordAsync(CounterSale sale, CancellationToken ct)
    {
        var soldAt = clock.GetUtcNow();
        await using var batch = db.CreateBatch();
        foreach (var line in sale.Lines)
            batch.BatchCommands.Add(Command("insert into sales (store_id, sold_at, sku, kind, amount, discount) values ($1, $2, $3, $4, $5, $6)",
                sale.StoreId, soldAt, line.Sku, line.IsGiftCard ? "GiftCard" : "Goods", line.Paid, line.Discount));
        foreach (var tender in sale.Tenders)
            batch.BatchCommands.Add(Command("insert into sale_tenders (store_id, sold_at, kind, amount) values ($1, $2, $3, $4)",
                sale.StoreId, soldAt, tender.Kind.ToString(), tender.Amount));
        await batch.ExecuteNonQueryAsync(ct);
    }

    static NpgsqlBatchCommand Command(string sql, params object[] values)
    {
        var cmd = new NpgsqlBatchCommand(sql);
        foreach (var value in values) cmd.Parameters.Add(new NpgsqlParameter { Value = value });
        return cmd;
    }
}
