# Yol haritası

Son güncelleme: 2026-12-22. Tasarım dokümanı: https://claude.ai/artifact/LP1LR6v7hidkKuK3rEwK4b

Her faz tek başına kullanılabilir bir uygulama bırakır. Bir faz bitince kullanıcı en az birkaç gün kullanıp geri bildirim verir, sonra sonraki faza geçilir.

| Faz | İçerik | Durum |
| --- | --- | --- |
| 0 | Kelime veri seti (A1–C1, Türkçe anlamlı) | Bitti (v0.1, 10.510 kelime) |
| 1 | MVP: seviye seçimi, kartlar + FSRS, cümle yazma + Claude kontrolü | Bitti |
| 2 | Oyunlar + Präteritum/Perfekt alıştırmaları | **Sürüyor** |
| 3 | Konuşma pratiği (önce yazılı, sonra sesli) | **Yazılı hazır**, sesli bekliyor |
| 4 | Gramer modülü | **Başladı** |
| 5 | Telefon (Tauri mobil) + cihazlar arası senkron | Bekliyor |

## Faz 1: MVP (bitti)

- [x] Tauri 2 + React + TypeScript iskeleti
- [x] `scripts/prepare_vocab.py` ile kompakt `vocab.json`
- [x] Ana sayfada çoklu seviye seçimi, seviye ilerleme çubukları, seri, bugünkü tekrar/yeni sayısı
- [x] FSRS kartları: DE→TR, öğrenildikten sonraki gün TR→DE (yazarak); klavye kısayolları (Boşluk, 1–4)
- [x] Cümle yazma: rastgele görev (Perfekt, yan cümle, soru…), Claude ile yapılandırılmış düzeltme, anahtarsız mod
- [x] Ayarlar: günlük yeni kelime, API anahtarı, model seçimi, yedekle/geri yükle
- [x] Vitest testleri (SRS kuyruğu, puanlama, prompt)

Kullanıcı geri bildirimi bekleniyor: ilk masaüstü çalıştırması (`npm run tauri dev`) henüz doğrulanmadı.

## Faz 2: Oyunlar ve fiil zamanları (sürüyor)

Ortak kural: her oyun 2–5 dakikalık bir tur, seçili seviyelerden kelime çeker, API kullanmaz. Oyunda yanlış yapılan kelime SRS'te öne alınır (ilgili kartın `due` değeri şimdiye çekilir ya da `Again` ile puanlanır, hangisi daha az bozucuysa).

### 2a. Altyapı

- [x] Yeni sekme "Oyunlar": oyun seçim ekranı, her oyunun en iyi skoru
- [x] `src/games/` klasörü (ortak hook yerine `pick.ts`: kelime seçimi, skor kaydı; her oyun kendi süresini tutuyor)
- [x] Kelime seçimi önceliği: çok unutulan ve düşük kararlılıklı çalışılmış kelimeler, sonra seçili seviyeden rastgele
- [x] Yanlışları SRS'e geri bildiren `markWeak(wordId)` fonksiyonu (`src/lib/srs.ts`) + testi (vadeyi şimdiye çeker, puanlamaz)
- [x] Günlük XP: kart, cümle ve oyunlardan puan; ana sayfada gösterim (hedef 300 XP ≈ 1 saat)
- [x] Günün planına "Bir oyun turu" adımı
- [x] **Test sekmesi:** çalışılan kelimeler; seçmeli → seçmeli ters → yazarak; yanlış olan test içinde geri gelir (`src/quiz/`, `src/lib/quiz.ts`)
- [x] Sözlük sekmesi (Almanca/Türkçe/çekimli form arama, zorlanılanlar, elle kelime ekleme)
- [x] Kenar çubuğuna istenen renk; okunur tonlar kendiliğinden hesaplanır (`src/lib/covers.ts`)
- [x] Açılışta GitHub sürüm kontrolü ve tek tıkla güncelleme (`src-tauri/src/update.rs`, `scripts/update.*`)
- [x] **Kartlar / Test ayrımı:** kartlar yalnızca günün yeni kelimeleri; tekrar Test'te (zamanı gelenler, gün gün, zorlandıklarım), 3 ayrı hatasız günde temize çekilir (`src/lib/mastery.ts`)
- [x] Kartlarda, testte ve örnek cümlelerde seslendirme; yazma alanlarında ä ö ü ß tuşları
- [x] Günlük planda Test ve gramer tekrarı adımları
- [x] 1155 ek kelime (sık geçen ama eksik olanlar) ve eş/zıt anlamlı, kelime ailesi bağları
- [x] 10.510 kelimenin Türkçe anlamı Claude ile denetlendi, 3445 düzeltme (`scripts/audit_meanings.mjs`)
- [ ] telc C1 okuma ve dinleme metinleri (kullanıcı erteledi)

### 2b. Oyunlar (öncelik sırasıyla)

- [x] **Eşleştirme:** 6 Almanca + 6 Türkçe kutu, süreye karşı eşleştir. Yanlış eşleşme kısa kırmızı yanıp sönme.
- [x] **Artikel yağmuru:** İsimler yukarıdan düşer, ←/↓/→ tuşları der/die/das. Hız giderek artar, 3 can. Sadece `a` alanı olan isimler.
- [x] **Boşluk doldurma:** Örnek cümlede hedef kelime boş, 4 şıktan seç (çeldiriciler aynı seviye, tür ve artikel).
- [x] **Cümle dizme:** Örnek cümlenin kelimeleri karışık, tıklayarak doğru sıraya diz. V2 ve yan cümlede fiil sonda pratiği.
- [x] Dinle-yaz (sistemin Almanca sesi, `speechSynthesis`). Sonra (isteğe bağlı): harf karıştırma, (Web Speech API `speechSynthesis` ile `de-DE` sesi), hayatta kalma modu.

### 2c. Präteritum ve Perfekt

Veri: `Word.v` içinde `pt` (Präteritum 3sg), `p2` (Partizip II), `pf` (Perfekt 3sg), `aux`, `g` (tahmin). Düzensiz fiil tespiti: `pt` kuralla üretilen `-te` biçimiyle uyuşmuyorsa düzensiz say ya da `prepare_vocab.py`'a `conjugation` alanını (`schwach` / `stark/gemischt`) ekle.

- [x] Yeni sekme "Fiiller"; seviye ve "sadece düzensizler" filtresi (düzensiz tespiti: Präteritum kurala uymuyorsa; `src/lib/verbs.ts`)
- [x] **Üçlü form kartı:** Infinitiv gösterilir, kullanıcı Präteritum ve Perfekt'i yazar (`ging`, `ist gegangen`). Her alan ayrı kontrol; boşluk ve büyük/küçük harf toleranslı.
- [x] Fiil formları SRS'te ayrı kart: anahtar `${wordId}|verb-forms`; FSRS aynı `SrsState` içinde.
- [x] **haben mi sein mi?** Hızlı iki seçenekli tur. Yanlışta kısa kural hatırlatması (hareket/durum değişikliği → sein). `g` (tahmin) olan fiillerde küçük uyarı işareti.
- [x] **Desen grupları:** Aynı ünlü değişimine sahip düzensiz fiiller birlikte (finden–fand–gefunden, trinken–trank–getrunken). Grupları `pt`/`p2` kökünden otomatik çıkar.
- [x] Form kartında her seferinde rastgele kişi (ich … sie); Perfekt de o kişiyle çekilir.
- [x] **Präteritum çekim tablosu:** ich/du/er/wir/ihr/sie için boşluk doldurma (kuralla üretim: düzenli fiillerde -te ekleri, düzensizlerde kök + ekler; ilk sürüm sadece 3sg verisi olan fiillerde kural tabanlı).
- [x] **Cümle dönüştürme (API'li, isteğe bağlı):** Präsens cümle → Perfekt'e çevir; mevcut `checkSentence` hattıyla, görev metni değişerek.
- [x] Testler: form karşılaştırma, kart anahtarları, desen gruplama.
- Not: veri setinde 2.076 fiilin haben/sein'ı kuralla tahmin edilmiş ve bazen yanlış (krabbeln → "hat"); haben/sein turu yalnızca doğrulanmış ~350 fiili kullanır. Eski yazım ("mußte") yüklemede "musste"ye çevrilir.

## Faz 3: Konuşma pratiği

- [x] Sohbet ekranı ("Konuşma" sekmesi): her mesajın altında düzeltme (`src/chat/`, `src/lib/chat.ts`); Claude kapalıyken sabit sorular. Claude ile masaüstünde elle denenecek
- [ ] Sohbetten "kart olarak kaydet"
- [x] Senaryolar: serbest sohbet, doktor, Bürgeramt, kafe, ev sahibi, iş Almancası, Sprechen provası
- [x] Haftanın kelimelerini kullandıran mod (son 7 günde çalışılan en az 3 kelime varsa listede çıkar)
- [x] Seans sonu özeti: en sık 3 hata
- [ ] Özette kullanılan yeni kelimeler ve öneri
- [ ] Maliyet: sabit sistem prompt'u önbellekte, uzun sohbetlerde eski mesajları özetle; ayarlarda tahmini maliyet göstergesi
- [ ] Sesli mod: bas-konuş → konuşma tanıma (önce macOS/Web Speech API, gerekirse yerel faster-whisper sidecar) → Claude → `speechSynthesis` ile sesli cevap. Telaffuz puanlaması kapsam dışı.

## Faz 4: Gramer

- [ ] CEFR'e göre konu ağacı (A1: artikel, Akkusativ, modal fiiller, V2… C1: Konjunktiv I, Nominalisierung, Funktionsverbgefüge)
- [x] 13 konu (A1–C1): anlatım + 10 kontrollü soru; yanlış sorular FSRS ile tekrar (`src/lib/grammar.ts`)
- [ ] Her konu: tek ekranlık anlatım (Türkçe, tablo + 3 örnek) → 10 kontrollü soru (API'siz) → 2–3 serbest cümle (API'li, isteğe bağlı) → yanlışlar SRS'e
- [ ] Sorular bir kez Claude Batch API ile üretilip `src/data/grammar.json` olarak repoya eklenir (çalışma anında üretim yok)
- [x] Cümle yazma hatalarının istatistiğinden "önerilen konu" (ör. son 30 cümlede 7 Dativ hatası)

## Faz 5: Telefon

- [ ] Tauri mobil (iOS) derlemesi, dokunmatik uyumlu düzen
- [ ] Cihazlar arası senkron için küçük bulut depo (Turso/libSQL veya Supabase), o zaman seçilecek

## Kullanıcı istekleri (2026-12-19), kolaydan zora

- [x] Kenar çubuğu rengi Ayarlar → Görünüm'den seçilir (`src/lib/covers.ts`)
- [x] Tema seçimi: Sistem / Açık / Koyu (`src/lib/theme.ts`)
- [x] Son düzeltme: son 3 günün hataları açılıp görülebilir (`src/lib/history.ts`)
- [x] Dinle-yaz: Petra (Premium) varsa o seçilir; "Yavaş" kelime kelime okur (Mac'te denenecek)
- [x] Eksik Präteritum/Perfekt formları (29 fiil, `src/data/verb_fixes.json`)
- [x] İlerleme panosu (`src/progress/`)
- [x] Gramer modülü: 13 konu (`src/data/grammar.json`, `src/grammar/`), yanlışlar tekrar listesine girer
- [x] Örneği olmayan kelimelere örnek cümle üretimi (`node scripts/gen_examples.mjs`, 7504 kelime; yeni kelime eklenirse tekrar çalıştırılır)

## Windows desteği

- [x] Claude Code'u Windows'ta bulma (`claude.exe`), konsol penceresi açmadan çalıştırma
- [x] Arayüzde işletim sistemine göre metin ve kısayol (`src/lib/platform.ts`)
- [x] Windows kurulum adımları (README, CLAUDE.md)
- [ ] Windows'ta ilk `npm run tauri dev`: Rust kodu derleniyor (`cargo build` geçti); anahtar kaydetme ve Claude Pro kontrolü elle denenecek
- [x] `npm run tauri build -- --no-bundle` ile `.exe` derleniyor
- [ ] `.msi`/NSIS kurulum paketi (WiX ve NSIS araçları indirilecek)

## Teknik borç ve iyileştirmeler

- [x] İlerleme SQLite'ta (`tauri-plugin-sql`, `src/lib/db.ts`); localStorage'dan tek seferlik taşıma, eski veri yedek olarak kalır
- [x] API anahtarını işletim sisteminin anahtar deposunda (Keychain / Windows Credential Manager) sakla (Rust tarafında küçük bir komut)
- [x] Production CSP; günlük açılan TR→DE kartı sayısı `newPerDay` ile sınırlı
- [x] Veri dosyaları ayrı chunk (`vite.config.ts`)
- [x] Kart arkasında "anlamı düzelt" butonu: kullanıcı düzeltmeleri ayrı bir override tablosunda tutulur
- [x] Veri kalitesi: Wiktionary (kaikki.org) ile anlam ve haben/sein doğrulaması; uyuşmayan anlamlar Claude ile incelendi (`scripts/verify_wiktionary.mjs`, `review_meanings.mjs`)
- [x] Varsayılan Tauri `greet` komutu silindi
- [x] Kullanılmayan `tauri-plugin-opener` silindi
