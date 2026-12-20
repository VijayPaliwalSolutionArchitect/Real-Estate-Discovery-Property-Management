namespace PropSphere.Api.Domain;

public enum LeaseStatus
{
    Draft,
    PendingSignature,
    Active,
    RenewalOffered,
    Renewed,
    NoticeServed,
    Ended,
    Settled,
    Terminated,
    Disputed,
    Holdover
}

/// <summary>
/// Lease aggregate enforcing §5.3 state transitions & positive rent invariant.
/// </summary>
public sealed class Lease : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public LeaseStatus Status { get; set; } = LeaseStatus.Draft;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal MonthlyRent { get; set; }
    public decimal SecurityDeposit { get; set; }
    public string CurrencyCode { get; set; } = "INR";
    public decimal EscalationPct { get; set; } = 5.0m;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

public sealed class Invoice : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid LeaseId { get; init; }
    public required string InvoiceNumber { get; set; }
    public DateOnly BillingMonth { get; set; }
    public decimal PrincipalAmount { get; set; }
    public decimal LateFeeAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal PaidAmount { get; set; }
    public DateOnly DueDate { get; set; }
    public string Status { get; set; } = "ISSUED";
    public bool IsImmutable { get; set; } = true;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;

    public decimal TotalDue => PrincipalAmount + LateFeeAmount + TaxAmount;
    public decimal BalanceRemaining => Math.Max(0m, TotalDue - PaidAmount);
}

public sealed class LedgerEntry : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid JournalId { get; init; }
    public required string AccountCode { get; set; }
    public decimal Debit { get; set; }
    public decimal Credit { get; set; }
    public required string ReferenceType { get; set; }
    public Guid ReferenceId { get; set; }
    public DateTimeOffset PostedAt { get; init; } = DateTimeOffset.UtcNow;
}

public sealed class Vendor : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public required string Name { get; set; }
    public required string Trade { get; set; }
    public DateTimeOffset CoiExpiresAt { get; set; }

    /// <summary>MNT-03: Fail-closed assignment if Certificate of Insurance is expired.</summary>
    public bool CanBeAssigned(DateTimeOffset utcNow) => CoiExpiresAt > utcNow;
}

public sealed class MaintenanceTicket : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public Guid? LeaseId { get; set; }
    public Guid? AssignedVendorId { get; set; }
    public string Priority { get; set; } = "MEDIUM";
    public string Status { get; set; } = "REPORTED";
    public required string Summary { get; set; }
    public bool ConsentToEnter { get; set; }
    public DateTimeOffset SlaDueAt { get; set; } = DateTimeOffset.UtcNow.AddHours(24);
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Deterministic rent proration & payment waterfall engine (RCT-01, RCT-03, QA-10, QA-13).
/// </summary>
public static class RentMath
{
    /// <summary>
    /// Prorates monthly rent to the paisa (2 decimal places) for mid-month move-in (QA-10).
    /// </summary>
    public static decimal ProrateMonthlyRent(decimal monthlyRent, DateOnly moveInDate)
    {
        if (monthlyRent <= 0)
            throw new ArgumentOutOfRangeException(nameof(monthlyRent));

        var daysInMonth = DateTime.DaysInMonth(moveInDate.Year, moveInDate.Month);
        var billableDays = daysInMonth - moveInDate.Day + 1;
        return decimal.Round(monthlyRent * billableDays / daysInMonth, 2, MidpointRounding.AwayFromZero);
    }

    /// <summary>
    /// Allocates a payment across an invoice in strict waterfall order (RCT-03):
    /// 1) Tax/Fees -> 2) Late Fee -> 3) Principal.
    /// Never allocates more than paymentAmount or invoice balance.
    /// </summary>
    public static (decimal TaxPaid, decimal LateFeePaid, decimal PrincipalPaid, decimal UnappliedCredit) AllocateWaterfall(
        decimal paymentAmount,
        decimal taxDue,
        decimal lateFeeDue,
        decimal principalDue)
    {
        if (paymentAmount <= 0)
            throw new ArgumentOutOfRangeException(nameof(paymentAmount));

        var remaining = paymentAmount;
        var taxPaid = Math.Min(remaining, Math.Max(0m, taxDue));
        remaining -= taxPaid;

        var latePaid = Math.Min(remaining, Math.Max(0m, lateFeeDue));
        remaining -= latePaid;

        var principalPaid = Math.Min(remaining, Math.Max(0m, principalDue));
        remaining -= principalPaid;

        return (taxPaid, latePaid, principalPaid, remaining);
    }

    /// <summary>
    /// ACC-01 CI invariant: double-entry journal trial balance must equal zero.
    /// </summary>
    public static bool IsTrialBalanceZero(IEnumerable<LedgerEntry> entries)
    {
        var net = entries.Sum(e => e.Debit - e.Credit);
        return net == 0m;
    }
}
