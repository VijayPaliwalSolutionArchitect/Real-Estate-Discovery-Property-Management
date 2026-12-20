using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

public sealed class OutboxAndExpiryTests
{
    [Fact]
    public void Listing_FreshnessScoreAndExpiry_ResetOnReconfirmation()
    {
        var listing = new Listing
        {
            OrgId = Guid.NewGuid(),
            PropertyId = Guid.NewGuid(),
            Intent = ListingIntent.Rent,
            Title = "2 BHK",
            Description = "Clean"
        };
        listing.SetPrice(42000m, PriceBasis.PerMonth);
        listing.TransitionTo(ListingStatus.PendingVerification, null);
        listing.TransitionTo(ListingStatus.Active, null);

        var now = DateTimeOffset.UtcNow;
        listing.ConfirmAvailability(MarketProfile.IndiaDefault, now);

        // Rent cadence in IndiaDefault is 14 days
        Assert.Equal(now.AddDays(14), listing.ExpiresAt);
        Assert.Equal(1.000m, listing.FreshnessScore);
    }
}
