using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Features;
using PropSphere.Api.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// RFC 9457 ProblemDetails (PLT-01), .NET 10 AddValidation(), OpenAPI 3.1, and Rate Limiting (§5)
builder.Services.AddProblemDetails();
builder.Services.AddValidation();
builder.Services.AddOpenApi();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("auth", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 30;
        opt.QueueLimit = 2;
    });
    options.AddFixedWindowLimiter("ai", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 60;
        opt.QueueLimit = 5;
    });
    options.AddFixedWindowLimiter("leads", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 30;
        opt.QueueLimit = 2;
    });
    options.AddFixedWindowLimiter("webhooks", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 120;
        opt.QueueLimit = 10;
    });
});

// MarketProfile config-driven (India-first per §3.1, CMP-01)
builder.Services.AddSingleton(MarketProfile.IndiaDefault);

// Per-request tenant context & RLS interceptor (§8.4, PLT-05)
builder.Services.AddScoped<TenantContext>();
builder.Services.AddScoped<RlsSessionInterceptor>();
builder.Services.AddSingleton<ISearchIndexSyncer, OpenSearchIndexSyncer>();
builder.Services.AddHostedService<OutboxAndExpiryWorker>();

// DatabaseProvider toggle: "Postgres" (default/production) or "Sqlite" (local dev without Docker/Postgres)
var dbProvider = builder.Configuration["DatabaseProvider"]
    ?? Environment.GetEnvironmentVariable("DatabaseProvider")
    ?? "Postgres";

var useSqlite = string.Equals(dbProvider, "Sqlite", StringComparison.OrdinalIgnoreCase);

if (useSqlite)
{
    var sqlitePath = builder.Configuration["SQLITE_PATH"]
        ?? Environment.GetEnvironmentVariable("SQLITE_PATH")
        ?? "propsphere.dev.db";

    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseSqlite($"Data Source={sqlitePath}"));
}
else
{
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
        ?? Environment.GetEnvironmentVariable("DATABASE_URL");

    if (string.IsNullOrWhiteSpace(connectionString))
    {
        if (!builder.Environment.IsDevelopment())
        {
            throw new InvalidOperationException("DATABASE_URL or ConnectionStrings:DefaultConnection must be set outside Development.");
        }
        connectionString = "Host=localhost;Port=5432;Database=propsphere_db;Username=propsphere;Password=propsphere_dev_change_me";
    }

    builder.Services.AddDbContext<AppDbContext>((sp, options) =>
    {
        options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite());
        options.AddInterceptors(sp.GetRequiredService<RlsSessionInterceptor>());
    });
}

builder.Services.AddHealthChecks();

var app = builder.Build();

// Auto-create SQLite dev database and seed sample data on startup when DatabaseProvider=Sqlite
if (useSqlite)
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
    await DevSeedData.SeedIfEmptyAsync(db);
}

app.UseExceptionHandler();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Fail-closed tenancy header resolution (§8.3):
// - In Development: accepts BFF-forwarded X-Org-Id / X-User-Id headers for local testing.
// - Outside Development: requires X-Internal-Gateway-Secret matching INTERNAL_GATEWAY_SECRET env var.
app.Use(async (ctx, next) =>
{
    var isDev = app.Environment.IsDevelopment();
    var expectedGatewaySecret = Environment.GetEnvironmentVariable("INTERNAL_GATEWAY_SECRET");
    var providedGatewaySecret = ctx.Request.Headers["X-Internal-Gateway-Secret"].FirstOrDefault();

    var headersTrusted = isDev || (
        !string.IsNullOrWhiteSpace(expectedGatewaySecret) &&
        !string.IsNullOrWhiteSpace(providedGatewaySecret) &&
        System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(
            System.Text.Encoding.UTF8.GetBytes(providedGatewaySecret),
            System.Text.Encoding.UTF8.GetBytes(expectedGatewaySecret)));

    if (headersTrusted)
    {
        var tenant = ctx.RequestServices.GetRequiredService<TenantContext>();
        if (ctx.Request.Headers.TryGetValue("X-Org-Id", out var orgHeader) && Guid.TryParse(orgHeader, out var orgId))
            tenant.OrgId = orgId;
        if (ctx.Request.Headers.TryGetValue("X-User-Id", out var userHeader) && Guid.TryParse(userHeader, out var userId))
            tenant.UserId = userId;
    }
    await next();
});

app.MapGet("/", () => Results.Ok(new
{
    service = "PropSphere.Api",
    status = "ok",
    health = "/healthz",
    listings = "/api/v1/listings",
    swagger = "/swagger"
}));
app.MapHealthChecks("/healthz");
app.MapHealthChecks("/health");
app.MapListingsEndpoints();
app.MapLeadsAndTrustEndpoints();
app.MapMediaEndpoints();
app.MapBillingEndpoints();
app.MapAdminVerificationEndpoints();
app.MapPmsEndpoints();
app.MapTrustAndSocietyEndpoints();
app.MapAuthEndpoints();
app.MapWebhooksEndpoints();
app.MapDealsAndScreeningEndpoints();
app.MapOwnerDocsAndTaxEndpoints();
app.MapProjectsAndValuationEndpoints();
app.MapAiStreamEndpoints();

app.Run();
