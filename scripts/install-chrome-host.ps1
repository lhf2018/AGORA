$ErrorActionPreference = 'Stop'

$project = Split-Path -Parent $PSScriptRoot
$extensionPath = (Resolve-Path -LiteralPath (Join-Path $project 'chrome-extension')).Path
$python = Join-Path $project 'venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python -PathType Leaf)) {
    throw 'Agora virtual environment is missing. Follow the setup steps in README.md first.'
}
& $python -c 'import flask, flask_caching, requests, feedparser, dateutil'
if ($LASTEXITCODE -ne 0) {
    throw 'Install Agora requirements in the virtual environment before registering the Chrome host.'
}

# Chrome derives an unpacked extension ID from the UTF-16 path on Windows.
$normalizedPath = $extensionPath.Substring(0, 1).ToUpperInvariant() + $extensionPath.Substring(1)
$sha = [Security.Cryptography.SHA256]::Create()
try {
    $hash = $sha.ComputeHash([Text.Encoding]::Unicode.GetBytes($normalizedPath))
} finally {
    $sha.Dispose()
}
$hex = [BitConverter]::ToString($hash, 0, 16).Replace('-', '')
$extensionId = -join ($hex.ToCharArray() | ForEach-Object { [char](97 + [Convert]::ToInt32([string]$_, 16)) })

$manifestDirectory = Join-Path $env:LOCALAPPDATA 'Agora'
$manifestPath = Join-Path $manifestDirectory 'com.agora.local.json'
$manifest = @{
    name = 'com.agora.local'
    description = 'Starts the local Agora service for the Chrome extension'
    path = $python
    args = @((Join-Path $PSScriptRoot 'agora-chrome-host.py'))
    type = 'stdio'
    allowed_origins = @("chrome-extension://$extensionId/")
}
New-Item -ItemType Directory -Path $manifestDirectory -Force | Out-Null
$json = $manifest | ConvertTo-Json
[IO.File]::WriteAllText($manifestPath, $json, (New-Object Text.UTF8Encoding($false)))

$registryPath = 'Software\Google\Chrome\NativeMessagingHosts\com.agora.local'
$registryKey = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($registryPath)
try {
    $registryKey.SetValue('', $manifestPath, [Microsoft.Win32.RegistryValueKind]::String)
} finally {
    $registryKey.Dispose()
}
Write-Output "Agora Chrome launcher registered for $extensionId."
