# Daily PostgreSQL Backup Script for Kavachh360
# Usage: .\scripts\backup-db.ps1
param(
  [string]$BackupDir = ".\backups",
  [int]$RetentionDays = 14
)

if (-not $env:DATABASE_URL) {
  Write-Error "DATABASE_URL environment variable is required."
  exit 1
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outFile = Join-Path $BackupDir "kavachh360-$timestamp.sql"

pg_dump "$env:DATABASE_URL" --no-owner --no-privileges -f $outFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed."
  exit 1
}

Get-ChildItem $BackupDir -Filter "kavachh360-*.sql" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
  Remove-Item -Force

Write-Host "Backup saved to $outFile"
