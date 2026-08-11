using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using NexoOps.Api.Data;
using NexoOps.Api.Hubs;
using NexoOps.Api.Models;
using NexoOps.Api.Services;

var builder = WebApplication.CreateBuilder(args);
var dataDirectory = Path.Combine(builder.Environment.ContentRootPath, "Data");
Directory.CreateDirectory(dataDirectory);
var connectionString = $"Data Source={Path.Combine(dataDirectory, "nexoops.db")}";

builder.Services.AddDbContext<OpsDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddSignalR();
builder.Services.AddHostedService<TelemetryWorker>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins("http://localhost:5173", "https://localhost:5173")
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

var app = builder.Build();
app.UseCors();
app.UseDefaultFiles();
app.UseStaticFiles();

using (var scope = app.Services.CreateScope())
    await DatabaseSeeder.SeedAsync(scope.ServiceProvider.GetRequiredService<OpsDbContext>());

app.MapGet("/api/dashboard", async (OpsDbContext db) =>
{
    var assets = await db.Assets.AsNoTracking().OrderBy(x => x.Id).ToListAsync();
    var incidents = await db.Incidents.AsNoTracking().OrderByDescending(x => x.CreatedAt).ToListAsync();
    var events = await db.Events.AsNoTracking().OrderByDescending(x => x.CreatedAt).Take(12).ToListAsync();
    return Results.Ok(new
    {
        generatedAt = DateTime.UtcNow,
        metrics = new
        {
            operations = assets.Sum(x => x.Throughput),
            availability = Math.Round(assets.Average(x => x.Availability), 2),
            latency = Math.Round(assets.Average(x => x.LatencyMs)),
            openIncidents = incidents.Count(x => x.Status is not "Resolved")
        },
        assets,
        incidents,
        events
    });
});

app.MapPost("/api/incidents", async (CreateIncidentRequest request, OpsDbContext db, IHubContext<OperationsHub> hub) =>
{
    if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Area))
        return Results.ValidationProblem(new Dictionary<string, string[]> { ["incident"] = ["Título y área son obligatorios."] });
    var incident = new Incident
    {
        Code = $"INC-{2049 + await db.Incidents.CountAsync()}",
        Title = request.Title.Trim(), Area = request.Area.Trim(), Severity = request.Severity,
        AssignedTo = string.IsNullOrWhiteSpace(request.AssignedTo) ? "Sin asignar" : request.AssignedTo.Trim()
    };
    db.Incidents.Add(incident);
    await db.SaveChangesAsync();
    await hub.Clients.All.SendAsync("incidentCreated", incident);
    return Results.Created($"/api/incidents/{incident.Id}", incident);
});

app.MapPatch("/api/incidents/{id:int}/status", async (int id, UpdateIncidentStatusRequest request, OpsDbContext db, IHubContext<OperationsHub> hub) =>
{
    var incident = await db.Incidents.FindAsync(id);
    if (incident is null) return Results.NotFound();
    incident.Status = request.Status;
    incident.UpdatedAt = DateTime.UtcNow;
    await db.SaveChangesAsync();
    await hub.Clients.All.SendAsync("incidentUpdated", incident);
    return Results.Ok(incident);
});

app.MapPost("/api/simulations", async (SimulationRequest request, OpsDbContext db, IHubContext<OperationsHub> hub) =>
{
    var asset = await db.Assets.OrderBy(x => x.Id).FirstAsync();
    var kind = request.Kind.ToLowerInvariant();
    asset.Status = kind == "recovery" ? "Online" : kind == "overload" ? "Degraded" : "At risk";
    asset.LatencyMs = kind == "recovery" ? 34 : kind == "overload" ? 146 : 94;
    asset.Throughput = kind == "recovery" ? 890 : kind == "overload" ? 1180 : 690;
    asset.UpdatedAt = DateTime.UtcNow;
    var entry = new OperationalEvent
    {
        Kind = kind,
        Area = asset.Area,
        Message = kind switch { "recovery" => "Recuperación operativa confirmada", "overload" => "Pico de carga detectado en Gateway Lima", _ => "Degradación de red simulada" },
        Value = asset.LatencyMs
    };
    db.Events.Add(entry);
    await db.SaveChangesAsync();
    await hub.Clients.All.SendAsync("simulation", new { asset, entry });
    return Results.Ok(new { asset, entry });
});

app.MapHub<OperationsHub>("/hubs/operations");
app.MapFallbackToFile("index.html");
app.Run();

public partial class Program;
