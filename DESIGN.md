---
name: Almanca Pratik
description: TELC C1 yolunda günlük bir saatlik Almanca çalışma masası; bir Türk okul defteri gibi.
colors:
  cover: "#0a7f8b"
  cover-ink: "#ffffff"
  cover-deep: "#0a6f79"
  page: "#ffffff"
  ink: "#1c2a6b"
  ink-2: "#4b5790"
  line: "#d9e3f2"
  wash: "#f1f5fb"
  margin: "#f2b3ae"
  pen: "#d92d20"
  pen-wash: "#fdecea"
  now: "#f2a900"
  now-ink: "#3a2a00"
  stamp: "#6a3fb0"
  ok: "#0a6f79"
  der: "#2563eb"
  die: "#c2185b"
  das: "#15803d"
  focus: "#0a6f79"
typography:
  brand:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 800
    letterSpacing: "-0.01em"
  lemma:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "2.1rem"
    fontWeight: 800
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 700
    letterSpacing: "-0.02em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 700
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
  sentence:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.9
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 700
  small:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 400
  tag:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 700
  hand:
    fontFamily: "Caveat, Bradley Hand, cursive"
    fontSize: "1.4rem"
    fontWeight: 700
  stamp:
    fontFamily: "Caveat, Bradley Hand, cursive"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 0.85
  handNote:
    fontFamily: "Caveat, Bradley Hand, cursive"
    fontSize: "1.3rem"
    fontWeight: 600
    lineHeight: 1.25
  streak:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 700
  meaning:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 400
  meta:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 400
rounded:
  hair: "2px"
  xs: "4px"
  sm: "6px"
  md: "8px"
  control: "9px"
  lg: "12px"
  xl: "14px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  2xl: "28px"
components:
  rail-tab:
    backgroundColor: "transparent"
    textColor: "{colors.cover-ink}"
    rounded: "{rounded.md}"
    padding: "9px 10px"
  rail-tab-active:
    backgroundColor: "{colors.page}"
    textColor: "{colors.cover-deep}"
    rounded: "{rounded.md}"
    padding: "9px 10px"
  button:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.page}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-disabled:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    padding: "0"
  plan-step:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  plan-step-number-now:
    backgroundColor: "{colors.now}"
    textColor: "{colors.now-ink}"
    rounded: "{rounded.full}"
    size: "30px"
  box:
    backgroundColor: "{colors.page}"
    rounded: "{rounded.lg}"
    padding: "14px 16px"
  card:
    backgroundColor: "{colors.page}"
    rounded: "{rounded.xl}"
    padding: "26px"
  input:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  badge:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink-2}"
    typography: "{typography.tag}"
    rounded: "{rounded.sm}"
    padding: "0 7px"
  error-tag:
    backgroundColor: "{colors.pen-wash}"
    textColor: "{colors.pen}"
    typography: "{typography.tag}"
    rounded: "{rounded.sm}"
    padding: "1px 7px"
  stamp:
    textColor: "{colors.stamp}"
    typography: "{typography.stamp}"
    rounded: "{rounded.full}"
    size: "124px"
  notice:
    backgroundColor: "{colors.pen-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "12px 14px"
---

# Design System: Almanca Pratik

## Overview

**Creative North Star: "Okul defteri"**

Uygulama bir Türk okul defteridir. Solda turkuaz naylon kaplığın sırtı (menü rayı), sağda kaplığın içinden çıkan beyaz bir sayfa; sayfanın solunda ince pembe-kırmızı kenar çizgisi. Günün planı numaralı bir ödev listesi gibi okunur, sıradaki ödev amberle işaretlenir, biten ödevin üstü çizilir. Claude'un düzeltmeleri öğretmenin kırmızı kalemidir: yanlış kısmın üstü çizilir, doğrusu el yazısıyla yanına yazılır. Gün bitince sayfanın köşesine mor "Aferin" ıstampası basılır.

Her şey tek bir tükenmez kalemle yazılmış gibidir: metin ve tüm nötrler lacivertten türetilir, gri yoktur. Renkler defterdeki gerçek araçlara karşılık gelir ve yalnızca o aracın işini yapar; kırmızı kalem süs değildir, amber vurgu değildir, mor kutlama rengi değil yalnızca damgadır. Reddedilen varsayılan: gri kartlı, istatistik kutulu jenerik öğrenme paneli.

Masada, klavyeyle, bir saatlik odaklı oturum için tasarlanmıştır; yoğun panel yok, her ekran tek bir işe bakar. Koyu temada kaplık koyu petrole, sayfa koyu mürekkep mavisine döner; aynı roller aynı araçlarla korunur.

**Key Characteristics:**
- Turkuaz kaplık rayı + beyaz sayfa + kırmızı kenar çizgisi kabuğu.
- Lacivert tükenmez mürekkep; nötrlerin hepsi lacivert tonlu.
- Kırmızı kalem yalnızca düzeltmede, üstü çizme + el yazısı olarak.
- Amber yalnızca "sıradaki adım", mor yalnızca Aferin damgası.
- der mavi, die koyu pembe-kırmızı, das yeşil: artikel renkleri bir marka taahhüdüdür.
- Düz yüzeyler, ince lacivert tonlu çerçeveler; gölge yalnızca sıradaki adımda.

## Colors

Defterin araçlarından oluşan bir palet: kaplık turkuazı, sayfa beyazı, tükenmez laciverti ve tek işe bağlanmış üç vurgu (kırmızı kalem, amber, mor ıstampa), artı üç artikel rengi.

### Primary
- **Kaplık turkuazı** (#0a7f8b; koyu: #0b3a40): Menü rayının ve kabuğun zemini; beyaz yazıyla yaklaşık 4.7:1.
- **Kaplık yazısı** (#ffffff; koyu: #d8f3f5): Raydaki marka, sekmeler ve alt bilgi.
- **Derin turkuaz** (#0a6f79; koyu: #5fd0da): Seçili sekmenin yazısı, seviye ilerleme çubukları, işaretli seviye kutusu, "yeni" rozeti, iyi (3) puan düğmesinin çerçevesi.

### Neutral
- **Sayfa** (#ffffff; koyu: #121c33): Defter sayfası, kartlar, düğmeler, alanlar.
- **Tükenmez** (#1c2a6b; koyu: #e3e8fb): Tüm ana metin; birincil düğmenin dolgusu; oturum ilerleme çubuğu.
- **Soluk tükenmez** (#4b5790; koyu: #a3aed6): İkincil metin, etiketler, biten adımın üstü çizili başlığı, adım numarası halkası.
- **Satır çizgisi** (#d9e3f2; koyu: #2a3658): Tüm ince çerçeveler, ayırıcılar, yazma alanının defter satırları, çubuk izleri.
- **Hafif zemin** (#f1f5fb; koyu: #18233f): Pasif düğme ve rozet zemini.
- **Kenar çizgisi** (#f2b3ae; koyu: #6b2f3a): Sayfanın solundaki 2px dikey defter çizgisi; başka hiçbir yerde kullanılmaz.

### Tertiary (tek işli vurgular)
- **Öğretmenin kalemi** (#d92d20; koyu: #ff7a6b): Üstü çizme çizgisi, el yazısı düzeltme, hata türü etiketi, hata mesajları, geri yükleme uyarısının çerçevesi. Zemini **kalem lekesi** (#fdecea; koyu: #3a1f2b).
- **Sıradaki adım amberi** (#f2a900; koyu: #f5b82e): Yalnızca plandaki sıradaki adımın çerçevesi, gölgesi ve numara dolgusu; üstündeki yazı **amber mürekkebi** (#3a2a00; koyu: #2a1d00).
- **Istampa moru** (#6a3fb0; koyu: #b693ff): Yalnızca Aferin damgası.
- **Doğru** (#0a6f79; koyu: #5fd0da): "Doğru" kararı ve doğru sonuç kutusunun çerçevesi; derin turkuazla aynı değer.
- **Odak** (#0a6f79; koyu: #d8f3f5): 2px odak halkası; der mavisiyle karışmasın diye kaplıktan alınır.

### Artikel renkleri
- **der** (#2563eb; koyu: #7aa7ff), **die** (#c2185b; koyu: #ff6fa5), **das** (#15803d; koyu: #5fd38a): Yalnızca isimlerin artikeliyle birlikte lemma rengi. Renk her zaman artikel metniyle birlikte gösterilir.

### Named Rules

**The One Tool, One Job Rule.** Her vurgu rengi defterdeki tek bir araçtır ve yalnızca o aracın işini yapar: kırmızı kalem = düzeltme, amber = sıradaki adım, mor = Aferin, turkuaz = kaplık ve ilerleme. Bir rengi başka bir iş için kullanıyorsan yanlış araçtasın.

**The No Grey Rule.** Nötrler tükenmez lacivertten türetilir (#4b5790, #d9e3f2, #f1f5fb). Saf gri (#888, #f5f5f7 gibi) bu defterde yoktur.

**The die Is Not the Pen Rule.** die artikeli (#c2185b) pembeye kaydırılmıştır ki öğretmenin kırmızısından (#d92d20) ayrışsın. İkisini birbirine yaklaştırma.

## Typography

**UI Fonu:** sistem yığını (-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif); başlıklar, metin ve sayılar için. Sayılar her yerde `tabular-nums`.
**El yazısı:** Caveat (uygulamaya gömülü, `src/assets/fonts/`, SIL OFL), yedeği Bradley Hand (`--hand`); yalnızca öğretmenin ve defterin elinden çıkan şeyler için: tarih, kırmızı kalem düzeltmesi ve açıklaması, Aferin damgası.

> Caveat değişken bir font (400–700) ve harfleri küçük çizilir; bu yüzden el yazısı boyutları gövde metninden büyüktür: tarih 1.4rem, düzeltme 1.4em, açıklama 1.3rem, damga 2.5rem.

### Hierarchy
- **Lemma** (800, 2.1rem, -0.01em): Kartın yüzündeki Almanca kelime; artikel rengini taşır.
- **Headline** (700, 1.6rem, -0.02em): Sayfa başlığı ("Bugünün planı", "Ayarlar"); büyük anlam (`.meaning.big`) ve özet sayıları da 1.6rem.
- **Brand** (800, 1.05rem, -0.01em): Raydaki "Almanca Pratik"; altında 0.75rem/500 alt satır.
- **Title** (700, 1.02rem): Plan adımının başlığı.
- **Sentence** (400, 1.05rem, satır yüksekliği 1.9): Kırmızı kalemli cümle; yüksek satır aralığı el yazısı düzeltmeye yer açar.
- **Body** (400, 1rem): Paragraflar en çok 65ch, `text-wrap: pretty`.
- **Label** (700, 0.82rem, soluk tükenmez): Kutu başlıkları (h3). Büyük harf ve harf aralığı yok.
- **Small** (400, 0.85rem): Adım ayrıntısı, üst satır, ipuçları.
- **Tag** (700, 0.72rem): Rozetler ve hata türü etiketleri.
- **Hand** (700, 1.15rem): Tarih ve kalem düzeltmesi (cümle içinde 1.15em); açıklama notu 1.05rem.
- **Stamp** (700, 2rem, satır yüksekliği 0.95): Aferin; altındaki not 0.85rem.

**The Hand Belongs to the Teacher Rule.** El yazısı yalnızca tarih, kırmızı kalem ve damgadadır. Düğme, başlık ya da veri el yazısıyla yazılmaz.

## Layout

- **Kabuk:** iki sütunlu ızgara: 172px ray + esnek sayfa (760px altında 132px ray). Ray yapışkan ve tam yükseklik; sekmeler üstte, seçili seviyeler ve günlük yeni kelime sayısı en altta.
- **Sayfa:** kaplığın içinde 14px boşlukla duran beyaz yaprak (sağ, üst, alt); iç boşluk 26px 30px 30px 74px. Kenar çizgisi soldan 52px'te. 760px altında iç boşluk 22px 20px 24px 46px, çizgi 30px'te.
- **Plan:** dikey liste, adımlar arası 10px; adım ızgarası 34px numara + esnek başlık + süre + düğme, aralık 14px.
- **Kutular:** iki eşit sütun, aralık 14px, plandan 22px aşağıda; 760px altında tek sütun.
- **Kart:** ortalanmış dikey yığın, en az 270px yükseklik, öğeler arası 10px. Eylem alanı en az 60px; çevirme düğmesi ve dört puan düğmesi (4 sütun, 8px aralık) aynı yüksekliği tutar ki kart çevrilince düzen zıplamasın.
- **Ritim:** 4 / 8 / 10 / 14 / 20 / 28px tekrar eden adımlar; bölüm başlıkları 32px üst boşlukla.
- **Kırılma noktası:** tek bir kırılma, 760px. Pencere 900×780 varsayılan, en küçük 640×560.

## Elevation & Depth

Defter düzdür: derinlik gölgeyle değil, kaplık ile sayfa arasındaki renk farkıyla ve ince lacivert tonlu çerçevelerle (1.5px) kurulur.

**Shadow Vocabulary**
- **Sıradaki adım ışığı** (`0 3px 8px color-mix(in srgb, var(--now) 35%, transparent)`): Yalnızca `.step.now`; amber çerçeveyle birlikte sıradaki ödevi sayfadan hafifçe kaldırır.

**The Only the Next Step Lifts Rule.** Sayfada yükselen tek şey sıradaki adımdır. Kartlar, kutular ve düğmeler gölgesizdir.

## Shapes

- Yumuşak, kâğıt köşeleri: sayfa ve kart 14px, adım/kutu/sonuç/uyarı 12px, düğme ve alan 9px, ray sekmesi ve görev kutusu 8px, rozet ve etiket 6px, onay kutusu ve çubuklar 4px.
- Tam daire yalnızca adım numarası (30px) ve Aferin damgası (124px).
- Çerçeveler 1.5px, satır çizgisi renginde. Atlanan adım ve cümle görevi kesikli çerçeve; kart içi ayırıcılar ve örnek cümle satırları kesikli çizgi: defterde karalama kenarı gibi.
- Yazma alanı (textarea) çizgili defter satırıdır: 32px satır yüksekliği, her 32px'te 1px satır çizgisi (`repeating-linear-gradient`), yazı satırın tabanında.

## Components

### Ray sekmeleri
Kaplığın üstüne yazılmış sekme adları. Şeffaf zemin, kaplık yazısı, 600 ağırlık, 9px 10px, 8px köşe. Üzerine gelince %12 beyaz örtü. Seçili sekme sayfadan bir parça gibi beyaz zemin + derin turkuaz yazı; `aria-current="page"`.

### Düğmeler
Tükenmezle çizilmiş sade düğmeler.
- **Varsayılan:** sayfa zemini, tükenmez yazı, 1.5px satır çizgisi çerçeve, 9px köşe, 8px 14px, 600 ağırlık. Üzerine gelince çerçeve soluk tükenmeze koyulaşır.
- **Birincil / Başla (`.primary`, `.go`):** tükenmez dolgu, sayfa renginde yazı. Sıradaki adımın "Başla ↵" düğmesi ve kartın ana eylemi.
- **Pasif:** hafif zemin, satır çizgisi çerçeve, soluk tükenmez yazı.
- **Bağlantı (`.link`):** zemin ve çerçeve yok, altı çizili (3px offset), 500 ağırlık, soluk tükenmez.
- **Puan düğmeleri:** dört eşit sütun, en az 60px; altında küçük aralık ve tuş. "Tekrar" (1) soluk tükenmez çerçeve, "İyi" (3) derin turkuaz çerçeve.
- Klavye ipuçları `<kbd>` olarak düğmenin içinde, 0.78em, %75 opaklık.

### Plan adımı (imza bileşeni)
Numaralı ödev satırı: 30px daire numara, başlık + ayrıntı, süre, eylem. 12px köşe, 1.5px çerçeve, 12px 16px.
- **Sıradaki:** amber çerçeve + amber ışık; numara amber dolgu, amber mürekkebi yazı; birincil "Başla ↵".
- **Bitti:** başlığın üstü 2px çizgiyle çizilir ve soluklaşır; numara tükenmez dolgu. Süre yerine "bitti".
- **Atlandı:** kesikli çerçeve, soluk başlık.

### Kırmızı kalem (`PenLine`)
Öğretmenin düzeltmesi. Yanlış kısım 2px kırmızı üstü çizgiyle soluk tükenmeze döner, doğrusu hemen yanında el yazısıyla kırmızı yazılır. Cümlede bulunamayan düzeltme sona eklenir. Açıklama notu el yazısıyla kırmızı; hata türü küçük bir kalem lekesi etiketidir. Yazılı kartta yanlış cevap da aynı dille gösterilir.

### Aferin damgası (`Stamp`)
Gün tamamlanınca sayfanın sağ alt köşesine basılan mor ıstampa: 124px daire, 4px mor çerçeve, -12° eğik, el yazısı "Aferin" + not, %95 opaklık. Mürekkep pürüzü SVG `feTurbulence` + `feDisplacementMap` (ölçek 2.5) ile. Basılırken 1.6 kattan 1'e 0.42s iner (yalnızca `prefers-reduced-motion: no-preference`). 760px altında köşeden çıkar, akışın içinde sağa yaslanır.

### Kart
Çalışma kartı: 14px köşe, 1.5px çerçeve, 26px iç boşluk, en az 270px, ortalanmış. Üstünde 4px ince oturum ilerleme çubuğu (tükenmez dolgu, genişlik 0.3s geçişle) ve sayaç/rozet satırı.

### Alanlar
Sayfa zemini, 1.5px satır çizgisi çerçeve, 9px köşe, 10px 12px, 400 ağırlık. Ayarlar alanları en çok 520px, etiket üstte 600 ağırlık. Textarea çizgili defter satırıdır (bkz. Shapes).

### Kutular, rozetler, uyarı
- **Kutu:** 12px köşe, 1.5px çerçeve, 14px 16px; başlığı Label.
- **Rozet:** hafif zemin, 1px çerçeve, 6px köşe, Tag. "yeni" rozeti zeminsiz, derin turkuaz çerçeve ve yazı.
- **Seviye satırı:** özel onay kutusu (16px, 4px köşe, işaretlenince derin turkuaz dolgu + beyaz tik), seviye, 7px çubuk (derin turkuaz dolgu, en az 4px), sayı.
- **Uyarı (`.notice`):** kalem lekesi zemin, 1.5px kırmızı kalem çerçeve, 12px köşe; yalnızca geri dönüşü olmayan işlemler (yedekten geri yükleme) için.

## Do's and Don'ts

### Do:
- **Do** tüm metni ve nötrleri tükenmez lacivertten al (#1c2a6b, #4b5790, #d9e3f2, #f1f5fb); koyu temada karşılıklarını kullan.
- **Do** düzeltmeyi her zaman kırmızı kalemle göster: üstü çizili yanlış (2px #d92d20) + yanında el yazısıyla doğrusu.
- **Do** amberi (#f2a900) yalnızca plandaki sıradaki adıma, moru (#6a3fb0) yalnızca Aferin damgasına ver.
- **Do** artikel rengini (der #2563eb, die #c2185b, das #15803d) her zaman artikel metniyle birlikte göster.
- **Do** her ana eylemin tuşunu düğmenin içinde `<kbd>` ile göster ("Başla ↵", "Geri al Z").
- **Do** kart eylem alanını en az 60px tut ki çevirme ile puanlama arasında düzen zıplamasın.
- **Do** odak halkasını 2px, 2px offset, odak rengiyle (#0a6f79; koyu #d8f3f5) göster.

### Don't:
- **Don't** gri kartlı, istatistik kutulu jenerik öğrenme paneline dönme; sayfa bir defter yaprağıdır.
- **Don't** saf gri kullanma (#f5f5f7, #888 gibi); nötrler lacivert tonludur.
- **Don't** kırmızı kalemi (#d92d20) süs, başlık ya da vurgu için kullanma; die pembesini (#c2185b) kalem kırmızısına yaklaştırma.
- **Don't** el yazısını düğmelerde, başlıklarda ya da sayılarda kullanma.
- **Don't** kartlara, kutulara ya da düğmelere gölge ekleme; tek gölge sıradaki adımın amber ışığıdır.
- **Don't** kenar çizgisi rengini (#f2b3ae) sayfa kenarı dışında kullanma.
