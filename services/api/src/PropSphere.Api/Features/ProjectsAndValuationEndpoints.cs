using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record AllotUnitRequest(Guid ProjectId, string UnitCode, string BuyerName, decimal QuotedTotal);
public sealed record UnitQuoteRequest(decimal CarpetAreaSqFt, decimal BaseRatePerSqFt, int FloorNumber, decimal FloorRisePerFloor, decimal PlcAmount, decimal ParkingAmount);

/// <summary>
/// Developer Projects, Unit Allotment, Price Sheet Quotes, and AVM Valuation endpoints (PRJ-01..03, VAL-02).
/// </summary>
public static class ProjectsAndValuationEndpoints
{
    public static void MapProjectsAndValuationEndpoints(this IEndpointRouteBuilder app)
    {
        var prj = app.MapGroup("/api/v1/projects").WithTags("Projects");
        prj.MapPost("/quote", (UnitQuoteRequest req) =>
            Results.Ok(new
            {
                quotedTotal = ProjectsAndValuationMath.ComputeUnitQuote(
                    req.CarpetAreaSqFt, req.BaseRatePerSqFt, req.FloorNumber,
                    req.FloorRisePerFloor, req.PlcAmount, req.ParkingAmount)
            }));

        prj.MapPost("/allotments", AllotUnitAsync).AddEndpointFilter<IdempotencyEndpointFilter>();

        var val = app.MapGroup("/api/v1/valuation").WithTags("Valuation");
        val.MapGet("/avm", EstimateAvmAsync);
    }

    private static async Task<IResult> AllotUnitAsync(
        AllotUnitRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        // PRJ-02 / QA-09: Prevent double allotment of the same unit
        var exists = await db.UnitAllotments.AnyAsync(a =>
            a.ProjectId == req.ProjectId &&
            a.UnitCode == req.UnitCode &&
            a.Status == "ALLOTTED", ct);

        if (exists)
            return Results.Problem(title: "Unit already allotted (PRJ-02)", statusCode: StatusCodes.Status409Conflict);

        var allotment = new UnitAllotment
        {
            OrgId = tenant.OrgId.Value,
            ProjectId = req.ProjectId,
            UnitCode = req.UnitCode.Trim(),
            BuyerName = req.BuyerName.Trim(),
            QuotedTotal = req.QuotedTotal
        };

        db.UnitAllotments.Add(allotment);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/projects/allotments/{allotment.Id}", allotment);
    }

    private static async Task<IResult> EstimateAvmAsync(
        decimal areaSqFt,
        AreaBasis basis,
        AppDbContext db,
        CancellationToken ct)
    {
        var comps = await db.CompRecords.AsNoTracking().Where(c => c.AreaBasis == basis).Take(50).ToListAsync(ct);
        var (enabled, estimate, message) = ProjectsAndValuationMath.EstimateAvm(areaSqFt, basis, comps);
        return Results.Ok(new { enabled, estimate, message, basis });
    }
}
