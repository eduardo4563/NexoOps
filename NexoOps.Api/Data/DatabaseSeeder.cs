using Microsoft.EntityFrameworkCore;
using NexoOps.Api.Models;

namespace NexoOps.Api.Data;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(OpsDbContext db)
    {
        await db.Database.EnsureCreatedAsync();
        if (await db.Assets.AnyAsync()) return;

        db.Assets.AddRange(
            new OperationalAsset { Code = "LIM-EDGE-01", Name = "Gateway Lima", Area = "Integraciones", Throughput = 842, LatencyMs = 42, Availability = 99.98m },
            new OperationalAsset { Code = "ERP-SYNC-02", Name = "Sincronizador ERP", Area = "Procesos", Throughput = 615, LatencyMs = 68, Availability = 99.91m },
            new OperationalAsset { Code = "WMS-CORE-01", Name = "Core de almacén", Area = "Logística", Throughput = 927, LatencyMs = 31, Availability = 99.99m },
            new OperationalAsset { Code = "BILLING-04", Name = "Motor de facturación", Area = "Finanzas", Throughput = 774, LatencyMs = 55, Availability = 99.95m }
        );

        db.Incidents.AddRange(
            new Incident { Code = "INC-2048", Title = "Latencia elevada en sincronización ERP", Area = "Procesos", Severity = "High", Status = "Investigating", AssignedTo = "E. Montaño", CreatedAt = DateTime.UtcNow.AddMinutes(-27) },
            new Incident { Code = "INC-2047", Title = "Reintentos en webhook de proveedor", Area = "Integraciones", Severity = "Medium", Status = "Monitoring", AssignedTo = "Backend", CreatedAt = DateTime.UtcNow.AddHours(-2) },
            new Incident { Code = "INC-2044", Title = "Diferencia de stock conciliada", Area = "Logística", Severity = "Low", Status = "Resolved", AssignedTo = "Operaciones", CreatedAt = DateTime.UtcNow.AddHours(-8) }
        );

        db.Events.AddRange(
            new OperationalEvent { Kind = "recovery", Message = "WMS recuperó su nivel normal de procesamiento", Area = "Logística", Value = 927, CreatedAt = DateTime.UtcNow.AddMinutes(-4) },
            new OperationalEvent { Kind = "warning", Message = "ERP Sync superó 65 ms de latencia", Area = "Procesos", Value = 68, CreatedAt = DateTime.UtcNow.AddMinutes(-11) },
            new OperationalEvent { Kind = "deploy", Message = "Despliegue billing-api 2.8.4 completado", Area = "Finanzas", CreatedAt = DateTime.UtcNow.AddMinutes(-19) }
        );

        await db.SaveChangesAsync();
    }
}
