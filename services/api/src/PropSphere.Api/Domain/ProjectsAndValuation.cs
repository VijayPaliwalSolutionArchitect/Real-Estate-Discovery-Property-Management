namespace PropSphere.Api.Domain;

public sealed class UnitAllotment : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ProjectId { get; init; }
    public required string UnitCode { get; set; }
    public required string BuyerName { get; set; }
    public decimal QuotedTotal { get; set; }
    public string Status { get; set; } = "ALLOTTED";
    public DateTimeOffset AllottedAt { get; init; } = DateTimeOffset.UtcNow;
}

public sealed class CompRecord : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid? LocalityId { get; set; }
    public decimal AreaSqFt { get; set; }
    public AreaBasis AreaBasis { get; set; }
    public decimal ClosedPrice { get; set; }
    public required string Provenance { get; set; }
    public decimal Confidence { get; set; } = 0.900m;
    public DateOnly ClosedAt { get; set; }
}

/// <summary>
/// Developer Price Sheet & AVM Valuation Engine (PRJ-03, VAL-01..02).
/// </summary>
public static class ProjectsAndValuationMath
{
    /// <summary>
    /// Computes an effective-dated developer unit quote (PRJ-03).
    /// </summary>
    public static decimal ComputeUnitQuote(
        decimal carpetAreaSqFt,
        decimal baseRatePerSqFt,
        int floorNumber,
        decimal floorRisePerFloor,
        decimal plcAmount,
        decimal parkingAmount,
        decimal gstPercent = 5.0m)
    {
        if (carpetAreaSqFt <= 0 || baseRatePerSqFt <= 0)
            throw new ArgumentOutOfRangeException(nameof(carpetAreaSqFt));

        var baseValue = carpetAreaSqFt * (baseRatePerSqFt + Math.Max(0, floorNumber) * floorRisePerFloor);
        var subtotal = baseValue + plcAmount + parkingAmount;
        var gst = subtotal * (gstPercent / 100m);
        return decimal.Round(subtotal + gst, 2, MidpointRounding.AwayFromZero);
    }

    /// <summary>
    /// VAL-02: AVM is disabled below minimum verified comp threshold (default 5)
    /// and only normalizes comps with identical AreaBasis (§5.4).
    /// </summary>
    public static (bool Enabled, decimal? EstimatedValue, string Message) EstimateAvm(
        decimal targetAreaSqFt,
        AreaBasis targetBasis,
        IReadOnlyCollection<CompRecord> comps,
        int minCompThreshold = 5)
    {
        var matching = comps.Where(c => c.AreaBasis == targetBasis && c.AreaSqFt > 0).ToList();
        if (matching.Count < minCompThreshold)
        {
            return (false, null, $"AVM disabled: requires at least {minCompThreshold} verified {targetBasis} comps (found {matching.Count}).");
        }

        var avgRate = matching.Average(c => c.ClosedPrice / c.AreaSqFt);
        var estimate = decimal.Round(avgRate * targetAreaSqFt, 2, MidpointRounding.AwayFromZero);
        return (true, estimate, "Indicative AVM from verified comps; not a formal appraisal (VAL-02).");
    }
}
