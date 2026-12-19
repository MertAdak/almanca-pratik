# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Tauri 2 masaüstü uygulaması (macOS: WKWebView, Windows: WebView2; içinde React). Pencere varsayılan 900×780, en küçük 640×560. İleride Tauri mobil (iOS) ile telefon; o zaman ayrıca karar verilecek.

## Users

- **Birincil:** Türkçe konuşan, Almancası B2 olan bir öğrenci. Hedefi **TELC C1** sınavı. Uygulamayı **her gün en az 1 saat** açacak; yani kısa bir tekrar aracı değil, günlük çalışma masası.
- **Belki ileride:** Birkaç Türk arkadaş. Herkese açık dağıtım yok; Goethe listesinden türetilen veri yüzünden repo private kalıyor.
- Kullanıcı data engineer, teknik açıdan güçlü; kısa ve net açıklama yeterli.

## Product Purpose

A1–C1 Almanca kelime, fiil zamanları, gramer ve konuşmayı Türkçe açıklamalarla çalıştırmak. Başarı: TELC C1'e hazır olmak ve bir saatlik günlük çalışmayı sıkılmadan sürdürmek. Uygulama hiçbir şeyi tek seviyeye kilitlemez; seviye seçimi her zaman serbest.

## Positioning

- Açıklamalar ve geri bildirim **Türkçe**, gerekince Türkçeyle kıyaslanarak ("Akkusativ, Türkçedeki -i hali gibi").
- FSRS aralıklı tekrar ile Claude'un kontrol ettiği kendi cümlelerini yazma bir arada.
- Yapay zekâ isteğe bağlı: anahtar yoksa da uygulama tam çalışır.

## Operating Context

- Mac veya Windows'ta, masada, uzun ve odaklı oturumlar (1 saat+). Klavye birincil giriş: Boşluk çevirir, 1–4 puanlar, Enter yazılı cevabı gönderir, ⌘↵ (Windows'ta Ctrl+↵) cümleyi gönderir.
- Bir saati dolduracak çeşitlilik gerekir: kartlar → cümle yazma → (Faz 2) oyunlar ve fiil alıştırmaları → (Faz 3) konuşma → (Faz 4) gramer.
- İlerleme yerel (localStorage, ileride SQLite); API anahtarı işletim sisteminin güvenli deposunda.

## Capabilities and Constraints

- **Var:**
  - Seviye seçimi (A1–C1, 10.510 kelime).
  - FSRS kartları: DE→TR, sonraki gün TR→DE yazarak.
  - Cümle yazma ve Claude kontrolü (hata türü, Türkçe açıklama, daha doğal alternatif).
  - Seri ve seviye ilerlemesi.
  - Yedek alma ve geri yükleme.
- **Terimler:** der/die/das artikel renkleri (der mavi, die kırmızı, das yeşil) öğrenme aracı olarak korunur. Arayüz Türkçe; Almanca içerik olduğu gibi gösterilir.
- **Kısıtlar:**
  - Kullanıcı API'yi kendisi ödüyor, maliyete duyarlı.
  - Her AI özelliğinin anahtarsız bir yolu olmalı.
  - Kullanıcının ilerlemesi asla kaybolmamalı.
- **Açık karar:** TELC C1'e özel içerik (sınav bölümleri, Redemittel, Schreiben görev tipleri). Kelime seviyeleri Goethe listesine dayanıyor; B2/C1 ayrımı frekansa göre tahmin.

## Brand Commitments

- Ad: **Almanca Pratik**.
- Ses: Türkçe, kısa, somut, yargılamayan. Bir öğretmen gibi düzeltir, ama hatayı büyütmez.

## Evidence on Hand

- `src/data/vocab.json`: 10.510 kelime. B2/C1'de örnek cümle yok; 525 Türkçe anlam doğrulanmamış; 2.078 fiilde haben/sein tahmini; yaklaşık 72 lemmanın yazımı bozuk.
- Kullanıcı yorumu, ekran görüntüsü ya da başka bir varlık yok; uydurulmamalı.

## Product Principles

1. **Bir saat, sıkılmadan:** Çalışma ritmi çeşitlilik ve ilerleme hissi üzerine kurulur. Her oturum net bir başlangıç, görünür ilerleme ve tatmin edici bir bitiş taşır.
2. **Önce Türkçe anlaşılırlık:** Her açıklama ve hata, Türkçe konuşan birinin ilk okumada anlayacağı şekilde yazılır.
3. **Klavyeyle akış:** Masada uzun oturum için her ana eylem klavyeyle yapılabilir; fare isteğe bağlıdır.
4. **Dürüst ilerleme:** Sayılar ve çubuklar gerçeği gösterir. Hedef TELC C1'e ne kadar yaklaşıldığıdır, puan şişirmek değil.
5. **AI yardımcı, şart değil:** Anahtarsız deneyim eksik hissettirmemeli.

## Accessibility & Inclusion

- Klavyeyle tam kullanım ve görünür odak.
- Açık ve koyu temada WCAG AA kontrast.
- Renk tek başına anlam taşımaz: artikel rengi her zaman artikel metniyle birlikte gösterilir.
