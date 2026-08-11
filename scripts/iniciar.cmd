@echo off
setlocal EnableExtensions
chcp 65001 >nul
title NexoOps - Centro operativo

set "ROOT=%~dp0.."

echo.
echo ============================================================
echo   INICIANDO NEXOOPS - PANEL OPERATIVO EN TIEMPO REAL
echo ============================================================
echo.

if not exist "%ROOT%\nexoops-web\node_modules" (
  echo Instalando dependencias del frontend...
  cd /d "%ROOT%\nexoops-web"
  call npm install
  if errorlevel 1 goto error
)

echo Construyendo React + TypeScript...
cd /d "%ROOT%\nexoops-web"
call npm run build
if errorlevel 1 goto error

echo Restaurando y compilando la API...
cd /d "%ROOT%"
dotnet restore NexoOps.sln
if errorlevel 1 goto error
dotnet build NexoOps.sln --no-restore --nologo
if errorlevel 1 goto error

echo.
echo Abriendo http://localhost:5088
start "" "http://localhost:5088"
dotnet run --project NexoOps.Api --no-build --urls http://localhost:5088
exit /b 0

:error
echo.
echo ERROR: No se pudo iniciar NexoOps.
echo Revisa el mensaje anterior e intenta nuevamente.
pause
exit /b 1
