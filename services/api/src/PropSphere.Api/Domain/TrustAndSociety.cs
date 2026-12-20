namespace PropSphere.Api.Domain;

public enum BankAccountKind
{
    TrustClient,
    Operating
}

/// <summary>
/// Segregated trust/client account (DEP-01, QA-16).
/// Client deposits must NEVER be routed into an Operating account.
/// </summary>
public sealed class TrustAccount : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public required string AccountName { get; set; }
    public BankAccountKind AccountKind { get; set; } = BankAccountKind.TrustClient;
    public required string BankRefMasked { get; set; }
    public decimal Balance { get; set; }
    public string CurrencyCode { get; set; } = "INR";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;

    public void EnsureTrustSegregation()
    {
        if (AccountKind != BankAccountKind.TrustClient)
        {
            throw new InvalidOperationException(
                "Client money segregation violation (DEP-01 / QA-16): Deposits cannot be held in an operating account.");
        }
    }
}

public sealed class Deposit : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid LeaseId { get; init; }
    public Guid TrustAccountId { get; init; }
    public decimal AmountHeld { get; set; }
    public string Status { get; set; } = "HELD";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

public sealed class VisitorPass : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid AssociationId { get; init; }
    public required string UnitLabel { get; set; }
    public required string VisitorName { get; set; }
    public required string PassCode { get; set; }
    public DateTimeOffset ValidUntil { get; set; }
    public string Status { get; set; } = "ACTIVE";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
