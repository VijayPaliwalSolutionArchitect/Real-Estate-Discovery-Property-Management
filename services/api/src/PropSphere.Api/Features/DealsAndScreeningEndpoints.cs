using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record CreateOfferRequest(Guid ListingId, decimal Amount);
public sealed record EmiEstimateRequest(decimal Principal, decimal AnnualRatePercent, int TenureYears);
public sealed record SubmitApplicationRequest(Guid ListingId, string ApplicantName, decimal MonthlyIncome, string? KycProviderRef, bool ConsentGranted);
public sealed record DecisionApplicationRequest(bool Approved, string Reason, string? CraName);

/// <summary>
/// Deals, Mortgage Finance, and Tenant Screening endpoints (DEAL-01, FIN-01, TNT-01..04, CMP-06).
/// </summary>
public static class DealsAndScreeningEndpoints
{
    public static void MapDealsAndScreeningEndpoints(this IEndpointRouteBuilder app)
    {
        var deals = app.MapGroup("/api/v1/deals").WithTags("Deals");
        deals.MapPost("/offers", CreateOfferAsync).AddEndpointFilter<IdempotencyEndpointFilter>();

        var finance = app.MapGroup("/api/v1/finance").WithTags("Finance");
        finance.MapPost("/emi-estimate", EstimateEmi);

        var screening = app.MapGroup("/api/v1/applications").WithTags("Applications");
        screening.MapPost("/", SubmitApplicationAsync).AddEndpointFilter<IdempotencyEndpointFilter>();
        screening.MapPost("/{id:guid}/decision", DecideApplicationAsync).AddEndpointFilter<IdempotencyEndpointFilter>();
    }

    private static async Task<IResult> CreateOfferAsync(
        CreateOfferRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        if (req.Amount <= 0)
            return Results.Problem(title: "Offer amount must be positive", statusCode: StatusCodes.Status400BadRequest);

        var offer = new Offer
        {
            OrgId = tenant.OrgId.Value,
            ListingId = req.ListingId,
            BuyerUserId = tenant.UserId,
            Amount = req.Amount
        };

        db.Offers.Add(offer);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/deals/offers/{offer.Id}", offer);
    }

    private static IResult EstimateEmi(EmiEstimateRequest req)
    {
        var emi = FinanceMath.CalculateMonthlyEmi(req.Principal, req.AnnualRatePercent, req.TenureYears);
        return Results.Ok(new
        {
            monthlyEmi = emi,
            disclaimer = "Indicative estimate only; not a binding lender offer (FIN-01)."
        });
    }

    private static async Task<IResult> SubmitApplicationAsync(
        SubmitApplicationRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        if (!req.ConsentGranted)
            return Results.Problem(title: "Written screening consent required (TNT-03)", statusCode: StatusCodes.Status422UnprocessableEntity);

        // CMP-06: Reject raw Aadhaar numbers
        if (RentalApplication.ContainsRawAadhaar(req.KycProviderRef))
        {
            return Results.Problem(
                title: "Raw Aadhaar storage prohibited (CMP-06)",
                detail: "Submit a DigiLocker/OKYC token reference instead of a raw 12-digit Aadhaar number.",
                statusCode: StatusCodes.Status422UnprocessableEntity);
        }

        var appEntity = new RentalApplication
        {
            OrgId = tenant.OrgId.Value,
            ListingId = req.ListingId,
            ApplicantName = req.ApplicantName.Trim(),
            MonthlyIncome = req.MonthlyIncome,
            KycProviderRef = req.KycProviderRef,
            ConsentGranted = req.ConsentGranted
        };

        db.RentalApplications.Add(appEntity);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/applications/{appEntity.Id}", appEntity);
    }

    private static async Task<IResult> DecideApplicationAsync(
        Guid id,
        DecisionApplicationRequest req,
        AppDbContext db,
        CancellationToken ct)
    {
        var application = await db.RentalApplications.FirstOrDefaultAsync(a => a.Id == id, ct);
        if (application is null)
            return Results.Problem(title: "Application not found", statusCode: StatusCodes.Status404NotFound);

        application.Status = req.Approved ? "APPROVED" : "DECLINED";
        application.DecisionReason = req.Reason;

        AdverseActionNotice? notice = null;
        if (!req.Approved)
        {
            // §5.3 / TNT-03 / QA-19: Declined application must emit an adverse-action record
            notice = new AdverseActionNotice
            {
                OrgId = application.OrgId,
                ApplicationId = application.Id,
                CraName = req.CraName ?? "Licensed Screening Bureau",
                ReasonSummary = req.Reason
            };
            db.AdverseActionNotices.Add(notice);
        }

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { application.Id, application.Status, adverseActionNoticeId = notice?.Id });
    }
}
