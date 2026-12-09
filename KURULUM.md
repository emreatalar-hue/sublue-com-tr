# Kurulum ve yayın (Easypanel)

Site **Easypanel** üzerinde Docker ile çalışır. Kod GitHub'dadır: `emreatalar-hue/-sublueizmir` (`main` dalı).

**Yayın akışı:** GitHub'a gönderim → GitHub Actions: güvenlik denetimi + tüm testler + derleme → hepsi geçerse Easypanel'e sinyal → Easypanel kodu çeker, `Dockerfile` ile derler, kesintisiz yayınlar.
Testlerden biri düşerse Easypanel'e sinyal gitmez; site önceki hâliyle çalışır. Otomatik içerik görevleri (`OTOMASYON.md`) de bu yoldan geçer.

## 1. Easypanel servis ayarları

Proje `batipro` → servis `sublueizmir` (App):

| Bölüm | Alan | Değer |
|---|---|---|
| **Kaynak → Git** | Depo URL'si | `git@github.com:emreatalar-hue/-sublueizmir.git` |
| | Dal | `main` |
| | Yapı Yolu | `/` |
| **Derleme (Build)** | Yöntem | **Dockerfile** — dosya: `Dockerfile` |
| **Ortam (Environment)** | | aşağıdaki tablo |
| **Depolama / Mounts** | Tür | **Volume** — ad: `data`, bağlama yolu: `/app/data` |
| **Alan adları (Domains)** | | `sublue.com.tr` → port **3000**, HTTPS açık; `www.sublue.com.tr` → port **3000**, HTTPS açık (site kendisi `sublue.com.tr`'a yönlendirir) |
| **Dağıtımlar (Deployments)** | Otomatik dağıtım | **Kapalı** (yayını testlerden sonra GitHub Actions başlatır) |
| | Deploy Webhook | Adresi kopyalayın → GitHub Secret `EASYPANEL_DEPLOY_URL` |
| **Kaynaklar** | Bellek sınırı | 1 GB (en az 512 MB) |

**SSH anahtarı (Kaynak → Git altında gösterilen):** GitHub'da depo → Settings → **Deploy keys** → **Add deploy key** → Başlık `Easypanel`, anahtar olarak Easypanel'in gösterdiği `ssh-ed25519 …` satırının tamamı, **"Allow write access" işaretsiz**. Bu, Easypanel'in depoyu yalnızca okumasına izin verir. (Depo herkese açıksa anahtarsız `https://github.com/emreatalar-hue/-sublueizmir.git` adresi de çalışır; deponun **private** yapılması önerilir.)

**Ortam değişkenleri** (Easypanel → Environment; bu değerler yalnızca sunucuda durur, GitHub'a yazılmaz):

```
SUBLUE_KEY=<en az 16 karakterlik rastgele anahtar>
SMTP_HOST=<e-posta sunucusu, ör. mail.batiteknoloji.com>
SMTP_PORT=465
SMTP_USER=<e-posta kullanıcı adı>
SMTP_PASS=<e-posta şifresi>
MAIL_FROM="SUBLUE Türkiye <noreply@sublue.com.tr>"
MAIL_TO=destek@batiteknoloji.com
GA_ID=
```

- `SUBLUE_KEY` üretmek için herhangi bir bilgisayarda: `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"` (ya da 32 karakterlik rastgele bir parola).
- SMTP boş bırakılırsa e-postalar `/app/data/giden-posta.log` dosyasına yazılır; site yine çalışır.
- `GA_ID`: Google Analytics ölçüm kimliği (`G-XXXXXXX`), isteğe bağlı. Analitik yalnızca ziyaretçi çerezleri kabul ederse yüklenir.
- `GOOGLE_SITE_VERIFICATION`: Search Console'da "HTML etiketi" yöntemi seçilirse `content="..."` içindeki kod, isteğe bağlı. Önerilen yöntem DNS (Alan adı mülkü) doğrulamasıdır; o zaman bu değişken gerekmez.
- `PORT`, `DATA_DIR`, `NODE_ENV` görüntüde zaten ayarlıdır; girmeyin.

**DNS:** `sublue.com.tr` ve `www.sublue.com.tr` için A kaydı Easypanel sunucusunun IP'sine. SSL sertifikasını Easypanel DNS yönlendikten sonra otomatik alır.

## 2. GitHub ayarları

1. **Secret:** depo → Settings → Secrets and variables → Actions → **New repository secret** → ad `EASYPANEL_DEPLOY_URL`, değer Easypanel'deki Deploy Webhook adresi.
2. **Deploy key:** 1. bölümdeki Easypanel SSH anahtarı (yalnızca okuma).
3. **Görünürlük:** depo → Settings → General → Danger Zone → **Change visibility → Private** (önerilir).
4. **Dependabot:** Settings → Code security → **Dependabot alerts** ve **security updates** açık. `.github/dependabot.yml` sayesinde Next.js/React güvenlik güncellemeleri her pazartesi öneri olarak gelir; testlerden geçen öneriyi birleştirin.
5. `main` için "pull request zorunlu" kuralı **açmayın**: otomatik içerik görevleri doğrudan `main`'e gönderir; koruma, yayından önce çalışan testlerdir.
6. İsteğe bağlı: yazılımcınız bilgisayarında `npm install` çalıştırıp oluşan `package-lock.json` dosyasını depoya eklerse her derlemede birebir aynı sürümler kurulur.

## 3. İlk yayın

1. Easypanel ayarlarını kaydedin ve servisi bir kez elle **Deploy** edin (ilk derleme 3–6 dakika sürebilir).
2. Derleme kayıtlarında (Deployments → son dağıtım) `Compiled successfully` ve `next start` satırlarını görün. Hata varsa kayıtların son 50 satırını gönderin.
3. Sonraki her güncelleme GitHub Actions üzerinden otomatik gelir (Actions sekmesinde **Yayınla** iş akışı).

## 4. Kontrol

- `https://sublue.com.tr/saglik` → `{"ok":true}`
- `https://sublue.com.tr/api/fiyat?durum=SUBLUE_KEY` → "Ürün sayısı: 16 / 16", "Hatalar: yok"
- `https://sublue.com.tr/api/gorsel?kontrol=SUBLUE_KEY` → görsel kontrolü çalışır, "Gizlenen (kırık): 0"
- `https://www.sublue.com.tr` → `https://sublue.com.tr`
- `https://sublue.com.tr/urunler/vapor.html` → `/urunler/vapor` (eski adresler yönlenir)
- Bir ürün sayfasında "Stoğa girince haber ver" formunu doldurun → e-posta gelmeli; Easypanel konsolunda `cat /app/data/talepler.csv` ile kayıt görünmeli.
- Google Search Console'a `https://sublue.com.tr/sitemap.xml` adresini ekleyin.

## 5. Bakım

- **Talepler:** `/app/data/talepler.csv` (Easypanel → servis → Console; `;` ayraçlı, Excel'de açılır). KVKK gereği talepler en geç 12 ay içinde silinmelidir.
- **Kayıtlar:** Easypanel → servis → Logs.
- **Yedek:** Easypanel'de `data` volume'u için yedekleme açın. Kodun yedeği GitHub'dadır.
- **Güncellemeler:** Next.js 15.5 (Maintenance LTS) kullanılır; güvenlik güncellemeleri Dependabot ile gelir. Bu sürüm hattının desteği bittiğinde Next.js 16'ya geçiş gerekecek (`middleware.js` → `proxy.js` gibi küçük değişiklikler).
- **Çalışma süresi izleme:** UptimeRobot gibi bir servise `https://sublue.com.tr/saglik` adresini ekleyin. Docker görüntüsü de aynı adresle kendi sağlık kontrolünü yapar.
- **Fiyat yenile:** `https://sublue.com.tr/api/fiyat?yenile=SUBLUE_KEY` (stok açtığınızda beklemeden yansıtmak için).
