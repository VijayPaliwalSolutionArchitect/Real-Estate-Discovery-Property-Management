using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

public sealed class DealsAndScreeningTests
{
    [Fact]
    public void FinanceMath_ComputesAccurateMonthlyEmi()
    {
        // ₹50,00,000 at 8.5% for 20 years = ₹43,391.16
        var emi = FinanceMath.CalculateMonthlyEmi(5_000_000m, 8.5m, 20);
        Assert.InRange(emi, 43390m, 43392m);
    }

    [Fact]
    public void RentalApplication_BlocksRawAadhaarNumbers()
    {
        Assert.True(RentalApplication.ContainsRawAadhaar("1234 5678 9012"));
        Assert.True(RentalApplication.ContainsRawAadhaar("123456789012"));
        Assert.False(RentalApplication.ContainsRawAadhaar("digilocker_tok_98f2a1"));
    }

    [Fact]
    public void AffordabilityPolicy_ChecksIncomeToRentRatio()
    {
        Assert.True(FinanceMath.MeetsAffordabilityPolicy(110_000m, 44_000m));
        Assert.False(FinanceMath.MeetsAffordabilityPolicy(80_000m, 44_000m));
    }
}
