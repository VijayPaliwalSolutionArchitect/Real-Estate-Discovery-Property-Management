using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

/// <summary>
/// Domain invariant tests for Phase 1 (TST-01, TST-02, QA-02, QA-05).
/// </summary>
public sealed class DomainInvariantsTests
{
    [Fact]
    public void Listing_RejectsZeroOrNegativePrice()
    {
        var listing = new Listing { OrgId = Guid.NewGuid(), PropertyId = Guid.NewGuid(), Title = "2BHK", Description = "Test" };
        Assert.Throws<ArgumentOutOfRangeException>(() => listing.SetPrice(0m, PriceBasis.Total));
        Assert.Throws<ArgumentOutOfRangeException>(() => listing.SetPrice(-5000m, PriceBasis.PerMonth));
    }

    [Fact]
    public void Property_AlwaysRequiresAreaBasisWithArea()
    {
        var property = new Property { OrgId = Guid.NewGuid(), UnitKind = UnitKind.Apartment };
        property.SetArea(1150.5m, AreaBasis.Carpet, 22m);

        Assert.Equal(1150.50m, property.AreaSqFt);
        Assert.Equal(AreaBasis.Carpet, property.AreaBasis);
        Assert.Throws<ArgumentOutOfRangeException>(() => property.SetArea(0m, AreaBasis.Carpet));
    }

    [Fact]
    public void Listing_StateMachine_PreventsIllegalTransitionsAndSupportsReconfirmation()
    {
        var listing = new Listing { OrgId = Guid.NewGuid(), PropertyId = Guid.NewGuid(), Title = "2BHK", Description = "Clean" };
        listing.SetPrice(8500000m, PriceBasis.Total);

        // Cannot jump directly from Draft -> Active without verification
        Assert.Throws<InvalidOperationException>(() => listing.TransitionTo(ListingStatus.Active, null));

        listing.TransitionTo(ListingStatus.PendingVerification, null);
        listing.TransitionTo(ListingStatus.Active, null);
        listing.TransitionTo(ListingStatus.Expired, null);

        var now = DateTimeOffset.UtcNow;
        listing.ConfirmAvailability(MarketProfile.IndiaDefault, now);

        Assert.Equal(ListingStatus.Active, listing.Status);
        Assert.Equal(now.AddDays(30), listing.ExpiresAt);
    }

    [Theory]
    [InlineData("2 BHK Flat — No bachelors allowed", "Well ventilated")]
    [InlineData("3 BHK", "Only Hindus preferred in this society")]
    [InlineData("Studio", "No children allowed")]
    public void FairHousingGuard_BlocksDiscriminatoryCopy(string title, string description)
    {
        var result = FairHousingGuard.EvaluateCopy(title, description);
        Assert.False(result.IsAllowed);
        Assert.NotEmpty(result.FlaggedTerms);
    }

    [Fact]
    public void FairHousingGuard_AllowsNeutralPropertyCopy()
    {
        var result = FairHousingGuard.EvaluateCopy(
            "Spacious 2 BHK near Indiranagar Metro",
            "1,150 sq.ft. carpet area, covered parking, east-facing, 24x7 water supply.");
        Assert.True(result.IsAllowed);
        Assert.Empty(result.FlaggedTerms);
    }
}
