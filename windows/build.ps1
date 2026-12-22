[CmdletBinding()]
param([switch]$Test)
$ErrorActionPreference = 'Stop'
$version = '1.0.4402.50'
$digest = 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
$cache = Join-Path $PSScriptRoot '.sdk'
$out = Join-Path $PSScriptRoot 'out'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$html = Join-Path $PSScriptRoot '../dist/index.html'
if (!(Test-Path -LiteralPath $html)) { throw 'Run npm run build before packaging Windows.' }
if (!(Test-Path -LiteralPath $compiler)) { throw '.NET Framework 4.8 x64 is required.' }
New-Item -ItemType Directory -Path $cache,$out -Force | Out-Null

# Pin both version and archive contents. Only local build artifacts are cached.
$archive = Join-Path $cache "$version.zip"
if (!(Test-Path -LiteralPath $archive)) {
    $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
    Invoke-WebRequest -Uri $url -OutFile $archive
}
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash -ne $digest) { throw 'Unexpected WebView2 SDK archive.' }
$sdk = Join-Path $cache $version
Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
$assemblies = @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll')
foreach ($assembly in $assemblies) {
    Copy-Item -LiteralPath (Join-Path $sdk "lib/net462/$assembly") -Destination $out -Force
}
Copy-Item -LiteralPath (Join-Path $sdk 'runtimes/win-x64/native/WebView2Loader.dll') -Destination $out -Force
foreach ($file in 'LICENSE.txt','NOTICE.txt') {
    Copy-Item -LiteralPath (Join-Path $sdk $file) -Destination (Join-Path $out "WebView2-$file") -Force
}
Copy-Item -LiteralPath $html -Destination (Join-Path $out 'CalcPass.html') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '../LICENSE') -Destination (Join-Path $out 'LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '../BRAND.md') -Destination $out -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'OKU.txt') -Destination $out -Force

# The application's square-root and plus mark, matching the offline favicon.
Add-Type -AssemblyName System.Drawing
$icon = Join-Path $cache 'CalcPass.ico'
$bmp = [Drawing.Bitmap]::new(64,64)
$draw = [Drawing.Graphics]::FromImage($bmp)
$draw.Clear([Drawing.Color]::FromArgb(9,22,36))
$draw.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(175,255,56),5)
$draw.DrawLines($pen,[Drawing.Point[]]@([Drawing.Point]::new(6,30),[Drawing.Point]::new(17,30),[Drawing.Point]::new(26,48),[Drawing.Point]::new(40,14),[Drawing.Point]::new(58,14)))
$draw.DrawLine($pen,37,36,56,36)
$draw.DrawLine($pen,47,26,47,46)
$ico = [Drawing.Icon]::FromHandle($bmp.GetHicon())
$stream = [IO.File]::Create($icon)
try { $ico.Save($stream) }
finally { $stream.Dispose(); $ico.Dispose(); $pen.Dispose(); $draw.Dispose(); $bmp.Dispose() }

$exe = Join-Path $out 'CalcPass.exe'
$references = $assemblies | ForEach-Object { "/reference:$out\$_" }
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$exe" "/win32icon:$icon" "/win32manifest:$PSScriptRoot\app.manifest" "/resource:$PSScriptRoot\host.js,host.js" /reference:System.Drawing.dll /reference:System.Windows.Forms.dll @references "$PSScriptRoot\CalcPass.cs"
if ($LASTEXITCODE -ne 0) { throw 'CalcPass compiler failed.' }
if ($Test) {
    $errors = Join-Path $cache 'smoke.log'
    $p = Start-Process -FilePath $exe -ArgumentList '--smoke-test' -WindowStyle Hidden -RedirectStandardError $errors -PassThru -Wait
    if ($p.ExitCode -ne 0) { throw "Desktop test failed. $(Get-Content -LiteralPath $errors -Raw)" }
    Write-Output 'Windows smoke test passed. Mini, full, pin, unpin, 9 / 4 = 2.25.'
}
Write-Output "Windows x64 package ready in $out"
