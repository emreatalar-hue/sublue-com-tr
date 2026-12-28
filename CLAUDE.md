# sublue.com.tr – çalışma kuralları

Çalışma dili Türkçedir; commit mesajları ve raporlar Türkçe yazılır.

## Yapı
- Next.js 16 (App Router) + React 19, veritabanı yok. GitHub `emreatalar-hue/sublue-com-tr` → Easypanel. DNS Natro'da.
- Yayın akışı: `main`'e her gönderim `.github/workflows/yayinla.yml` iş akışını başlatır (güvenlik denetimi, `npm test`, tarayıcı testleri, `next build`, canlı sunucu denemesi, 1024 MB Easypanel/Docker provası). Hepsi geçerse Easypanel'e yayın sinyali (webhook, `EASYPANEL_DEPLOY_URL`) gönderilir; biri düşerse yayın olmaz, site önceki hâliyle çalışır. Easypanel'in kendi otomatik dağıtımı kapalı olmalıdır. Botların gönderimleri (görseller, güvenlik güncellemesi) yayını `gh workflow run yayinla.yml` ile tetikler.

## Site kuralları (Emre'nin kararları)
- Site arama sonuçlarında üst sıralarda; SEO sıralaması korunur. Eski adreslerden 301 yönlendirmeler (WordPress adresleri, `?p=` kısa linkleri, kaldırılan ürünler, `/feed`, `/videolar`, `wp-sitemap`; eski statik sitenin `/sayfa.html` ve `/urunler/urun.html` adresleri yalnız var olan sayfalar için temiz adrese) ve satış sitelerine giden mevcut yönlendirmeler bozulmaz.
- Orijinal SUBLUE logosu ve sublueizmir.com ile aynı Kyoto alacakaranlık renk paleti kullanılır.
- Mühürlü kutular mağazada asla açılmaz; site metni kutunun müşteri için açıldığını söyleyemez. Garanti 2 yıldır.
- Tini, Altivs ve Swii ürün gamından çıkarıldı.
- Dış kaynaktan yeni yorum eklenmez (Emre'nin kararı, 2026-12-28); mevcutlar kalır. Sayfada yorumların kaynağı (SUBLUE resmi küresel mağazası, store.sublue.com) açıkça yazılır, "doğrulanmış" ibaresi kullanılmaz; `tests/icerik.test.js` mevcut yorumları dondurur.
- Navbow+ menü, kategoriler, karşılaştırma ve Google'da listelenmeye devam eder; sitede "Türkiye'de satılmıyor" ifadesi kullanılmaz.
- Fiyatlar sualtiscooter.com'dan canlı gelir; sayfaya elle fiyat yazılmaz.
- Sabit sayfa veya ürün içeriği değişince `npm run tarihler` çalıştırılır ve `content/sayfa-tarihleri.json` değişiklikle birlikte gönderilir (sitemap'teki son değişiklik tarihleri buradan gelir; `npm test` güncel değilse düşer).
- Yapay zekâ asistanı (Emre'nin isteği, 2026-12-28; `lib/asistan-*.js`, `components/asistan/`, `app/api/asistan`, `/yonetim/asistan`): pesinkaca.com PEKA'nın uyarlaması, İSİMSİZ ("SUBLUE Türkiye yapay zekâ asistanı"). Varsayılan kapalı; `ASISTAN=1` + `ANTHROPIC_API_KEY` ile açılır. Yapay zekâ olduğunu söyler, temsilci isteyene WhatsApp/telefon. SUBLUE ürün, fiyat ve stok bilgisi yalnız katalogdan; rakip kıyası (Emre'nin kararı): müşteriden tam marka + model adı/kodu alınır, web'den araştırılıp teknik değerler kaynaklı tabloyla yan yana konur, rakip fiyatı ve kötüleme yok; bunun dışında katalogda olmayan ürün hakkında konuşmaz. Anonim mod (kişisel bilgi gizlenir). Yazışmalar yalnız gizlenmiş hâliyle, Türkiye'deki sunucuda AES-256-GCM şifreli, 90 gün (`ASISTAN_VERI_DIZIN` volume + `ASISTAN_SIFRE_ANAHTAR`); Emre `/yonetim/asistan` sayfasından okur (`ASISTAN_YONETIM_SIFRE` en az 12 karakter + kayıt kurulu olmalı; asistan kapatılsa da eski yazışmalar okunabilir, aksi hâlde 404). Gizlilik metnindeki asistan bölümü (`content/yasal/gizlilik-asistan.html`) yalnız asistan açıkken görünür.

<!-- EKIP-MODU:BASLANGIC -->
## Ekip modu (Emre'nin kalıcı kuralı)

Bu depodaki her iş aşağıdaki zincirle yapılır. Ana oturum **şef ajandır**; alt ajanlar `.claude/agents/` altındadır.

1. **Şef:** İşin boyutunu belirler. Küçük iş (tek metin, tek düzeltme) → PM atlanır. Büyük iş (birden çok sayfa, yeni bölüm, yeniden tasarım, veri/entegrasyon) → tam zincir. Geri alınması zor kararlar Emre'ye sorulur.
2. **PM (`pm`):** Görevleri, sorumlu uzmanı, ölçülebilir kabul kriterlerini ve paralel çalışabilecek işleri çıkarır.
3. **Uzmanlar:** `gelistirici` (kod, veri, yönlendirme), `icerik-seo` (metin, SEO, çeviri), `tasarim` (düzen, görsel, mobil). Birbirinden bağımsız görevler paralel yürütülür. Uzmanlar yayınlamaz.
4. **Kontrol (`kontrol`), zorunlu:** İşi yapan ajandan ayrı, onun çalışmasını görmemiş taze bir ajan; yalnız talep, kabul kriterleri ve değişiklik verilir. **ONAY** ya da **RET + gerekçe** döner. RET → uzmana geri, düzelt, yeni bir kontrol ajanıyla tekrar. En çok 3 tur; geçmezse Emre'ye bildirilir.
   - **İçerik ve ekran kontrolü (`icerik-ekran`), zorunlu:** ziyaretçiye görünen her değişiklikte `kontrol` ajanından ayrı, taze bir ajan daha çalışır: yazım, doğruluk, tutarlılık ve 320–1920 px görünüm. Yayın için iki ajanın da ONAY'ı gerekir.
5. **Yayın:** Yalnız ONAY alan değişiklik `main`'e gönderilir (gönderim "Yayınla" iş akışını başlatır; testler geçerse Easypanel'e yayın sinyali gider). Gönderimden önce depo kontrolü: `npm ci && npm test && npm run build` (gerekirse `npm run test:render`, `npm run test:browser`). Gönderimden sonra, "yayında" demeden önce: `gh run list --workflow=yayinla.yml --branch main --limit 3` ile gönderilen commit'in çalışmasının `completed / success` olduğunu (gerekirse `gh run watch`) ve canlı adresin 200 döndüğünü (`curl -s -o /dev/null -w '%{http_code}' https://sublue.com.tr/` ve değişen sayfa) doğrula.
6. **Kapanış:** Emre'ye kısa özet: ne değişti, kontrol sonucu, yayında mı. "Yayında" yalnız 5. maddedeki doğrulama (iş akışı başarılı + canlı adres 200) yapıldıysa yazılır; iş akışı düştüyse ya da sürüyorsa bu açıkça belirtilir.

Her ajan sıfırdan başlar: ona bu dosyadaki site kurallarını ve görevi eksiksiz ama öz ver. Kontrol aşaması hiçbir zaman atlanmaz.

Küçük düzeltme yetkisi (Emre'nin kararı, 2026-12-24): yazım hatası, kırık bağlantı ve görünüm hatası (taşma, üst üste binme, okunmayan yazı) düzeltmeleri, `kontrol` ve `icerik-ekran` ajanlarının ikisi de ONAY verirse Emre'ye sorulmadan yayınlanır ve raporda bildirilir. Şunlar bu yetkinin dışındadır, her zaman Emre'ye sorulur: fiyat, stok mantığı, ödeme, kargo, yasal metin, içerik/ürün/sayfa silme, güvenlik ayarı, üyelik ve erişim kuralları, yeni özellik, tasarım değişikliği. Emin olunamayan her şey sorulur.
<!-- EKIP-MODU:BITIS -->
