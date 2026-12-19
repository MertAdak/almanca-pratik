//! Claude Pro ile cümle kontrolü: kullanıcının kendi kurup giriş yaptığı resmi Claude Code
//! programını (`claude -p`) çalıştırır. Uygulama giriş bilgilerine dokunmaz; Claude Code
//! kendi kayıtlı oturumunu kullanır.

use std::path::PathBuf;
use std::process::Stdio;
use std::time::Duration;
use tokio::process::Command;

const TIMEOUT: Duration = Duration::from_secs(120);

/// Masaüstü uygulamaları kabuğun PATH'ini almaz; bilinen kurulum yerlerine bakılır.
#[cfg(not(windows))]
fn find_claude() -> Option<PathBuf> {
    let home = std::env::var_os("HOME").map(PathBuf::from);
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(h) = &home {
        candidates.push(h.join(".local/bin/claude"));
        candidates.push(h.join(".claude/local/claude"));
    }
    candidates.push(PathBuf::from("/opt/homebrew/bin/claude"));
    candidates.push(PathBuf::from("/usr/local/bin/claude"));
    if let Some(paths) = std::env::var_os("PATH") {
        candidates.extend(std::env::split_paths(&paths).map(|p| p.join("claude")));
    }
    candidates.into_iter().find(|p| p.is_file())
}

/// Windows'ta yalnızca `claude.exe` çalıştırılır: `.cmd` sarmalayıcısı satır sonu ve tırnak içeren
/// argümanları (sistem prompt'u, şema) taşıyamaz.
#[cfg(windows)]
fn find_claude() -> Option<PathBuf> {
    // npm ile kurulumda gerçek exe paketin içindedir.
    const NPM_EXE: &str = r"node_modules\@anthropic-ai\claude-code\bin\claude.exe";
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(home) = std::env::var_os("USERPROFILE").map(PathBuf::from) {
        candidates.push(home.join(r".local\bin\claude.exe"));
    }
    if let Some(appdata) = std::env::var_os("APPDATA").map(PathBuf::from) {
        candidates.push(appdata.join("npm").join(NPM_EXE));
    }
    if let Some(paths) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&paths) {
            candidates.push(dir.join("claude.exe"));
            candidates.push(dir.join(NPM_EXE));
        }
    }
    candidates.into_iter().find(|p| p.is_file())
}

fn claude_command(bin: PathBuf) -> Command {
    #[allow(unused_mut)]
    let mut cmd = Command::new(bin);
    // Her kontrolde konsol penceresi açılıp kapanmasın (CREATE_NO_WINDOW).
    #[cfg(windows)]
    cmd.creation_flags(0x0800_0000);
    cmd
}

/// Kurulu sürüm (ör. "2.1.300 (Claude Code)"); bulunamazsa hata "CLAUDE_NOT_FOUND".
#[tauri::command]
pub async fn claude_code_version() -> Result<String, String> {
    let bin = find_claude().ok_or("CLAUDE_NOT_FOUND")?;
    let out = tokio::time::timeout(Duration::from_secs(15), claude_command(bin).arg("--version").kill_on_drop(true).output())
        .await
        .map_err(|_| "TIMEOUT".to_string())?
        .map_err(|e| e.to_string())?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Tek bir cümleyi kontrol ettirir; Claude Code'un `--output-format json` çıktısını olduğu gibi döner.
#[tauri::command]
pub async fn claude_code_check(system: String, prompt: String, schema: String, model: String) -> Result<String, String> {
    let bin = find_claude().ok_or("CLAUDE_NOT_FOUND")?;
    let child = claude_command(bin)
        // Proje CLAUDE.md dosyaları yüklenmesin diye boş bir klasörde çalıştırılır.
        .current_dir(std::env::temp_dir())
        .args(["-p", "--output-format", "json", "--json-schema", &schema])
        .args(["--system-prompt", &system, "--model", &model])
        .args(["--tools", "", "--disallowedTools", "mcp__*"])
        .args(["--max-turns", "4", "--no-session-persistence"])
        .arg(&prompt)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(|e| e.to_string())?;
    let out = tokio::time::timeout(TIMEOUT, child.wait_with_output())
        .await
        .map_err(|_| "TIMEOUT".to_string())?
        .map_err(|e| e.to_string())?;
    let stdout = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if !stdout.is_empty() {
        // Başarısız çalıştırmalar da sonucu stdout'a JSON olarak yazar; ayrıştırma JS tarafında.
        return Ok(stdout);
    }
    let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
    Err(if stderr.is_empty() { format!("EXIT {}", out.status) } else { stderr })
}
