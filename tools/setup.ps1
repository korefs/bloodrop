#Requires -Version 5.1
# Builds the WebRTC library that the desktop app loads (libdatachannel with Mbed TLS) from pinned
# sources, and puts it in app/vendor. Needed once; run it again with -Force after changing a version.
# Needs git, CMake, and Visual Studio 2022 with the C++ tools.
param([switch]$Force)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$rtcCommit = 'af4d275e6a61ba3da7ed83dec8d2edb63f51a2bc' # v0.25.0
$tlsVersion = '3.6.8'
$tlsSha256 = 'bc54b818e87f49c0b3281dd85d24adaede0e63b4e822e3fbd49c005a38b9595b'

$root = Split-Path $PSScriptRoot
$vendor = Join-Path $root 'app\vendor'
$work = Join-Path $root 'build\webrtc'
$stamp = Join-Path $vendor 'version.txt'
$version = "libdatachannel $rtcCommit, Mbed TLS $tlsVersion"

if (-not $Force -and (Test-Path $stamp) -and (Get-Content $stamp -Raw).Trim() -eq $version) {
    Write-Host "app\vendor is up to date: $version"
    return
}

function Invoke-Tool([string]$Name, [string[]]$Arguments) {
    & $Name @Arguments | Out-Host
    if ($LASTEXITCODE) { throw "$Name $($Arguments -join ' ') failed with code $LASTEXITCODE" }
}

New-Item -ItemType Directory -Force $work | Out-Null
$tls = Join-Path $work "mbedtls-$tlsVersion"
$rtc = Join-Path $work 'libdatachannel'
$prefix = Join-Path $work 'prefix'

if (-not (Test-Path $tls)) {
    $archive = "$tls.tar.bz2"
    Invoke-WebRequest "https://github.com/Mbed-TLS/mbedtls/releases/download/mbedtls-$tlsVersion/mbedtls-$tlsVersion.tar.bz2" -OutFile $archive -UseBasicParsing
    $hash = (Get-FileHash $archive -Algorithm SHA256).Hash.ToLower()
    if ($hash -ne $tlsSha256) { Remove-Item $archive; throw "Mbed TLS has an unexpected SHA-256: $hash" }
    # CMake unpacks it: the tar.exe of older Windows has no bzip2 of its own and can hang on a .tar.bz2.
    Push-Location $work
    try { Invoke-Tool cmake @('-E', 'tar', 'xf', $archive) } finally { Pop-Location }
}
if (-not (Test-Path (Join-Path $rtc '.git'))) {
    Invoke-Tool git @('clone', '--quiet', '--filter=blob:none', '--no-checkout', 'https://github.com/paullouisageneau/libdatachannel.git', $rtc)
}
Invoke-Tool git @('-C', $rtc, 'checkout', '--quiet', $rtcCommit)
Invoke-Tool git @('-C', $rtc, 'submodule', 'update', '--quiet', '--init', '--recursive', '--depth', '1')

# libdatachannel refers to DTLS-SRTP even when it is built without media.
$config = Join-Path $tls 'include\mbedtls\mbedtls_config.h'
$text = [IO.File]::ReadAllText($config)
[IO.File]::WriteAllText($config, $text.Replace('//#define MBEDTLS_SSL_DTLS_SRTP', '#define MBEDTLS_SSL_DTLS_SRTP'))

# The C runtime goes inside the DLL, so the app needs no Visual C++ package.
$common = @('-G', 'Visual Studio 17 2022', '-A', 'x64', '-DCMAKE_POLICY_DEFAULT_CMP0091=NEW', '-DCMAKE_MSVC_RUNTIME_LIBRARY=MultiThreaded')
$jobs = [string][Math]::Max(1, [Environment]::ProcessorCount - 2)
Invoke-Tool cmake (@('-S', $tls, '-B', "$work\b-tls") + $common + @('-DENABLE_PROGRAMS=OFF', '-DENABLE_TESTING=OFF', '-DMSVC_STATIC_RUNTIME=ON', "-DCMAKE_INSTALL_PREFIX=$prefix"))
Invoke-Tool cmake @('--build', "$work\b-tls", '--config', 'Release', '--target', 'install', '--parallel', $jobs)
Invoke-Tool cmake (@('-S', $rtc, '-B', "$work\b-rtc") + $common + @('-DUSE_MBEDTLS=ON', '-DNO_WEBSOCKET=ON', '-DNO_MEDIA=ON', '-DNO_EXAMPLES=ON', '-DNO_TESTS=ON', "-DCMAKE_PREFIX_PATH=$prefix"))
Invoke-Tool cmake @('--build', "$work\b-rtc", '--config', 'Release', '--target', 'datachannel', '--parallel', $jobs)

New-Item -ItemType Directory -Force "$vendor\lib", "$vendor\licenses" | Out-Null
Copy-Item "$work\b-rtc\Release\datachannel.dll", "$work\b-rtc\Release\datachannel.lib" "$vendor\lib"
Copy-Item "$rtc\LICENSE" "$vendor\licenses\libdatachannel.txt"
Copy-Item "$rtc\deps\libjuice\LICENSE" "$vendor\licenses\libjuice.txt"
Copy-Item "$rtc\deps\usrsctp\LICENSE.md" "$vendor\licenses\usrsctp.txt"
Copy-Item "$rtc\deps\plog\LICENSE" "$vendor\licenses\plog.txt"
Copy-Item "$tls\LICENSE" "$vendor\licenses\mbedtls.txt"
[IO.File]::WriteAllText($stamp, $version)
Write-Host "app\vendor is ready: $version"
