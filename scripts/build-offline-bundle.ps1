$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$BundleDir = Join-Path $RepoRoot "dist\HMS-Offline-Demo"
$RuntimeDir = Join-Path $BundleDir "runtime"
$ApiDir = Join-Path $BundleDir "api"
$WebDir = Join-Path $BundleDir "web"
$DataDir = Join-Path $BundleDir "data"

Write-Host "=== Building HMS Offline Portable Bundle ===" -ForegroundColor Cyan
Write-Host "Target: $BundleDir"

if (Test-Path $BundleDir) {
    Remove-Item -Path $BundleDir -Recurse -Force
}

New-Item -ItemType Directory -Path $RuntimeDir -Force | Out-Null
New-Item -ItemType Directory -Path $ApiDir -Force | Out-Null
New-Item -ItemType Directory -Path $WebDir -Force | Out-Null
New-Item -ItemType Directory -Path $DataDir -Force | Out-Null

# 1. Build Next.js standalone bundle with empty NEXT_PUBLIC_API_URL so all API calls use /api proxy
Write-Host "`n[1/5] Building Next.js standalone web app..." -ForegroundColor Yellow
Push-Location $RepoRoot
try {
    $env:NEXT_PUBLIC_API_URL = ""
    & pnpm --filter web build
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path (Join-Path $RepoRoot "apps\web\.next\standalone\apps\web\server.js"))) {
        Write-Host "Retrying Next.js build..." -ForegroundColor DarkYellow
        & pnpm --filter web build
        if ($LASTEXITCODE -ne 0) {
            throw "Next.js build failed."
        }
    }
}
finally {
    Pop-Location
}

# 2. Bundle portable node.exe
Write-Host "`n[2/5] Copying portable node.exe runtime..." -ForegroundColor Yellow
$NodeExe = (Get-Command node).Source
Copy-Item -Path $NodeExe -Destination (Join-Path $RuntimeDir "node.exe") -Force

# 3. Deploy NestJS API with flattened dereferenced dependencies + tsx
Write-Host "`n[3/5] Deploying NestJS API into portable folder..." -ForegroundColor Yellow
$ApiStageDir = Join-Path $RepoRoot "dist\_api_stage"
if (Test-Path $ApiStageDir) {
    Remove-Item -Path $ApiStageDir -Recurse -Force
}

Push-Location $RepoRoot
try {
    & pnpm --filter api deploy --legacy $ApiStageDir
    if ($LASTEXITCODE -ne 0) {
        throw "pnpm deploy for api failed."
    }
}
finally {
    Pop-Location
}

# Verify schema.sql is present in deployed @workspace/database before dereferencing
$SchemaStageTarget = Join-Path $ApiStageDir "node_modules\@workspace\database\src\schema.sql"
if (-not (Test-Path $SchemaStageTarget)) {
    $SchemaSrc = Join-Path $RepoRoot "packages\database\src\schema.sql"
    $SchemaDestDir = Split-Path $SchemaStageTarget -Parent
    New-Item -ItemType Directory -Path $SchemaDestDir -Force | Out-Null
    Copy-Item -Path $SchemaSrc -Destination $SchemaStageTarget -Force
}

# Dereference all symlinks so the portable folder works on any USB drive (exFAT/FAT32/NTFS)
& $NodeExe -e "const fs = require('fs'); fs.cpSync(process.argv[1], process.argv[2], { recursive: true, dereference: true });" $ApiStageDir $ApiDir
if ($LASTEXITCODE -ne 0) { throw "Failed to copy dereferenced API files." }
Remove-Item -Path $ApiStageDir -Recurse -Force

# 4. Package Next.js standalone + static assets (dereferencing symlinks & copying dotfiles like .next)
Write-Host "`n[4/5] Packaging Next.js standalone server & assets..." -ForegroundColor Yellow
$StandaloneSrc = Join-Path $RepoRoot "apps\web\.next\standalone"
$StaticSrc = Join-Path $RepoRoot "apps\web\.next\static"
$PublicSrc = Join-Path $RepoRoot "apps\web\public"
$WebNextStaticDest = Join-Path $WebDir "apps\web\.next\static"

& $NodeExe -e "const fs = require('fs'); fs.cpSync(process.argv[1], process.argv[2], { recursive: true, dereference: true });" $StandaloneSrc $WebDir
if ($LASTEXITCODE -ne 0) { throw "Failed to copy Next.js standalone bundle." }

New-Item -ItemType Directory -Path $WebNextStaticDest -Force | Out-Null
& $NodeExe -e "const fs = require('fs'); fs.cpSync(process.argv[1], process.argv[2], { recursive: true, dereference: true });" $StaticSrc $WebNextStaticDest

if (Test-Path $PublicSrc) {
    $WebPublicDest = Join-Path $WebDir "apps\web\public"
    New-Item -ItemType Directory -Path $WebPublicDest -Force | Out-Null
    & $NodeExe -e "const fs = require('fs'); fs.cpSync(process.argv[1], process.argv[2], { recursive: true, dereference: true });" $PublicSrc $WebPublicDest
}

# 5. Copy pre-seeded SQLite database
Write-Host "`n[5/5] Copying pre-seeded SQLite database and creating launchers..." -ForegroundColor Yellow
$SourceDb = Join-Path $RepoRoot ".data\hotel_front_office.db"
if (Test-Path $SourceDb) {
    Copy-Item -Path $SourceDb -Destination (Join-Path $DataDir "hotel_front_office.db") -Force
}

# Create Start-HMS.bat
$StartBat = @'
@echo off
setlocal EnableDelayedExpansion
title Hospitality Management System - Offline Launcher
cd /d "%~dp0"

set "NODE_EXE=%~dp0runtime\node.exe"
set "HOTEL_DB_PATH=%~dp0data\hotel_front_office.db"
set "API_PORT=4000"
set "WEB_PORT=3000"

if not exist "%NODE_EXE%" (
    echo ERROR: Portable node.exe not found at %NODE_EXE%
    pause
    exit /b 1
)

echo ============================================================
echo   AMSC Training Centre - Hospitality Management System
echo   Starting Offline Server... Please wait...
echo ============================================================
echo.

:: Start API server
start "HMS-API" /min cmd /c "cd /d ""%~dp0api"" && set ""PORT=%API_PORT%"" && set ""HOTEL_DB_PATH=%HOTEL_DB_PATH%"" && ""%NODE_EXE%"" --import tsx/esm src\main.ts"

:: Wait briefly for API initialization
timeout /t 3 /nobreak >nul

:: Start Next.js standalone web server listening on all interfaces (LAN + localhost)
start "HMS-WEB" /min cmd /c "cd /d ""%~dp0web"" && set ""NODE_ENV=production"" && set ""PORT=%WEB_PORT%"" && set ""HOSTNAME=0.0.0.0"" && set ""API_INTERNAL_URL=http://127.0.0.1:%API_PORT%"" && ""%NODE_EXE%"" apps\web\server.js"

timeout /t 3 /nobreak >nul

:: Detect local Wi-Fi / LAN IPv4 address for classroom sharing
set "LAN_IP="
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -First 1 -ExpandProperty IPAddress)" 2^>nul`) do set "LAN_IP=%%I"

cls
echo ============================================================
echo   HOSPITALITY MANAGEMENT SYSTEM IS RUNNING (100%% OFFLINE)
echo ============================================================
echo.
echo   On THIS Computer, open:
echo     http://localhost:%WEB_PORT%
echo.
if defined LAN_IP (
echo   For OTHER Students on the same Wi-Fi / LAN, share:
echo     http://%LAN_IP%:%WEB_PORT%
echo.
)
echo   Keep the minimized HMS-API and HMS-WEB windows open while
echo   using the system. Run Stop-HMS.bat when finished.
echo ============================================================
echo.

start "" "http://localhost:%WEB_PORT%"
pause
'@
Set-Content -Path (Join-Path $BundleDir "Start-HMS.bat") -Value $StartBat -Encoding ASCII

# Create Stop-HMS.bat
$StopBat = @'
@echo off
echo Stopping Hospitality Management System servers...
taskkill /FI "WINDOWTITLE eq HMS-API*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq HMS-WEB*" /T /F >nul 2>&1
echo Done. All HMS servers stopped cleanly.
timeout /t 2 >nul
'@
Set-Content -Path (Join-Path $BundleDir "Stop-HMS.bat") -Value $StopBat -Encoding ASCII

# Create plain-English README for non-technical instructors
$ReadmeTxt = @'
================================================================
  HOSPITALITY MANAGEMENT SYSTEM - OFFLINE DEMO INSTRUCTIONS
================================================================

No Internet, No Installation Required!

1. HOW TO START:
   - Copy this entire "HMS-Offline-Demo" folder from USB to the
     instructor's Windows PC (e.g., Desktop).
   - Double-click "Start-HMS.bat".
   - Wait 5 seconds; Chrome/Edge will automatically open the system.

2. HOW STUDENTS CAN ACCESS IT IN THE SAME CLASSROOM (NO INTERNET):
   - Connect all computers/tablets to the same office Wi-Fi or router.
   - Look at the black launcher window: it displays a Classroom URL
     such as http://192.168.x.x:3000.
   - Students type that address in their browser to use Front Office,
     POS, and Housekeeping together on the same live database.
   - Note: If Windows asks "Allow access on private/public network?",
     click "Allow".

3. HOW TO STOP:
   - Double-click "Stop-HMS.bat" (or close the HMS-API and HMS-WEB
     windows from the taskbar).
================================================================
'@
Set-Content -Path (Join-Path $BundleDir "README-INSTRUCTOR.txt") -Value $ReadmeTxt -Encoding ASCII

Write-Host "`n=== Offline Portable Bundle Ready! ===" -ForegroundColor Green
Write-Host "Folder to copy to USB: $BundleDir" -ForegroundColor Cyan
