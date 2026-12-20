using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

public sealed class ProjectsAndValuationTests
{
    [Fact]
    public void UnitQuote_IncludesFloorRisePlcParkingAndGst()
    {
        var quote = ProjectsAndValuationMath.ComputeUnitQuote(
            carpetAreaSqFt: 1000m,
            baseRatePerSqFt: 10000m,
            floorNumber: 5,
            floorRisePerFloor: 100m,
            plcAmount: 200000m,
            parkingAmount: 300000m,
            gstPercent: 5.0m);

        // (1000 * 10500) + 200000 + 300000 = 11,000,000 + 5% GST = 11,550,000
        Assert.Equal(11_550_000.00m, quote);
    }

    [Fact]
    public void Avm_DisablesBelowThresholdAndUsesMatchingBasisOnly()
    {
        var orgId = Guid.NewGuid();
        var comps = Enumerable.Range(1, 3).Select(_ => new CompRecord
        {
            OrgId = orgId,
            AreaSqFt = 1000m,
            AreaBasis = AreaBasis.Carpet,
            ClosedPrice = 12_000_000m,
            Provenance = "Registered Sale Deed"
        }).ToList();

        // Below threshold (3 < 5)
        var disabled = ProjectsAndValuationMath.EstimateAvm(1200m, AreaBasis.Carpet, comps);
        Assert.False(disabled.Enabled);
        Assert.Null(disabled.EstimatedValue);

        // Add 2 more matching comps -> 5 total
        comps.AddRange(Enumerable.Range(1, 2).Select(_ => new CompRecord
        {
            OrgId = orgId,
            AreaSqFt = 1000m,
            AreaBasis = AreaBasis.Carpet,
            ClosedPrice = 12_000_000m,
            Provenance = "Registered Sale Deed"
        }));

        var enabled = ProjectsAndValuationMath.EstimateAvm(1200m, AreaBasis.Carpet, comps);
        Assert.True(enabled.Enabled);
        Assert.Equal(14_400_000.00m, enabled.EstimatedValue);
    }
}
