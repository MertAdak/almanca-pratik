# Almanca Pratik

A1–C1 Almanca kelime çalışması için masaüstü uygulaması (Tauri 2 + React + TypeScript).

**Bu repo private kalmalı:** kelime verisi Goethe-Institut listelerinden türetilmiş içerik barındırıyor, kişisel kullanım içindir.

## Neler var

- **Bugün:** günün planı (yeni kelimeler, tekrar testi, fiiller, cümle yazma, oyun), seri ve günlük XP.
- **Kelimeler:** A1, A2, B1, B2, C1 seviyelerinde yaklaşık 11.660 kelime; Türkçe çevirili örnek cümleler, eş/zıt anlamlılar, kelime ailesi ve seslendirme. Birden fazla seviye aynı anda seçilebilir.
- **Kartlar:** o günün yeni kelimeleri; önceki günlerin kelimeleri karışmaz, tekrarları Test'tedir. Boşluk cevabı gösterir, 1–4 puanlar, S okur, Z geri alır.
- **Test:** çalışılan kelimelerin tekrarı, üç aşamada (anlamını seç, Almancasını seç, yaz). Zamanı gelenler, gün gün ya da zorlanılanlar seçilir; 3 ayrı günde hatasız bilinen kelime temize çekilir, sonra seyrek aralıklarla kontrol edilir.
- **Sözlük:** Almanca, Türkçe ya da çekimli formla (`ging`) arama, zorlanılan kelimeler, elle kart ekleme.
- **Oyunlar:** eşleştirme, artikel yağmuru, dinle-yaz, boşluk doldurma, cümle dizme.
- **Gramer:** 13 konu, ayrıntılı Türkçe anlatım ve sorular; yanlışlar tekrara girer.
- **Fiiller:** [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) aralıklı tekrarlı Präteritum/Perfekt kartları, haben/sein, çekim tablosu, ünlü desenleri.
- **Cümle yaz ve Konuşma:** Claude cümleni düzeltir ya da seninle yazılı sohbet eder (isteğe bağlı, aşağıda).
- **İlerleme ve yedek:** son 30 günün grafikleri; Ayarlar'dan tüm ilerleme JSON olarak dışa/içe aktarılır. API anahtarı yedeğe yazılmaz.

İsimler artikel rengine göre: der mavi, die kırmızı, das yeşil. `ä ö ü ß` yerine `ae oe ue ss` yazılabilir.

İlerleme masaüstünde SQLite dosyasında (`almanca.db`, uygulama veri klasörü), sadece tarayıcıda webview localStorage'da tutulur; API anahtarı hariç. Türkçe anlamlar ve haben/sein kısmen Wiktionary (kaikki.org, CC BY-SA) ile doğrulandı.

## Kurulum: Windows

Hazır kurulum dosyan (`Almanca Pratik_…_x64-setup.exe`) varsa derlemeye gerek yok, 3. adıma geç.

1. Gerekli araçlar (bir kez, PowerShell). Visual Studio Build Tools ("Desktop development with C++") de gerekir; WebView2 Windows 11'de hazır gelir.

   ```powershell
   winget install Rustlang.Rustup
   winget install OpenJS.NodeJS.LTS
   # OneDrive dışında derle (bu kullanıcının tüm cargo projeleri için geçerli olur)
   [Environment]::SetEnvironmentVariable("CARGO_TARGET_DIR", "$env:LOCALAPPDATA\almanca-pratik-target", "User")
   ```

2. Yeni bir PowerShell penceresinde, repo klasöründe derle:

   ```powershell
   npm install
   npm run tauri build
   explorer "$env:CARGO_TARGET_DIR\release\bundle\nsis"
   ```

3. Açılan klasördeki en yeni `…-setup.exe` dosyasını çalıştır (`.msi` de olur, biri yeterli). Dosya imzasız olduğu için "Windows bilgisayarınızı korudu" uyarısı çıkabilir: kendi derlediğin dosyaysa **Ek bilgi → Yine de çalıştır**.
4. Başlat menüsünden "Almanca Pratik"i aç.

**Güncelleme:** uygulamayı kapat, `git pull`, sonra 2. ve 3. adımı tekrarla.

## Kurulum: Mac

1. Gerekli araçlar (bir kez). Rust'tan sonra Terminal'i kapatıp yeniden aç.

   ```bash
   xcode-select --install
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   brew install node
   ```

2. Repo klasöründe derle ve Uygulamalar'a kopyala:

   ```bash
   npm install
   npm run tauri build -- --bundles app
   rm -rf "/Applications/Almanca Pratik.app"      # eski sürüm varsa
   cp -R "src-tauri/target/release/bundle/macos/Almanca Pratik.app" /Applications/
   ```

   `CARGO_TARGET_DIR` ayarlıysa `src-tauri/target` yerine o klasöre bak.

3. Launchpad'den ya da Uygulamalar klasöründen aç.

**Güncelleme:** uygulamayı kapat, `git pull`, sonra 2. adımı tekrarla.

## Otomatik güncelleme

Uygulama açılışta GitHub'daki sürüme bakar; yenisi varsa sağ altta sorar. **Evet** dersen bir terminal penceresi açılır, yeni sürümü çeker, derler, uygulamayı kapatıp kurar ve yeniden açar (birkaç dakika). **Hayır** dersen bir sonraki açılışta yine sorar.

Çalışması için uygulamanın o bilgisayarda bu repodan derlenmiş olması, repo klasörünün yerinde durması ve yukarıdaki araçların kurulu olması gerekir. Repoda commit edilmemiş değişiklik varsa güncelleme durur. Elle çalıştırmak için: Windows'ta `powershell -ExecutionPolicy Bypass -File scripts\update.ps1`, Mac'te `scripts/update.command`.

Bildirim yalnızca sürüm numarası artınca çıkar: `package.json`, `src-tauri/tauri.conf.json` ve `src-tauri/Cargo.toml` birlikte yükseltilir.

## İlerleme ve bilgisayarlar

Güncelleme ilerlemeyi silmez; ilerleme uygulamadan ayrı bir klasörde durur. Her bilgisayarın ilerlemesi ayrıdır; Mac ile Windows arasında Ayarlar → Yedek ile taşınır.

## Geliştirme modunda çalıştırma

```bash
npm install
npm run tauri dev
```

Sadece tarayıcıda denemek istersen: `npm run dev` ve http://localhost:1420.

## Claude hesabını bağlama (isteğe bağlı)

Cümle yaz, Konuşma ve Fiiller → Cümle dönüştürme Claude kullanır; hepsi aynı bağlantıyla çalışır. Uygulamanın geri kalanı Claude olmadan da çalışır. Herkes kendi hesabını bağlar. İki yol var; Ayarlar → Cümle kontrolü'nden seçilir.

**Claude Pro üyeliği (Claude Code ile, ek ücret yok):** Bir kez Mac'te Terminal'de `curl -fsSL https://claude.ai/install.sh | bash`, Windows'ta PowerShell'de `irm https://claude.ai/install.ps1 | iex` ile Claude Code'u kur, sonra `claude` yazıp Pro hesabınla giriş yap. Uygulama cümleyi bu bilgisayardaki Claude Code'a (`claude -p`) verir; giriş bilgilerine dokunmaz. Pro kullanım sınırından yer, kontrol birkaç saniye sürer. Yalnızca kişisel kullanım içindir: başkasına verirsen her kişi kendi aboneliğiyle giriş yapmalı ya da API anahtarı kullanmalı.

**API anahtarı:**

1. https://console.anthropic.com adresinden bir API anahtarı al ve kredi yükle. API, claude.ai aboneliğinden ayrı ve kullandıkça ücretlendirilir.
2. Uygulamada Ayarlar → API anahtarı alanına yapıştır, modeli seç, Kaydet.

Model seçenekleri (yaklaşık maliyet, cümle başına): Claude Opus 5.5 yaklaşık 1 sent, Claude Haiku 5.5 yaklaşık 0,03 sent. Anahtar macOS Anahtar Zinciri'nde ya da Windows Kimlik Bilgisi Yöneticisi'nde saklanır ("app.almancapratik.desktop" kaydı), yedeğe yazılmaz ve istekler doğrudan Anthropic'e gider. Eski sürümde ayarlara kaydedilmiş anahtar ilk açılışta oraya taşınır. Sadece tarayıcıda (`npm run dev`) çalışırken anahtar localStorage'da durur.

**Bağlantıyı deneme:** Cümle yaz sekmesinde kısa bir Almanca cümle yaz ve **Kontrol et**'e bas. Birkaç saniye içinde düzeltme ya da onay gelirse bağlantı çalışıyordur. Hata çıkarsa Claude Pro yolunda terminalde `claude` yazıp giriş yaptığını, API yolunda anahtarı ve kredini kontrol et.

## Kelime verisini güncelleme

Ana veri seti `src/data/vocab.json`, ek kelimeler `src/data/vocab_extra.json` içinde. Ham veri setinden yeniden üretmek için:

```bash
npm run vocab -- /yol/vocab_de_tr.json src/data/vocab.json
```

Üretilen içerik Claude Code (Pro) ile bir kez hazırlanıp repoda saklanır. Betikler kaldığı yerden devam eder:

```bash
node scripts/gen_examples.mjs                    # örnek cümleler
node scripts/translate_examples.mjs              # örneklerin Türkçe çevirisi
node scripts/gen_lessons.mjs                     # gramer anlatımları
node scripts/extract_wiktionary.mjs <klasör>     # Wiktionary dökümü → lemmas.json (sonraki betikler bunu okur)
node scripts/gen_vocab.mjs <klasör>              # eksik sık kelimeler
node scripts/audit_meanings.mjs <klasör>         # Türkçe anlam denetimi
node scripts/build_relations.mjs <klasör>        # eş/zıt anlamlılar, kelime ailesi
node scripts/gen_relation_glosses.mjs            # bağa uyan Türkçe karşılıklar
```

Windows'ta `python3` yoksa: `py -3 -I scripts/prepare_vocab.py <girdi> src/data/vocab.json`.

B2/C1 seviyeleri frekansa göre tahmindir. Türkçe anlamların, çevirilerin ve örneklerin çoğu Claude ile üretildi ya da düzeltildi; yanlış bulduğun anlamı kartta "anlamı düzelt" ile değiştirebilirsin.

## Geliştirme

```bash
npm test        # vitest
npx tsc --noEmit
```

Yol haritası: [PLAN.md](PLAN.md).
