# Otomatik içerik görevleri — yönerge

Bu dosya, sublue.com.tr'u düzenli güncelleyen otomatik görevlerin (Claude zamanlanmış görevleri) uyduğu kurallardır.
Görev her çalıştığında **önce bu dosyayı baştan sona okur**. Kuralları değiştirmek için yalnızca bu dosyayı düzenleyin.

Değişiklikler **doğrudan yayına girer**: `main` dalına gönderilen her değişiklik GitHub Actions'ta test edilir ve testler geçerse sunucuya yüklenir. `tests/icerik.test.js` bu dosyadaki kuralların çoğunu otomatik denetler; testler geçmezse **hiçbir şey yayına girmez** ve site eski hâliyle çalışır.

---

## Genel kurallar (her görev için)

1. **Doğruluk her şeyden önce gelir.** Teknik değer, fiyat, garanti süresi, hız, derinlik ya da süre yalnızca `content/urunler.json` içindeki verilerden veya SUBLUE'nun resmi kaynaklarından (sublue.com, store.sublue.com, kullanım kılavuzları) alınır. Emin olmadığın bilgiyi yazma.
2. **Asla uydurma:** yorum, alıntı, müşteri hikâyesi, istatistik, ödül, test sonucu.
3. **Fiyatlara dokunma.** Fiyat ve stok otomatik güncellenir (`lib/fiyat.js`).
4. **Dokunulmayacak yerler:** `.env*`, `data/`, `Dockerfile`, `docker-entrypoint.sh`, `.github/`, `lib/`, `app/`, `components/`, `public/`, `tests/`, `package*.json`. Görevler yalnızca `content/` klasörünü ve aşağıdaki 14. maddedeki ürün kaynaklarını (`tools/metinler.py`, `tools/izmir_urunler.json`, `tools/ek_veri.json`) değiştirir.
5. **Dil:** sade, akıcı, doğru Türkçe; "siz" hitabı. Okur hem öğrenmeli hem markaya güvenmeli. Abartılı reklam dili ("muhteşem", "kaçırmayın!!!") kullanma.
6. **Yayından önce:** `npm install` (ilk kez) → `npm test`. Testler geçmeden **gönderme (push)**. Test düşerse sebebini düzelt; düzeltemiyorsan o değişikliği geri al ve kalanları gönder.
7. **Commit mesajı** Türkçe ve açıklayıcı olsun, ör. `Rehber: Teknede scooter güvenliği yazısı eklendi` veya `İçerik: Vapor'a 2 YouTube videosu, Mix'e 1 Instagram gönderisi`.
8. Yeni bir şey yoksa **commit atma**; yalnızca "yeni içerik yok" raporu ver.
9. Görev sonunda kısa bir rapor yaz: ne eklendi, hangi kaynaktan, neler atlandı ve neden.
10. **Yazım kuralları:** hız birimi "km/sa" (saatte kilometre) veya "m/s"; "km/s" yazma. Ek getirirken okunuşa göre: "saatte 10 km'ye kadar". "Pompa-jet", "Wi-Fi", "hâlinde", "hafta içi" yazımları.
11. **Kargo ifadesi:** "aynı gün kargo" yalnızca "hafta içi 14.00'e kadar verilen siparişler" koşuluyla yazılır. Garanti: "garanti belgeli, 2 yıl yasal garanti" (ayrıcalık gibi sunma). Üstü çizili eski fiyat veya "%X indirim" yazma.
12. **Görseller:** içeriğe yalnızca görselin kaynak adresini (store.sublue.com / Shopify CDN) yaz. Görseller gönderimden sonra "Görseller" iş akışıyla otomatik olarak kendi sunucumuza (`public/img`) alınır; `public/` klasörüne elle dosya koyma.
13. **Kategori sayfaları** (`content/kategoriler.json`: /su-alti-scooter, /havuz-robotu, /su-alti-goruntuleme, /izmir-su-alti-scooter): yeni rehber yazısı bir kategoriye uyuyorsa o sayfanın `guides` listesine ekle. Kaldırılan/birleştirilen eski rehber adresleri `content/yonlendirmeler.json` içinde; bu adreslerle yeni yazı açma.
14. **`content/urunler.json` elle düzenlenmez.** Bu dosya `python3 tools/icerik_uret.py` ile üretilir; elle yapılan değişiklik üreteç bir sonraki çalıştırmada kaybolur ve `tests/icerik-uretec.test.js` testi düşer. Ürün metni (başlık, özet, tanıtım, özellikler, kullanım alanları `uses`, kullanım adımları `steps`, SSS) `tools/metinler.py`'de değiştirilir. Görseller her üründe tek yoldan değiştirilir: `tools/ek_veri.json`'da ürünün `imgs_add` (ekle), `imgs_drop` (çıkar), `imgs_first` / `imgs_last` (sıra) listeleri. Renk fotoğrafları (renk seçilince açılanlar) `color_imgs` ile belirlenir ve `imgs_drop` ile çıkmaz; değiştirmek için `color_imgs`'teki dosya adı değiştirilir. Galeri en fazla 16 görseldir: renk fotoğrafları korunur, diğerleri sondan kırpılır; yeni eklenen görsel kırpılmasın diye `imgs_first` ile öne alınır. Teknik tablo (`specs`), video (`videos`) ve Instagram (`instagram`, genel gönderiler `instagramGeneral`) `tools/metinler.py`'de `src` değeri olan ürünlerde `tools/izmir_urunler.json`'daki o `src` kaydında; `src` değeri `None` olan ürünlerde (drone ve aksesuarlar) `tools/ek_veri.json`'da (`videos_add`, `instagram`) değiştirilir. Sonra `python3 tools/icerik_uret.py` çalıştırılır ve `content/urunler.json` değişiklikle birlikte gönderilir.

---

## Görev A — rehber yazısı

**Sıklık:** Görev her gün çalışır, ama her gün yazı çıkarmak zorunda değildir. Yeni, gerçekten aranan ve daha önce yazılmamış bir konu yoksa yazı açma; "yeni içerik yok" raporu ver. Sitede (blog sayfası, meta açıklama, yazı metni) yayın sıklığı vaadi yazılmaz ("her gün yeni yazı" gibi).

**Amaç:** su altı scooter'ı ve havuz robotu almayı düşünenlere ve sahiplerine gerçekten yararlı, Google'da aranan sorulara cevap veren bir yazı.

### Konu seçimi
- `content/rehber/_sira.json` ve mevcut yazıların başlıklarını oku; **aynı konuyu tekrar yazma**. Var olan bir yazıyı yeniden yazmak yerine yeni bir açı bul.
- Aşağıdaki listeden henüz yazılmamış olanlardan başla. Liste bitince insanların gerçekten aradığı soruları web aramasıyla bul ("su altı scooter …", "sea scooter …", "havuz robotu …").
- Mevsime uygunluk: Kasım–Mart arası bakım, depolama, seyahat ve satın alma planlaması; Nisan–Ekim arası kullanım, güvenlik ve tatil.

**Konu havuzu:** Su altı scooter'ı kiralamak mı satın almak mı · İlk dalışta yapılan 10 hata · Kışın scooter nasıl saklanır · Bodrum, Kaş, Ayvalık, Çeşme'de scooter ile keşif rotaları · Tekne sahipleri için scooter seçimi · Çocuklar için hangi yaşta hangi model · Su altı fotoğrafçılığı için ışık ve açı · Scooter ile şnorkel arasındaki farklar · Tuzlu su ve klorlu su sonrası bakım · Bataryayı uçakta taşıma kuralları (güncel IATA kuralları; kaynak göster) · Havuz robotu mu, havuz servisi mi: maliyet karşılaştırması · Havuz robotu için havuz tipine göre seçim · Scooter hızları ne anlama geliyor (m/s, km/s) · Yüzerlik ayarı ve trim · Akıntıda güvenli kullanım · Scooter ile serbest dalış antrenmanı · Su altı kamerası montajı · SUBLUE uygulaması ve yazılım güncellemeleri · Garanti kapsamında olan ve olmayan durumlar · Sezon başı kontrol listesi · Suyun psikolojiyle ilişkisi (suya yakın olmanın ruh hâline etkisi, "blue mind" / mavi alan araştırmaları; yalnız yayımlanmış araştırma ya da resmî kurum kaynağıyla, tanı ve tedavi vaadi olmadan) · Çocukların suyla oynaması ve çevre (doğada su oyunu, kıyı ve deniz canlılarına saygı, plaj temizliği gibi çevresel konular; güvenlik ve yetişkin gözetimi vurgusuyla).

### Yazının biçimi
- Dosya: `content/rehber/<slug>.html` (slug: küçük harf, Türkçe karaktersiz, tireli; ör. `kisin-scooter-saklama`).
- En üstte ön bilgi:
```html
<!--
{
 "title": "Başlık (20–65 karakter, aranan ifadeyi içersin; aşağıdaki başlık kurallarına bakın)",
 "desc": "Sayfa başında, yazı kartında ve arama sonuçlarında görünecek açıklama (110–158 karakter)",
 "cat": "content/rehber/_sira.json → categories listesindeki key değerlerinden biri",
 "mins": 7,
 "img": "<dosya>.jpg (bir ürünün imgs listesindeki dosya adı) veya https://cdn.shopify.com/s/files/1/0036/9203/6214/files/<dosya>.jpg?width=1600",
 "related": ["vapor", "navbow"],
 "videos": ["YouTubeID"],
 "date": "YYYY-AA-GG (bugünün tarihi, İstanbul saatiyle)",
 "kisaCevap": "Başlıktaki soruyu doğrudan cevaplayan 40–60 kelimelik düz metin",
 "kaynaklar": [["Kurum: Sayfa adı (dil)", "https://…"]]
}
-->
```
- **Uzunluk sınırları (test denetler):** `title` en çok 65, arama açıklaması en çok 160 karakter. Sayfadaki özet daha uzun olsun istenirse `desc` 220 karaktere kadar yazılabilir; o zaman arama sonuçları için ayrıca `"metaDesc"` (130–158 karakter) eklenir. Başlığa site adı yazılmaz; "| Sublue Türkiye" eki kendiliğinden eklenir, sığmıyorsa atılır (`lib/meta.js`).
- `cat`: yalnızca `content/rehber/_sira.json` → `categories` içindeki `key` değerleri geçerlidir (test başka değeri reddeder): `uncategorized` (Su Altı Scooter Fiyatları), `en-iyi-su-alti-scooter-modelleri`, `su-alti-scooter-markalari`, `su-alti-scooter-ozellikleri`, `su-alti-scooter-nasil-kullanilir`, `su-alti-scooter-yorumlari`, `su-alti-scooter-aksesuarlari`, `su-alti-scooter-akusu`, `su-alti-scooter-hakkinda-bilmeniz-gereken-her-sey`, `yasam` (Yaşam & Tatil), `aile` (Aile & Çocuk), `havuz` (Havuz & Bahçe), `su-alti-drone` (Su Altı Drone; WhiteShark Mini H ve HeTun V-C yazıları).
- `img`: store.sublue.com'daki resmi fotoğraflardan konuya uyan, üzerinde yazı ya da kampanya etiketi olmayan, en az 1600 px genişliğinde bir fotoğraf. Tercihen bir ürünün `content/urunler.json` → `imgs` listesinde zaten bulunan dosya adı yazılır (ör. `AT9A8007.jpg`); yoksa izinli bir CDN adresi (cdn.shopify.com vb.).
- `videos`: yalnızca ürünlerin `videos` listesinde zaten bulunan video kimlikleri (yeni video önce Görev B kurallarıyla ürüne eklenir).
- **`kisaCevap` (2027-01-02'den itibaren zorunlu, test denetler):** soruyu doğrudan cevaplayan 40–60 kelime, düz metin (HTML yok), tek başına anlaşılır. Yalnız yazının gövdesinde de yer alan doğru bilgiden yazılır. Sayfa başında "Kısa cevap:" etiketiyle kendiliğinden gösterilir; etiketi metne yazma, gövdede ikinci bir "Kısa cevap" açma ve giriş paragrafında aynı cümleleri tekrarlama.
- **`kaynaklar` (2027-01-02'den itibaren zorunlu, test denetler):** yazıdaki teknik, hukuki ya da sayısal bilgileri destekleyen en az 1, tercihen 2–5 kaynak. Önce üretici (sublue.com, store.sublue.com, kılavuz PDF'leri) ve resmî kurumlar (IATA, SHGM, NWS, CDC vb.). Her adresi eklemeden önce aç: 200 dönmeli ve içerik yazıdaki bilgiyi gerçekten desteklemeli. Doğrulayamadığın kaynağı yazma. Yazının sonunda "Kaynaklar" başlığıyla kendiliğinden listelenir.
- Yayımlanmış bir yazının içeriği anlamlı biçimde değişirse ön bilgiye `"updated": "YYYY-AA-GG"` yazılır; `date` değişmez (sayfada ikisi de görünür).
- Başlık sırası: gövdede `<h2>` altına `<h3>` gelir; `<h2>`'den `<h4>`'e atlama.
- Gövde: **600–1400 kelime**; konu ne kadar gerektiriyorsa o kadar (test 600'ün altını reddeder). Başta `<p class="lede">…</p>` giriş paragrafı, en az **3 adet `<h2>`** ara başlık, kısa paragraflar, gerektiğinde `<ul>`, `<ol>` ve `<table>`. Yazıların hepsi aynı iskelette olmasın: H2 sayısı, liste/tablo kullanımı ve uzunluk konuya göre değişsin.
- Kutu (`<div class="tip"><b>Dikkat:</b> …</div>`) **zorunlu değildir**; yalnız gerçekten atlanmaması gereken bir güvenlik uyarısı varsa ve yazıda en çok bir kez kullanılır. Her yazıya "İpucu" kutusu koyma; ipucu normal paragraf olarak da yazılabilir.
- İç bağlantılar kök adresli ve sonu `/` ile biter: ürünlere `/<ürün-slug>/` (ör. `/navbow/`), diğer rehberlere `/<rehber-slug>/`, sabit sayfalara `/karsilastirma/`, `/hangi-scooter/`, `/guvenlik/`, `/sss/`, `/iletisim/`, `/blog/` vb. `../urunler/<slug>.html` ya da `<slug>.html` biçimi test tarafından reddedilir. Dış bağlantılar `https://` ile başlar. En az 2 ürün ve 1 rehber bağlantısı ver.
- Yasak: `<h1>`, `<script>`, `<iframe>`, `<style>`, `<form>`, satır içi olay öznitelikleri, yer tutucular ("[ürün adı]", "lorem ipsum").
- **Açılış:** "Bu yazıda … anlatıyoruz / ele alıyoruz / derledik" kalıbıyla başlama. Yazıya göre seç: soruya doğrudan cevap ("Kısa cevap: 8 yaşından önce değil."), okurun sorusu ("Havuzunuz kaç metrekare?") ya da kısa bir durum ("Ege'de su aralıkta artık scooter için fazla soğuk."). Arka arkaya iki yazı aynı açılış türüyle başlamasın; "Kış ayları … için iyi bir zaman" girişini her yazıya ekleme.
- **"Özet" başlığı zorunlu değildir.** Yazının sonunda özet gerekiyorsa başlığı içeriğe göre adlandır ("İki model yan yana", "Akılda kalsın diye", "Hangi düzenle başlamalı?") ya da başlıksız son paragraf yaz. Üstteki yazıyı aynen tekrar eden özet yazma.
- **Kapanış:** Kapanış cümlesi zorunlu değildir. Yazacaksan kısa ve o yazıya özgü olsun (ör. "Havuzun alanını ve yüzey tipini yazarsanız iki modelden hangisinin uyduğunu söyleyebiliriz."). Aynı kapanışı iki yazıda kullanma.
- **Garanti / kapalı kutu paragrafı yazı gövdesine eklenmez.** Bu bilgi sayfa şablonunda zaten var. Konu gerçekten garantiyle ilgiliyse (ör. satın alırken dikkat edilecekler, hediye) tek kısa cümle yeter ve her yazıda farklı ifade edilir. Kutu hakkında yazılan her cümle mühürlü kutu kuralına uyar: kutunun mağazada açıldığı ima edilmez.
- **Başlık:** Kısa, okurun soracağı gibi ("Su Altı Scooter Batar mı? Yüzerlik ve Trim Ayarı", "Havuz Robotu Alırsam Servise Gerek Kalır mı?"). Ana anahtar kelime başlıkta kalır. "… Rehberi" kelimesi seyrek kullanılır (son 10 yazıda en çok 1–2 kez). "X, Y ve Z" üçlü sıralama başlığı ve iki noktadan sonra slogan kalıbı kullanılmaz.
- **Yasak kalıplar** (test bir kısmını otomatik reddeder): "Bu yazıda", "Sonuç olarak", "Özetle", "Kısacası", "mağazamıza da bekleriz", "eşsiz", "keşfe çıkın", "bir sonraki seviyeye", "unutulmaz", "dünyasına adım atın", "vazgeçilmez", "olmazsa olmaz", "en iyi dostu", "harika araçlar". Şu kelimeleri bir yazıda en çok bir kez kullan, yerine somut bilgi yaz: "idealdir", "önemlidir", "fark yaratır", "deneyim", "keyif", "keşfedin". Dolgu cümleleri sil ("Bir de psikolojik tarafı var…", "… için bulunmaz bir fırsattır").
- **Somutluk:** Genel geçer ifade yerine bilinen yer adı, ürün değeri ya da kılavuzdan gelen sayı ver (ör. "Hint Okyanusu adaları" yerine "Maldivler"). Emin olmadığın sayıyı (su sıcaklığı, uçuş süresi, fiyat) yazma. Mağazada yaşanmış gibi anlatılan müşteri hikâyesi uydurma.
- Dış kaynaktan bilgi aldıysan (ör. IATA kuralı) metinde kaynağı adıyla an ve bağlantı ver.

### Kayıt
- `content/rehber/_sira.json` → `order` listesinin **en başına** yeni slug'ı ekle (rehber merkezinde en yeni yazı en üstte görünür; ana sayfa da en yeni 3 yazıyı gösterir).
- İstersen `content/seo.json` → `pages` içine `"rehber/<slug>.html": {"title": "… (≤60 karakter)", "desc": "… (110–158 karakter)"}` ekle.

---

## Görev B — yeni fotoğraf, YouTube ve Instagram

Sırayla üç kaynağa bak (4. madde yalnız yorum yasağını hatırlatır); her biri için yalnızca **gerçekten yeni ve uygun** olanı ekle.

### 1. Fotoğraflar
- Kaynak: **store.sublue.com/products.json** (resmi küresel mağaza; ürün eşlemesi `content/urunler.json` → `storeHandle`). Site ayrıca günlük olarak yeni fotoğrafları kendisi tespit edip e-postayla bildirir (`/api/gorsel?durum=ANAHTAR`).
- Uygun fotoğraf: en az 1200 px (tercihen ≥2000), net, ürünü doğru gösteren, **üzerinde yazı, infografik, "FREE"/kampanya etiketi, başka marka logosu olmayan**.
- Görsel listesi `content/urunler.json`'da elle değiştirilmez (madde 14): yeni fotoğrafı `tools/ek_veri.json`'da ürünün `imgs_add` listesine (çıkarmak için `imgs_drop`, sırayı `imgs_first` / `imgs_last` ile) ekleyip `python3 tools/icerik_uret.py` çalıştır. Listeye yalnızca dosya adını ekle (ör. `DSC01234.jpg`); başka bir siteden geliyorsa tam https adresi. Sıra: önce stüdyo/ürün çekimleri, sonra kullanım fotoğrafları. Ürün başına **en fazla 16** fotoğraf; doluysa en zayıfını çıkararak değiştir.
- Bir ürünün fotoğrafı sitede gizlendiyse (rapor "kırık" diyorsa) listeden çıkar ve yerine yenisini koy.

### 2. YouTube
- Her ürün için yeni videoları ara: "SUBLUE <model>", "SUBLUE <model> inceleme", Türkçe kanallar öncelikli (Erke Marine, Sailing Mia vb.), sonra SUBLUE'nun resmi kanalı ve tanınmış inceleme kanalları.
- Uygun video: ürünü gerçekten gösteren, en az 30 saniye, reklam/şikâyet/alakasız içerik olmayan, gömülmeye açık. Varlığını `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json` ile doğrula.
- Biçim: `["<11 karakter ID>", "<videonun gerçek başlığı>", "<kanal adı>", "<süre m:ss>"]`. Türkçe videoları listenin başına koy. Ürün başına **en fazla 20**.

### 3. Instagram
- Kaynak: **@sublueturkey** (Sublue Türkiye) gönderi ve reel'leri; yoksa @sublue.global.
- Gönderinin hangi ürünü gösterdiğini açıklamasından/görselinden belirle; genel gönderiler `instagramGeneral` listesine.
- Biçim: `https://www.instagram.com/sublueturkey/reel/<KOD>/` veya `/p/<KOD>/` (sondaki `/` dahil). En yeni gönderi listenin başına; ürün başına **en fazla 8** (fazlası en eskiden silinir).
- Instagram erişime izin vermezse bu adımı atla ve raporda belirt.

### 4. Kullanıcı yorumları — yeni yorum eklenmez
- **Dış kaynaktan yeni yorum eklenmez (Emre'nin kararı, 2026-12-28); mevcutlar kalır.** Bu görev `content/yorumlar.json` dosyasına dokunmaz: yorum eklemez, değiştirmez, silmez. `tests/icerik.test.js` mevcut yorumları dondurur; yorumlarda herhangi bir ekleme ya da değişiklik testi düşürür.
- Mevcut yorumlar SUBLUE resmi küresel mağazasındaki (store.sublue.com, Loox) kullanıcı yorumlarının Türkçe özetidir; sayfada kaynakları açıkça belirtilir ve "doğrulanmış" gibi bir ibare kullanılmaz.
- Bu yorumlar için Google'a "yıldız" yapılandırılmış verisi eklenmez (başka sitelerden alınan yorumlarda Google kurallarına aykırıdır).

---

## Faydalı adresler
- Görsel bakım raporu: `https://sublue.com.tr/api/gorsel?durum=SUBLUE_KEY`
- Fiyat raporu: `https://sublue.com.tr/api/fiyat?durum=SUBLUE_KEY`
- Resmi mağaza ürün listesi: `https://store.sublue.com/products.json?limit=250`
