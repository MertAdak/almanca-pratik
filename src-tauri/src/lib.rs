mod claude_code;
mod update;

use keyring::{Entry, Error};

// Anthropic API anahtarı işletim sisteminin anahtar deposunda tutulur (macOS: Anahtar Zinciri, Windows: Kimlik Bilgisi Yöneticisi).
const SERVICE: &str = "app.almancapratik.desktop";
const ACCOUNT: &str = "anthropic-api-key";

fn entry() -> Result<Entry, String> {
    Entry::new(SERVICE, ACCOUNT).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_api_key() -> Result<Option<String>, String> {
    match entry()?.get_password() {
        Ok(key) => Ok(Some(key)),
        Err(Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

/// Boş anahtar kaydı siler.
#[tauri::command]
fn set_api_key(key: String) -> Result<(), String> {
    let entry = entry()?;
    let result = if key.is_empty() {
        match entry.delete_credential() {
            Err(Error::NoEntry) => Ok(()),
            other => other,
        }
    } else {
        entry.set_password(&key)
    };
    result.map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            get_api_key,
            set_api_key,
            claude_code::claude_code_version,
            claude_code::claude_code_check,
            update::update_check,
            update::update_start
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
