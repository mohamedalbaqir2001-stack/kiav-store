$ErrorActionPreference = 'Stop'
$source = $PSScriptRoot
$destination = Join-Path (Split-Path -Parent $source) 'kiav-shop-v2.zip'
if (Test-Path -LiteralPath $destination) {
    throw "Archive already exists: $destination"
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($source, $destination)
Write-Output "Created $destination"
