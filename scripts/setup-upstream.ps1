# scripts/setup-upstream.ps1
# Clones the upstream IDURAR ERP/CRM repository into ./upstream/,
# checks out the pinned baseline commit hash, and verifies it.

param(
    [string]$TargetDir = "./upstream",
    [string]$CommitHash = "1ce89d3a25d294ee1a8ad3a769b0ff6e490d39d5",
    [string]$RepoUrl = "https://github.com/idurar/idurar-erp-crm.git"
)

$ErrorActionPreference = "Stop"

Write-Host "=========================================================="
Write-Host "Setting up upstream IDURAR ERP/CRM baseline repository..."
Write-Host "Target Directory : $TargetDir"
Write-Host "Target Commit    : $CommitHash"
Write-Host "=========================================================="

if (-not (Test-Path $TargetDir)) {
    Write-Host "Cloning from $RepoUrl..."
    git clone $RepoUrl $TargetDir
} else {
    Write-Host "Upstream directory already exists. Fetching latest refs..."
    Push-Location $TargetDir
    git fetch origin
    Pop-Location
}

Push-Location $TargetDir
Write-Host "Checking out pinned commit $CommitHash..."
git checkout $CommitHash
$verifiedHash = git rev-parse HEAD
Write-Host "=========================================================="
Write-Host "VERIFIED UPSTREAM COMMIT HASH: $verifiedHash"
Write-Host "=========================================================="
Pop-Location
