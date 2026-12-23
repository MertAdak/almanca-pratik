#!/bin/bash
# Almanca Pratik'i GitHub'daki son sürüme günceller: çek, derle, uygulamayı kapat, kopyala, yeniden aç.
# Uygulamadaki "Evet" düğmesi Terminal'de açar; elle de çalıştırılabilir.

APP="/Applications/Almanca Pratik.app"

fail() {
  printf '\nGüncelleme tamamlanamadı: %s\nİlerlemen etkilenmedi.\n' "$1"
  read -r -p "Kapatmak için Enter'a bas. " _
  exit 1
}

# Fonksiyon içinde: git pull bu dosyayı değiştirse de çalışan kopya bozulmaz.
main() {
  cd "$(dirname "$0")/.." || fail "Repo klasörü açılamadı."
  [ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"
  export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
  echo "Almanca Pratik güncelleniyor. Birkaç dakika sürer; bu sırada çalışmaya devam edebilirsin."
  echo "Kurulum anında uygulama kapanıp yeniden açılır. İlerlemen silinmez."

  [ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || fail "Repo main dalında değil. Önce main dalına geç."
  # Kilit dosyalarını npm ve cargo kendisi değiştirebilir; geri kalan değişiklikler kullanıcınındır, dokunulmaz.
  local dirty
  dirty="$(git status --porcelain --untracked-files=no -- . ':!package-lock.json' ':!src-tauri/Cargo.lock')" || fail "git çalışmadı."
  [ -z "$dirty" ] || fail "Repoda commit edilmemiş değişiklikler var:
$dirty"
  git checkout --quiet -- package-lock.json src-tauri/Cargo.lock
  printf '\n== Yeni sürüm indiriliyor\n'
  git pull --ff-only origin main || fail "Yeni sürüm indirilemedi."
  printf '\n== Paketler kuruluyor\n'
  npm install --no-save --no-audit --no-fund || fail "Paketler kurulamadı."
  printf '\n== Derleniyor\n'
  npm run tauri build -- --bundles app || fail "Derleme başarısız oldu."

  local built="${CARGO_TARGET_DIR:-src-tauri/target}/release/bundle/macos/Almanca Pratik.app"
  [ -d "$built" ] || fail "Derlenen uygulama bulunamadı: $built"
  printf '\n== Kuruluyor\n'
  # Önce yanına kopyalanır: kopyalama yarıda kalırsa eski sürüm yerinde durur.
  rm -rf "$APP.new"
  ditto "$built" "$APP.new" || fail "Uygulamalar klasörüne kopyalanamadı."
  pkill -TERM -f "$APP/Contents/MacOS/" && sleep 2
  rm -rf "$APP" && mv "$APP.new" "$APP" || fail "Yeni sürüm yerine konamadı."
  open "$APP"
  printf '\nGüncelleme bitti. Bu pencereyi kapatabilirsin.\n'
  exit 0
}
main "$@"
