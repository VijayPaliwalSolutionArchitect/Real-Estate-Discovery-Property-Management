using System.Security.Cryptography;
using System.Text;
using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

public sealed class WebhookAndMediaTests
{
    [Fact]
    public void WebhookSignatureVerifier_AcceptsValidHmacAndRejectsTampering()
    {
        const string secret = "test_secret_123";
        const string payload = """{"id":"evt_1","event":"payment.captured"}""";
        var validSig = Convert.ToHexString(HMACSHA256.HashData(
            Encoding.UTF8.GetBytes(secret),
            Encoding.UTF8.GetBytes(payload))).ToLowerInvariant();

        Assert.True(WebhookSignatureVerifier.VerifyHmacSha256(payload, validSig, secret));
        Assert.False(WebhookSignatureVerifier.VerifyHmacSha256(payload + " ", validSig, secret));
        Assert.False(WebhookSignatureVerifier.VerifyHmacSha256(payload, "deadbeef", secret));
    }
}
