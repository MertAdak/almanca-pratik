//! Güncelleme: uygulama, derlendiği repo klasöründe GitHub'daki sürüme bakar; kullanıcı isterse
//! güncelleme betiğini (scripts/update.ps1, scripts/update.command) görünür bir terminalde açar.
//! Git kullanıcının kendi ayarlarıyla çalışır, uygulamada GitHub anahtarı tutulmaz.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;
use tokio::process::Command;

const TIMEOUT: Duration = Duration::from_secs(20);

/// Bu kopyanın derlendiği repo klasörü; taşınmışsa ya da başka bilgisayardaysa None.
fn repo_dir() -> Option<PathBuf> {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).parent()?.to_path_buf();
    dir.join(".git").exists().then_some(dir)
}

async fn git(dir: &Path, args: &[&str]) -> Result<String, String> {
    let mut cmd = Command::new("git");
    cmd.current_dir(dir)
        .args(args)
        // Açılışta parola sorulmasın ya da oturum açma penceresi çıkmasın.
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("GCM_INTERACTIVE", "never")
        .stdin(Stdio::null())
        .kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    let out = tokio::time::timeout(TIMEOUT, cmd.output())
        .await
        .map_err(|_| "TIMEOUT".to_string())?
        .map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    Ok(String::from_utf8_lossy(&out.stdout).into_owned())
}

fn parse(v: &str) -> Option<[u32; 3]> {
    let mut parts = v.trim().split('.').map(|p| p.parse().ok());
    let version = [parts.next()??, parts.next()??, parts.next()??];
    parts.next().is_none().then_some(version)
}

fn is_newer(remote: &str, local: &str) -> bool {
    matches!((parse(remote), parse(local)), (Some(r), Some(l)) if r > l)
}

async fn remote_version(dir: &Path) -> Result<String, String> {
    git(dir, &["fetch", "--quiet", "origin", "main"]).await?;
    let json = git(dir, &["show", "FETCH_HEAD:package.json"]).await?;
    let pkg: serde_json::Value = serde_json::from_str(&json).map_err(|e| e.to_string())?;
    pkg["version"].as_str().map(str::to_string).ok_or_else(|| "sürüm bulunamadı".to_string())
}

/// GitHub'da daha yeni sürüm varsa onu döner. Geliştirme modunda ve repo klasörü yoksa bakmaz.
#[tauri::command]
pub async fn update_check() -> Result<Option<String>, String> {
    if cfg!(debug_assertions) {
        return Ok(None);
    }
    let Some(dir) = repo_dir() else { return Ok(None) };
    let remote = remote_version(&dir).await?;
    Ok(is_newer(&remote, env!("CARGO_PKG_VERSION")).then_some(remote))
}

/// Güncelleme betiğini ayrı bir terminal penceresinde başlatır; betik uygulamayı kendisi kapatıp açar.
#[tauri::command]
pub fn update_start() -> Result<(), String> {
    let dir = repo_dir().ok_or("Repo klasörü bulunamadı")?;
    #[cfg(windows)]
    let mut cmd = {
        use std::os::windows::process::CommandExt;
        let mut c = std::process::Command::new("powershell.exe");
        c.args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"])
            .arg(dir.join("scripts").join("update.ps1"))
            .creation_flags(0x0000_0010); // CREATE_NEW_CONSOLE
        c
    };
    #[cfg(not(windows))]
    let mut cmd = {
        let mut c = std::process::Command::new("open");
        c.args(["-a", "Terminal"]).arg(dir.join("scripts/update.command"));
        c
    };
    cmd.spawn().map(|_| ()).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compares_versions_numerically() {
        assert!(is_newer("0.10.0", "0.9.9"));
        assert!(is_newer("1.0.0\n", "0.9.9"));
        assert!(!is_newer("0.4.0", "0.4.0"));
        assert!(!is_newer("0.3.9", "0.4.0"));
        assert!(!is_newer("bozuk", "0.4.0"));
        assert!(!is_newer("1.0", "0.4.0"));
    }

    /// Ağ ister: cargo test -- --ignored
    #[tokio::test]
    #[ignore]
    async fn reads_remote_version() {
        let v = remote_version(&repo_dir().unwrap()).await.unwrap();
        assert!(parse(&v).is_some(), "{v}");
    }
}
