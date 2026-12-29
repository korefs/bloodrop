#Requires -Version 5.1
# Builds what is distributed: build\bloodrop (the desktop app) and build\receiver (the web page).
param([ValidateSet('all', 'app', 'receiver')][string]$Part = 'all')
$ErrorActionPreference = 'Stop'

$root = Split-Path $PSScriptRoot
$blood = (Get-Command blood -ErrorAction SilentlyContinue).Source
if (-not $blood) { $blood = "$env:LOCALAPPDATA\Programs\Blood\bin\blood.exe" }

function Invoke-Blood([string[]]$Arguments) {
    & $blood @Arguments | Out-Host
    if ($LASTEXITCODE) { throw "blood $($Arguments -join ' ') failed with code $LASTEXITCODE" }
}

Push-Location $root
try {
    if ($Part -ne 'receiver') {
        if (-not (Test-Path 'app\vendor\lib\datachannel.dll')) { throw 'Run tools\setup.ps1 first: app\vendor is missing.' }
        New-Item -ItemType Directory -Force 'build\bloodrop\licenses' | Out-Null
        Invoke-Blood @('build', 'app', '--release', '-o', 'build/bloodrop/Bloodrop.exe')
        Copy-Item 'app\vendor\lib\datachannel.dll' 'build\bloodrop'
        Copy-Item 'app\vendor\licenses\*' 'build\bloodrop\licenses'
        # The program contains parts of Blood's own library.
        $installed = Split-Path (Split-Path $blood)
        Copy-Item "$installed\LICENSE" 'build\bloodrop\licenses\blood.txt'
        Copy-Item "$installed\THIRD-PARTY-NOTICES.md" 'build\bloodrop\licenses\blood-third-party.txt'
        Copy-Item "$installed\UNICODE-LICENSE.txt" 'build\bloodrop\licenses\unicode.txt'
    }
    if ($Part -ne 'app') {
        New-Item -ItemType Directory -Force 'build\receiver' | Out-Null
        Invoke-Blood @('build', 'receiver', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '--release', '-o', 'build/receiver/receiver.wasm')
        Copy-Item 'receiver\web\*' 'build\receiver'
        # Workers serves receiver.html at /receiver, preserving the link fragment.
        Copy-Item 'receiver\web\index.html' 'build\receiver\receiver.html'
    }
} finally { Pop-Location }
