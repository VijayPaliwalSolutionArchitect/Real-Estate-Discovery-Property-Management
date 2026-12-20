using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;

namespace PropSphere.Api.Infrastructure;

/// <summary>
/// Background worker for:
/// 1) Transactional Outbox dispatching (PLT-02, PLT-07)
/// 2) Listing Freshness / Auto-Expiry sweep (LST-07, QA-02)
/// </summary>
public sealed class OutboxAndExpiryWorker(
    IServiceScopeFactory scopeFactory,
    ISearchIndexSyncer searchSyncer,
    ILogger<OutboxAndExpiryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessOutboxBatchAsync(stoppingToken);
                await ExpireStaleListingsAsync(stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogWarning(ex, "OutboxAndExpiryWorker iteration failed; will retry.");
            }

            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
        }
    }

    public async Task<int> ProcessOutboxBatchAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var pending = await db.OutboxEvents
            .Where(e => e.ProcessedAt == null && e.RetryCount < 5)
            .OrderBy(e => e.OccurredAt)
            .Take(25)
            .ToListAsync(ct);

        var processedCount = 0;
        foreach (var ev in pending)
        {
            try
            {
                await searchSyncer.SyncEventAsync(ev, ct);
                ev.ProcessedAt = DateTimeOffset.UtcNow;
                processedCount++;
            }
            catch (Exception ex)
            {
                ev.RetryCount++;
                ev.LastError = ex.Message;
            }
        }

        if (pending.Count > 0)
            await db.SaveChangesAsync(ct);

        return processedCount;
    }

    public async Task<int> ExpireStaleListingsAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTimeOffset.UtcNow;

        var stale = await db.Listings
            .Where(l => l.Status == ListingStatus.Active && l.ExpiresAt <= now)
            .Take(50)
            .ToListAsync(ct);

        foreach (var listing in stale)
        {
            listing.TransitionTo(ListingStatus.Expired, null, "AUTO_EXPIRED_CADENCE");
            db.OutboxEvents.Add(new EventOutbox
            {
                OrgId = listing.OrgId,
                EventType = "listing.expired",
                AggregateId = listing.Id,
                PayloadJson = JsonSerializer.Serialize(new { listing.Id, expiredAt = now })
            });
        }

        if (stale.Count > 0)
            await db.SaveChangesAsync(ct);

        return stale.Count;
    }
}
