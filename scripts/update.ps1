# Almanca Pratik'i GitHub'daki son sürüme günceller: çek, derle, uygulamayı kapat, kur, yeniden aç.
# Uygulamadaki "Evet" düğmesi açar; elle de çalıştırılabilir. -NoInstall: yalnızca çek ve derle.
param([switch]$NoInstall)
$ErrorActionPreference = "Stop"

function Invoke-Step([string]$Title, [scriptblock]$Command) {
    Write-Host "`n== $Title" -ForegroundColor Cyan
    & $Command
    if ($LASTEXITCODE -ne 0) { throw "$Title başarısız oldu (çıkış kodu $LASTEXITCODE)." }
}

try {
    $Host.UI.RawUI.WindowTitle = "Almanca Pratik güncelleniyor"
    Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
    $env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
    if (-not $env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR = "$env:LOCALAPPDATA\almanca-pratik-target" }
    Write-Host "Almanca Pratik güncelleniyor. Birkaç dakika sürer; bu sırada çalışmaya devam edebilirsin."
    Write-Host "Kurulum anında uygulama kapanıp yeniden açılır. İlerlemen silinmez."

    if ((git rev-parse --abbrev-ref HEAD) -ne "main") { throw "Repo main dalında değil. Önce main dalına geç." }
    # Kilit dosyalarını npm ve cargo kendisi değiştirebilir; geri kalan değişiklikler kullanıcınındır, dokunulmaz.
    $locks = "package-lock.json", "src-tauri/Cargo.lock"
    $dirty = git status --porcelain --untracked-files=no -- . ":!package-lock.json" ":!src-tauri/Cargo.lock"
    if ($dirty) { throw "Repoda commit edilmemiş değişiklikler var, güncelleme durduruldu:`n$($dirty -join "`n")" }
    Invoke-Step "Yeni sürüm indiriliyor" { git checkout --quiet -- $locks; git pull --ff-only origin main }
    # --no-save: package-lock.json değişmesin. npm.cmd: npm.ps1 "--" ayracını yutuyor.
    Invoke-Step "Paketler kuruluyor" { npm.cmd install --no-save --no-audit --no-fund }
    Invoke-Step "Derleniyor" { npm.cmd run tauri build -- --bundles nsis }

    $version = (Get-Content -Raw -Encoding UTF8 package.json | ConvertFrom-Json).version
    $setup = Get-ChildItem "$env:CARGO_TARGET_DIR\release\bundle\nsis\*_${version}_*-setup.exe" | Select-Object -First 1
    if (-not $setup) { throw "Kurulum dosyası bulunamadı (sürüm $version)." }
    if ($NoInstall) { Write-Host "`nHazır: $($setup.FullName)" -ForegroundColor Green; exit 0 }

    # Yalnızca kurulu uygulama kapatılır; geliştirme sürümü (target klasörü) açık kalır.
    $running = @(Get-Process almanca-pratik -ErrorAction SilentlyContinue | Where-Object { $_.Path -and -not $_.Path.StartsWith($env:CARGO_TARGET_DIR, "OrdinalIgnoreCase") })
    foreach ($p in $running) {
        [void]$p.CloseMainWindow()
        if (-not $p.WaitForExit(10000)) { $p.Kill(); $p.WaitForExit() }
    }
    Write-Host "`n== Kuruluyor" -ForegroundColor Cyan
    $install = Start-Process -FilePath $setup.FullName -ArgumentList "/S" -Wait -PassThru
    if ($install.ExitCode -ne 0) { throw "Kurulum başarısız oldu (çıkış kodu $($install.ExitCode))." }
    Start-Process "$env:LOCALAPPDATA\Almanca Pratik\almanca-pratik.exe"
    Write-Host "`nSürüm $version kuruldu." -ForegroundColor Green
    Start-Sleep -Seconds 3
} catch {
    Write-Host "`nGüncelleme tamamlanamadı: $_" -ForegroundColor Red
    Write-Host "İlerlemen etkilenmedi."
    if (-not $NoInstall) { [void](Read-Host "Kapatmak için Enter'a bas") }
    exit 1
}
