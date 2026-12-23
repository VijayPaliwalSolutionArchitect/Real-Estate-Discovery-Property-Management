using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record RefreshRequest(string RefreshToken);

/// <summary>
/// Auth & RBAC endpoints (§8.3): rotating refresh tokens with reuse-detection family revocation.
/// </summary>
public static class AuthEndpoints
{
    public static RouteGroupBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/auth")
            .WithTags("Auth")
            .RequireRateLimiting("auth");

        group.MapPost("/refresh", RefreshAsync).WithName("RefreshSession");
        group.MapGet("/me", GetMe).WithName("GetCurrentUser");

        return group;
    }

    private static async Task<IResult> RefreshAsync(RefreshRequest req, AppDbContext db, CancellationToken ct)
    {
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(req.RefreshToken)));
        var existing = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (existing is null)
            return Results.Problem(title: "Invalid refresh token", statusCode: StatusCodes.Status401Unauthorized);

        var now = DateTimeOffset.UtcNow;

        // §8.3: Reuse detection — if already revoked, revoke the ENTIRE token family!
        if (existing.RevokedAt is not null)
        {
            var family = await db.RefreshTokens.Where(t => t.FamilyId == existing.FamilyId && t.RevokedAt == null).ToListAsync(ct);
            foreach (var token in family)
                token.RevokedAt = now;
            await db.SaveChangesAsync(ct);

            return Results.Problem(
                title: "Refresh token reuse detected",
                detail: "Token family revoked for security (§8.3).",
                statusCode: StatusCodes.Status401Unauthorized);
        }

        if (existing.ExpiresAt <= now)
            return Results.Problem(title: "Refresh token expired", statusCode: StatusCodes.Status401Unauthorized);

        existing.RevokedAt = now;
        var rawNext = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        var nextHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawNext)));

        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = existing.UserId,
            FamilyId = existing.FamilyId,
            TokenHash = nextHash,
            ExpiresAt = now.AddDays(7)
        });

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { refreshToken = rawNext, expiresIn = 900 });
    }

    private static IResult GetMe(TenantContext tenant)
    {
        if (tenant.UserId is null)
            return Results.Problem(title: "Unauthenticated", statusCode: StatusCodes.Status401Unauthorized);

        return Results.Ok(new { tenant.UserId, tenant.OrgId, tenant.MarketCode });
    }
}
