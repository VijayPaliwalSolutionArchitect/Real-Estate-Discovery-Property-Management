using System.Text.RegularExpressions;

namespace PropSphere.Api.Domain;

public sealed class Offer : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ListingId { get; init; }
    public Guid? BuyerUserId { get; set; }
    public decimal Amount { get; set; }
    public string CurrencyCode { get; set; } = "INR";
    public string Status { get; set; } = "OFFER"; // OFFER, COUNTERED, ACCEPTED, DECLINED, EXPIRED
    public DateTimeOffset ExpiresAt { get; set; } = DateTimeOffset.UtcNow.AddDays(3);
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

public sealed class RentalApplication : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ListingId { get; init; }
    public required string ApplicantName { get; set; }
    public decimal MonthlyIncome { get; set; }
    public string? KycProviderRef { get; set; }
    public bool ConsentGranted { get; set; }
    public string Status { get; set; } = "SUBMITTED";
    public string? DecisionReason { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;

    /// <summary>
    /// CMP-06: Prohibit raw 12-digit Aadhaar numbers from ever being stored in KYC fields.
    /// </summary>
    public static bool ContainsRawAadhaar(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        return Regex.IsMatch(value, @"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b");
    }
}

public sealed class AdverseActionNotice : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ApplicationId { get; init; }
    public required string CraName { get; set; }
    public required string ReasonSummary { get; set; }
    public DateTimeOffset IssuedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Indicative Mortgage & Affordability Math (FIN-01, VAL-04).
/// Server-recomputed; clearly indicative and not a lender offer.
/// </summary>
public static class FinanceMath
{
    public static decimal CalculateMonthlyEmi(decimal principal, decimal annualRatePercent, int tenureYears)
    {
        if (principal <= 0) throw new ArgumentOutOfRangeException(nameof(principal));
        if (tenureYears <= 0) throw new ArgumentOutOfRangeException(nameof(tenureYears));
        if (annualRatePercent <= 0) return decimal.Round(principal / (tenureYears * 12), 2);

        var r = (double)(annualRatePercent / 12m / 100m);
        var n = tenureYears * 12;
        var factor = Math.Pow(1 + r, n);
        var emi = (double)principal * r * factor / (factor - 1);
        return decimal.Round((decimal)emi, 2, MidpointRounding.AwayFromZero);
    }

    /// <summary>
    /// Assistive affordability ratio for rental screening (TNT-04).
    /// </summary>
    public static bool MeetsAffordabilityPolicy(decimal monthlyIncome, decimal monthlyRent, decimal minIncomeToRentRatio = 2.5m) =>
        monthlyRent > 0 && monthlyIncome >= monthlyRent * minIncomeToRentRatio;
}
