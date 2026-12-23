# CLAUDE.md

Bu dosya, bu repoda çalışan Claude oturumları için proje bağlamıdır. Yol haritası ve sıradaki işler [PLAN.md](PLAN.md) içinde.

## Proje

Almanca Pratik: Türkçe konuşan bir öğrencinin (Mert) A1–C1 Almanca kelime, fiil zamanları, gramer ve konuşma çalışması için kişisel masaüstü uygulaması. Masaüstü: macOS ve Windows; ileride telefon.

- Kullanıcıyla **Türkçe** konuş. Arayüz metinleri ve kod yorumları Türkçe; tanımlayıcılar (değişken, fonksiyon adları) İngilizce.
- Kullanıcı data engineer, teknik açıdan güçlü. Kısa ve net açıklama yeterli.
- Kullanıcının seviyesi B2, ama uygulama seviye seçimine izin vermeli; hiçbir şeyi tek seviyeye kilitleme.
- Uygulama sıkmadan çalışmayı hedefliyor: kısa oturumlar, oyunlar, ilerleme göstergeleri.

## Stack

| Katman | Seçim |
| --- | --- |
| Masaüstü kabuğu | Tauri 2 (`src-tauri/`); Rust tarafında API anahtarı komutları (`get_api_key`, `set_api_key`, `keyring` crate) ve Claude Code komutları (`claude_code.rs`) |
| Arayüz | React 19 + TypeScript + Vite, düz CSS (`src/App.css`) |
| Aralıklı tekrar | `ts-fsrs` (FSRS v6), sarmalayıcı `src/lib/srs.ts` |
| Kalıcı veri | Masaüstünde SQLite (`%APPDATA%\app.almancapratik.desktop\almanca.db`, macOS: `~/Library/Application Support/…`), tarayıcıda `localStorage`; ikisi de `src/lib/storage.ts` içindeki `KV` arayüzü üzerinden (`src/lib/db.ts`) |
| Yapay zekâ | `@anthropic-ai/sdk`, `src/lib/claude.ts`; tarayıcıdan `dangerouslyAllowBrowser: true` ile çağrılıyor |
| Test | Vitest (`src/lib/__tests__/`) |

## Klasör yapısı

```
src/
  App.tsx, App.css        sekmeler: Bugün, Kartlar, Test, Sözlük, Fiiller, Cümle yaz, Konuşma, Oyunlar, Gramer, İlerleme, Ayarlar
  components/             Home, Review (kartlar), Writing (cümle yazma), SettingsView, WordDetails, Pen
  components/Side.tsx     açık defterin sağ sayfası: ekranlar notlarını <Side> ile basar (portal); useWide() iki sayfa yan yana mı
  components/Fixes.tsx    son düzeltmeler (Bugün, Cümle yaz, Konuşma sağ sayfası)
  data/vocab.json         10.510 kelime (A1–C1), scripts/prepare_vocab.py ile üretilir
  data/vocab_extra.json   1155 ek kelime (scripts/extract_wiktionary.mjs → gen_vocab.mjs); vocab.ts seviyelerin arasına serpiştirir
  data/relations.json     eş/zıt anlamlılar, kelime ailesi (scripts/build_relations.mjs; kelime eklenince yeniden çalıştır)
  data/relation_glosses.json  bağa uyan Türkçe karşılık, "" gizli bağ (scripts/gen_relation_glosses.mjs)
  data/vocab.ts           Word tipi, LEVELS, WORDS, WORDS_BY_ID
  data/examples*.json     Claude ile üretilen örnek cümleler ve çeviriler (scripts/*.mjs)
  data/verb_fixes.json    veri setinde eksik fiil formları
  data/article_fixes.json veri setinde yanlış olan artikeller
  data/wiktionary_fixes.json, meaning_review.json  Wiktionary doğrulaması ve anlam incelemesi (scripts/verify_wiktionary.mjs, review_meanings.mjs, audit_meanings.mjs)
  data/grammar.json       gramer konuları ve soruları
  grammar/, progress/     Gramer ve İlerleme sekmeleri
  data/grammar_lessons.json  ayrıntılı konu anlatımları (scripts/gen_lessons.mjs)
  chat/                   Konuşma sekmesi (yazılı sohbet)
  dict/, lib/dict.ts      Sözlük: arama, zorlanılan kelimeler, elle kelime ekleme (`SrsState.wanted`)
  lib/speech.ts, lib/useVoices.ts, components/Speak.tsx  kelime ve örnek cümle seslendirme; ses Ayarlar'dan seçilir (`voicePick`)
  components/UmlautBar.tsx  `lang="de"` alanlarda ä ö ü ß tuşları; yeni Almanca alanlara `lang="de"` ver
  quiz/, lib/quiz.ts      Test sekmesi: çalışılan kelimeler için üç aşamalı test
  lib/mastery.ts          kelime tekrarı: testte 3 ayrı hatasız gün = temize çekildi (`SrsState.tests`); kelime kartları yalnızca ilk gün gelir, FSRS fiil ve gramer kartlarını zamanlar
  lib/chat.ts             senaryolar, sohbet isteği ve seans özeti
  lib/sentences.ts        boşluk doldurma ve cümle dizme alıştırması üretimi
  lib/grammar.ts          yanlış gramer sorularının tekrar kartları (`g:konu:soru|grammar`)
  lib/meanings.ts         kullanıcının düzelttiği Türkçe anlamlar (`ap.v1.meanings`)
  lib/covers.ts, history.ts, dashboard.ts, shuffle.ts  renk seçenekleri, son düzeltmeler, pano serileri, karıştırma
  lib/xp.ts, voices.ts, diff.ts, check.ts  günlük XP, Almanca ses seçimi, dinle-yaz farkı, cümle kontrol yolu
  lib/srs.ts              kuyruk kurma, puanlama, ilerleme, seri
  lib/claude.ts           cümle kontrolü (structured output, zod şeması)
  lib/storage.ts          ayarlar, KV soyutlaması, yedekleme
  lib/secret.ts           API anahtarı: uygulamada Anahtar Zinciri, tarayıcıda localStorage
  lib/store.ts            React state hook'u, gönderim geçmişi
  lib/plan.ts             günün planı (ödev adımları)
  lib/pen.ts, answer.ts   kırmızı kalem parçaları, yazılı cevap kontrolü
  lib/claudeCode.ts       Claude Pro yolu: Claude Code (claude -p) ile kontrol
  games/                  Oyunlar sekmesi: pick.ts (kelime seçimi, skorlar), Match, ArticleRain, Dictation, Sentences
  verbs/                  Fiiller sekmesi: Verbs, VerbCards (Präteritum/Perfekt kartları), AuxRound (haben/sein), TableRound (çekim tablosu), Patterns (desen grupları)
  lib/verbs.ts            fiil listesi, Präsens/Präteritum çekimi (sözlükteki tablo), düzensiz tespiti, form kontrolü, fiil kart kuyruğu
  lib/update.ts, components/UpdateNotice.tsx  açılışta sürüm kontrolü ve güncelleme bildirimi (Rust: src/update.rs; betikler: scripts/update.ps1, update.command). Bildirim için sürümü package.json, tauri.conf.json ve Cargo.toml içinde birlikte artır
  lib/platform.ts         Windows/macOS ayrımı (arayüz metinleri, kısayol etiketi)
  lib/patterns.ts         düzensiz fiillerin ünlü desenleri (i–a–u …), desen grupları
scripts/prepare_vocab.py  ham veri setini kompakt JSON'a çevirir
src-tauri/                Tauri yapılandırması (tauri.conf.json, CSP), src/lib.rs (anahtar komutları), src/claude_code.rs (claude -p; claude'u işletim sistemine göre bulur)
```

## Çalıştırma

Bir kerelik (macOS):

```bash
xcode-select --install
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh    # Rust (rustup)
brew install node                                                 # Node 20+
```

Bir kerelik (Windows, PowerShell):

```powershell
winget install Rustlang.Rustup      # Rust
winget install OpenJS.NodeJS.LTS    # Node 20+
```

Ayrıca Visual Studio Build Tools ("Desktop development with C++") ve WebView2 gerekir (Windows 11'de hazır gelir).

Repo OneDrive altındaysa `src-tauri/target` (birkaç GB) eşitlenir ve derleme sırasında dosya kilitlenebilir; `CARGO_TARGET_DIR` ortam değişkenini OneDrive dışına ayarla.

Sonra:

```bash
npm install
npm run tauri dev      # masaüstü uygulaması, hot reload
npm run dev            # sadece tarayıcı: http://localhost:1420
npm test               # vitest
npx tsc --noEmit       # tip kontrolü
npm run tauri build    # macOS: .app/.dmg, Windows: .msi/.exe; src-tauri/target/release/bundle/ (CARGO_TARGET_DIR ayarlıysa onun altında)
```

Bir değişikliği bitirmeden önce `npm test` ve `npx tsc --noEmit` temiz geçmeli.

## Kelime verisi

- Kayıt şeması (`src/data/vocab.ts` → `Word`): `id`, `l` (lemma), `lv` (A1..C1), `p` (noun|verb|other), `tr[]` (Türkçe anlamlar), `a` (artikel), `pl` (çoğul), `v` (fiil formları: `pr` Präsens 3sg, `pt` Präteritum 3sg, `p2` Partizip II, `pf` Perfekt 3sg, `aux` haben/sein, `g` yardımcı fiil tahmini mi), `ex[]` (örnek cümle `de`/`en`), `u` (Türkçe anlam doğrulanmamış).
- Kısa alan adları dosya boyutunu küçük tutmak için; yeni alan eklerken aynı stili koru ve `prepare_vocab.py` ile `Word` tipini birlikte güncelle.
- Kaynaklar: Goethe A1/A2/B1 Wortliste, FreeDict deu-tur (GPL), german-nouns ve german-verbs-dict (CC BY-SA), FrequencyWords (CC BY-SA). B2/C1 seviyeleri frekansa göre **tahmin** (Goethe B2/C1 listesi yayınlamıyor).
- Bilinen eksikler: örnek cümleler `scripts/gen_examples.mjs` ile tamamlanıyor (vocab.json'da değil, examples.json'da); `vocab.json` içindeki ham FreeDict anlamları bazen hatalı, düzeltmeler `meaning_review.json` ile üstüne yazılır (`scripts/audit_meanings.mjs`); haben/sein tahminleri (`v.g`) Wiktionary ile doğrulandı.

## Lisans ve gizlilik

- **Repo private kalmalı.** Goethe listesinden türetilen içerik herkese açık dağıtılamaz.
- API anahtarı işletim sisteminin güvenli deposunda (macOS Anahtar Zinciri, Windows Kimlik Bilgisi Yöneticisi) saklanır (`src/lib/secret.ts` → Rust `get_api_key`/`set_api_key`); ayarlara ve yedeğe yazılmaz, sadece Anthropic'e gönderilir. Sadece tarayıcıda (`npm run dev`) çalışırken `localStorage`'a düşer. Anahtarı asla koda, loglara veya repoya yazma.
- Production CSP `tauri.conf.json` içinde: dışarıya sadece `https://api.anthropic.com`. Yeni bir dış adres gerekirse `connect-src`'a ekle.

## Claude API kullanımı

- Yapay zekâ özellikleri **isteğe bağlı**: anahtar yoksa uygulama tam çalışmalı (kartlar, oyunlar, fiil alıştırmaları API'siz). Yeni bir AI özelliği eklerken anahtarsız bir geri dönüş yolu da ekle.
- Kullanıcı maliyete duyarlı ve API'yi kendisi ödüyor. Model ayarlardan seçiliyor (`claude-opus-5-5` varsayılan, `claude-haiku-5-5` ucuz seçenek); model adını sabit kodlama, `settings.model` kullan.
- Kontrol tarzı işler için `output_config.effort: "low"`, yapılandırılmış çıktı (`messages.parse` + `zodOutputFormat`), sabit sistem prompt'u `cache_control` ile önbellekte.
- Tekrar kullanılabilecek üretilmiş içerik (örnek cümle, gramer sorusu) bir kez üretilip saklanmalı, her açılışta yeniden istenmemeli.
- Hataları `ClaudeError` ile Türkçe, kullanıcıya gösterilebilir mesaja çevir; `stop_reason === "refusal"` durumunu ele al.

## Kurallar

- macOS ve Windows birlikte desteklenir: yol, kabuk komutu, kısayol veya sistem adı içeren her değişikliği iki sistem için de yaz (`src/lib/platform.ts`, Rust'ta `cfg(windows)`).
- Arayüz Türkçe; Almanca içerik olduğu gibi gösterilir. İsimlerde artikel rengi: der mavi, die kırmızı, das yeşil (`.art-der/.art-die/.art-das`).
- SRS kart anahtarı `${wordId}|${direction}`; yeni kart tipleri (fiil formu, gramer) aynı `SrsState.cards` içinde ayrı bir yön/tip son ekiyle tutulmalı.
- `localStorage` anahtarları `ap.v1.` önekli. Şema değişirse sürümü artır ve geçiş kodu yaz; kullanıcının ilerlemesini kaybetme.
- Mevcut ilerleme verisini silen veya sıfırlayan bir değişiklik yapmadan önce kullanıcıya sor.
