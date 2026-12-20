using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record SubscribeRequest(Guid PlanId);

/// <summary>
/// Monetization & Entitlements vertical slice (BIZ-01..04):
/// Single `canAccess` entitlement check with plan limits and transparent pricing.
/// </summary>
public static class BillingAndEntitlementsEndpoints
{
    public static RouteGroupBuilder MapBillingEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/billing").WithTags("Billing");

        group.MapGet("/plans", GetPlansAsync).WithName("GetPlans");
        group.MapGet("/entitlements", GetEntitlementsAsync).WithName("GetEntitlements");
        group.MapPost("/subscribe", SubscribeAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("SubscribeToPlan");

        return group;
    }

    private static async Task<IResult> GetPlansAsync(AppDbContext db, MarketProfile market, CancellationToken ct)
    {
        var plans = await db.Plans
            .AsNoTracking()
            .Where(p => p.MarketCode == market.MarketCode)
            .OrderBy(p => p.MonthlyPrice)
            .ToListAsync(ct);

        return Results.Ok(new { marketCode = market.MarketCode, plans });
    }

    private static async Task<IResult> GetEntitlementsAsync(AppDbContext db, TenantContext tenant, CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var activeSub = await db.Subscriptions
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.OrgId == tenant.OrgId && s.Status == "ACTIVE", ct);

        if (activeSub is null)
        {
            // Free owner self-list tier (PRD §3.6)
            return Results.Ok(new { planCode = "FREE_OWNER", maxListings = 2, maxSeats = 1, featuredCredits = 0 });
        }

        var plan = await db.Plans.AsNoTracking().FirstOrDefaultAsync(p => p.Id == activeSub.PlanId, ct);
        return Results.Ok(new
        {
            planCode = plan?.Code ?? "CUSTOM",
            maxListings = plan?.MaxListings ?? 2,
            maxSeats = plan?.MaxSeats ?? 1,
            featuredCredits = plan?.FeaturedCredits ?? 0,
            currentPeriodEnd = activeSub.CurrentPeriodEnd
        });
    }

    private static async Task<IResult> SubscribeAsync(
        SubscribeRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        var plan = await db.Plans.AsNoTracking().FirstOrDefaultAsync(p => p.Id == req.PlanId, ct);
        if (plan is null)
            return Results.Problem(title: "Plan not found", statusCode: StatusCodes.Status404NotFound);

        var sub = new Subscription
        {
            OrgId = tenant.OrgId.Value,
            PlanId = plan.Id,
            Status = "ACTIVE",
            CurrentPeriodEnd = DateTimeOffset.UtcNow.AddMonths(1)
        };
        db.Subscriptions.Add(sub);
        await db.SaveChangesAsync(ct);

        return Results.Created($"/api/v1/billing/subscriptions/{sub.Id}", sub);
    }
}
