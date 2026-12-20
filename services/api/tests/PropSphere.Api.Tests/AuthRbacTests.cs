using PropSphere.Api.Domain;
using Xunit;

namespace PropSphere.Api.Tests;

public sealed class AuthRbacTests
{
    [Theory]
    [InlineData("ADMIN", false, false)]
    [InlineData("ADMIN", true, true)]
    [InlineData("FINANCE", false, false)]
    [InlineData("COMPLIANCE", false, false)]
    [InlineData("BUYER", false, true)]
    public void PrivilegedRoles_RequireMfa(string role, bool mfaVerified, bool expectedAllowed)
    {
        Assert.Equal(expectedAllowed, AuthPolicy.CanAccessPrivilegedRoute(role, mfaVerified));
    }

    [Fact]
    public void RefreshToken_IsInactiveOnceRevoked()
    {
        var now = DateTimeOffset.UtcNow;
        var token = new RefreshToken
        {
            UserId = Guid.NewGuid(),
            FamilyId = Guid.NewGuid(),
            TokenHash = "abc",
            ExpiresAt = now.AddDays(1),
            RevokedAt = now
        };
        Assert.False(token.IsActive(now));
    }
}
