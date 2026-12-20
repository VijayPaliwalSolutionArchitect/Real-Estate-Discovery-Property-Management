using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record RecordDepositRequest(Guid LeaseId, Guid TrustAccountId, decimal Amount);
public sealed record CreateVisitorPassRequest(Guid AssociationId, string UnitLabel, string VisitorName, int ValidHours = 12);

/// <summary>
/// Phase 3 & 4 vertical slices: Segregated Trust Deposits (DEP-01) and Society Visitor Passes (FAC-02).
/// </summary>
public static class TrustAndSocietyEndpoints
{
    public static void MapTrustAndSocietyEndpoints(this IEndpointRouteBuilder app)
    {
        var deposits = app.MapGroup("/api/v1/deposits").WithTags("Deposits");
        deposits.MapPost("/", RecordDepositAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("RecordDeposit");

        var society = app.MapGroup("/api/v1/society").WithTags("Society");
        society.MapPost("/visitor-passes", CreateVisitorPassAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CreateVisitorPass");
    }

    private static async Task<IResult> RecordDepositAsync(
        RecordDepositRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var account = await db.TrustAccounts.FirstOrDefaultAsync(a => a.Id == req.TrustAccountId, ct);
        if (account is null)
            return Results.Problem(title: "Trust account not found", statusCode: StatusCodes.Status404NotFound);

        // DEP-01 / QA-16: Block deposit into operating account
        if (account.AccountKind != BankAccountKind.TrustClient)
        {
            return Results.Problem(
                title: "Trust segregation violation (DEP-01)",
                detail: "Tenant security deposits must be held in a segregated TRUST_CLIENT account, never an OPERATING account.",
                statusCode: StatusCodes.Status422UnprocessableEntity);
        }

        account.Balance += req.Amount;
        var deposit = new Deposit
        {
            OrgId = tenant.OrgId.Value,
            LeaseId = req.LeaseId,
            TrustAccountId = account.Id,
            AmountHeld = req.Amount
        };

        db.Deposits.Add(deposit);
        await db.SaveChangesAsync(ct);

        return Results.Created($"/api/v1/deposits/{deposit.Id}", deposit);
    }

    private static async Task<IResult> CreateVisitorPassAsync(
        CreateVisitorPassRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var otp = RandomNumberGenerator.GetInt32(100000, 999999).ToString();
        var pass = new VisitorPass
        {
            OrgId = tenant.OrgId.Value,
            AssociationId = req.AssociationId,
            UnitLabel = req.UnitLabel.Trim(),
            VisitorName = req.VisitorName.Trim(),
            PassCode = otp,
            ValidUntil = DateTimeOffset.UtcNow.AddHours(Math.Clamp(req.ValidHours, 1, 72))
        };

        db.VisitorPasses.Add(pass);
        await db.SaveChangesAsync(ct);

        return Results.Created($"/api/v1/society/visitor-passes/{pass.Id}", pass);
    }
}
