using NetTopologySuite.Geometries;

namespace PropSphere.Api.Domain;

public enum UnitKind
{
    Apartment,
    Villa,
    IndependentHouse,
    Plot,
    CommercialOffice,
    Retail,
    Warehouse,
    PgBed
}

public enum ListingIntent
{
    Sale,
    Rent,
    LeaseCommercial,
    Pg
}

public enum PriceBasis
{
    Total,
    PerMonth,
    PerSqFt,
    PerBed
}

/// <summary>
/// Listing lifecycle state machine (§5.3).
/// </summary>
public enum ListingStatus
{
    Draft,
    PendingVerification,
    Active,
    UnderOffer,
    ClosedSold,
    ClosedRented,
    Archived,
    Withdrawn,
    Expired,
    Rejected,
    Suspended
}

public enum VerificationLevel
{
    None,
    Identity,
    Ownership,
    SiteVerified
}

/// <summary>
/// Base contract for all multi-tenant org-scoped entities (§8.4, PLT-05).
/// </summary>
public interface IOrgScoped
{
    Guid OrgId { get; }
}

/// <summary>
/// Physical property entity (§5.1).
/// Exists once per physical unit/parcel; never deleted, only archived.
/// Multiple concurrent or historical Listings may reference the same Property.
/// </summary>
public sealed class Property : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public string MarketCode { get; init; } = "IN";
    public Guid? ProjectId { get; set; }
    public Guid? BuildingId { get; set; }
    public UnitKind UnitKind { get; set; }

    public decimal? AreaSqFt { get; private set; }
    public AreaBasis? AreaBasis { get; private set; }
    public decimal? LoadingPercent { get; private set; }

    public short? Bedrooms { get; set; }
    public short? Bathrooms { get; set; }
    public short? FloorNumber { get; set; }
    public string? Facing { get; set; }
    public string AttributesJson { get; set; } = "{}";

    public Point GeoPoint { get; set; } = new Point(0, 0) { SRID = 4326 };
    public decimal GeocodeConfidence { get; set; } = 1.000m;
    public bool IsArchived { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public PropertyAddress? Address { get; set; }
    public ICollection<PropertyVerification> Verifications { get; init; } = [];
    public ICollection<PropertyMedia> Media { get; init; } = [];
    public ICollection<Listing> Listings { get; init; } = [];

    /// <summary>
    /// Enforces §5.4 / §10 invariant: AreaBasis must always accompany AreaSqFt.
    /// </summary>
    public void SetArea(decimal areaSqFt, AreaBasis basis, decimal? loadingPercent = null)
    {
        if (areaSqFt <= 0)
            throw new ArgumentOutOfRangeException(nameof(areaSqFt), "Area must be greater than zero.");
        if (loadingPercent is < 0 or > 80)
            throw new ArgumentOutOfRangeException(nameof(loadingPercent), "Loading percent must be between 0 and 80.");

        AreaSqFt = decimal.Round(areaSqFt, 2);
        AreaBasis = basis;
        LoadingPercent = loadingPercent;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class PropertyAddress : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public Guid? LocalityId { get; set; }
    public required string AddressLine1 { get; set; }
    public string? AddressLine2 { get; set; }
    public required string City { get; set; }
    public required string StateCode { get; set; }
    public required string PostalCode { get; set; }
    public required string NormalizedHash { get; set; }
}

/// <summary>
/// Evidence-backed verification record. Per §3.2 & TRUST-01, verified badges expire
/// and must auto-hide when ExpiresAt <= UtcNow.
/// </summary>
public sealed class PropertyVerification : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public VerificationLevel Level { get; set; }
    public required string EvidenceSummary { get; set; }
    public Guid? VerifiedByUserId { get; set; }
    public DateTimeOffset VerifiedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }

    public bool IsCurrentlyValid(DateTimeOffset utcNow) =>
        Level != VerificationLevel.None && ExpiresAt > utcNow;
}

public sealed class PropertyMedia : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public required string StorageKey { get; set; }
    public string MediaKind { get; set; } = "PHOTO";
    public required string AltText { get; set; }
    public int SortOrder { get; set; }
    public bool ExifStripped { get; set; }
    public string AvScanStatus { get; set; } = "PENDING";
    public string? PerceptualHash { get; set; }
    public bool IsAiStaged { get; set; } // MED-05: On-image disclosure required
    public string? Blurhash { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Commercial offer about a Property (§5.1).
/// Enforces price > 0, explicit state transitions, and freshness expiry.
/// </summary>
public sealed class Listing : IOrgScoped
{
    private static readonly IReadOnlyDictionary<ListingStatus, ListingStatus[]> AllowedTransitions =
        new Dictionary<ListingStatus, ListingStatus[]>
        {
            [ListingStatus.Draft] = [ListingStatus.PendingVerification, ListingStatus.Withdrawn],
            [ListingStatus.PendingVerification] = [ListingStatus.Active, ListingStatus.Rejected, ListingStatus.Withdrawn],
            [ListingStatus.Active] = [ListingStatus.UnderOffer, ListingStatus.Expired, ListingStatus.Withdrawn, ListingStatus.Suspended, ListingStatus.ClosedSold, ListingStatus.ClosedRented],
            [ListingStatus.UnderOffer] = [ListingStatus.Active, ListingStatus.ClosedSold, ListingStatus.ClosedRented, ListingStatus.Withdrawn],
            [ListingStatus.Expired] = [ListingStatus.PendingVerification, ListingStatus.Active, ListingStatus.Archived],
            [ListingStatus.Rejected] = [ListingStatus.Draft, ListingStatus.PendingVerification, ListingStatus.Archived],
            [ListingStatus.Suspended] = [ListingStatus.PendingVerification, ListingStatus.Archived],
            [ListingStatus.ClosedSold] = [ListingStatus.Archived],
            [ListingStatus.ClosedRented] = [ListingStatus.Archived],
            [ListingStatus.Withdrawn] = [ListingStatus.Draft, ListingStatus.Archived],
            [ListingStatus.Archived] = []
        };

    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid PropertyId { get; init; }
    public Guid? DuplicateClusterId { get; set; }
    public ListingIntent Intent { get; set; }
    public ListingStatus Status { get; private set; } = ListingStatus.Draft;
    public required string Title { get; set; }
    public required string Description { get; set; }

    public decimal PriceAmount { get; private set; }
    public string CurrencyCode { get; set; } = "INR";
    public PriceBasis PriceBasis { get; set; }
    public string? BrokerageTerms { get; set; }
    public string ChargesIncludedJson { get; set; } = "{}";

    public bool IsPromoted { get; set; } // BIZ-04: Never hides verification status
    public decimal FreshnessScore { get; set; } = 1.000m;
    public DateTimeOffset LastConfirmedAt { get; private set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; private set; } = DateTimeOffset.UtcNow.AddDays(30);
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public Property? Property { get; set; }
    public ICollection<ListingVersion> Versions { get; init; } = [];
    public ICollection<ListingStatusEvent> StatusEvents { get; init; } = [];

    /// <summary>
    /// Enforces §10 invariant: listing price > 0.
    /// </summary>
    public void SetPrice(decimal amount, PriceBasis basis, string currencyCode = "INR")
    {
        if (amount <= 0)
            throw new ArgumentOutOfRangeException(nameof(amount), "Listing price must be strictly positive.");

        PriceAmount = decimal.Round(amount, 4);
        PriceBasis = basis;
        CurrencyCode = currencyCode;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    /// <summary>
    /// Transitions listing status according to §5.3 state machine.
    /// </summary>
    public ListingStatusEvent TransitionTo(ListingStatus nextStatus, Guid? actorUserId, string? reasonCode = null)
    {
        if (!AllowedTransitions.TryGetValue(Status, out var validNext) || !validNext.Contains(nextStatus))
        {
            throw new InvalidOperationException($"Invalid listing status transition from {Status} to {nextStatus}.");
        }

        var ev = new ListingStatusEvent
        {
            OrgId = OrgId,
            ListingId = Id,
            FromStatus = Status.ToString(),
            ToStatus = nextStatus.ToString(),
            ActorUserId = actorUserId,
            ReasonCode = reasonCode
        };

        Status = nextStatus;
        UpdatedAt = DateTimeOffset.UtcNow;
        StatusEvents.Add(ev);
        return ev;
    }

    /// <summary>
    /// Re-confirms listing availability and resets expiry cadence per MarketProfile (LST-07).
    /// </summary>
    public void ConfirmAvailability(MarketProfile market, DateTimeOffset utcNow)
    {
        var cadenceDays = Intent == ListingIntent.Rent || Intent == ListingIntent.Pg
            ? market.RentExpiryDays
            : market.SaleExpiryDays;

        LastConfirmedAt = utcNow;
        ExpiresAt = utcNow.AddDays(cadenceDays);
        FreshnessScore = 1.000m;
        UpdatedAt = utcNow;

        if (Status == ListingStatus.Expired)
        {
            TransitionTo(ListingStatus.Active, null, "AVAILABILITY_RECONFIRMED");
        }
    }
}

public sealed class ListingVersion : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ListingId { get; init; }
    public int VersionNumber { get; init; }
    public decimal PriceAmount { get; init; }
    public required string Status { get; init; }
    public required string SnapshotJson { get; init; }
    public Guid? ChangedByUserId { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

public sealed class ListingStatusEvent : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ListingId { get; init; }
    public string? FromStatus { get; init; }
    public required string ToStatus { get; init; }
    public string? ReasonCode { get; init; }
    public Guid? ActorUserId { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
