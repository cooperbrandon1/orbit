namespace BakeryOrders.Loyalty.Service;

public sealed record LoyaltyAccount(string Email, int Balance, DateTimeOffset? LastPurchaseAt);

// Loyalty accounts are keyed by a verified email address, never by phone number.
public readonly record struct VerifiedEmail
{
    public string Value { get; }

    VerifiedEmail(string value) => Value = value;

    public static VerifiedEmail From(string email, bool isVerified) =>
        isVerified
            ? new VerifiedEmail(email.Trim().ToLowerInvariant())
            : throw new ArgumentException("Loyalty needs a verified email address. Verify the email first.");
}
