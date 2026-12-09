# sublue.com.tr — Yeni siteye geçiş (WordPress → Next.js)

Bu proje sublueizmir.com altyapısının (canlı fiyat/stok, stok bildirimi, çerez onayı, görsel aynalama, testler)
sublue.com.tr'ye uyarlanmış hâlidir. Tüm eski adresler aynen korunur (`trailingSlash: true`).

## Adres yapısı
| Tür | Adres | Kaynak |
|---|---|---|
| Ürün | `/vapor/`, `/navbow-plus/`, `/bluenexus-pro/` … | `content/urunler.json` (`tools/icerik_uret.py` üretir) |
| Kategori | `/su-alti-scooter/`, `/arama-kurtarma-dronelari/`, `/goruntuleme/`, `/havuz-temizleme/`, `/aksesuarlar/` | `content/kategoriler.json` |
| Blog yazısı | `/<yazi-slug>/` | `content/rehber/<slug>.html` + `_sira.json` |
| Blog kategori | `/category/<slug>/` | `_sira.json → categories` |
| Diğer | `/blog/`, `/hangi-scooter/`, `/karsilastirma/`, `/sss/`, `/videos/`, `/urun-ozellikleri/`, `/guvenlik/`, `/hakkimizda/`, `/iletisim/`, `/author/sublue/` | `app/` |

Kaldırılan modeller (Tini, Altivs, Swii) ve yalnızca onlara ait aksesuarlar `next.config.mjs` içinde 301 ile
`/su-alti-scooter/` ve `/aksesuarlar/` adresine yönlenir. `?p=` / `?page_id=` kısa linkleri `middleware.js` içinde.

## Ürün metinlerini değiştirmek
1. `tools/metinler.py` → metin, SSS (her üründe 5 soru), başlık.
2. `python3 tools/icerik_uret.py` → `content/urunler.json` yeniden üretilir.
Teknik veri, görseller ve varyantlar `tools/izmir_urunler.json`, eski site verisi `tools/eski_urunler.json`,
video/ek görseller `tools/ek_veri.json` içindedir.

## Canlı fiyat ve varyantlar
`lib/fiyat.js` sualtiscooter.com beslemelerini (`/xml-cikti/google_local_inventory`, `/xml-cikti/google_merchant2`)
30 dakikada bir okur. Her renk/paket kendi sualtiscooter.com sayfasına gider; beslemeye yeni eklenen
SUBLUE renk/paketleri (`FEED_MATCH`) ilgili ürüne otomatik eklenir.

## Diğer satış noktaları
`content/site.json → stores`: her ürün sayfasında mağazanın kendi arama sonucuna bağlantı (`{q}` = ürünün `search` alanı).
**pesinkaca.com arama adresi varsayılan olarak `https://pesinkaca.com/arama?q={q}` yazıldı; mağaza yayına girince doğrulayın.**

## Geçiş sırası (önemli)
1. Bu klasörü GitHub'a gönderin (ör. `emreatalar-hue/sublue-com-tr`).
2. **Eski WordPress site hâlâ yayındayken** GitHub → Actions → "Görseller" iş akışını elle çalıştırın:
   `public/wp-content` (eski görsel/videolar, 162 dosya) ve `public/img` (WebP) depoya kaydedilir.
3. Easypanel'de uygulamayı Dockerfile ile kurun, ortam değişkenleri `.env.ornek` içinde
   (SUBLUE_KEY, SMTP_*, DATA_DIR kalıcı birim).
4. Önizleme adresinde kontrol edin, sonra sublue.com.tr DNS'ini yeni sunucuya çevirin.
5. Search Console'da `https://sublue.com.tr/sitemap.xml` gönderin (eski `wp-sitemap.xml` de yönlenir).

## Testler
`npm test` (içerik + birim + API, 30 test) ve `npm run test:browser` (6 tarayıcı testi) yayından önce
GitHub Actions'ta otomatik çalışır; bir kural bozulursa yayın durur.
Yeni blog yazısı kuralları: `tests/icerik.test.js` (≥700 kelime, ≥3 `<h2>`, tarih zorunlu, iç bağlantılar `/adres/` biçiminde).
