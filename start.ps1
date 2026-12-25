$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

function Test-PortInUse([int]$Port) {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $iar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
    $connected = $iar.AsyncWaitHandle.WaitOne(150, $false)
    if ($connected) { $client.EndConnect($iar) }
    $client.Close()
    return $connected
  } catch {
    return $false
  }
}

Write-Host "Starting Ripple (Unified App)..." -ForegroundColor Cyan
Write-Host "  Ripple App : http://localhost:5173 (or next free port)"
Write-Host "  Sync API   : http://127.0.0.1:8000/docs"
Write-Host "Press Ctrl+C to stop." -ForegroundColor Yellow

$procs = @()

try {
  $procs += Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev", "--workspace=@ripple/web" -NoNewWindow -PassThru

  $uvicorn = Join-Path $root "apps\api\.venv\Scripts\uvicorn.exe"
  if (Test-Path $uvicorn) {
    if (Test-PortInUse 8000) {
      Write-Host "  Sync API already running on http://127.0.0.1:8000" -ForegroundColor DarkGray
    } else {
      $procs += Start-Process -FilePath $uvicorn -ArgumentList "main:app", "--app-dir", "apps/api", "--port", "8000" -NoNewWindow -PassThru
    }
  }

  while ($true) {
    Start-Sleep -Seconds 1
  }
}
finally {
  Write-Host "`nStopping Ripple..." -ForegroundColor Yellow
  foreach ($p in $procs) {
    if ($p -and -not $p.HasExited) {
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
  }
}
