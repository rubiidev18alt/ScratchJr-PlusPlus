# Builds a portable Windows x64 desktop release of ScratchJr.
# Assembles: Electron runtime + application + production node_modules,
# verifies the Babel toolchain resolves, smoke-tests the executable,
# then zips the result into dist/.
#
# Expects: $env:RUNNER_TEMP\electron.zip  (electron-v1.8.2-win32-x64.zip)
# Override with $env:ELECTRON_ZIP to use a local copy.

$ErrorActionPreference = 'Stop'

$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$electronZip = if ($env:ELECTRON_ZIP) { $env:ELECTRON_ZIP } else { Join-Path $env:RUNNER_TEMP 'electron.zip' }
$pkg = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$outName = 'ScratchJr-win32-x64'
$stage = Join-Path $root "dist\$outName"
$zipPath = Join-Path $root ("dist\ScratchJr-win64-" + $pkg.version + '.zip')

function Fail ($msg) {
    Write-Output "::error::$msg"
    throw $msg
}

Write-Host "==> staging Electron runtime from $electronZip"
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force $stage | Out-Null
Expand-Archive -Path $electronZip -DestinationPath $stage

# trim the runtime: drop the default app, devtools resources and extra locales
Remove-Item -Force (Join-Path $stage 'resources\default_app.asar') -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $stage 'resources\devtools_resources.pak') -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $stage 'devtools_resources.pak') -ErrorAction SilentlyContinue
Get-ChildItem (Join-Path $stage 'locales') -Filter *.pak -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne 'en-US.pak' } | Remove-Item -Force

# rename the executable
Move-Item (Join-Path $stage 'electron.exe') (Join-Path $stage 'ScratchJr.exe')

Write-Host '==> assembling resources/app'
$appDir = Join-Path $stage 'resources\app'
New-Item -ItemType Directory -Force $appDir | Out-Null

# package.json for the packaged app: production entry point and the compiler
# toolchain as runtime dependencies.  NOTE: this must NOT carry the repo's
# devDependencies - npm --omit=dev silently skips packages that appear in both
# dependencies and devDependencies (that bug shipped a build with missing
# babel presets once).
$deps = [ordered]@{
    'electron-compile'                      = '^6.4.2'
    'electron-compilers'                    = '^5.9.0'
    'electron-is-dev'                       = '^0.3.0'
    'electron-squirrel-startup'             = '^1.0.0'
    'intl'                                  = '^1.2.5'
    'intl-messageformat'                    = '^2.2.0'
    'jszip'                                 = '^3.1.5'
    'snapsvg'                               = '^0.5.1'
    'sql.js'                                = '^0.4.0'
    'hoek'                                  = '^4.2.1'
    'babel-preset-env'                      = '^1.6.1'
    'babel-preset-react'                    = '^6.24.1'
    'babel-plugin-transform-async-to-generator' = '^6.24.1'
}
$appPkg = [ordered]@{
    name        = $pkg.name
    productName = $pkg.productName
    version     = $pkg.version
    description = $pkg.description
    main        = 'src/compile-init.js'
    dependencies = $deps
}
($appPkg | ConvertTo-Json -Depth 10) | Set-Content (Join-Path $appDir 'package.json')

Copy-Item -Recurse (Join-Path $root 'src') (Join-Path $appDir 'src')
Copy-Item (Join-Path $root '.compilerc') (Join-Path $appDir '.compilerc')

Write-Host '==> installing production dependencies'
Push-Location $appDir
npm install --omit=dev --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "npm install failed" }
Pop-Location

# the compiler toolchain must be present or the app cannot boot
foreach ($needed in 'babel-preset-env', 'babel-preset-react', 'babel-plugin-transform-async-to-generator') {
    if (-not (Test-Path (Join-Path $appDir "node_modules\$needed"))) {
        Fail "missing $needed in packaged node_modules"
    }
}

# trim sql.js: keep only the build the app loads
$sqlJs = Join-Path $appDir 'node_modules\sql.js'
Remove-Item -Recurse -Force (Join-Path $sqlJs 'gh-pages') -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $sqlJs 'js\sql-debug.js') -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $sqlJs 'js\sql-memory-growth.js') -ErrorAction SilentlyContinue

Write-Host '==> compile smoke test (babel preset/plugin resolution)'
node (Join-Path $root 'scripts\smoke-compile.js') $appDir
if ($LASTEXITCODE -ne 0) { Fail "compile smoke test failed" }

# a note for the person downloading the build
@"
ScratchJr Desktop $($pkg.version) - Windows 64-bit test build

Run:  ScratchJr.exe

If Windows SmartScreen shows a warning (the build is not code-signed),
click 'More info' -> 'Run anyway'.  Do not move ScratchJr.exe out of
this folder: it needs the resources\ directory next to it.
"@ | Set-Content (Join-Path $stage 'README.txt')

Write-Host '==> exe smoke test (process + renderer must start)'
$smokeErr = Join-Path $env:RUNNER_TEMP 'smoke-err.log'
$smokeOut = Join-Path $env:RUNNER_TEMP 'smoke-out.log'
$smoke = Start-Process -FilePath (Join-Path $stage 'ScratchJr.exe') `
    -ArgumentList '--disable-gpu' -PassThru `
    -RedirectStandardOutput $smokeOut -RedirectStandardError $smokeErr
Start-Sleep -Seconds 15
# a crashed main process can sit behind an error dialog, so also require a
# child (renderer) process to exist - that means the window actually opened
$children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($smoke.Id)" -ErrorAction SilentlyContinue)
if ($smoke.HasExited -or $children.Count -lt 1) {
    $detail = "exited=$($smoke.HasExited) children=$($children.Count)"
    foreach ($log in $smokeErr, (Join-Path $stage 'resources\app\crash.log')) {
        if ((Test-Path $log) -and (Get-Item $log).Length -gt 0) {
            $detail += ' :: ' + ((Get-Content $log -Raw) -replace '\s+', ' ')
        }
    }
    Fail "exe smoke test failed ($detail)"
}
Stop-Process -Id $smoke.Id -Force -ErrorAction SilentlyContinue
Write-Host 'smoke test ok (app + renderer stayed alive for 15s)'

Write-Host "==> creating $zipPath"
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
$sevenZip = 'C:\Program Files\7-Zip\7z.exe'
if (Test-Path $sevenZip) {
    & $sevenZip a -tzip -mx=9 $zipPath $stage | Out-Null
} else {
    Compress-Archive -Path $stage -DestinationPath $zipPath -CompressionLevel Optimal
}
Write-Host ('==> done: ' + $zipPath + ' (' + [math]::Round((Get-Item $zipPath).Length / 1MB, 1) + ' MB)')
