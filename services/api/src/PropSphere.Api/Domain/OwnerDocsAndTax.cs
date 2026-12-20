namespace PropSphere.Api.Domain;

public sealed class Inspection : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public Guid? LeaseId { get; set; }
    public string InspectionKind { get; set; } = "MOVE_IN";
    public string Status { get; set; } = "SYNCED";
    public DateTimeOffset? CapturedOfflineAt { get; set; }
    public DateTimeOffset? TenantSignedAt { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Owner payout with mandatory dual approval (ADM-02, OWN-03, QA-26).
/// Initiator and Approver must be distinct actors.
/// </summary>
public sealed class Payout : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid? OwnerUserId { get; set; }
    public decimal GrossRent { get; set; }
    public decimal ManagementFee { get; set; }
    public decimal TdsWithheld { get; set; }
    public decimal NetPayout { get; set; }
    public Guid? InitiatedById { get; set; }
    public Guid? ApprovedById { get; set; }
    public string Status { get; set; } = "PENDING_APPROVAL";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;

    public void Approve(Guid approverUserId)
    {
        if (InitiatedById is not null && InitiatedById == approverUserId)
            throw new InvalidOperationException("Dual-approval violation (ADM-02): Approver must be different from initiator.");

        ApprovedById = approverUserId;
        Status = "APPROVED";
    }
}

public sealed class DsarRequest : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid UserId { get; init; }
    public string RequestKind { get; set; } = "EXPORT";
    public bool LegalHold { get; set; }
    public string Status { get; set; } = "OPEN";
    public DateTimeOffset DueAt { get; set; } = DateTimeOffset.UtcNow.AddDays(30);
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Depreciation-adjusted move-out deductions (DEP-03, INS-03, QA-18)
/// and India GST / TDS tax calculations (ACC-02, ACC-03).
/// </summary>
public static class OwnerAndTaxMath
{
    /// <summary>
    /// Computes depreciation-adjusted deduction rather than full replacement cost (DEP-03).
    /// </summary>
    public static decimal CalculateDepreciatedDeduction(decimal replacementCost, int usefulLifeYears, int ageYears)
    {
        if (replacementCost < 0) throw new ArgumentOutOfRangeException(nameof(replacementCost));
        if (usefulLifeYears <= 0) throw new ArgumentOutOfRangeException(nameof(usefulLifeYears));
        if (ageYears <= 0) return decimal.Round(replacementCost, 2);
        if (ageYears >= usefulLifeYears) return 0m;

        var remainingRatio = (decimal)(usefulLifeYears - ageYears) / usefulLifeYears;
        return decimal.Round(replacementCost * remainingRatio, 2, MidpointRounding.AwayFromZero);
    }

    /// <summary>
    /// India TDS 194-IA (1% on property sale >= ₹50L) and 194-IB (2%/5% on high-value rent) [verify].
    /// </summary>
    public static decimal CalculateTds194Ia(decimal saleConsiderationInr) =>
        saleConsiderationInr >= 5_000_000m
            ? decimal.Round(saleConsiderationInr * 0.01m, 2, MidpointRounding.AwayFromZero)
            : 0m;
}
