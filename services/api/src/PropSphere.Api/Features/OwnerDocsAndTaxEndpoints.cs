using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record SyncOfflineInspectionRequest(Guid PropertyId, Guid? LeaseId, string InspectionKind, DateTimeOffset CapturedOfflineAt);
public sealed record CreatePayoutRequest(decimal GrossRent, decimal ManagementFee, decimal TdsWithheld);
public sealed record DeductionQuoteRequest(decimal ReplacementCost, int UsefulLifeYears, int AgeYears);

/// <summary>
/// Inspections, Owner Payouts (dual-approval), Tax, and DSAR endpoints (INS, OWN, ACC, CMP-05).
/// </summary>
public static class OwnerDocsAndTaxEndpoints
{
    public static void MapOwnerDocsAndTaxEndpoints(this IEndpointRouteBuilder app)
    {
        var ins = app.MapGroup("/api/v1/inspections").WithTags("Inspections");
        ins.MapPost("/sync", SyncOfflineInspectionAsync).AddEndpointFilter<IdempotencyEndpointFilter>();

        var owner = app.MapGroup("/api/v1/owner").WithTags("Owner");
        owner.MapPost("/payouts", CreatePayoutAsync).AddEndpointFilter<IdempotencyEndpointFilter>();
        owner.MapPost("/payouts/{id:guid}/approve", ApprovePayoutAsync).AddEndpointFilter<IdempotencyEndpointFilter>();

        var acc = app.MapGroup("/api/v1/accounting").WithTags("Accounting");
        acc.MapPost("/depreciation-deduction", (DeductionQuoteRequest req) =>
            Results.Ok(new
            {
                deductibleAmount = OwnerAndTaxMath.CalculateDepreciatedDeduction(req.ReplacementCost, req.UsefulLifeYears, req.AgeYears)
            }));
        acc.MapGet("/tds-194ia", (decimal saleAmount) =>
            Results.Ok(new { saleAmount, tdsAmount = OwnerAndTaxMath.CalculateTds194Ia(saleAmount) }));
    }

    private static async Task<IResult> SyncOfflineInspectionAsync(
        SyncOfflineInspectionRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var inspection = new Inspection
        {
            OrgId = tenant.OrgId.Value,
            PropertyId = req.PropertyId,
            LeaseId = req.LeaseId,
            InspectionKind = req.InspectionKind,
            CapturedOfflineAt = req.CapturedOfflineAt,
            Status = "SYNCED"
        };

        db.Inspections.Add(inspection);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/inspections/{inspection.Id}", inspection);
    }

    private static async Task<IResult> CreatePayoutAsync(
        CreatePayoutRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var net = req.GrossRent - req.ManagementFee - req.TdsWithheld;
        if (net < 0)
            return Results.Problem(title: "Net payout cannot be negative", statusCode: StatusCodes.Status400BadRequest);

        var payout = new Payout
        {
            OrgId = tenant.OrgId.Value,
            OwnerUserId = tenant.UserId,
            GrossRent = req.GrossRent,
            ManagementFee = req.ManagementFee,
            TdsWithheld = req.TdsWithheld,
            NetPayout = net,
            InitiatedById = tenant.UserId ?? Guid.NewGuid(),
            Status = "PENDING_APPROVAL"
        };

        db.Payouts.Add(payout);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/owner/payouts/{payout.Id}", payout);
    }

    private static async Task<IResult> ApprovePayoutAsync(
        Guid id,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        var payout = await db.Payouts.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (payout is null)
            return Results.Problem(title: "Payout not found", statusCode: StatusCodes.Status404NotFound);

        var approverId = tenant.UserId ?? Guid.NewGuid();
        try
        {
            payout.Approve(approverId);
        }
        catch (InvalidOperationException ex)
        {
            return Results.Problem(title: "Dual-approval required (ADM-02)", detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }

        await db.SaveChangesAsync(ct);
        return Results.Ok(payout);
    }
}
