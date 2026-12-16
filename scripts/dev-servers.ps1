<#
.SYNOPSIS
    aura-flowing local development server control script.

.DESCRIPTION
    Starts, stops, restarts and health-checks the two local dev servers:

        frontend   next dev -p 5174         http://localhost:5174
        backend    wrangler dev --port 8789 http://127.0.0.1:8789

    The port numbers are project-wide fixed ports. Do not change them here
    without also updating decideLogs/06-local-dev-environment.md, AGENTS.md,
    .cursor/rules/045-local-dev.mdc and
    .cursor/skills/aura-dev-servers/SKILL.md. The gate
    scripts/check-dev-ports.mjs fails otherwise.

    NOTE: every user-facing string in this file is ASCII on purpose. Windows
    PowerShell 5.1 decodes .ps1 source files with the ANSI code page, so
    non-ASCII literals are garbled regardless of the console encoding.
    Explanations live in the skill and in decideLogs/06.

.PARAMETER Status
    Read-only. List listeners on the dev ports, show the owning processes
    and the wrangler auth state. Starts and stops nothing.

.PARAMETER HealthOnly
    Probe both servers and report. Starts and stops nothing.

.PARAMETER Start
    Start both servers, replacing whatever currently holds the dev ports.

.PARAMETER Stop
    Stop both servers.

.PARAMETER Restart
    Same as -Start: stop whatever holds the dev ports, then start both.

.PARAMETER Force
    Kill processes without asking for confirmation. Without it, the script
    prints the parent chain and refuses when an ancestor looks like an IDE
    process.

.EXAMPLE
    .\scripts\dev-servers.cmd -Restart

.EXAMPLE
    .\scripts\dev-servers.cmd -Status

.NOTES
    Exit codes:
        0  both servers healthy
        1  backend failed
        2  frontend failed
        3  both failed
        64 cancelled or refused
        65 bad parameters
        66 apps/web does not exist yet (P1 not finished)
#>

[CmdletBinding()]
param(
    [switch]$Status,
    [switch]$HealthOnly,
    [switch]$Start,
    [switch]$Stop,
    [switch]$Restart,
    [switch]$Force
)

# --- console encoding (Windows PowerShell console code page) --------------
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ErrorActionPreference = 'Continue'

# --- fixed ports (project-wide constants, see decideLogs/06) --------------
$FrontendPort = 5174
$BackendPort  = 8789

$FrontendUrl  = "http://localhost:$FrontendPort"
$BackendUrl   = "http://127.0.0.1:$BackendPort"

$Root    = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$AppDir  = Join-Path $Root 'apps/web'
$LogDir  = Join-Path $Root 'logs'
$PidFile = Join-Path $Root '.dev.pids.tmp'

# --- parameter validation -------------------------------------------------
$modeCount = @($Status, $HealthOnly, $Start, $Stop, $Restart).Where({ $_ }).Count
if ($modeCount -gt 1) {
    Write-Host 'ERROR: pick exactly one of -Status, -HealthOnly, -Start, -Stop, -Restart' -ForegroundColor Red
    exit 65
}
if ($modeCount -eq 0) { $Status = $true }

# --- helpers ---------------------------------------------------------------

function Write-Phase {
    param([int]$Number, [int]$Total, [string]$Name)
    Write-Host ''
    Write-Host ("[{0}/{1}] {2}" -f $Number, $Total, $Name) -ForegroundColor Cyan
}

function Get-Listener {
    param([int]$Port)
    try {
        Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop |
            Select-Object -First 1
    } catch {
        $null
    }
}

function Get-ProcessInfo {
    param([int]$ProcessId)
    try {
        Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId" -ErrorAction Stop |
            Select-Object ProcessId, Name, ParentProcessId, CommandLine
    } catch {
        $null
    }
}

function Walk-ParentChain {
    param([int]$StartPid, [int]$MaxDepth = 10)
    $chain = @()
    $current = $StartPid
    $visited = @{}
    for ($i = 0; $i -lt $MaxDepth; $i++) {
        if ($current -le 0 -or $visited[$current]) { break }
        $visited[$current] = $true
        $info = Get-ProcessInfo -ProcessId $current
        if (-not $info) { break }
        $chain += [PSCustomObject]@{
            Pid       = $info.ProcessId
            Name      = $info.Name
            ParentPid = $info.ParentProcessId
        }
        $current = [int]$info.ParentProcessId
    }
    return $chain
}

function Test-IdeAncestor {
    param($Chain)
    foreach ($entry in $Chain) {
        if ($entry.Name -match '^(Code|Cursor)\.exe$') { return $true }
    }
    return $false
}

function Get-AuthState {
    $output = & npx.cmd wrangler whoami 2>&1
    if ($LASTEXITCODE -eq 0) {
        return @{ Ok = $true; Detail = 'authenticated' }
    }
    return @{ Ok = $false; Detail = ($output | Out-String).Trim() }
}

function Stop-Server {
    param([int]$Port, [string]$Label)

    $listener = Get-Listener -Port $Port
    if (-not $listener) {
        Write-Host "  $Label port $Port : not listening"
        return $true
    }

    $target = [int]$listener.OwningProcess
    $chain = Walk-ParentChain -StartPid $target

    Write-Host "  $Label port $Port is held by PID $target"
    foreach ($entry in $chain) {
        Write-Host ("    pid={0} name={1} parent={2}" -f $entry.Pid, $entry.Name, $entry.ParentPid)
    }

    if (-not $Force -and (Test-IdeAncestor -Chain $chain)) {
        Write-Host '  An ancestor looks like an IDE process. Re-run with -Force to kill anyway.' -ForegroundColor Yellow
        return $false
    }

    try {
        Stop-Process -Id $target -Force -ErrorAction Stop
        Write-Host "  stopped PID $target"
        return $true
    } catch {
        Write-Host "  failed to stop PID $target : $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Start-Server {
    param(
        [string]$Label,
        [string]$WorkingDirectory,
        [string[]]$Arguments,
        [string]$StdOut,
        [string]$StdErr
    )

    if (-not (Test-Path $WorkingDirectory)) {
        Write-Host "  $Label working directory missing: $WorkingDirectory" -ForegroundColor Red
        return $null
    }

    $process = Start-Process -FilePath 'npx.cmd' `
        -ArgumentList $Arguments `
        -WorkingDirectory $WorkingDirectory `
        -RedirectStandardOutput $StdOut `
        -RedirectStandardError $StdErr `
        -WindowStyle Hidden `
        -PassThru

    Write-Host ("  {0} started, pid {1}, log {2}" -f $Label, $process.Id, (Split-Path -Leaf $StdOut))
    return $process.Id
}

function Test-Server {
    param([string]$Url, [int]$MinStatus, [int]$MaxStatus)
    try {
        $response = Invoke-WebRequest $Url -UseBasicParsing -TimeoutSec 2
        return ($response.StatusCode -ge $MinStatus -and $response.StatusCode -le $MaxStatus)
    } catch {
        return $false
    }
}

function Write-PidFile {
    param([hashtable]$Pids)
    $lines = foreach ($key in $Pids.Keys) {
        if ($Pids[$key]) { "$key=$($Pids[$key])" }
    }
    [System.IO.File]::WriteAllLines(
        $PidFile,
        [string[]]$lines,
        [System.Text.Encoding]::ASCII
    )
}

# --- main ------------------------------------------------------------------

Write-Host 'aura-flowing dev servers' -ForegroundColor Green
Write-Host "  frontend $FrontendUrl   backend $BackendUrl"

if (-not (Test-Path $AppDir)) {
    Write-Host ''
    Write-Host "ERROR: $AppDir does not exist yet." -ForegroundColor Red
    Write-Host 'The dev servers need the P1 project scaffold. Nothing was started.' -ForegroundColor Yellow
    exit 66
}

if ($Status) {
    Write-Phase 1 5 'Recon'
    foreach ($port in @($FrontendPort, $BackendPort)) {
        $listener = Get-Listener -Port $port
        if ($listener) {
            $info = Get-ProcessInfo -ProcessId ([int]$listener.OwningProcess)
            Write-Host ("  port {0} : pid {1} {2}" -f $port, $listener.OwningProcess, $info.Name)
            foreach ($entry in (Walk-ParentChain -StartPid ([int]$listener.OwningProcess))) {
                Write-Host ("    pid={0} name={1} parent={2}" -f $entry.Pid, $entry.Name, $entry.ParentPid)
            }
        } else {
            Write-Host "  port $port : free"
        }
    }
    $auth = Get-AuthState
    Write-Host "  wrangler auth : $($auth.Detail)"
    exit 0
}

if ($HealthOnly) {
    Write-Phase 5 5 'Health check'
    $backendOk  = Test-Server -Url $BackendUrl  -MinStatus 200 -MaxStatus 499
    $frontendOk = Test-Server -Url $FrontendUrl -MinStatus 200 -MaxStatus 200
    Write-Host "  backend  $BackendUrl  : $backendOk"
    Write-Host "  frontend $FrontendUrl : $frontendOk"
    if ($backendOk -and $frontendOk) { exit 0 }
    if (-not $backendOk -and -not $frontendOk) { exit 3 }
    if (-not $backendOk) { exit 1 }
    exit 2
}

if ($Stop) {
    Write-Phase 2 5 'Stop'
    $backendStopped  = Stop-Server -Port $BackendPort  -Label 'backend'
    $frontendStopped = Stop-Server -Port $FrontendPort -Label 'frontend'
    if (-not ($backendStopped -and $frontendStopped)) { exit 64 }
    exit 0
}

if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

Write-Phase 2 5 'Surgical kill'
$backendStopped  = Stop-Server -Port $BackendPort  -Label 'backend'
$frontendStopped = Stop-Server -Port $FrontendPort -Label 'frontend'
if (-not ($backendStopped -and $frontendStopped)) {
    Write-Host 'Refused to kill. Nothing was started.' -ForegroundColor Yellow
    exit 64
}

$auth = Get-AuthState
if (-not $auth.Ok) {
    Write-Host "  wrangler auth problem: $($auth.Detail)" -ForegroundColor Yellow
    Write-Host '  run: npx wrangler logout && npx wrangler login' -ForegroundColor Yellow
}

Write-Phase 3 5 'Start backend'
$backendPid = Start-Server -Label 'backend' -WorkingDirectory $AppDir `
    -Arguments @('wrangler', 'dev', '--port', "$BackendPort") `
    -StdOut (Join-Path $LogDir 'worker.log') `
    -StdErr (Join-Path $LogDir 'worker.err.log')

Write-Phase 4 5 'Start frontend'
$frontendPid = Start-Server -Label 'frontend' -WorkingDirectory $AppDir `
    -Arguments @('next', 'dev', '-p', "$FrontendPort") `
    -StdOut (Join-Path $LogDir 'web.log') `
    -StdErr (Join-Path $LogDir 'web.err.log')

Write-PidFile -Pids @{ backend = $backendPid; frontend = $frontendPid }

Write-Phase 5 5 'Health check'
$backendOk  = $false
$frontendOk = $false
for ($i = 1; $i -le 30; $i++) {
    if (-not $backendOk)  { $backendOk  = Test-Server -Url $BackendUrl  -MinStatus 200 -MaxStatus 499 }
    if (-not $frontendOk) { $frontendOk = Test-Server -Url $FrontendUrl -MinStatus 200 -MaxStatus 200 }
    if ($backendOk -and $frontendOk) { break }
    Start-Sleep -Seconds 1
}

Write-Host "  backend  $BackendUrl  : $backendOk"
Write-Host "  frontend $FrontendUrl : $frontendOk"

if ($backendOk -and $frontendOk) { exit 0 }
if (-not $backendOk -and -not $frontendOk) { exit 3 }
if (-not $backendOk) { exit 1 }
exit 2
