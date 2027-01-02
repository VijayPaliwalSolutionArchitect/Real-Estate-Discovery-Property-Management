using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

/// <summary>
/// Payment webhook inbox endpoints (PAY-01..03, QA-25):
/// Signature verification + idempotent deduplication + transactional outbox emit.
/// </summary>
public static class WebhooksEndpoints
{
    public static RouteGroupBuilder MapWebhooksEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/webhooks").WithTags("Webhooks").RequireRateLimiting("webhooks");
        group.MapPost("/payments/{provider}", ReceivePaymentWebhookAsync)
            .WithName("ReceivePaymentWebhook");
        return group;
    }

    private static async Task<IResult> ReceivePaymentWebhookAsync(
        string provider,
        HttpRequest request,
        AppDbContext db,
        CancellationToken ct)
    {
        var normalizedProvider = provider.Trim().ToLowerInvariant();
        if (normalizedProvider is not ("razorpay" or "stripe"))
            return Results.Problem(title: "Unsupported payment provider", statusCode: StatusCodes.Status400BadRequest);

        using var reader = new StreamReader(request.Body);
        var rawBody = await reader.ReadToEndAsync(ct);

        var sigHeader = normalizedProvider == "razorpay"
            ? request.Headers["X-Razorpay-Signature"].FirstOrDefault()
            : request.Headers["Stripe-Signature"].FirstOrDefault();

        var secret = Environment.GetEnvironmentVariable($"WEBHOOK_SECRET_{normalizedProvider.ToUpperInvariant()}");
        if (string.IsNullOrWhiteSpace(secret))
        {
            return Results.Problem(
                title: "Webhook secret not configured",
                detail: "Payment webhooks fail closed when signing secret is missing.",
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        var isValidSig = normalizedProvider == "stripe"
            ? VerifyStripeSignature(rawBody, sigHeader ?? string.Empty, secret)
            : WebhookSignatureVerifier.VerifyHmacSha256(rawBody, sigHeader ?? string.Empty, secret);

        if (!isValidSig)
        {
            return Results.Problem(title: "Invalid webhook signature", statusCode: StatusCodes.Status401Unauthorized);
        }

        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(rawBody);
        }
        catch (JsonException)
        {
            return Results.Problem(title: "Malformed JSON webhook payload", statusCode: StatusCodes.Status400BadRequest);
        }
        using var _ = doc;
        var eventId = doc.RootElement.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
        var eventType = doc.RootElement.TryGetProperty("event", out var evProp) ? evProp.GetString() : "payment.unknown";

        if (string.IsNullOrWhiteSpace(eventId))
            return Results.Problem(title: "Missing event id", statusCode: StatusCodes.Status400BadRequest);

        // QA-25: Idempotent dedupe — replay returns 200 OK with zero duplicate side effects
        var alreadyProcessed = await db.PaymentWebhookEvents
            .AsNoTracking()
            .AnyAsync(w => w.Provider == normalizedProvider && w.ExternalEventId == eventId, ct);

        if (alreadyProcessed)
        {
            return Results.Ok(new { deduplicated = true, eventId });
        }

        var webhook = new PaymentWebhookEvent
        {
            Provider = normalizedProvider,
            ExternalEventId = eventId,
            EventType = eventType ?? "payment.unknown",
            PayloadJson = rawBody,
            SignatureValid = true,
            ProcessedAt = DateTimeOffset.UtcNow
        };
        db.PaymentWebhookEvents.Add(webhook);

        db.OutboxEvents.Add(new EventOutbox
        {
            OrgId = Guid.Empty,
            EventType = $"webhook.{normalizedProvider}.{webhook.EventType}",
            AggregateId = webhook.Id,
            PayloadJson = rawBody
        });

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { deduplicated = false, webhookId = webhook.Id, eventId });
    }

    private static bool VerifyStripeSignature(string rawBody, string sigHeader, string secret)
    {
        if (string.IsNullOrWhiteSpace(sigHeader)) return false;
        var parts = sigHeader.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        string? timestamp = null;
        string? v1Sig = null;

        foreach (var part in parts)
        {
            if (part.StartsWith("t=", StringComparison.Ordinal)) timestamp = part[2..];
            else if (part.StartsWith("v1=", StringComparison.Ordinal)) v1Sig = part[3..];
        }

        if (string.IsNullOrWhiteSpace(timestamp) || string.IsNullOrWhiteSpace(v1Sig)) return false;
        if (long.TryParse(timestamp, out var tsSeconds))
        {
            var ageSeconds = Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - tsSeconds);
            if (ageSeconds > 300) return false; // 5-minute replay protection
        }
        else
        {
            return false;
        }

        var signedPayload = $"{timestamp}.{rawBody}";
        using var hmac = new System.Security.Cryptography.HMACSHA256(System.Text.Encoding.UTF8.GetBytes(secret));
        var computed = Convert.ToHexString(hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(signedPayload))).ToLowerInvariant();

        var a = System.Text.Encoding.UTF8.GetBytes(computed);
        var b = System.Text.Encoding.UTF8.GetBytes(v1Sig.ToLowerInvariant());
        return a.Length == b.Length && System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(a, b);
    }
}
