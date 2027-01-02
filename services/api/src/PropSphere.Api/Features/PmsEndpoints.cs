using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record CreateLeaseRequest(
    Guid PropertyId,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal MonthlyRent,
    decimal SecurityDeposit);

public sealed record RunMonthlyRentRequest(DateOnly BillingMonth);

public sealed record CreateTicketRequest(
    Guid PropertyId,
    Guid? LeaseId,
    string Priority,
    string Summary,
    bool ConsentToEnter);

/// <summary>
/// Phase 2 PMS vertical slice (PMS-01..07, RCT-01..08, MNT-01..03).
/// </summary>
public static class PmsEndpoints
{
    public static RouteGroupBuilder MapPmsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/pms").WithTags("PMS");

        group.MapPost("/leases", CreateLeaseAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CreateLease");

        group.MapPost("/rent-run", RunMonthlyRentAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("RunMonthlyRent");

        group.MapPost("/maintenance/tickets", CreateMaintenanceTicketAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CreateMaintenanceTicket");

        return group;
    }

    private static async Task<IResult> CreateLeaseAsync(
        CreateLeaseRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        // §10 invariant: no overlapping active lease for the same unit
        var overlap = await db.Leases.AnyAsync(l =>
            l.PropertyId == req.PropertyId &&
            l.Status == LeaseStatus.Active &&
            l.StartDate <= req.EndDate &&
            l.EndDate >= req.StartDate, ct);

        if (overlap)
        {
            return Results.Problem(
                title: "Overlapping lease conflict",
                detail: "An active lease already exists for this property in the requested date range.",
                statusCode: StatusCodes.Status409Conflict);
        }

        var lease = new Lease
        {
            OrgId = tenant.OrgId.Value,
            PropertyId = req.PropertyId,
            StartDate = req.StartDate,
            EndDate = req.EndDate,
            MonthlyRent = req.MonthlyRent,
            SecurityDeposit = req.SecurityDeposit,
            Status = LeaseStatus.Active
        };

        db.Leases.Add(lease);
        db.OutboxEvents.Add(new EventOutbox
        {
            OrgId = tenant.OrgId.Value,
            EventType = "lease.activated",
            AggregateId = lease.Id,
            PayloadJson = JsonSerializer.Serialize(new { lease.Id, lease.PropertyId, lease.MonthlyRent })
        });

        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/pms/leases/{lease.Id}", lease);
    }

    private static async Task<IResult> RunMonthlyRentAsync(
        RunMonthlyRentRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var monthStart = new DateOnly(req.BillingMonth.Year, req.BillingMonth.Month, 1);
        var activeLeases = await db.Leases
            .Where(l =>
                l.OrgId == tenant.OrgId.Value &&
                l.Status == LeaseStatus.Active &&
                l.StartDate <= monthStart.AddMonths(1).AddDays(-1) &&
                l.EndDate >= monthStart)
            .ToListAsync(ct);

        var createdInvoices = 0;
        foreach (var lease in activeLeases)
        {
            // RCT-01 / QA-11: Idempotent monthly run — skip if invoice already exists for (lease, billingMonth)
            var exists = await db.Invoices.AnyAsync(i => i.LeaseId == lease.Id && i.BillingMonth == monthStart, ct);
            if (exists) continue;

            var amount = lease.StartDate.Year == monthStart.Year && lease.StartDate.Month == monthStart.Month && lease.StartDate.Day > 1
                ? RentMath.ProrateMonthlyRent(lease.MonthlyRent, lease.StartDate)
                : lease.MonthlyRent;

            var invoice = new Invoice
            {
                OrgId = lease.OrgId,
                LeaseId = lease.Id,
                InvoiceNumber = $"INV-{monthStart:yyyyMM}-{lease.Id.ToString("N")[..6].ToUpperInvariant()}",
                BillingMonth = monthStart,
                PrincipalAmount = amount,
                DueDate = monthStart.AddDays(4)
            };
            db.Invoices.Add(invoice);

            // ACC-01: Double-entry AR Debit + Rent Income Credit
            var journalId = Guid.NewGuid();
            db.LedgerEntries.AddRange(
                new LedgerEntry
                {
                    OrgId = lease.OrgId,
                    JournalId = journalId,
                    AccountCode = "1200_AR_RENT",
                    Debit = amount,
                    Credit = 0m,
                    ReferenceType = "Invoice",
                    ReferenceId = invoice.Id
                },
                new LedgerEntry
                {
                    OrgId = lease.OrgId,
                    JournalId = journalId,
                    AccountCode = "4000_RENT_INCOME",
                    Debit = 0m,
                    Credit = amount,
                    ReferenceType = "Invoice",
                    ReferenceId = invoice.Id
                });

            createdInvoices++;
        }

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { billingMonth = monthStart, createdInvoices });
    }

    private static async Task<IResult> CreateMaintenanceTicketAsync(
        CreateTicketRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var slaHours = req.Priority == "EMERGENCY" ? 2 : 24;
        var ticket = new MaintenanceTicket
        {
            OrgId = tenant.OrgId.Value,
            PropertyId = req.PropertyId,
            LeaseId = req.LeaseId,
            Priority = req.Priority,
            Summary = req.Summary.Trim(),
            ConsentToEnter = req.ConsentToEnter,
            SlaDueAt = DateTimeOffset.UtcNow.AddHours(slaHours)
        };

        db.MaintenanceTickets.Add(ticket);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/pms/maintenance/tickets/{ticket.Id}", ticket);
    }
}
