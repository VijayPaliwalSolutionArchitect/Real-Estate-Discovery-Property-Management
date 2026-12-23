namespace PropSphere.Api.Domain;

public sealed class AppUser
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Email
    {
        get;
        set => field = string.IsNullOrWhiteSpace(value)
            ? throw new ArgumentException("Email cannot be empty.", nameof(value))
            : value.Trim().ToLowerInvariant();
    }
    public required string FullName { get; set; }
    public string RoleCode { get; set; } = "BUYER";
    public bool MfaEnabled { get; set; }
    public string Status { get; set; } = "ACTIVE";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Rotating refresh token with reuse detection via FamilyId (§8.3).
/// If a previously revoked token is presented again, the entire family is revoked.
/// </summary>
public sealed class RefreshToken
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid UserId { get; init; }
    public Guid FamilyId { get; init; }
    public required string TokenHash { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;

    public bool IsActive(DateTimeOffset utcNow) => RevokedAt is null && ExpiresAt > utcNow;
}

/// <summary>
/// RBAC & MFA policy helpers (§8.3).
/// </summary>
public static class AuthPolicy
{
    private static readonly HashSet<string> PrivilegedRoles = new(StringComparer.OrdinalIgnoreCase)
    {
        "ADMIN", "FINANCE", "COMPLIANCE"
    };

    public static bool RequiresMfa(string roleCode) => PrivilegedRoles.Contains(roleCode);

    public static bool CanAccessPrivilegedRoute(string roleCode, bool mfaVerified) =>
        !RequiresMfa(roleCode) || mfaVerified;
}
