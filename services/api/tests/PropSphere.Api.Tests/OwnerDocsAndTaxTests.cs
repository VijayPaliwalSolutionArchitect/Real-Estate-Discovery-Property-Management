using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

public sealed class OwnerDocsAndTaxTests
{
    [Fact]
    public void DepreciationDeduction_ReducesByAgeAndNeverExceedsReplacementCost()
    {
        // ₹10,000 paint job with 5-year useful life after 2 years => 3/5 = ₹6,000
        Assert.Equal(6000m, OwnerAndTaxMath.CalculateDepreciatedDeduction(10000m, 5, 2));
        Assert.Equal(0m, OwnerAndTaxMath.CalculateDepreciatedDeduction(10000m, 5, 6));
    }

    [Fact]
    public void Payout_DualApprovalBlocksSameActor()
    {
        var actor = Guid.NewGuid();
        var payout = new Payout { OrgId = Guid.NewGuid(), GrossRent = 44000m, NetPayout = 40000m, InitiatedById = actor };

        Assert.Throws<InvalidOperationException>(() => payout.Approve(actor));

        payout.Approve(Guid.NewGuid());
        Assert.Equal("APPROVED", payout.Status);
    }

    [Fact]
    public void Tds194Ia_AppliesAboveFiftyLakhs()
    {
        Assert.Equal(0m, OwnerAndTaxMath.CalculateTds194Ia(4_900_000m));
        Assert.Equal(100_000m, OwnerAndTaxMath.CalculateTds194Ia(10_000_000m));
    }
}
