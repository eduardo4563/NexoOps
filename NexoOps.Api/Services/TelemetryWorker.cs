using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using NexoOps.Api.Data;
using NexoOps.Api.Hubs;

namespace NexoOps.Api.Services;

public sealed class TelemetryWorker(IServiceScopeFactory scopeFactory, IHubContext<OperationsHub> hub, ILogger<TelemetryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(4));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<OpsDbContext>();
                var assets = await db.Assets.AsNoTracking().OrderBy(x => x.Id).ToListAsync(stoppingToken);
                var tick = DateTime.UtcNow.Ticks / TimeSpan.TicksPerSecond;
                var telemetry = assets.Select((asset, index) => new
                {
                    asset.Id,
                    asset.Code,
                    throughput = Math.Round(asset.Throughput + (decimal)Math.Sin((tick + index * 3) / 5d) * (18 + index * 4), 0),
                    latencyMs = Math.Max(18, asset.LatencyMs + (int)Math.Round(Math.Cos((tick + index) / 4d) * 7)),
                    asset.Status,
                    at = DateTime.UtcNow
                });
                await hub.Clients.All.SendAsync("telemetry", telemetry, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogWarning(ex, "No se pudo emitir el pulso de telemetría");
            }
        }
    }
}
