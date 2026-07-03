param(
  [string]$BaseUrl = "",
  [int]$Port = 5501,
  [switch]$IncludeLan
)

$ErrorActionPreference = "Stop"

$pages = @(
  "/index.html",
  "/account.html",
  "/planets.html",
  "/shop.html",
  "/inventory.html",
  "/leaderboard.html",
  "/weekly-competition.html",
  "/messages.html",
  "/updates.html",
  "/help-center.html",
  "/ai-assistant.html",
  "/page-6-party.html",
  "/page-7-minecraft.html",
  "/games/block-party-arena.html",
  "/games/pulse-defender.html",
  "/games/logic-lights.html",
  "/games/meteor-sprint.html",
  "/games/comet-blitz-deluxe.html",
  "/games/void-sentinel-assault.html",
  "/games/neon-drift-overdrive.html",
  "/games/nightfall-breach.html",
  "/games/cyber-drift-night.html",
  "/games/skyline-drift-x.html",
  "/games/block-rail-rush-3d.html",
  "/games/crystal-tunnel-3d.html",
  "/games/sky-cube-assault-3d.html"
)

$apis = @(
  "/api/accounts",
  "/api/rooms"
)

$failed = @()

function Get-LanBaseUrl {
  param([int]$TargetPort)

  try {
    $ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object {
        $_.IPAddress -notlike '127.*' -and
        $_.IPAddress -notlike '169.254.*' -and
        $_.PrefixOrigin -ne 'WellKnown'
      } |
      Select-Object -First 1 -ExpandProperty IPAddress

    if ($ip) {
      return ("http://{0}:{1}" -f $ip, $TargetPort)
    }
  } catch {
    # ignore adapter lookup issues
  }

  return ""
}

function Test-Url {
  param(
    [string]$Url,
    [string]$Kind
  )

  try {
    $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 10
    if ($r.StatusCode -eq 200) {
      Write-Output ("PASS [{0}] {1}" -f $Kind, $Url)
      return
    }
    $script:failed += ("{0} status {1} :: {2}" -f $Kind, $r.StatusCode, $Url)
    Write-Output ("FAIL [{0}] status {1} {2}" -f $Kind, $r.StatusCode, $Url)
  } catch {
    $script:failed += ("{0} error :: {1} :: {2}" -f $Kind, $Url, $_.Exception.Message)
    Write-Output ("FAIL [{0}] {1} -> {2}" -f $Kind, $Url, $_.Exception.Message)
  }
}

$targets = @()
if (-not [string]::IsNullOrWhiteSpace($BaseUrl)) {
  $targets += $BaseUrl.TrimEnd('/')
} else {
  $targets += "http://localhost:$Port"
  if ($IncludeLan.IsPresent) {
    $lan = Get-LanBaseUrl -TargetPort $Port
    if (-not [string]::IsNullOrWhiteSpace($lan)) {
      $targets += $lan
    } else {
      Write-Output "WARN [LAN] Could not detect LAN IPv4 address. Skipping LAN smoke target."
    }
  }
}

foreach ($target in $targets) {
  Write-Output ("Running smoke tests against {0}" -f $target)
  foreach ($p in $pages) {
    Test-Url -Url ($target + $p) -Kind "PAGE"
  }

  foreach ($a in $apis) {
    Test-Url -Url ($target + $a) -Kind "API"
  }
}

if ($failed.Count -gt 0) {
  Write-Output ""
  Write-Output "Smoke test failures:"
  $failed | ForEach-Object { Write-Output (" - " + $_) }
  exit 1
}

Write-Output ""
Write-Output "All smoke tests passed."
exit 0
