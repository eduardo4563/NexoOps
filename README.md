# NexoOps — Centro operativo en tiempo real

**[Ver demo](https://eduardodev1278.netlify.app/demo-nexoops)** (sin API, con datos de ejemplo)

![Centro operativo de NexoOps con métricas en vivo, incidentes y actividad reciente](docs/captura.jpg)

NexoOps es una aplicación full stack para supervisar procesos empresariales, telemetría, servicios críticos e incidentes desde un único centro de control.

## Qué demuestra

- Frontend responsive en React y TypeScript.
- API REST en ASP.NET Core 8.
- Persistencia local con Entity Framework Core y SQLite.
- Telemetría en tiempo real mediante SignalR.
- Registro y actualización de incidentes.
- Simulaciones de sobrecarga, degradación y recuperación.
- Interfaz accesible con navegación móvil y atajo `Ctrl + K`.

## Ejecutar el proyecto

En Windows puedes ejecutar `scripts\iniciar.cmd`. El script instala las dependencias del frontend, genera la versión de producción, restaura .NET y abre la aplicación en `http://localhost:5088`.

También puedes hacerlo manualmente:

```powershell
cd nexoops-web
npm install
npm run build
cd ..
dotnet restore NexoOps.sln
dotnet run --project NexoOps.Api --urls http://localhost:5088
```

La base SQLite se crea y se llena automáticamente con datos demostrativos durante el primer inicio.

## Arquitectura

```text
React + TypeScript
       │ REST + SignalR
ASP.NET Core 8 API
       │ EF Core
     SQLite
```

## Endpoints principales

- `GET /api/dashboard`
- `POST /api/incidents`
- `PATCH /api/incidents/{id}/status`
- `POST /api/simulations`
- `WS /hubs/operations`

Proyecto de portafolio desarrollado por Eduardo Montaño.
