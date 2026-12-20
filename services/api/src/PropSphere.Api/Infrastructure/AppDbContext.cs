using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using PropSphere.Api.Domain;

namespace PropSphere.Api.Infrastructure;

/// <summary>
/// Per-request tenant context resolved from BFF-validated claims (§8.3, §8.4).
/// </summary>
public sealed class TenantContext
{
    public Guid? OrgId { get; set; }
    public Guid? UserId { get; set; }
    public string MarketCode { get; set; } = "IN";
}

/// <summary>
/// EF Core interceptor that sets `SET LOCAL app.org_id` on every opened DB connection
/// so PostgreSQL Row-Level Security (RLS) acts as a second wall behind EF query filters (§8.2, PLT-05).
/// </summary>
public sealed class RlsSessionInterceptor(TenantContext tenantContext) : DbConnectionInterceptor
{
    public override async Task ConnectionOpenedAsync(
        DbConnection connection,
        ConnectionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        if (tenantContext.OrgId is { } orgId)
        {
            await using var cmd = connection.CreateCommand();
            cmd.CommandText = "SELECT set_config('app.org_id', @orgId, true);";
            var param = cmd.CreateParameter();
            param.ParameterName = "@orgId";
            param.Value = orgId.ToString();
            cmd.Parameters.Add(param);
            await cmd.ExecuteNonQueryAsync(cancellationToken);
        }
    }
}

/// <summary>
/// EF Core 10 DbContext with named org-isolation query filters (PLT-05) and snake_case mapping.
/// </summary>
public sealed class AppDbContext(
    DbContextOptions<AppDbContext> options,
    TenantContext tenantContext) : DbContext(options)
{
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<PropertyAddress> PropertyAddresses => Set<PropertyAddress>();
    public DbSet<PropertyVerification> PropertyVerifications => Set<PropertyVerification>();
    public DbSet<PropertyMedia> PropertyMedia => Set<PropertyMedia>();
    public DbSet<Listing> Listings => Set<Listing>();
    public DbSet<ListingVersion> ListingVersions => Set<ListingVersion>();
    public DbSet<ListingStatusEvent> ListingStatusEvents => Set<ListingStatusEvent>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<VerificationTask> VerificationTasks => Set<VerificationTask>();
    public DbSet<Plan> Plans => Set<Plan>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<Lease> Leases => Set<Lease>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<LedgerEntry> LedgerEntries => Set<LedgerEntry>();
    public DbSet<Vendor> Vendors => Set<Vendor>();
    public DbSet<MaintenanceTicket> MaintenanceTickets => Set<MaintenanceTicket>();
    public DbSet<TrustAccount> TrustAccounts => Set<TrustAccount>();
    public DbSet<Deposit> Deposits => Set<Deposit>();
    public DbSet<VisitorPass> VisitorPasses => Set<VisitorPass>();
    public DbSet<AppUser> AppUsers => Set<AppUser>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<PaymentWebhookEvent> PaymentWebhookEvents => Set<PaymentWebhookEvent>();
    public DbSet<Offer> Offers => Set<Offer>();
    public DbSet<RentalApplication> RentalApplications => Set<RentalApplication>();
    public DbSet<AdverseActionNotice> AdverseActionNotices => Set<AdverseActionNotice>();
    public DbSet<Inspection> Inspections => Set<Inspection>();
    public DbSet<Payout> Payouts => Set<Payout>();
    public DbSet<DsarRequest> DsarRequests => Set<DsarRequest>();
    public DbSet<UnitAllotment> UnitAllotments => Set<UnitAllotment>();
    public DbSet<CompRecord> CompRecords => Set<CompRecord>();
    public DbSet<EventOutbox> OutboxEvents => Set<EventOutbox>();
    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        var isSqlite = Database.IsSqlite();

        modelBuilder.Entity<Property>(e =>
        {
            e.ToTable("property");
            e.HasKey(x => x.Id);
            if (isSqlite)
            {
                // Dev-only SQLite toggle: store Point as "lon,lat" string instead of PostGIS geography
                e.Property(x => x.GeoPoint).HasConversion(
                    p => $"{p.X},{p.Y}",
                    s => ParseSqlitePoint(s));
            }
            else
            {
                e.Property(x => x.GeoPoint).HasColumnType("geography(Point, 4326)");
            }
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<PropertyAddress>(e =>
        {
            e.ToTable("property_address");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<PropertyVerification>(e =>
        {
            e.ToTable("property_verification");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<PropertyMedia>(e =>
        {
            e.ToTable("property_media");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Listing>(e =>
        {
            e.ToTable("listing");
            e.HasKey(x => x.Id);
            e.Property(x => x.PriceAmount).HasPrecision(19, 4);
            // Public ACTIVE listings are readable across orgs; draft/non-active remain org-isolated.
            e.HasQueryFilter("OrgIsolation", x =>
                x.Status == ListingStatus.Active ||
                tenantContext.OrgId == null ||
                x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<ListingVersion>(e =>
        {
            e.ToTable("listing_version");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<ListingStatusEvent>(e =>
        {
            e.ToTable("listing_status_event");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Lead>(e =>
        {
            e.ToTable("lead");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<VerificationTask>(e =>
        {
            e.ToTable("verification_task");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Plan>(e =>
        {
            e.ToTable("plan");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<Subscription>(e =>
        {
            e.ToTable("subscription");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Lease>(e =>
        {
            e.ToTable("lease");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Invoice>(e =>
        {
            e.ToTable("invoice");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<LedgerEntry>(e =>
        {
            e.ToTable("ledger_entry");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Vendor>(e =>
        {
            e.ToTable("vendor");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<MaintenanceTicket>(e =>
        {
            e.ToTable("maintenance_ticket");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<TrustAccount>(e =>
        {
            e.ToTable("trust_account");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Deposit>(e =>
        {
            e.ToTable("deposit");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<VisitorPass>(e =>
        {
            e.ToTable("visitor_pass");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<AppUser>(e =>
        {
            e.ToTable("app_user");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.ToTable("refresh_token");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<PaymentWebhookEvent>(e =>
        {
            e.ToTable("payment_webhook_event");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.Provider, x.ExternalEventId }).IsUnique();
        });

        modelBuilder.Entity<Offer>(e =>
        {
            e.ToTable("offer");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<RentalApplication>(e =>
        {
            e.ToTable("rental_application");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<AdverseActionNotice>(e =>
        {
            e.ToTable("adverse_action_notice");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Inspection>(e =>
        {
            e.ToTable("inspection");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<Payout>(e =>
        {
            e.ToTable("payout");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<DsarRequest>(e =>
        {
            e.ToTable("dsar_request");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<UnitAllotment>(e =>
        {
            e.ToTable("unit_allotment");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<CompRecord>(e =>
        {
            e.ToTable("comp_record");
            e.HasKey(x => x.Id);
            e.HasQueryFilter("OrgIsolation", x => tenantContext.OrgId == null || x.OrgId == tenantContext.OrgId);
        });

        modelBuilder.Entity<EventOutbox>(e =>
        {
            e.ToTable("event_outbox");
            e.HasKey(x => x.Id);
        });

        modelBuilder.Entity<IdempotencyRecord>(e =>
        {
            e.ToTable("idempotency_record");
            e.HasKey(x => new { x.OrgId, x.IdempotencyKey, x.RequestPath });
        });

        modelBuilder.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_log");
            e.HasKey(x => x.Id);
        });
    }

    private static NetTopologySuite.Geometries.Point ParseSqlitePoint(string value)
    {
        var parts = value.Split(',');
        if (parts.Length == 2 && double.TryParse(parts[0], out var x) && double.TryParse(parts[1], out var y))
        {
            return new NetTopologySuite.Geometries.Point(x, y) { SRID = 4326 };
        }
        return new NetTopologySuite.Geometries.Point(0, 0) { SRID = 4326 };
    }
}
