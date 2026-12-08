using Microsoft.EntityFrameworkCore;
using NexoOps.Api.Models;

namespace NexoOps.Api.Data;

public sealed class OpsDbContext(DbContextOptions<OpsDbContext> options) : DbContext(options)
{
    public DbSet<OperationalAsset> Assets => Set<OperationalAsset>();
    public DbSet<Incident> Incidents => Set<Incident>();
    public DbSet<OperationalEvent> Events => Set<OperationalEvent>();
}
