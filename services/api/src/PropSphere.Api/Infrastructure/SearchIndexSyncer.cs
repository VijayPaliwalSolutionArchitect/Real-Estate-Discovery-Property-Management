using System.Text;
using System.Text.Json;
using PropSphere.Api.Domain;

namespace PropSphere.Api.Infrastructure;

/// <summary>
/// Search index synchronization contract (PLT-07, MKT-01).
/// </summary>
public interface ISearchIndexSyncer
{
    Task SyncEventAsync(EventOutbox outboxEvent, CancellationToken ct);
}

/// <summary>
/// OpenSearch HTTP index syncer with safe no-op fallback when OPENSEARCH_URL is not configured.
/// </summary>
public sealed class OpenSearchIndexSyncer(ILogger<OpenSearchIndexSyncer> logger) : ISearchIndexSyncer
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(5) };

    public async Task SyncEventAsync(EventOutbox outboxEvent, CancellationToken ct)
    {
        var openSearchUrl = Environment.GetEnvironmentVariable("OPENSEARCH_URL");
        if (string.IsNullOrWhiteSpace(openSearchUrl))
        {
            logger.LogDebug("Outbox event {EventType} ({AggregateId}) processed in local log mode.",
                outboxEvent.EventType, outboxEvent.AggregateId);
            return;
        }

        if (outboxEvent.EventType.StartsWith("listing.", StringComparison.OrdinalIgnoreCase))
        {
            var docUrl = $"{openSearchUrl.TrimEnd('/')}/listings/_doc/{outboxEvent.AggregateId}";
            using var content = new StringContent(outboxEvent.PayloadJson, Encoding.UTF8, "application/json");
            var response = await Http.PutAsync(docUrl, content, ct);
            response.EnsureSuccessStatusCode();
        }
    }
}
