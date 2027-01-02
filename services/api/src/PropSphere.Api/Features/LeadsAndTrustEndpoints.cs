using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record CreateLeadRequest(
    Guid ListingId,
    string ContactName,
    string ContactPhoneE164,
    bool OtpVerified);

/// <summary>
/// Vertical slice for Leads (LEAD-01..06) and Trust/Verification Ops (TRUST-01..03).
/// </summary>
public static class LeadsAndTrustEndpoints
{
    public static void MapLeadsAndTrustEndpoints(this IEndpointRouteBuilder app)
    {
        var leads = app.MapGroup("/api/v1/leads").WithTags("Leads").RequireRateLimiting("leads");
        leads.MapPost("/", CreateLeadAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CreateLead");

        var trust = app.MapGroup("/api/v1/trust").WithTags("Trust");
        trust.MapPost("/fair-housing-check", CheckFairHousingCopy)
            .WithName("CheckFairHousingCopy");
    }

    private static async Task<IResult> CreateLeadAsync(
        CreateLeadRequest req,
        AppDbContext db,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.ContactName) || string.IsNullOrWhiteSpace(req.ContactPhoneE164) || req.ContactPhoneE164.Trim().Length < 4)
        {
            return Results.Problem(title: "Valid contact name and phone number are required.", statusCode: StatusCodes.Status400BadRequest);
        }

        var listing = await db.Listings.AsNoTracking().FirstOrDefaultAsync(l => l.Id == req.ListingId, ct);
        if (listing is null || listing.Status != ListingStatus.Active)
        {
            return Results.Problem(title: "Active listing not found", statusCode: StatusCodes.Status404NotFound);
        }

        var cleanPhone = (req.ContactPhoneE164 ?? string.Empty).Trim();
        var cleanName = (req.ContactName ?? string.Empty).Trim();
        if (cleanName.Length < 2 || cleanPhone.Length < 6)
        {
            return Results.Problem(
                title: "Invalid lead contact details",
                detail: "ContactName (>= 2 chars) and ContactPhoneE164 (>= 6 chars) are required.",
                statusCode: StatusCodes.Status400BadRequest);
        }

        // LEAD-01: Hash phone for 24h dedupe without exposing raw PII in logs
        var phoneHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(cleanPhone)));
        var dedupeWindow = DateTimeOffset.UtcNow.AddHours(-24);

        var duplicate = await db.Leads
            .AsNoTracking()
            .AnyAsync(l => l.ListingId == req.ListingId && l.ContactPhoneHash == phoneHash && l.CreatedAt >= dedupeWindow, ct);

        if (duplicate)
        {
            return Results.Ok(new { deduplicated = true, message = "Inquiry already recorded for this property within 24 hours." });
        }

        // LEAD-02: Explainable lead score (no protected attributes)
        short score = req.OtpVerified ? (short)75 : (short)45;
        var explanation = JsonSerializer.Serialize(new { otpVerified = req.OtpVerified, baseIntent = "active_listing" });

        var maskedPhone = cleanPhone.Length >= 4 ? $"masked:{cleanPhone[^4..]}" : "masked:****";

        var lead = new Lead
        {
            OrgId = listing.OrgId,
            ListingId = listing.Id,
            ContactName = cleanName,
            ContactPhoneHash = phoneHash,
            ContactPhoneEnc = maskedPhone, // Masked until consent (LEAD-06)
            OtpVerified = req.OtpVerified,
            LeadScore = score,
            ScoreExplanationJson = explanation
        };

        db.Leads.Add(lead);
        db.OutboxEvents.Add(new EventOutbox
        {
            OrgId = listing.OrgId,
            EventType = "lead.created",
            AggregateId = lead.Id,
            PayloadJson = JsonSerializer.Serialize(new { lead.Id, lead.ListingId, lead.LeadScore, lead.SlaDueAt })
        });

        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/leads/{lead.Id}", new { lead.Id, lead.LeadScore, lead.SlaDueAt, lead.Status });
    }

    private static IResult CheckFairHousingCopy(FairHousingCheckRequest req)
    {
        var result = FairHousingGuard.EvaluateCopy(req.Title, req.Description);
        return Results.Ok(result);
    }
}

public sealed record FairHousingCheckRequest(string? Title, string? Description);
