namespace NexoOps.Api.Models;

public sealed class OperationalAsset
{
    public int Id { get; set; }
    public required string Code { get; set; }
    public required string Name { get; set; }
    public required string Area { get; set; }
    public string Status { get; set; } = "Online";
    public decimal Throughput { get; set; }
    public int LatencyMs { get; set; }
    public decimal Availability { get; set; } = 99.9m;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public sealed class Incident
{
    public int Id { get; set; }
    public required string Code { get; set; }
    public required string Title { get; set; }
    public required string Area { get; set; }
    public string Severity { get; set; } = "Medium";
    public string Status { get; set; } = "Open";
    public string AssignedTo { get; set; } = "Sin asignar";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public sealed class OperationalEvent
{
    public int Id { get; set; }
    public required string Kind { get; set; }
    public required string Message { get; set; }
    public required string Area { get; set; }
    public decimal? Value { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public sealed record CreateIncidentRequest(string Title, string Area, string Severity, string? AssignedTo);
public sealed record UpdateIncidentStatusRequest(string Status);
public sealed record SimulationRequest(string Kind);
