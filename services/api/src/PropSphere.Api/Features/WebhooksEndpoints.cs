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
        var group = app.MapGroup("/api/v1/webhooks").WithTags("Webhooks");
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

        var secret = Environment.GetEnvironmentVariable($"WEBHOOK_SECRET_{normalizedProvider.ToUpperInvariant()}")
            ?? "dev_webhook_secret_change_me";

        if (!WebhookSignatureVerifier.VerifyHmacSha256(rawBody, sigHeader ?? string.Empty, secret))
        {
            return Results.Problem(title: "Invalid webhook signature", statusCode: StatusCodes.Status401Unauthorized);
        }

        using var doc = JsonDocument.Parse(rawBody);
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
}
