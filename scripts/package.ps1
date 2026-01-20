# QuickPrompt for ChatGPT - Packaging Script
# This script creates a clean ZIP file with only the necessary files for Chrome Web Store submission

param(
    [string]$OutputName = "QuickPrompt-for-ChatGPT"
)

# Get script directory and project root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

# Change to project root
Set-Location $ProjectRoot

# Get version from manifest.json
$Manifest = Get-Content "manifest.json" | ConvertFrom-Json
$Version = $Manifest.version

# Define output paths
$DistDir = Join-Path $ProjectRoot "dist"
$ZipName = "$OutputName-v$Version.zip"
$ZipPath = Join-Path $ProjectRoot $ZipName

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "QuickPrompt for ChatGPT - Packager" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Version: $Version" -ForegroundColor Green
Write-Host "Output: $ZipName" -ForegroundColor Green
Write-Host ""

# Clean up previous dist folder and zip
if (Test-Path $DistDir) {
    Write-Host "Cleaning previous dist folder..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force $DistDir
}

if (Test-Path $ZipPath) {
    Write-Host "Removing previous ZIP file..." -ForegroundColor Yellow
    Remove-Item -Force $ZipPath
}

# Create dist folder
Write-Host "Creating dist folder..." -ForegroundColor Yellow
New-Item -ItemType Directory -Path $DistDir -Force | Out-Null

# Copy required files
Write-Host "Copying required files..." -ForegroundColor Yellow

# 1. manifest.json
Copy-Item "manifest.json" -Destination $DistDir
Write-Host "  ✓ manifest.json" -ForegroundColor Green

# 2. _locales (multilingual support)
Copy-Item "_locales" -Destination $DistDir -Recurse
Write-Host "  ✓ _locales/" -ForegroundColor Green

# 3. icons
Copy-Item "icons" -Destination $DistDir -Recurse
Write-Host "  ✓ icons/" -ForegroundColor Green

# 4. src folder (all source code)
Copy-Item "src" -Destination $DistDir -Recurse
Write-Host "  ✓ src/" -ForegroundColor Green

# 5. privacy-policy.html (optional but recommended)
if (Test-Path "privacy-policy.html") {
    Copy-Item "privacy-policy.html" -Destination $DistDir
    Write-Host "  ✓ privacy-policy.html" -ForegroundColor Green
}

# Create ZIP file
Write-Host ""
Write-Host "Creating ZIP file..." -ForegroundColor Yellow
Compress-Archive -Path "$DistDir\*" -DestinationPath $ZipPath -Force

# Get ZIP file size
$ZipSize = (Get-Item $ZipPath).Length
$ZipSizeKB = [math]::Round($ZipSize / 1024, 2)
$ZipSizeMB = [math]::Round($ZipSize / 1024 / 1024, 2)

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Packaging Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Output file: $ZipPath" -ForegroundColor White
Write-Host "File size: $ZipSizeKB KB ($ZipSizeMB MB)" -ForegroundColor White
Write-Host ""
Write-Host "Files included:" -ForegroundColor White
Get-ChildItem $DistDir -Recurse | ForEach-Object {
    $RelativePath = $_.FullName.Replace($DistDir + "\", "")
    if ($_.PSIsContainer) {
        Write-Host "  📁 $RelativePath/" -ForegroundColor Blue
    } else {
        $SizeKB = [math]::Round($_.Length / 1024, 2)
        Write-Host "  📄 $RelativePath ($SizeKB KB)" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "Ready for Chrome Web Store submission!" -ForegroundColor Green
Write-Host ""
