using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;

namespace PropSphere.Api.Infrastructure;

/// <summary>
/// Minimal API endpoint filter enforcing `Idempotency-Key` on mutating endpoints (PLT-04).
/// Replays stored responses within the 24-hour window and rejects key reuse with a different payload.
/// </summary>
public sealed class IdempotencyEndpointFilter(AppDbContext db, TenantContext tenant) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        if (!http.Request.Headers.TryGetValue("Idempotency-Key", out var keyValues) ||
            string.IsNullOrWhiteSpace(keyValues.FirstOrDefault()))
        {
            return Results.Problem(
                title: "Idempotency-Key header required",
                detail: "All mutating requests must include a non-empty Idempotency-Key header (PLT-04).",
                statusCode: StatusCodes.Status400BadRequest);
        }

        var idempotencyKey = keyValues.First()!;
        var orgId = tenant.OrgId ?? Guid.Empty;
        var path = http.Request.Path.Value ?? "/";

        // Compute deterministic request fingerprint from serialized arguments
        var argsJson = JsonSerializer.Serialize(context.Arguments.Where(a => a is not HttpContext and not CancellationToken));
        var requestHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(argsJson)));

        var existing = await db.IdempotencyRecords
            .AsNoTracking()
            .FirstOrDefaultAsync(r =>
                r.OrgId == orgId &&
                r.IdempotencyKey == idempotencyKey &&
                r.RequestPath == path &&
                r.ExpiresAt > DateTimeOffset.UtcNow,
                http.RequestAborted);

        if (existing is not null)
        {
            if (!string.Equals(existing.RequestHash, requestHash, StringComparison.Ordinal))
            {
                return Results.Problem(
                    title: "Idempotency key conflict",
                    detail: "Idempotency-Key was already used with a different request payload.",
                    statusCode: StatusCodes.Status409Conflict);
            }

            return Results.Content(existing.ResponseBodyJson, "application/json", statusCode: existing.ResponseStatus);
        }

        var result = await next(context);

        if (result is IStatusCodeHttpResult statusResult and IValueHttpResult valueResult &&
            statusResult.StatusCode is >= 200 and < 300)
        {
            var bodyJson = JsonSerializer.Serialize(valueResult.Value);
            db.IdempotencyRecords.Add(new IdempotencyRecord
            {
                OrgId = orgId,
                IdempotencyKey = idempotencyKey,
                RequestPath = path,
                RequestHash = requestHash,
                ResponseStatus = statusResult.StatusCode.Value,
                ResponseBodyJson = bodyJson,
                ExpiresAt = DateTimeOffset.UtcNow.AddHours(24)
            });
            await db.SaveChangesAsync(http.RequestAborted);
        }

        return result;
    }
}
