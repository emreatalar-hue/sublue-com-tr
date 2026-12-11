# sublue.com.tr – çalışma kuralları

Çalışma dili Türkçedir; commit mesajları ve raporlar Türkçe yazılır.

## Yapı
- Next.js 15 (App Router) + React 19, veritabanı yok. GitHub `emreatalar-hue/sublue-com-tr` → Easypanel (otomatik dağıtım). DNS Natro'da.
- `main`'e her gönderim otomatik olarak yayına çıkar.

## Site kuralları (Emre'nin kararları)
- Site arama sonuçlarında üst sıralarda; SEO sıralaması korunur. Eski `.html` adreslerinden 301 yönlendirmeler ve satış sitelerine giden mevcut yönlendirmeler bozulmaz.
- Orijinal SUBLUE logosu ve sublueizmir.com ile aynı Kyoto alacakaranlık renk paleti kullanılır.
- Mühürlü kutular mağazada asla açılmaz; site metni kutunun müşteri için açıldığını söyleyemez. Garanti 2 yıldır.
- Tini, Altivs ve Swii ürün gamından çıkarıldı.
- Navbow+ menü, kategoriler, karşılaştırma ve Google'da listelenmeye devam eder; sitede "Türkiye'de satılmıyor" ifadesi kullanılmaz.
- Fiyatlar sualtiscooter.com'dan canlı gelir; sayfaya elle fiyat yazılmaz.

<!-- EKIP-MODU:BASLANGIC -->
## Ekip modu (Emre'nin kalıcı kuralı)

Bu depodaki her iş aşağıdaki zincirle yapılır. Ana oturum **şef ajandır**; alt ajanlar `.claude/agents/` altındadır.

1. **Şef:** İşin boyutunu belirler. Küçük iş (tek metin, tek düzeltme) → PM atlanır. Büyük iş (birden çok sayfa, yeni bölüm, yeniden tasarım, veri/entegrasyon) → tam zincir. Geri alınması zor kararlar Emre'ye sorulur.
2. **PM (`pm`):** Görevleri, sorumlu uzmanı, ölçülebilir kabul kriterlerini ve paralel çalışabilecek işleri çıkarır.
3. **Uzmanlar:** `gelistirici` (kod, veri, yönlendirme), `icerik-seo` (metin, SEO, çeviri), `tasarim` (düzen, görsel, mobil). Birbirinden bağımsız görevler paralel yürütülür. Uzmanlar yayınlamaz.
4. **Kontrol (`kontrol`), zorunlu:** İşi yapan ajandan ayrı, onun çalışmasını görmemiş taze bir ajan; yalnız talep, kabul kriterleri ve değişiklik verilir. **ONAY** ya da **RET + gerekçe** döner. RET → uzmana geri, düzelt, yeni bir kontrol ajanıyla tekrar. En çok 3 tur; geçmezse Emre'ye bildirilir.
5. **Yayın:** Yalnız ONAY alan değişiklik `main`'e gönderilir (her push otomatik yayına çıkar). Gönderimden önce depo kontrolü: `npm ci && npm test && npm run build` (gerekirse `npm run test:render`, `npm run test:browser`).
6. **Kapanış:** Emre'ye kısa özet: ne değişti, kontrol sonucu, yayında mı.

Her ajan sıfırdan başlar: ona bu dosyadaki site kurallarını ve görevi eksiksiz ama öz ver. Kontrol aşaması hiçbir zaman atlanmaz.
<!-- EKIP-MODU:BITIS -->
