param(
    [double]$LimitGb = 20,
    [string]$RepoRoot = "",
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

if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    $RepoRoot = Split-Path -Parent $PSScriptRoot
}
$RepoRoot = (Resolve-Path -LiteralPath $RepoRoot).Path
$parent = Split-Path -Parent $RepoRoot

$targets = New-Object System.Collections.Generic.List[hashtable]
$seen = New-Object System.Collections.Generic.HashSet[string]

function Add-Target([string]$Name, [string]$Path, [string]$Clean) {
    $key = $Path.ToLowerInvariant()
    if ($seen.Add($key)) {
        $targets.Add(@{ Name = $Name; Path = $Path; Clean = $Clean; Bytes = [int64]0 })
    }
}

# Include this checkout plus any git worktrees registered to the same repo.
$checkouts = New-Object System.Collections.Generic.List[string]
$checkouts.Add($RepoRoot)
$gitWorktrees = @()
try {
    $gitWorktrees = git -C $RepoRoot worktree list --porcelain 2>$null | Where-Object { $_ -like "worktree *" } | ForEach-Object { $_.Substring(9).Trim() }
} catch {}
foreach ($wt in $gitWorktrees) {
    if ($wt -and (Test-Path -LiteralPath $wt) -and ($checkouts -notcontains $wt)) {
        $resolved = (Resolve-Path -LiteralPath $wt).Path
        if ($checkouts -notcontains $resolved) { $checkouts.Add($resolved) }
    }
}
foreach ($root in $checkouts) {
    $short = Split-Path -Leaf $root
    Add-Target "$short/server/target" (Join-Path $root "server\target") "cargo"
    Add-Target "$short/web/.next" (Join-Path $root "web\.next") "remove"
    Add-Target "$short/web/node_modules" (Join-Path $root "web\node_modules") "remove"
    Add-Target "$short/web/out" (Join-Path $root "web\out") "remove"
    Add-Target "$short/.cache" (Join-Path $root ".cache") "remove"
}

if ($env:CARGO_HOME) {
    $cargoHome = $env:CARGO_HOME
} else {
    $cargoHome = Join-Path $HOME ".cargo"
}
Add-Target "cargo-home" $cargoHome "cargo-cache"

function Update-Sizes {
    foreach ($t in $targets) { $t.Bytes = Get-DirSizeBytes $t.Path }
}

Update-Sizes
$total = [int64]0
$report = @()
foreach ($t in $targets) {
    $total += $t.Bytes
    $report += [pscustomobject]@{
        Path = $t.Name
        GB = [math]::Round($t.Bytes / 1GB, 3)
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
    Write-Output "OVER LIMIT: rerun with -Apply to trim caches in safe order until under limit."
    exit 2
}

# Trim cheap regenerable outputs first, then compiled target dirs, then Cargo registry cache.
$order = @("remove-next", "remove-cache", "remove-node", "cargo", "cargo-cache")
$removed = @()
foreach ($phase in $order) {
    if ($total -le $limitBytes) { break }
    foreach ($t in $targets) {
        if ($total -le $limitBytes) { break }
        if (-not (Test-Path -LiteralPath $t.Path)) { continue }
        $shouldClean = $false
        if ($phase -eq "remove-next" -and $t.Clean -eq "remove" -and $t.Name -like "*web/.next") { $shouldClean = $true }
        if ($phase -eq "remove-cache" -and $t.Clean -eq "remove" -and $t.Name -like "*.cache") { $shouldClean = $true }
        if ($phase -eq "remove-node" -and $t.Clean -eq "remove" -and $t.Name -like "*web/node_modules") { $shouldClean = $true }
        if ($phase -eq "remove-node" -and $t.Clean -eq "remove" -and $t.Name -like "*web/out") { $shouldClean = $true }
        if ($phase -eq "cargo" -and $t.Clean -eq "cargo") { $shouldClean = $true }
        if ($phase -eq "cargo-cache" -and $t.Clean -eq "cargo-cache") { $shouldClean = $true }
        if (-not $shouldClean) { continue }

        if ($t.Clean -eq "cargo") {
            $serverDir = Split-Path -Parent (Split-Path -Parent $t.Path)
            $serverDir = Join-Path $serverDir "server"
            Push-Location $serverDir
            try { cargo clean | Out-Host } finally { Pop-Location }
        } elseif ($t.Clean -eq "cargo-cache") {
            foreach ($sub in @("registry\cache", "registry\src", "git\db", "git\checkouts")) {
                $p = Join-Path $t.Path $sub
                if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Recurse -Force }
            }
        } else {
            Remove-Item -LiteralPath $t.Path -Recurse -Force
        }
        $afterBytes = Get-DirSizeBytes $t.Path
        $total = $total - $t.Bytes + $afterBytes
        $t.Bytes = $afterBytes
        $removed += $t.Name
        Write-Output ("cleaned: {0} -> total {1} GB" -f $t.Name, [math]::Round($total / 1GB, 3))
    }
}

Update-Sizes
$final = [int64]0
foreach ($t in $targets) { $final += $t.Bytes }
Write-Output ("Total after cleanup: {0} GB (limit {1} GB)" -f [math]::Round($final / 1GB, 3), $LimitGb)
if ($final -gt $limitBytes) {
    Write-Output "STILL OVER LIMIT after safe cleanup."
    exit 3
}
Write-Output "CLEANUP: done, under limit."
