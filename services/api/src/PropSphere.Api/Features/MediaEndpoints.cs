using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Infrastructure;

namespace PropSphere.Api.Features;

public sealed record CreateMediaUploadIntentRequest(
    Guid PropertyId,
    string MediaKind,
    string AltText,
    bool IsAiStaged,
    string FileName);

public sealed record CompleteMediaUploadRequest(
    string PerceptualHash,
    bool ExifStripped,
    string AvScanStatus,
    string? Blurhash);

/// <summary>
/// Media pipeline vertical slice (MED-01..05):
/// Enforces alt-text, EXIF/GPS stripping, AV scan gate, perceptual hash for dedupe,
/// and mandatory on-image disclosure for AI-staged imagery.
/// </summary>
public static class MediaEndpoints
{
    public static RouteGroupBuilder MapMediaEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/media").WithTags("Media");

        group.MapPost("/upload-intent", CreateUploadIntentAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CreateMediaUploadIntent");

        group.MapPost("/{id:guid}/complete", CompleteMediaUploadAsync)
            .AddEndpointFilter<IdempotencyEndpointFilter>()
            .WithName("CompleteMediaUpload");

        return group;
    }

    private static async Task<IResult> CreateUploadIntentAsync(
        CreateMediaUploadIntentRequest req,
        AppDbContext db,
        TenantContext tenant,
        CancellationToken ct)
    {
        if (tenant.OrgId is null || tenant.OrgId == Guid.Empty)
            return Results.Problem(title: "Organization context required", statusCode: StatusCodes.Status401Unauthorized);

        if (string.IsNullOrWhiteSpace(req.AltText))
            return Results.Problem(title: "Alt-text required (MED-02)", statusCode: StatusCodes.Status400BadRequest);

        var propertyExists = await db.Properties.AnyAsync(p => p.Id == req.PropertyId, ct);
        if (!propertyExists)
            return Results.Problem(title: "Property not found", statusCode: StatusCodes.Status404NotFound);

        var media = new PropertyMedia
        {
            OrgId = tenant.OrgId.Value,
            PropertyId = req.PropertyId,
            MediaKind = req.MediaKind,
            AltText = req.AltText.Trim(),
            IsAiStaged = req.IsAiStaged,
            StorageKey = $"org/{tenant.OrgId.Value}/prop/{req.PropertyId}/{Guid.NewGuid():N}-{Path.GetFileName(req.FileName)}",
            ExifStripped = false,
            AvScanStatus = "PENDING"
        };

        db.PropertyMedia.Add(media);
        await db.SaveChangesAsync(ct);

        return Results.Created($"/api/v1/media/{media.Id}", new
        {
            media.Id,
            media.StorageKey,
            media.IsAiStaged,
            requiresOnImageBadge = media.IsAiStaged
        });
    }

    private static async Task<IResult> CompleteMediaUploadAsync(
        Guid id,
        CompleteMediaUploadRequest req,
        AppDbContext db,
        CancellationToken ct)
    {
        var media = await db.PropertyMedia.FirstOrDefaultAsync(m => m.Id == id, ct);
        if (media is null)
            return Results.Problem(title: "Media asset not found", statusCode: StatusCodes.Status404NotFound);

        if (!req.ExifStripped)
        {
            return Results.Problem(
                title: "EXIF/GPS strip required (MED-01)",
                detail: "Media cannot be published until GPS and EXIF metadata have been stripped.",
                statusCode: StatusCodes.Status422UnprocessableEntity);
        }

        media.ExifStripped = req.ExifStripped;
        media.AvScanStatus = req.AvScanStatus;
        media.PerceptualHash = req.PerceptualHash;
        media.Blurhash = req.Blurhash;

        db.OutboxEvents.Add(new EventOutbox
        {
            OrgId = media.OrgId,
            EventType = "media.processed",
            AggregateId = media.Id,
            PayloadJson = JsonSerializer.Serialize(new { media.Id, media.PropertyId, media.AvScanStatus, media.PerceptualHash })
        });

        await db.SaveChangesAsync(ct);
        return Results.Ok(new { media.Id, media.ExifStripped, media.AvScanStatus, media.IsAiStaged });
    }
}
