namespace PropSphere.Api.Domain;

/// <summary>
/// Verification Ops queue task (TRUST-03, ADM-03).
/// </summary>
public sealed class VerificationTask : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public Guid? ListingId { get; set; }
    public string Status { get; set; } = "QUEUED"; // QUEUED, IN_REVIEW, APPROVED, REJECTED, APPEALED
    public Guid? AssignedOpsId { get; set; }
    public DateTimeOffset SlaDueAt { get; set; } = DateTimeOffset.UtcNow.AddHours(4);
    public string? RejectionReason { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Monetization plan & limits (BIZ-01, BIZ-02).
/// </summary>
public sealed class Plan
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string MarketCode { get; init; } = "IN";
    public required string Code { get; init; }
    public required string Name { get; init; }
    public decimal MonthlyPrice { get; init; }
    public int MaxListings { get; init; }
    public int MaxSeats { get; init; }
    public int FeaturedCredits { get; init; }
}

/// <summary>
/// Organization subscription (BIZ-01..03).
/// </summary>
public sealed class Subscription : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PlanId { get; init; }
    public string Status { get; set; } = "ACTIVE"; // TRIAL, ACTIVE, PAST_DUE, CANCELLED
    public DateTimeOffset CurrentPeriodEnd { get; set; } = DateTimeOffset.UtcNow.AddMonths(1);
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
