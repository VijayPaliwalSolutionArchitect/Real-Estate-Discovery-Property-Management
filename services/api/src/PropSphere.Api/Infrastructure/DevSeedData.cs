using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using PropSphere.Api.Domain;

namespace PropSphere.Api.Infrastructure;

/// <summary>
/// Idempotent local development seeder (runs when DatabaseProvider=Sqlite and DB is empty).
/// Populates realistic India-first marketplace, lease, and trust data without touching production Postgres.
/// </summary>
public static class DevSeedData
{
    public static async Task SeedIfEmptyAsync(AppDbContext db, CancellationToken ct = default)
    {
        if (await db.Listings.IgnoreQueryFilters().AnyAsync(ct))
            return;

        var orgId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var now = DateTimeOffset.UtcNow;

        var prop1 = new Property
        {
            Id = Guid.Parse("22222222-2222-2222-2222-222222222201"),
            OrgId = orgId,
            UnitKind = UnitKind.Apartment,
            Bedrooms = 2,
            Bathrooms = 2,
            GeoPoint = new Point(77.6408, 12.9784) { SRID = 4326 },
            Address = new PropertyAddress
            {
                OrgId = orgId,
                AddressLine1 = "100 Feet Road, HAL 2nd Stage",
                City = "Bengaluru",
                StateCode = "KA",
                PostalCode = "560038",
                NormalizedHash = "bengaluru:560038:100feetroad"
            }
        };
        prop1.SetArea(1080m, AreaBasis.Carpet, 21m);

        var listing1 = new Listing
        {
            Id = Guid.Parse("33333333-3333-3333-3333-333333333301"),
            OrgId = orgId,
            PropertyId = prop1.Id,
            Intent = ListingIntent.Rent,
            Title = "Sunlit 2 BHK near Indiranagar 100ft Road Metro",
            Description = "Corner apartment on 4th floor with covered parking and 24x7 water supply.",
            BrokerageTerms = "15 days rent"
        };
        listing1.SetPrice(44000m, PriceBasis.PerMonth, "INR");
        listing1.ConfirmAvailability(MarketProfile.IndiaDefault, now);
        listing1.TransitionTo(ListingStatus.PendingVerification, null, "DEV_SEED");
        listing1.TransitionTo(ListingStatus.Active, null, "DEV_SEED");

        db.Properties.Add(prop1);
        db.Listings.Add(listing1);

        db.PropertyVerifications.Add(new PropertyVerification
        {
            OrgId = orgId,
            PropertyId = prop1.Id,
            Level = VerificationLevel.SiteVerified,
            EvidenceSummary = "Physical site inspection + utility bill verified.",
            ExpiresAt = now.AddDays(30)
        });

        db.Plans.AddRange(
            new Plan { Code = "IN_FREE_OWNER", Name = "Owner Free", MonthlyPrice = 0m, MaxListings = 2, MaxSeats = 1, FeaturedCredits = 0 },
            new Plan { Code = "IN_AGENT_PRO", Name = "Agent Pro", MonthlyPrice = 2999m, MaxListings = 25, MaxSeats = 5, FeaturedCredits = 10 }
        );

        db.TrustAccounts.Add(new TrustAccount
        {
            OrgId = orgId,
            AccountName = "PropSphere Client Escrow A/C",
            AccountKind = BankAccountKind.TrustClient,
            BankRefMasked = "HDFC-XXXX-8821",
            Balance = 0m
        });

        await db.SaveChangesAsync(ct);
    }
}
