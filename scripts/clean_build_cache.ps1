param(
    [double]$LimitGb = 20,
    [switch]$Apply
)

$ErrorActionPreference = "Stop"

function Get-DirSizeBytes([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path)) { return [int64]0 }
    $sum = (Get-ChildItem -LiteralPath $Path -Recurse -File -ErrorAction SilentlyContinue |
        Measure-Object -Property Length -Sum).Sum
    if ($null -eq $sum) { return [int64]0 }
    return [int64]$sum
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$targets = @(
    @{ Name = "server/target"; Path = (Join-Path $repoRoot "server\target"); Clean = "cargo" },
    @{ Name = "web/.next"; Path = (Join-Path $repoRoot "web\.next"); Clean = "remove" },
    @{ Name = "web/node_modules"; Path = (Join-Path $repoRoot "web\node_modules"); Clean = "remove" },
    @{ Name = "repo/.cache"; Path = (Join-Path $repoRoot ".cache"); Clean = "remove" }
)
if ($env:CARGO_HOME) {
    $cargoHome = $env:CARGO_HOME
} else {
    $cargoHome = Join-Path $HOME ".cargo"
}
$targets += @{ Name = "cargo-home"; Path = $cargoHome; Clean = "cargo-cache" }

$total = [int64]0
$report = @()
foreach ($t in $targets) {
    $bytes = Get-DirSizeBytes $t.Path
    $total += $bytes
    $report += [pscustomobject]@{
        Path = $t.Name
        GB = [math]::Round($bytes / 1GB, 3)
        Exists = Test-Path -LiteralPath $t.Path
    }
}

$limitBytes = [int64]($LimitGb * 1GB)
Write-Output ("Rust/web build cache limit: {0} GB" -f $LimitGb)
$report | Format-Table -AutoSize | Out-String | Write-Output
Write-Output ("Total tracked build/cache: {0} GB (limit {1} GB)" -f [math]::Round($total / 1GB, 3), $LimitGb)

if ($total -le $limitBytes) {
    Write-Output "CLEANUP: not needed, under limit."
    exit 0
}

if (-not $Apply) {
    Write-Output "OVER LIMIT: rerun with -Apply to clean server/target, web/.next, web/node_modules, repo/.cache, and cargo registry cache."
    exit 2
}

foreach ($t in $targets) {
    if (-not (Test-Path -LiteralPath $t.Path)) { continue }
    if ($t.Clean -eq "cargo") {
        Push-Location (Join-Path $repoRoot "server")
        try { cargo clean | Out-Host } finally { Pop-Location }
    } elseif ($t.Clean -eq "cargo-cache") {
        foreach ($sub in @("registry\cache", "registry\src", "git\db", "git\checkouts")) {
            $p = Join-Path $t.Path $sub
            if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Recurse -Force }
        }
    } else {
        Remove-Item -LiteralPath $t.Path -Recurse -Force
    }
    Write-Output ("cleaned: {0}" -f $t.Name)
}
$after = [int64]0
foreach ($t in $targets) { $after += Get-DirSizeBytes $t.Path }
Write-Output ("Total after cleanup: {0} GB" -f [math]::Round($after / 1GB, 3))
