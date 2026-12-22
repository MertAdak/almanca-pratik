# Almanca Pratik

A1–C1 Almanca kelime çalışması için masaüstü uygulaması (Tauri 2 + React + TypeScript).

**Bu repo private kalmalı:** kelime verisi Goethe-Institut listelerinden türetilmiş içerik barındırıyor, kişisel kullanım içindir.

## Neler var (MVP, v0.1)

- **Seviye seçimi:** A1, A2, B1, B2, C1 (10.510 kelime). Birden fazla seviye aynı anda seçilebilir.
- **Kartlar + aralıklı tekrar:** [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) ile. Almanca → Türkçe kartı önce gelir; kelime öğrenildikten sonraki bir günde Türkçe → Almanca (yazarak) kartı açılır. İsimler artikel rengine göre: der mavi, die kırmızı, das yeşil.
- **Klavye:** Boşluk cevabı gösterir, 1–4 puanlar (Tekrar / Zor / İyi / Kolay).
- **Cümle yazma:** Kelimeyle cümle kurarsın. API anahtarı varsa Claude düzeltir (hata türü, Türkçe kısa açıklama, daha doğal alternatif). Anahtar yoksa örnek cümlelerle kendin karşılaştırırsın.
- **Ana sayfa:** Bugünkü tekrar ve yeni kelime sayısı, seri, seviye ilerleme çubukları, en sık hata türlerin.
- **Yedek:** Ayarlar'dan tüm ilerlemeyi JSON olarak dışa/içe aktarabilirsin. API anahtarı yedeğe yazılmaz.

İlerleme masaüstünde SQLite dosyasında (`almanca.db`, uygulama veri klasörü), sadece tarayıcıda webview localStorage'da tutulur; API anahtarı hariç. Türkçe anlamlar ve haben/sein kısmen Wiktionary (kaikki.org, CC BY-SA) ile doğrulandı.

## Windows'ta çalıştırma

Bir kerelik kurulum (PowerShell):

```powershell
winget install Rustlang.Rustup
winget install OpenJS.NodeJS.LTS   # yoksa
```

Visual Studio Build Tools ("Desktop development with C++") de gerekir; WebView2 Windows 11'de hazır gelir. Sonra yeni bir PowerShell penceresinde, repo klasöründe:

```powershell
# Bir kez: OneDrive dışında derle (bu kullanıcının tüm cargo projeleri için geçerli olur), sonra yeni pencere aç
[Environment]::SetEnvironmentVariable("CARGO_TARGET_DIR", "$env:LOCALAPPDATA\almanca-pratik-target", "User")
npm install
npm run tauri dev
```

`npm run tauri build` `.msi` / `.exe` kurulum dosyalarını `$env:CARGO_TARGET_DIR\release\bundle\` altına üretir.

İlerleme her bilgisayarda ayrıdır; Mac ile Windows arasında Ayarlar → Yedek ile taşınır.

## Mac'te çalıştırma

Bir kerelik kurulum:

```bash
xcode-select --install                                    # Xcode komut satırı araçları
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # Rust
brew install node                                         # Node.js 20+ (yoksa)
```

Sonra repo klasöründe:

```bash
npm install
npm run tauri dev       # geliştirme modunda açar
npm run tauri build     # .app / .dmg üretir: src-tauri/target/release/bundle/
```

Sadece tarayıcıda denemek istersen: `npm run dev` ve http://localhost:1420.

## Claude ile cümle kontrolü (isteğe bağlı)

İki yol var; Ayarlar → Cümle kontrolü'nden seçilir.

**Claude Pro üyeliği (Claude Code ile, ek ücret yok):** Bir kez Mac'te Terminal'de `curl -fsSL https://claude.ai/install.sh | bash`, Windows'ta PowerShell'de `irm https://claude.ai/install.ps1 | iex` ile Claude Code'u kur, sonra `claude` yazıp Pro hesabınla giriş yap. Uygulama cümleyi bu bilgisayardaki Claude Code'a (`claude -p`) verir; giriş bilgilerine dokunmaz. Pro kullanım sınırından yer, kontrol birkaç saniye sürer. Yalnızca kişisel kullanım içindir: başkasına verirsen her kişi kendi aboneliğiyle giriş yapmalı ya da API anahtarı kullanmalı.

**API anahtarı:**

1. https://console.anthropic.com adresinden bir API anahtarı al ve kredi yükle. API, claude.ai aboneliğinden ayrı ve kullandıkça ücretlendirilir.
2. Uygulamada Ayarlar → API anahtarı alanına yapıştır, modeli seç, Kaydet.

Model seçenekleri (yaklaşık maliyet, cümle başına): Claude Opus 5.5 yaklaşık 1 sent, Claude Haiku 5.5 yaklaşık 0,03 sent. Anahtar macOS Anahtar Zinciri'nde ya da Windows Kimlik Bilgisi Yöneticisi'nde saklanır ("app.almancapratik.desktop" kaydı), yedeğe yazılmaz ve istekler doğrudan Anthropic'e gider. Eski sürümde ayarlara kaydedilmiş anahtar ilk açılışta oraya taşınır. Sadece tarayıcıda (`npm run dev`) çalışırken anahtar localStorage'da durur.

## Kelime verisini güncelleme

Veri seti `src/data/vocab.json` içinde. Ham veri setinden yeniden üretmek için:

```bash
npm run vocab -- /yol/vocab_de_tr.json src/data/vocab.json
```

B2/C1 kelimelerinin örnek cümleleri (Türkçe çevirili) `src/data/examples.json` içinde; Claude Code (Pro) ile üretildi:

```bash
node scripts/gen_examples.mjs            # kaldığı yerden devam eder; --model, --batch, --limit
node scripts/translate_examples.mjs      # A1–B1 örneklerinin Türkçe çevirisi → src/data/examples_tr.json
```

Windows'ta `python3` yoksa: `py -3 -I scripts/prepare_vocab.py <girdi> src/data/vocab.json`.

Bilinen eksikler: bazı kelimelerde örnek cümle henüz yok; bazı Türkçe anlamlar otomatik üretildi (sarı "doğrulanmadı" rozeti); bazı fiillerde haben/sein kuralla tahmin edildi ("haben/sein tahmini" rozeti).

## Geliştirme

```bash
npm test        # vitest
npx tsc --noEmit
```

Yol haritası: Faz 2 oyunlar (eşleştirme, artikel yağmuru, boşluk doldurma, cümle dizme) ve Präteritum/Perfekt alıştırmaları; Faz 3 konuşma pratiği; Faz 4 gramer; Faz 5 telefon.
