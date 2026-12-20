using System.Text.RegularExpressions;

namespace PropSphere.Api.Domain;

/// <summary>
/// Result of Fair-Housing / anti-discrimination copy check (TRUST-05, QA-05).
/// </summary>
public sealed record FairHousingCheckResult(bool IsAllowed, IReadOnlyList<string> FlaggedTerms, string? Reason);

/// <summary>
/// Deterministic Fair-Housing & anti-discrimination guard (§3.2, TRUST-05).
/// Blocks discriminatory copy (e.g., "bachelors not allowed", religious/caste/family-status
/// exclusions) before listing persistence or search indexing.
/// </summary>
public static partial class FairHousingGuard
{
    // Non-exhaustive baseline pattern list; extended via Compliance policy packs per market.
    private static readonly (Regex Pattern, string Label)[] ProhibitedPatterns =
    [
        (BachelorsBannedRegex(), "Discriminatory occupancy restriction (bachelors/marital status)"),
        (ReligionExclusionRegex(), "Religious preference or exclusion"),
        (CasteExclusionRegex(), "Caste or community restriction"),
        (NationalityExclusionRegex(), "Nationality or ethnic origin restriction"),
        (NoChildrenRegex(), "Familial status restriction")
    ];

    public static FairHousingCheckResult EvaluateCopy(string? title, string? description)
    {
        var combined = $"{title ?? string.Empty}\n{description ?? string.Empty}";
        var hits = new List<string>();

        foreach (var (pattern, label) in ProhibitedPatterns)
        {
            if (pattern.IsMatch(combined))
            {
                hits.Add(label);
            }
        }

        return hits.Count == 0
            ? new FairHousingCheckResult(true, [], null)
            : new FairHousingCheckResult(
                false,
                hits,
                "Listing copy violates Fair-Housing / anti-discrimination policy (TRUST-05). Remove protected-class restrictions.");
    }

    [GeneratedRegex(@"\b(no\s+bachelors|bachelors\s+(not\s+allowed|prohibited)|only\s+married\s+couples)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex BachelorsBannedRegex();

    [GeneratedRegex(@"\b(only\s+(hindus?|muslims?|christians?|sikhs?|jains?)|no\s+(muslims?|hindus?|christians?))\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex ReligionExclusionRegex();

    [GeneratedRegex(@"\b(upper\s+caste\s+only|brahmin\s+only|specific\s+caste)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex CasteExclusionRegex();

    [GeneratedRegex(@"\b(locals\s+only|no\s+foreigners|only\s+indian\s+citizens\s+preferred)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex NationalityExclusionRegex();

    [GeneratedRegex(@"\b(no\s+children\s+allowed|adults\s+only\s+building)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled)]
    private static partial Regex NoChildrenRegex();
}

/// <summary>
/// Lead entity with OTP verification, explainable scoring, and masked contact (LEAD-01..06).
/// </summary>
public sealed class Lead : IOrgScoped
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid ListingId { get; init; }
    public Guid? BuyerUserId { get; set; }
    public required string ContactName { get; set; }
    public required string ContactPhoneHash { get; set; }
    public required string ContactPhoneEnc { get; set; }
    public bool OtpVerified { get; set; }
    public short LeadScore { get; set; } = 50;
    public string ScoreExplanationJson { get; set; } = "{}";
    public Guid? AssignedUserId { get; set; }
    public DateTimeOffset SlaDueAt { get; set; } = DateTimeOffset.UtcNow.AddHours(2);
    public string Status { get; set; } = "NEW";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>
/// Transactional Outbox event (PLT-02). Never fire domain events without a committed DB write.
/// </summary>
public sealed class EventOutbox
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public required string EventType { get; init; }
    public Guid AggregateId { get; init; }
    public required string PayloadJson { get; init; }
    public DateTimeOffset OccurredAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ProcessedAt { get; set; }
    public int RetryCount { get; set; }
    public string? LastError { get; set; }
}

/// <summary>
/// Idempotency replay record with 24h TTL (PLT-04).
/// </summary>
public sealed class IdempotencyRecord
{
    public required string IdempotencyKey { get; init; }
    public Guid OrgId { get; init; }
    public required string RequestPath { get; init; }
    public required string RequestHash { get; init; }
    public int ResponseStatus { get; init; }
    public required string ResponseBodyJson { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; init; } = DateTimeOffset.UtcNow.AddHours(24);
}

/// <summary>
/// Immutable audit log entry (ADM-06).
/// </summary>
public sealed class AuditLog
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid OrgId { get; init; }
    public Guid? ActorUserId { get; init; }
    public required string Action { get; init; }
    public required string EntityType { get; init; }
    public Guid EntityId { get; init; }
    public string? ReasonCode { get; init; }
    public string? BeforeJson { get; init; }
    public string? AfterJson { get; init; }
    public string? IpHash { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
