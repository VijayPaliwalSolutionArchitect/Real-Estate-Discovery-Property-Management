namespace PropSphere.Api.Domain;

/// <summary>
/// Canonical area measurement basis (§5.4).
/// Price-per-area comparisons must only compare identical bases (never Carpet vs Super Built-Up).
/// </summary>
public enum AreaBasis
{
    Carpet,
    BuiltUp,
    SuperBuiltUp,
    Plot
}

/// <summary>
/// Supported display area units per market (§5.4).
/// Canonical storage is always square feet (decimal(12,2)).
/// </summary>
public enum DisplayAreaUnit
{
    SqFt,
    SqMt,
    SqYd,
    Acre,
    Hectare
}

/// <summary>
/// Market-config-driven compliance & formatting profile (§3.1, CMP-01).
/// Never hard-code market rules in business logic; inject the active MarketProfile.
/// </summary>
public sealed record MarketProfile
{
    public required string MarketCode { get; init; }
    public required string Name { get; init; }
    public required string CurrencyCode { get; init; }
    public required DisplayAreaUnit PreferredAreaUnit { get; init; }
    public required string Timezone { get; init; }
    public int SaleExpiryDays { get; init; } = 30;
    public int RentExpiryDays { get; init; } = 14;
    public bool RequiresRera { get; init; } = true;
    public bool DisplayCarpetAreaProminently { get; init; } = true;
    public bool ProhibitRawAadhaarStorage { get; init; } = true;
    public bool IsActive { get; init; }

    /// <summary>
    /// India (Phase 1) default market profile.
    /// </summary>
    public static MarketProfile IndiaDefault => new()
    {
        MarketCode = "IN",
        Name = "India",
        CurrencyCode = "INR",
        PreferredAreaUnit = DisplayAreaUnit.SqFt,
        Timezone = "Asia/Kolkata",
        SaleExpiryDays = 30,
        RentExpiryDays = 14,
        RequiresRera = true,
        DisplayCarpetAreaProminently = true,
        ProhibitRawAadhaarStorage = true,
        IsActive = true
    };

    /// <summary>
    /// Converts canonical square feet into the target display unit.
    /// </summary>
    public static decimal ConvertFromSqFt(decimal areaSqFt, DisplayAreaUnit targetUnit)
    {
        if (areaSqFt < 0)
            throw new ArgumentOutOfRangeException(nameof(areaSqFt), "Area cannot be negative.");

        return targetUnit switch
        {
            DisplayAreaUnit.SqFt => decimal.Round(areaSqFt, 2),
            DisplayAreaUnit.SqMt => decimal.Round(areaSqFt * 0.09290304m, 2),
            DisplayAreaUnit.SqYd => decimal.Round(areaSqFt / 9m, 2),
            DisplayAreaUnit.Acre => decimal.Round(areaSqFt / 43560m, 4),
            DisplayAreaUnit.Hectare => decimal.Round(areaSqFt * 0.000009290304m, 4),
            _ => throw new ArgumentOutOfRangeException(nameof(targetUnit))
        };
    }
}
