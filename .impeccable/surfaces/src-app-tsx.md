---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/App.css","src/components"]
---

# Almanca Pratik — uygulama kabuğu ve tüm ekranlar

Scope: tüm uygulama (Bugün, Kartlar, Cümle yaz, Ayarlar), yeniden tasarım. Mode: Operate.
Audience: PRODUCT.md'deki birincil kullanıcı; her gün 1 saat, masada, klavyeyle.
Job: günün planını görmek ve adım adım çalışmak; ilk ekran günün planı.
Constraints: yoğun panel yok; der/die/das renkleri korunur (die, düzeltme kırmızısından ayrışsın diye koyu pembe-kırmızıya kaydı); yalnızca var olan özellikler gösterilir; anahtarsız mod tam çalışır.
Open decisions: günlük cümle hedefi şimdilik sabit (5); gerçek süre takibi yok, plan sayılarla ilerler.

## Direction contract

THESIS: Uygulama bir Türk okul defteri: günün planı numaralı ödev listesi, düzeltmeler öğretmenin kırmızı kalemi, gün bitince mor "Aferin" damgası. Reddedilen varsayılan: gri kartlı jenerik öğrenme paneli.

OWN-WORLD: Turkuaz naylon kaplık rengi (#0e9aa7) menü rayı ve kabuk; beyaz sayfa, solda ince kırmızı kenar çizgisi; tükenmez lacivert (#1c2a6b) metin ve nötrler (gri yok, hepsi lacivertten türetilmiş); kırmızı kalem (#d92d20) yalnızca düzeltmede, üstü çizme + el yazısıyla; amber (#f2a900) yalnızca "şu an sıradaki adım"; mor ıstampa (#6a3fb0) yalnızca Aferin damgası. Koyu temada kaplık koyu petrol, sayfa koyu mürekkep mavisi.

STORY: Kullanıcı açar, bugünün ödev listesini görür (tekrar, yeni kelimeler, cümle yaz), sıradaki adım amberle işaretli, Enter ile başlar. Biten adımın üstü çizilir. Cümlelerdeki hatalar kırmızı kalemle düzeltilmiş görünür. Hepsi bitince sayfaya Aferin damgası basılır.

FIRST VIEWPORT: Sol 168px turkuaz ray (marka, Bugün/Kartlar/Cümle yaz/Ayarlar, altta seçili seviyeler). Sağda beyaz sayfa: başlık "Bugünün planı" + tarih + seri; altında 3 numaralı adım satırı, sıradaki amber çerçeveli ve "Başla ↵" düğmeli; altta iki kutu: son düzeltme (kırmızı kalem) ve seviye ilerlemesi. Gün tamamsa sağ altta Aferin damgası.

FORM: Okul defteri yönü, kendi aday listemde 4. sırada (atanan); seed:ff1499ac2a682fd6.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
