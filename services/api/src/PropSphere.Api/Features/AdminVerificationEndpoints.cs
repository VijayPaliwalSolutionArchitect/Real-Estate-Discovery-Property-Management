using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record VerificationDecisionRequest(
    bool Approved,
    VerificationLevel Level,
    string EvidenceSummary,
    string ReasonCode,
    int ValidDays = 30);

/// <summary>
/// Admin & Verification Ops queue endpoints (TRUST-01..03, ADM-02, ADM-06).
/// Every approval/rejection writes an immutable AuditLog entry and updates expiring verification.
/// </summary>
public static class AdminVerificationEndpoints
{
    public static RouteGroupBuilder MapAdminVerificationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/admin/verification-queue").WithTags("AdminOps");

        group.MapGet("/", GetQueueAsync).WithName("GetVerificationQueue");
        group.MapPost("/{taskId:guid}/decision", DecideTaskAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("DecideVerificationTask");

        return group;
    }

    private static async Task<IResult> GetQueueAsync(AppDbContext db, CancellationToken ct)
    {
        var tasks = await db.VerificationTasks
            .AsNoTracking()
            .Where(t => t.Status == "QUEUED" || t.Status == "IN_REVIEW")
            .OrderBy(t => t.SlaDueAt)
            .Take(50)
            .ToListAsync(ct);

        return Results.Ok(new { items = tasks });
    }

    private static async Task<IResult> DecideTaskAsync(
        Guid taskId,
        VerificationDecisionRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        var task = await db.VerificationTasks.FirstOrDefaultAsync(t => t.Id == taskId, ct);
        if (task is null)
            return Results.Problem(title: "Verification task not found", statusCode: StatusCodes.Status404NotFound);

        var before = JsonSerializer.Serialize(new { task.Status });
        task.Status = req.Approved ? "APPROVED" : "REJECTED";
        task.RejectionReason = req.Approved ? null : req.ReasonCode;

        if (req.Approved)
        {
            db.PropertyVerifications.Add(new PropertyVerification
            {
                OrgId = task.OrgId,
                PropertyId = task.PropertyId,
                Level = req.Level,
                EvidenceSummary = req.EvidenceSummary,
                VerifiedByUserId = tenant.UserId,
                ExpiresAt = DateTimeOffset.UtcNow.AddDays(Math.Clamp(req.ValidDays, 7, 90))
            });

            if (task.ListingId is { } listingId)
            {
                var listing = await db.Listings.FirstOrDefaultAsync(l => l.Id == listingId, ct);
                if (listing is not null && listing.Status == ListingStatus.PendingVerification)
                {
                    listing.TransitionTo(ListingStatus.Active, tenant.UserId, req.ReasonCode);
                }
            }
        }

        // ADM-06: Immutable audit log entry
        db.AuditLogs.Add(new AuditLog
        {
            OrgId = task.OrgId,
            ActorUserId = tenant.UserId,
            Action = req.Approved ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED",
            EntityType = "VerificationTask",
            EntityId = task.Id,
            ReasonCode = req.ReasonCode,
            BeforeJson = before,
            AfterJson = JsonSerializer.Serialize(new { task.Status, req.Level })
        });

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { task.Id, task.Status });
    }
}
