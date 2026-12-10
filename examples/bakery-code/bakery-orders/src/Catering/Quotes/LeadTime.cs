namespace BakeryOrders.Catering.Quotes;

public static class LeadTime
{
    public static readonly TimeSpan Required = TimeSpan.FromHours(72);

    // Catering needs 72 hours' notice unless the production lead approves a shorter lead time.
    public static bool IsEnough(DateTimeOffset now, DateTimeOffset eventStarts, string? shorterApprovedByProductionLead) =>
        !string.IsNullOrWhiteSpace(shorterApprovedByProductionLead) || eventStarts - now >= Required;
}
