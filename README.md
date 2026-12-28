# sublue.com.tr — Next.js

SUBLUE ürün sitesi. **Next.js 16 (App Router, Turbopack) + React 19**, JavaScript. Veritabanı yok.

- **Sayfalar** React sunucu bileşenleridir (`app/`, `components/`). Her sayfa derlemede statik üretilir, ardından **ISR** ile en geç 10 dakikada bir canlı fiyat/stok ile yenilenir. Ziyaretçi her zaman hazır HTML alır: hızlıdır ve arama motorları için idealdir.
- **Canlı fiyat/stok**: sualtiscooter.com XML beslemeleri sunucuda 30 dakikada bir okunur (`instrumentation.js`, cron gerekmez). Fiyat doğrudan sayfanın HTML'ine yazılır, tarayıcıda ayrıca `/api/fiyat` ile tazelenir.
- **"Stoğa girince haber ver"** formu: `/api/talep` → `data/talepler.csv` + SMTP e-posta.
- **Etkileşimler** (renk seçimi, menü, arama, model bulucu, galeri, çerez onayı, Analytics): `public/assets/app.js`, sayfa yüklendikten sonra çalışır. React bileşenleri bu dosyanın beklediği sınıf adlarını üretir.
- Eski statik sitenin `.html` adresleri (`/vapor.html`, `/urunler/vapor.html`) sitede karşılığı varsa yeni temiz adreslere (`/vapor/`) **301** ile yönlenir (`next.config.mjs` → `redirects()`); karşılığı olmayanlar 404 verir. Arama motoru sıralaması korunur.

## Hızlı başlangıç

```bash
npm install               # ilk kez: package-lock.json oluşur, depoya ekleyin
cp .env.ornek .env        # ayarları doldurun (en azından SUBLUE_KEY)
npm run dev               # geliştirme: http://localhost:3000
npm run build && npm start   # yayın modu
```

## Klasör yapısı

| Yol | İçerik |
|---|---|
| `app/layout.jsx` | Kök düzen: `<html>`, çerez onayı varsayılanları, `app.js` |
| `app/page.jsx` | Ana sayfa |
| `app/urunler/[slug]/page.jsx` | 12 ürün sayfası (galeri, renk/paket, fiyat, 3 SSS, sekmeler, video, Instagram, JSON-LD) |
| `app/rehber/page.jsx`, `app/rehber/[slug]/page.jsx` | Rehber merkezi ve 22 yazı |
| `app/aksesuarlar`, `karsilastirma`, `sss`, `iletisim`, `gizlilik`, `cerez-politikasi` | Diğer sayfalar |
| `app/not-found.jsx` | 404 |
| `app/sitemap.js`, `robots.js`, `manifest.js` | `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` |
| `app/api/fiyat/route.js` | Canlı fiyat/stok API'si |
| `app/api/talep/route.js` | Stok bildirimi formu |
| `app/saglik/route.js` | `/saglik` sağlık kontrolü |
| `proxy.js` | www → sublue.com.tr, sonda `/` ve `?p=` kısa linkleri (301), `.php` uyumluluğu (eski adres yönlendirmeleri `next.config.mjs` içinde) |
| `instrumentation.js` | Sunucu açılınca fiyat zamanlayıcısını başlatır |
| `components/parcalar.jsx` | Ortak bileşenler: `Shell` (üst bar, menü, alt bilgi), `BuyBlock`, `Card`, `Player`, `NotifyForm` … |
| `components/ikonlar.jsx` | SVG ikonlar, metne göre ikon seçimi |
| `lib/site.js` | İçerik katmanı: `content/` dosyalarını okur, canlı fiyatla birleştirir |
| `lib/sunucu.js` | Sunucu servisleri (fiyat, talep, e-posta) ve fiyat zamanlayıcısı |
| `lib/fiyat.js`, `lib/talep.js`, `lib/mail.js` | Fiyat servisi, form işleyici, bağımlılıksız SMTP istemcisi |
| `lib/meta.js` | Başlık, açıklama, kanonik adres, Open Graph |
| `content/` | **Tüm içerik** (kod değiştirmeden düzenlenir): `site.json`, `urunler.json`, `aksesuarlar.json`, `karsilastirma.json`, `sss.json`, `seo.json`, `rehber/*.html`, `yasal/*.html` |
| `public/assets/` | `app.js`, simgeler, paylaşım görseli |
| `app/globals.css` | Tüm stiller |
| `Dockerfile`, `docker-entrypoint.sh` | Easypanel (Docker) yayın görüntüsü |
| `tests/` | Otomatik testler (aşağıda) |

## Komutlar

```bash
npm run dev            # geliştirme sunucusu
npm run build          # yayın derlemesi (.next/)
npm start              # yayın sunucusu (PORT, varsayılan 3000)
npm test               # birim + API testleri (fiyat servisi, form, SMTP, 43 sayfada link/anchor/SEO kontrolü)
npm run test:render    # tüm sayfaları .onizleme/site klasörüne üretir (Next.js olmadan, gerçek React ile)
npm run test:browser   # 43 sayfa × 6 genişlik, 7 cihaz profili, etkileşimler (npx playwright install)
```

Testler Next.js sunucusuna ihtiyaç duymaz: `tests/onizleme.mjs`, sayfaları ve route handler'ları Next.js'in sözleşmesiyle (metadata, `params`, `Request`/`Response`, proxy) gerçek React 19 üzerinde çalıştırır. Bu sayede testler saniyeler içinde biter ve her ortamda çalışır.

## API

| Uç nokta | Açıklama |
|---|---|
| `GET /api/fiyat` | `{updated, fresh, items: {pmu4: {price, list, stock, qty, url}, …}}`, 5 dk tarayıcı önbelleği |
| `GET /api/fiyat?durum=KEY` | Okunabilir sağlık raporu |
| `GET /api/fiyat?yenile=KEY[&onayla=1]` | Önbelleği hemen yenile ve tüm sayfaları tazele (`onayla=1`: %50 üstü fiyat değişimini kabul et) |
| `POST /api/talep` | Form: `ad`, `tel`, `urun`, `renk`, `kvkk`, `website` (bot tuzağı) → `{ok, error}` |
| `GET /api/gorsel?durum=KEY` | Görsel bakım raporu: kırık görseller, resmi mağazadaki yeni fotoğraflar |
| `GET /api/gorsel?kontrol=KEY` | Görsel kontrolünü hemen çalıştır |
| `GET /saglik` | `{ ok: true, basladi: "<sunucunun başlama zamanı>" }` |

`/api/fiyat.php` ve `/api/talep.php` geriye dönük uyumluluk için çalışır.

## Fiyat ve stok nasıl güncelleniyor?

1. `google_local_inventory` beslemesi: stok, satış fiyatı, liste fiyatı, adet.
2. `google_merchant2` beslemesi: ürün linki, başlık, eksik kalanlar; tanınmayan **yeni SUBLUE ürünleri** tespit edilir.
3. Hâlâ eksik kalan ürün varsa ürün sayfası okunur.
4. Hiçbiri çalışmazsa son başarılı önbellek; o da yoksa `content/urunler.json` içindeki yedek fiyatlar.

Fiyat 500–2.000.000 TL dışındaysa veya önceki fiyattan %50'den fazla saparsa yayınlanmaz. Bu durumda, kaynaklar 6 saati aşkın süredir okunamıyorsa, yeni bir ürün çıktıysa ya da bir ürün kaybolduysa `MAIL_TO` adresine e-posta gider (konu başına günde en fazla 1).

Stok açıldığında (ör. sualtiscooter.com'da bir rengi stoğa aldığınızda) sayfalar **en geç 40 dakikada** güncellenir (30 dk besleme + 10 dk ISR). Beklemek istemezseniz: `https://sublue.com.tr/api/fiyat?yenile=SUBLUE_KEY`.

## Ürün fotoğrafları

Fotoğraflar SUBLUE'nun resmi küresel mağazasından (store.sublue.com, Shopify CDN) alınır. Orijinalleri 6000 px'e kadar çıkar ve CDN her yer için uygun boyutta, otomatik WebP/AVIF olarak sunar: galeri 1600 px, büyütme 2400 px, küçük önizleme 160 px, kart 800 px, vitrin 2000 px (`img(dosya, genişlik)`, `lib/site.js`). BlueNexus resmi mağazada olmadığı için onun fotoğrafları sublue.fr'den, VAPOR vitrini sublue.cn'den alınır.

**Sürekli bakım (otomatik, günde bir kez, `lib/gorsel.js`):**
- Sitedeki her görsel adresi kontrol edilir. Kaynağından kaldırılan görsel, art arda iki kontrolde 404 verirse sitede otomatik gizlenir; kart ve vitrin galerideki ilk sağlam fotoğrafa geçer. Görsel geri gelirse yeniden gösterilir. Bu durumda e-posta gelir.
- Resmi mağaza taranır. Takip edilen ürünlere (`storeHandle`) eklenen **yeni, en az 1200 px** fotoğraflar ve mağazaya eklenen yeni ürünler e-postayla bildirilir. Seçtiklerinizin dosya adını ilgili ürünün `imgs` listesine eklemeniz yeterli.

Fotoğraf listesi: `content/urunler.json` → her ürünün `imgs` (galeri sırası; ilki ana görsel), `card` (ürün kartı) ve `hero` (ana sayfa vitrini). Shopify görsellerinde yalnızca dosya adı yazılır; başka sitelerden görseller tam adresle yazılır.

## Yeni renk / ürün ekleme

`content/urunler.json` içinde ilgili ürünün `variants` listesine ekleyin ve yeniden yayınlayın:

```json
{ "name": "Beyaz", "url": "https://www.sualtiscooter.com/...-pmu106", "pmu": "pmu106",
  "price": 194523.0, "listPrice": null, "inStock": false, "swatch": "#f4f4f2" }
```

Kurulum ve yayın adımları: **KURULUM.md**

## Yapay zekâ asistanı (varsayılan kapalı)

Sağ altta "Soru sor" düğmesi; pesinkaca.com'daki asistanın isimsiz uyarlaması (`lib/asistan-*.js`, `components/asistan/`, `app/api/asistan/[action]`).
Ürün bilgisi, fiyat ve stok yalnız sitenin kataloğundan; SUBLUE ürünlerinde resmi SUBLUE siteleri, başka marka ürünle teknik kıyasta üreticinin
sitesi web'de araştırılır. Müşteriye kişisel bilgi yazmaması söylenir; modele giden metinde kişisel bilgiler gizlenir. Değerleri yalnız Easypanel → Environment'a girin; Git'e yazmayın.

| Değişken | Ne işe yarar |
|---|---|
| `ASISTAN` | `1` olursa asistan açılır (ayrıca `ANTHROPIC_API_KEY` gerekir). Tanımsızken düğme yok, `/api/asistan/ayar` 200 `{acik:false}`, diğer `/api/asistan/*` uçları 404, gizlilik metninde asistan bölümü yok. |
| `ANTHROPIC_API_KEY` | Anthropic API anahtarı (yalnız sunucuda). |
| `ASISTAN_MODEL` | Model kimliği (varsayılan `claude-sonnet-5-6`). |
| `ASISTAN_GUNLUK_LIMIT_USD` | Günlük harcama tavanı, USD (varsayılan 5). Dolunca API çağrılmaz, WhatsApp/telefon gösterilir. |
| `ASISTAN_EFFORT`, `ASISTAN_THINKING` | Düşünme ayarı (varsayılan effort `low`, thinking gönderilmez). |
| `ASISTAN_FIYAT_GIRDI`, `ASISTAN_FIYAT_CIKTI`, `ASISTAN_FIYAT_ONBELLEK_YAZ`, `ASISTAN_FIYAT_ONBELLEK_OKU`, `ASISTAN_FIYAT_ARAMA` | Maliyet hesabı için fiyat tablosunu ezer (isteğe bağlı). |
| `ASISTAN_VERI_DIZIN` | Yazışma kaydının klasörü (kalıcı volume içinde: `/app/data/asistan`). Tanımsız/yazılamazsa kayıt kapalı, asistan çalışır. |
| `ASISTAN_SIFRE_ANAHTAR` | Kayıt şifreleme anahtarı (en az 32 karakter, rastgele). Yoksa kayıt kapalı. Değişirse eski kayıtlar okunamaz. |
| `ASISTAN_SAKLAMA_GUN` | Yazışmaların saklanma süresi, gün (varsayılan 90). |
| `ASISTAN_DISK_MB` | Kayıtların toplam boyut sınırı, MB (varsayılan 200; aşılırsa en eski silinir). |
| `ASISTAN_YONETIM_SIFRE` | `/yonetim/asistan` giriş şifresi, **en az 12 karakter**. Sayfa yalnız bu şifre VE yazışma kaydı (`ASISTAN_VERI_DIZIN` + geçerli `ASISTAN_SIFRE_ANAHTAR`) tanımlıysa açılır; değilse 404. Şifre 12 karakterden kısaysa yönetim kapalıdır (günlükte tek satır uyarı). `ASISTAN=1` aranmaz: asistan kapatılsa da eski yazışmalar okunabilir. Giriş: IP başına 10 dakikada 5, toplam 10 dakikada 30 deneme (aşılınca herkes için 10 dakika kilit). |
| `ASISTAN_YONETIM_IP` | İsteğe bağlı: yönetim sayfasına izin verilen IP'ler (virgülle). |
| `ASISTAN_API_URL` | Yalnız testler için sahte API adresi (üretimde tanımlanmaz). |

**Yazışma kaydı için Easypanel'de volume:** uygulama yetkisiz `node` kullanıcısıyla çalışır ve `docker-entrypoint.sh` yalnız `/app/data`'yı
yazılabilir yapar; bu yüzden kayıt `/app/data` altına konur. Uygulama → Mounts: `/app/data` için bir Volume yoksa "Add Volume" ile ekleyin
(Mount Path `/app/data`). Sonra Environment'a `ASISTAN_VERI_DIZIN=/app/data/asistan`, `ASISTAN_SIFRE_ANAHTAR`
(`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`) ve `ASISTAN_YONETIM_SIFRE` girilip yeniden dağıtılır.
Kayıtlarda müşteri mesajının yalnız gizlenmiş hâli ve asistan yanıtları bulunur (AES-256-GCM); IP ve tarayıcı bilgisi saklanmaz.
Yönetim sayfası: `https://sublue.com.tr/yonetim/asistan/` (noindex, robots.txt'te kapalı).
