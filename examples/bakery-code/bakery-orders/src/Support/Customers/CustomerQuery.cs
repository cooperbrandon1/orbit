namespace BakeryOrders.Support.Customers;

// Support finds a customer by verified email. A phone number can narrow the search but never finds anyone
// on its own: households share phones.
public sealed record CustomerQuery(string Email, string? Phone)
{
    public const string EmailRequired = "Search by the customer's verified email. A phone number alone isn't enough.";

    public static CustomerQuery? From(string? email, string? phone) =>
        string.IsNullOrWhiteSpace(email)
            ? null
            : new CustomerQuery(email.Trim().ToLowerInvariant(), string.IsNullOrWhiteSpace(phone) ? null : phone.Trim());
}
