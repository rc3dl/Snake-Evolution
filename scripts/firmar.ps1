# Firma el APK compilado con la clave oficial. Se abre con doble clic en scripts/Firmar.cmd.
# La contraseña la pide apksigner y va directa a él: este guion no la ve, no la guarda ni la escribe.
param([string]$Clave, [string]$Huella) # solo para ensayar con una clave de mentira
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot
$carpeta = Join-Path $raiz 'android\app\build\outputs\apk\release'
$entrada = Join-Path $carpeta 'app-release-unsigned.apk'
$salida = Join-Path $carpeta 'app-release.apk'
$version = (Get-Content (Join-Path $raiz 'package.json') -Raw | ConvertFrom-Json).version
if (-not $Huella) { $Huella = (Get-Content (Join-Path $raiz 'recursos-android\firma-oficial.txt') -Raw).Trim() }

function Exit-Firma([string]$Texto, [string]$Color, [int]$Codigo) {
  Write-Host "`n  $Texto`n" -ForegroundColor $Color
  exit $Codigo
}

if (-not (Test-Path $entrada)) { Exit-Firma 'No hay ningún APK por firmar. Avisa a Claude.' Red 1 }
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$herramientas = Get-ChildItem (Join-Path $sdk 'build-tools') -Directory | Sort-Object { [version]($_.Name -replace '[^\d.].*') } | Select-Object -Last 1
$apksigner = Join-Path $herramientas.FullName 'lib\apksigner.jar'
$java = @("$env:USERPROFILE\.jdks\*\bin\java.exe", "$env:ProgramFiles\Android\Android Studio\jbr\bin\java.exe") |
  ForEach-Object { Get-ChildItem $_ -ErrorAction SilentlyContinue } | Select-Object -First 1 -ExpandProperty FullName
if (-not $java) { Exit-Firma 'No encuentro Java. Avisa a Claude.' Red 1 }

Write-Host "`n  FIRMAR SNAKE EVOLUTION $version`n" -ForegroundColor Yellow
if (-not $Clave) {
  Write-Host '  1. Elige tu archivo de clave (.jks) en la ventana que se abre.'
  Add-Type -AssemblyName System.Windows.Forms
  $duena = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }
  $ventana = New-Object System.Windows.Forms.OpenFileDialog -Property @{
    Title = "Elige tu clave para firmar Snake Evolution $version"; Filter = 'Clave de firma|*.jks;*.keystore|Todos los archivos|*.*'
  }
  if ($ventana.ShowDialog($duena) -ne 'OK') { Exit-Firma 'No has elegido ninguna clave. No se ha firmado nada.' Yellow 1 }
  $Clave = $ventana.FileName
}
Write-Host "`n  2. Escribe tu contraseña y pulsa Enter. No verás las letras: es normal."
Write-Host "     (La pregunta sale en inglés: «Keystore password».)`n"
$ErrorActionPreference = 'Continue' # los avisos de Java no son fallos

for ($intento = 1; $intento -le 3; $intento++) {
  if (Test-Path $salida) { Remove-Item $salida -Force }
  & $java -jar $apksigner sign --ks $Clave --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled false --v4-signing-enabled false --out $salida $entrada 2>$null
  if ($LASTEXITCODE -eq 0 -and (Test-Path $salida)) { break }
  if (Test-Path $salida) { Remove-Item $salida -Force }
  if ($intento -eq 3) { Exit-Firma 'No se pudo firmar. No se ha publicado nada: avisa a Claude.' Red 1 }
  Write-Host "`n  No ha funcionado. Suele ser la contraseña: escríbela otra vez.`n" -ForegroundColor Yellow
}

$datos = & $java -jar $apksigner verify --print-certs $salida 2>$null
if ($LASTEXITCODE -ne 0 -or -not ($datos -match "certificate SHA-256 digest: $Huella")) {
  Remove-Item $salida -Force
  Exit-Firma 'Esa no es la clave oficial del juego. Cierra, vuelve a abrir y elige la otra.' Red 2
}
Exit-Firma "LISTO. Snake Evolution $version está firmado. Ya puedes cerrar esta ventana." Green 0
