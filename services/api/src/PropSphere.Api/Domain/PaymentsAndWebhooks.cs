using System.Security.Cryptography;
using System.Text;

namespace PropSphere.Api.Domain;

/// <summary>
/// Inbound payment webhook inbox record (PAY-03, QA-25).
/// Guarantees idempotent deduplication across webhook replays.
/// </summary>
public sealed class PaymentWebhookEvent
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Provider { get; init; } // "razorpay" | "stripe"
    public required string ExternalEventId { get; init; }
    public required string EventType { get; init; }
    public required string PayloadJson { get; init; }
    public bool SignatureValid { get; init; }
    public DateTimeOffset ReceivedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ProcessedAt { get; set; }
}

/// <summary>
/// Constant-time HMAC-SHA256 webhook signature verifier (PAY-03).
/// </summary>
public static class WebhookSignatureVerifier
{
    public static bool VerifyHmacSha256(string payload, string providedHexSignature, string secret)
    {
        if (string.IsNullOrWhiteSpace(providedHexSignature) || string.IsNullOrWhiteSpace(secret))
            return false;

        var keyBytes = Encoding.UTF8.GetBytes(secret);
        var payloadBytes = Encoding.UTF8.GetBytes(payload);
        var computedHex = Convert.ToHexString(HMACSHA256.HashData(keyBytes, payloadBytes)).ToLowerInvariant();
        var providedNormalized = providedHexSignature.Trim().ToLowerInvariant();

        var a = Encoding.UTF8.GetBytes(computedHex);
        var b = Encoding.UTF8.GetBytes(providedNormalized);
        return a.Length == b.Length && CryptographicOperations.FixedTimeEquals(a, b);
    }
}
