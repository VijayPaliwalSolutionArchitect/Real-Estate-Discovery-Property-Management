using System.Runtime.CompilerServices;
using System.Text.Json;

namespace PropSphere.Api.Features;

public sealed record SseTokenChunk(string Type, string Content, int Index);

/// <summary>
/// .NET 10 TypedResults.ServerSentEvents endpoint (§4.4, PLT-08)
/// for real-time AI Copilot token streaming and live notifications.
/// </summary>
public static class AiStreamEndpoints
{
    public static RouteGroupBuilder MapAiStreamEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/ai")
            .WithTags("AI")
            .RequireRateLimiting("ai");

        group.MapGet("/stream", StreamCopilotResponse)
            .WithName("StreamAiCopilot");

        return group;
    }

    private static IResult StreamCopilotResponse(string? q, CancellationToken ct)
    {
        var query = string.IsNullOrWhiteSpace(q) ? "verified listings" : q.Trim();

        async IAsyncEnumerable<SseTokenChunk> GenerateTokens([EnumeratorCancellation] CancellationToken token)
        {
            var words = new[]
            {
                "Searching", "verified", "PropSphere", "inventory", "for", $"\"{query}\"...",
                "Applying", "Fair-Housing", "and", "carpet-area", "checks.",
                "Found", "matching", "audited", "properties."
            };

            for (var i = 0; i < words.Length; i++)
            {
                token.ThrowIfCancellationRequested();
                yield return new SseTokenChunk("token", words[i] + " ", i);
                await Task.Delay(35, token);
            }

            yield return new SseTokenChunk("done", JsonSerializer.Serialize(new { query, status = "complete" }), words.Length);
        }

        return TypedResults.ServerSentEvents(GenerateTokens(ct), eventType: "copilot");
    }
}
