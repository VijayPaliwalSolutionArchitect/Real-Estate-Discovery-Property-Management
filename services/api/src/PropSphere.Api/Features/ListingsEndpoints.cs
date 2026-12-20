using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record CreateListingRequest(
    Guid? ExistingPropertyId,
    UnitKind UnitKind,
    ListingIntent Intent,
    string Title,
    string Description,
    decimal PriceAmount,
    PriceBasis PriceBasis,
    decimal AreaSqFt,
    AreaBasis AreaBasis,
    decimal? LoadingPercent,
    short? Bedrooms,
    short? Bathrooms,
    double Latitude,
    double Longitude,
    string AddressLine1,
    string City,
    string StateCode,
    string PostalCode,
    string? BrokerageTerms);

public sealed record ListingSummaryDto(
    Guid Id,
    Guid PropertyId,
    string Title,
    ListingIntent Intent,
    ListingStatus Status,
    decimal PriceAmount,
    string CurrencyCode,
    PriceBasis PriceBasis,
    decimal? AreaSqFt,
    AreaBasis? AreaBasis,
    short? Bedrooms,
    string City,
    bool IsVerified,
    bool IsPromoted,
    int DuplicateAgentCount,
    DateTimeOffset ExpiresAt);

/// <summary>
/// Vertical slice for Property & Listing Registry + Marketplace Search (LST-01..07, MKT-02).
/// </summary>
public static class ListingsEndpoints
{
    public static RouteGroupBuilder MapListingsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/listings")
            .WithTags("Listings");

        group.MapGet("/", SearchListingsAsync)
            .WithName("SearchListings")
            .Produces<object>(StatusCodes.Status200OK);

        group.MapPost("/", CreateListingAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CreateListing")
            .Produces<ListingSummaryDto>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status422UnprocessableEntity);

        group.MapPost("/{id:guid}/confirm-availability", ConfirmAvailabilityAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("ConfirmListingAvailability")
            .Produces<object>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return group;
    }

    private static async Task<IResult> SearchListingsAsync(
        AppDbContext db,
        ListingIntent? intent,
        string? city,
        decimal? maxPrice,
        short? minBedrooms,
        Guid? cursor,
        int limit = 20,
        CancellationToken ct = default)
    {
        limit = Math.Clamp(limit, 1, 50);
        var now = DateTimeOffset.UtcNow;

        var query = db.Listings
            .AsNoTracking()
            .Include(l => l.Property!)
                .ThenInclude(p => p.Address)
            .Include(l => l.Property!)
                .ThenInclude(p => p.Verifications)
            .Where(l => l.Status == ListingStatus.Active && l.ExpiresAt > now);

        if (intent is not null)
            query = query.Where(l => l.Intent == intent);
        if (!string.IsNullOrWhiteSpace(city))
            query = query.Where(l => l.Property!.Address != null && EF.Functions.ILike(l.Property.Address.City, city));
        if (maxPrice is > 0)
            query = query.Where(l => l.PriceAmount <= maxPrice);
        if (minBedrooms is >= 0)
            query = query.Where(l => l.Property!.Bedrooms >= minBedrooms);
        if (cursor is not null)
            query = query.Where(l => l.Id.CompareTo(cursor.Value) > 0);

        var items = await query
            .OrderByDescending(l => l.FreshnessScore)
            .ThenBy(l => l.Id)
            .Take(limit + 1)
            .ToListAsync(ct);

        var hasMore = items.Count > limit;
        var page = items.Take(limit).Select(l => new ListingSummaryDto(
            l.Id,
            l.PropertyId,
            l.Title,
            l.Intent,
            l.Status,
            l.PriceAmount,
            l.CurrencyCode,
            l.PriceBasis,
            l.Property?.AreaSqFt,
            l.Property?.AreaBasis,
            l.Property?.Bedrooms,
            l.Property?.Address?.City ?? string.Empty,
            l.Property?.Verifications.Any(v => v.IsCurrentlyValid(now)) ?? false,
            l.IsPromoted,
            l.DuplicateClusterId is null ? 0 : 1,
            l.ExpiresAt)).ToList();

        var nextCursor = hasMore ? page[^1].Id : (Guid?)null;
        return Results.Ok(new { items = page, nextCursor, hasMore });
    }

    private static async Task<IResult> CreateListingAsync(
        CreateListingRequest req,
        AppDbContext db,
        TenantContext tenant,
        MarketProfile market,
        CancellationToken ct)
    {
        if (tenant.OrgId is null or { } && tenant.OrgId == Guid.Empty)
        {
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);
        }

        // TRUST-05: Fair-housing copy classifier runs before any DB write
        var fairHousing = FairHousingGuard.EvaluateCopy(req.Title, req.Description);
        if (!fairHousing.IsAllowed)
        {
            return Results.Problem(
                title: "Fair-housing policy violation",
                detail: fairHousing.Reason,
                statusCode: StatusCodes.Status422UnprocessableEntity,
                extensions: new Dictionary<string, object?> { ["flaggedTerms"] = fairHousing.FlaggedTerms });
        }

        var orgId = tenant.OrgId!.Value;
        Property property;

        if (req.ExistingPropertyId is { } existingId)
        {
            property = await db.Properties.Include(p => p.Address).FirstOrDefaultAsync(p => p.Id == existingId, ct)
                ?? throw new KeyNotFoundException($"Property {existingId} not found.");
        }
        else
        {
            property = new Property
            {
                OrgId = orgId,
                MarketCode = market.MarketCode,
                UnitKind = req.UnitKind,
                Bedrooms = req.Bedrooms,
                Bathrooms = req.Bathrooms,
                GeoPoint = new Point(req.Longitude, req.Latitude) { SRID = 4326 },
                Address = new PropertyAddress
                {
                    OrgId = orgId,
                    AddressLine1 = req.AddressLine1,
                    City = req.City,
                    StateCode = req.StateCode,
                    PostalCode = req.PostalCode,
                    NormalizedHash = $"{req.City.Trim().ToLowerInvariant()}:{req.PostalCode.Trim()}:{req.AddressLine1.Trim().ToLowerInvariant()}"
                }
            };
            property.SetArea(req.AreaSqFt, req.AreaBasis, req.LoadingPercent);
            db.Properties.Add(property);
        }

        var listing = new Listing
        {
            OrgId = orgId,
            PropertyId = property.Id,
            Intent = req.Intent,
            Title = req.Title.Trim(),
            Description = req.Description.Trim(),
            BrokerageTerms = req.BrokerageTerms
        };
        listing.SetPrice(req.PriceAmount, req.PriceBasis, market.CurrencyCode);
        listing.ConfirmAvailability(market, DateTimeOffset.UtcNow);
        listing.TransitionTo(ListingStatus.PendingVerification, tenant.UserId, "INITIAL_SUBMISSION");

        db.Listings.Add(listing);

        // PLT-02: Transactional outbox event in the same DB transaction
        db.OutboxEvents.Add(new EventOutbox
        {
            OrgId = orgId,
            EventType = "listing.created",
            AggregateId = listing.Id,
            PayloadJson = JsonSerializer.Serialize(new { listing.Id, listing.PropertyId, listing.Intent, listing.PriceAmount })
        });

        await db.SaveChangesAsync(ct);

        var dto = new ListingSummaryDto(
            listing.Id,
            listing.PropertyId,
            listing.Title,
            listing.Intent,
            listing.Status,
            listing.PriceAmount,
            listing.CurrencyCode,
            listing.PriceBasis,
            property.AreaSqFt,
            property.AreaBasis,
            property.Bedrooms,
            property.Address?.City ?? req.City,
            false,
            listing.IsPromoted,
            0,
            listing.ExpiresAt);

        return Results.Created($"/api/v1/listings/{listing.Id}", dto);
    }

    private static async Task<IResult> ConfirmAvailabilityAsync(
        Guid id,
        AppDbContext db,
        MarketProfile market,
        TenantContext tenant,
        CancellationToken ct)
    {
        var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (listing is null)
        {
            return Results.Problem(title: "Listing not found", statusCode: StatusCodes.Status404NotFound);
        }

        var now = DateTimeOffset.UtcNow;
        listing.ConfirmAvailability(market, now);

        db.OutboxEvents.Add(new EventOutbox
        {
            OrgId = listing.OrgId,
            EventType = "listing.availability_confirmed",
            AggregateId = listing.Id,
            PayloadJson = JsonSerializer.Serialize(new { listing.Id, listing.ExpiresAt, ConfirmedBy = tenant.UserId })
        });

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { listing.Id, listing.Status, listing.ExpiresAt, listing.FreshnessScore });
    }
}
