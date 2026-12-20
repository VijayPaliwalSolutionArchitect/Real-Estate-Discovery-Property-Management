using Microsoft.EntityFrameworkCore;
using PropSphere.Api.Domain;
using PropSphere.Api.Features;
using PropSphere.Api.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// RFC 9457 ProblemDetails (PLT-01) & OpenAPI 3.1
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

// MarketProfile config-driven (India-first per §3.1, CMP-01)
builder.Services.AddSingleton(MarketProfile.IndiaDefault);

// Per-request tenant context & RLS interceptor (§8.4, PLT-05)
builder.Services.AddScoped<TenantContext>();
builder.Services.AddScoped<RlsSessionInterceptor>();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? Environment.GetEnvironmentVariable("DATABASE_URL")
    ?? "Host=localhost;Port=5432;Database=propsphere_db;Username=propsphere;Password=propsphere_dev_change_me";

builder.Services.AddDbContext<AppDbContext>((sp, options) =>
{
    options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite());
    options.AddInterceptors(sp.GetRequiredService<RlsSessionInterceptor>());
});

builder.Services.AddHealthChecks();

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Resolve OrgId/UserId from BFF-forwarded headers in development; production uses signed JWT/mTLS from BFF (§8.3)
app.Use(async (ctx, next) =>
{
    var tenant = ctx.RequestServices.GetRequiredService<TenantContext>();
    if (ctx.Request.Headers.TryGetValue("X-Org-Id", out var orgHeader) && Guid.TryParse(orgHeader, out var orgId))
        tenant.OrgId = orgId;
    if (ctx.Request.Headers.TryGetValue("X-User-Id", out var userHeader) && Guid.TryParse(userHeader, out var userId))
        tenant.UserId = userId;
    await next();
});

app.MapHealthChecks("/healthz");
app.MapListingsEndpoints();
app.MapLeadsAndTrustEndpoints();

app.Run();
