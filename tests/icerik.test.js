// İçerik denetimi: otomatik görevlerin (ve insanların) content/ klasörüne eklediği her şey yayından ÖNCE buradan geçer.
// Bir kural bozulursa test düşer, GitHub Actions yayını durdurur ve site eski hâliyle çalışmaya devam eder.
// Kurallar OTOMASYON.md ile aynıdır.
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './yardimci.mjs';
import { kisaBaslik, TITLE_MAX, DESC_MAX } from '../lib/meta.js';

const C = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
const URUN = C('urunler.json');
const SLUGS = new Set(URUN.products.map((p) => p.slug));
const SIRA = C('rehber/_sira.json');
const CATS = new Set(SIRA.categories.map((c) => c.key));
const YT = new Set(URUN.products.flatMap((p) => (p.videos || []).map((v) => v[0])));
const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // İstanbul
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (d) => ISO.test(d) && !Number.isNaN(Date.parse(d)) && d >= '2020-01-01' && d <= today;
const IMG_HOSTS = ['cdn.shopify.com', 'sublue.fr', 'www.sublue.fr', 'www.sublue.cn', 'sublue.cn', 'www.sublue.com', 'sublue-statics.oss-us-west-1.aliyuncs.com'];
// /img/yerel/…: sitenin kendi ürettiği görsel (ör. Navbow + yedek batarya); orijinali public/img/yerel'de, boyutları manifestte olmalı
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'img', 'manifest.json'), 'utf8')).images;
const yerelOk = (u) => /^\/img\/yerel\/[\w.-]+\.(jpe?g|png)$/i.test(u) && fs.existsSync(path.join(ROOT, 'public', u))
  && !!MAN[u] && MAN[u].w.every((w) => fs.existsSync(path.join(ROOT, 'public', 'img', `${MAN[u].id}-${w}.webp`)));
const imgOk = (u) => (u.startsWith('https://') ? IMG_HOSTS.includes(new URL(u).host) : /^\/wp-content\/[\w./%()-]+\.(jpe?g|png|webp|gif)$/i.test(u) || /^[\w.%()-]+\.(jpe?g|png|webp)$/i.test(u) || yerelOk(u));
const IG = /^https:\/\/www\.instagram\.com\/(sublueturkey|sublue\.global)\/(p|reel)\/[A-Za-z0-9_-]{5,}\/$/;
const BAD = [/lorem ipsum/i, /\bTODO\b/, /yapay zek[aâ] olarak/i, /as an ai/i, /\{\{|\}\}/, /\[(?:ürün|link|kaynak|isim)[^\]]*\]/i, /undefined|NaN/];
// Eski sublue.com.tr WordPress'ten taşınan ilk 9 yazı (ara başlıksız, kısa); sonra eklenen her yazı "yeni" kuralına tabidir (tarih zorunlu, ≥600 kelime, ≥3 <h2>)
const ILK = new Set(['su-alti-scooterlari-hakkinda-bilmeniz-gereken-her-sey-baslangic-rehberi', 'su-alti-scooter-akusu-ve-performans', 'su-alti-scooter-aksesuarlari-ile-dalis-deneyiminizi-iyilestirin',
  'su-alti-scooter-yorumlari-kullanici-deneyimlerinden-ogrenmeniz-gerekenler', 'su-alti-scooter-nasil-kullanilir-baslangic-rehberi', 'su-alti-scooter-ozellikleri-hiz-batarya-ve-performansin-sirlari',
  'su-alti-scooter-markalari-hangi-marka-sizin-icin-en-iyi-secim', 'su-alti-kesiflerinde-basari-en-iyi-su-alti-scooter-modelleri', 'su-alti-scooter-fiyatlari-kalite-ve-performansa-gore-secim-yapin']);
// Arama sıralaması korunsun diye başlığı değiştirilmeyen mevcut yazılar (65 karakterden uzun); yeni yazı bu listeye eklenmez
const UZUN_BASLIK = new Set(['tuplu-dalista-su-alti-scooter-dpv', 'su-alti-scooter-havuzda-kullanilir-mi', 'su-alti-scooter-kisin-nasil-saklanir',
  'su-alti-scooterlari-hakkinda-bilmeniz-gereken-her-sey-baslangic-rehberi', 'su-alti-scooter-ozellikleri-hiz-batarya-ve-performansin-sirlari']);
// ürünlerden bağımsız dahili sayfalar (yazılardan bağlantı verilebilir)
const PAGES = new Set(['', 'blog', 'hangi-scooter', 'karsilastirma', 'sss', 'iletisim', 'hakkimizda', 'videos', 'urun-ozellikleri', 'guvenlik', 'su-alti-scooter', 'arama-kurtarma-dronelari', 'goruntuleme', 'havuz-temizleme', 'aksesuarlar']);
const words = (h) => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
// Blog yazılarında kullanılmayan kalıp ifadeler (OTOMASYON.md → "Yasak kalıplar"); başlık, açıklama ve gövdede aranır
const KALIP = [/(^|[^\p{L}])bu yazıda([^\p{L}]|$)/iu, /sonuç olarak/iu, /(^|[^\p{L}])özetle([^\p{L}]|$)/iu, /mağazamıza da bekleriz/iu];

test('rehber yazıları: dosyalar ve sıra listesi birebir', () => {
  const files = fs.readdirSync(path.join(ROOT, 'content', 'rehber')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();
  assert.deepStrictEqual([...SIRA.order].sort(), files, 'content/rehber/_sira.json "order" listesi ile .html dosyaları aynı olmalı');
  assert.strictEqual(new Set(SIRA.order).size, SIRA.order.length, 'tekrarlanan slug');
});

test('rehber yazıları: ön bilgi, uzunluk, güvenlik, kalite', () => {
  const errs = []; const titles = new Set();
  for (const slug of SIRA.order) {
    const raw = fs.readFileSync(path.join(ROOT, 'content', 'rehber', slug + '.html'), 'utf8');
    const e = (m) => errs.push(`${slug}: ${m}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) e('slug yalnızca küçük harf, rakam ve tire içermeli');
    const m = raw.match(/^<!--\n([\s\S]*?)\n-->/);
    if (!m) { e('ön bilgi (<!-- {json} -->) yok'); continue; }
    let g; try { g = JSON.parse(m[1]); } catch { e('ön bilgi JSON hatalı'); continue; }
    const body = raw.slice(m[0].length);
    if (typeof g.title !== 'string' || g.title.length < 20 || g.title.length > 95) e('title 20–95 karakter olmalı');
    const seoBaslik = kisaBaslik(`${g.title} | Sublue Türkiye`);
    if (seoBaslik.length > TITLE_MAX && !UZUN_BASLIK.has(slug)) e(`arama başlığı ${seoBaslik.length} karakter; title en çok ${TITLE_MAX} olmalı`);
    if (g.metaDesc !== undefined && (typeof g.metaDesc !== 'string' || g.metaDesc.length < 110)) e('metaDesc en az 110 karakter olmalı');
    if ((g.metaDesc || g.desc || '').length > DESC_MAX) e(`arama açıklaması ${(g.metaDesc || g.desc).length} karakter; en çok ${DESC_MAX}: desc'i kısaltın ya da "metaDesc" (130–158) ekleyin`);
    if (titles.has(g.title)) e('aynı başlıkta başka yazı var'); titles.add(g.title);
    if (typeof g.desc !== 'string' || g.desc.length < 80 || g.desc.length > 220) e('desc 80–220 karakter olmalı');
    if (!CATS.has(g.cat)) e('cat geçersiz: ' + g.cat);
    if (typeof g.img !== 'string' || !imgOk(g.img)) e('img izinli bir kaynaktan (https veya /wp-content/) olmalı');
    if (!Array.isArray(g.related) || g.related.some((r) => !SLUGS.has(r))) e('related içinde olmayan ürün var');
    if (g.videos && (!Array.isArray(g.videos) || g.videos.some((v) => !YT.has(v)))) e('videos: önce videoyu ilgili ürünün "videos" listesine ekleyin');
    if (g.date !== undefined && !validDate(g.date)) e('date YYYY-AA-GG ve bugünden ileri olmamalı');
    if (g.updated !== undefined && !validDate(g.updated)) e('updated tarihi geçersiz');
    const n = words(body); const yeni = !ILK.has(slug);
    if (yeni && !g.date) e('yeni yazıda "date" (yayın tarihi) zorunlu');
    if (n < (yeni ? 600 : 250)) e(`çok kısa (${n} kelime; en az ${yeni ? 600 : 250})`);
    if (yeni && (body.match(/<h2>/g) || []).length < 3) e('en az 3 ara başlık (<h2>) olmalı');
    // Kısa cevap + kaynaklar (OTOMASYON.md): 2027-01-02'den sonraki yazılarda zorunlu, eskilerde varsa biçimi denetlenir
    const zorunlu = (g.date || '') >= '2027-01-02';
    if (g.kisaCevap !== undefined || zorunlu) {
      const k = typeof g.kisaCevap === 'string' ? g.kisaCevap : ''; const kn = words(k);
      if (kn < 40 || kn > 60) e(`kisaCevap 40–60 kelime olmalı (${kn})`);
      if (/[<>]|https?:/.test(k) || /^kısa cevap/i.test(k)) e('kisaCevap düz metin olmalı; "Kısa cevap" etiketi kendiliğinden eklenir');
      for (const re of [...BAD, ...KALIP]) if (re.test(k)) e(`kisaCevap içinde yasak ifade: ${re}`);
      if (/>\s*Kısa cevap:/i.test(body)) e('gövdede ikinci "Kısa cevap" olmamalı');
    }
    if (g.kaynaklar !== undefined || zorunlu) {
      const ks = Array.isArray(g.kaynaklar) ? g.kaynaklar : [];
      if (!ks.length || ks.length > 8) e('kaynaklar 1–8 kayıt olmalı');
      for (const x of ks) if (!Array.isArray(x) || x.length !== 2 || typeof x[0] !== 'string' || x[0].length < 5 || !/^https:\/\/[^\s"<>]+$/.test(x[1]) || /\/\/(www\.)?sublue\.com\.tr/.test(x[1])) e(`kaynak geçersiz: ${JSON.stringify(x)}`);
      if (new Set(ks.map((x) => x[1])).size !== ks.length) e('aynı kaynak iki kez yazılmış');
    }
    if (/<h[4-6][\s>]/i.test(body)) e('gövdede h2 ve h3 dışında başlık olmamalı');
    if (/<(script|iframe|style|object|embed|form|input|link|meta)\b/i.test(body)) e('izin verilmeyen etiket (script/iframe/style/form…)');
    if (/\son[a-z]+\s*=/i.test(body) || /javascript:/i.test(body)) e('olay özniteliği veya javascript: bağlantısı');
    if (/<h1[\s>]/i.test(body)) e('gövdede <h1> olmamalı (başlık otomatik)');
    for (const re of BAD) if (re.test(body) || re.test(g.title) || re.test(g.desc) || re.test(g.metaDesc || '')) e('yer tutucu/kalitesiz ifade: ' + re);
    for (const h of body.matchAll(/href="([^"]+)"/g)) {
      const u = h[1];
      if (/^(https:\/\/|#)/.test(u)) continue;
      const m2 = u.match(/^\/([a-z0-9-]*)\/?(#[a-z0-9-]+)?$/);
      if (!m2 || !u.endsWith('/') && !u.includes('#')) { e('bağlantı biçimi (/<adres>/ ya da https://): ' + u); continue; }
      if (!SLUGS.has(m2[1]) && !PAGES.has(m2[1]) && !SIRA.order.includes(m2[1])) e('olmayan sayfaya bağlantı: ' + u);
    }
    for (const im of body.matchAll(/<img\b[^>]*>/g)) { const u = (im[0].match(/src="([^"]+)"/) || [])[1] || ''; if (!imgOk(u)) e('yazı içi görsel kaynağı: ' + u); if (!/\salt="[^"]+"/.test(im[0])) e('görselde alt metni yok'); }
    const opens = (body.match(/<(p|ul|ol|li|h2|h3|div|table|tr|td|th|blockquote|strong|em|b|i|a)\b/g) || []).length;
    const closes = (body.match(/<\/(p|ul|ol|li|h2|h3|div|table|tr|td|th|blockquote|strong|em|b|i|a)>/g) || []).length;
    if (opens !== closes) e(`etiketler dengesiz (${opens} açılış / ${closes} kapanış)`);
  }
  assert.deepStrictEqual(errs, []);
});

test('rehber yazıları: kalıp açılış/kapanış ifadeleri yok', () => {
  const errs = [];
  for (const slug of SIRA.order) {
    const raw = fs.readFileSync(path.join(ROOT, 'content', 'rehber', slug + '.html'), 'utf8');
    const m = raw.match(/^<!--\n([\s\S]*?)\n-->/);
    let g = {}; try { g = m ? JSON.parse(m[1]) : {}; } catch { /* ön bilgi hatası yukarıdaki testte raporlanır */ }
    const text = [g.title || '', g.desc || '', g.metaDesc || '', (m ? raw.slice(m[0].length) : raw).replace(/<[^>]+>/g, ' ')].join('\n');
    for (const re of KALIP) { const h = text.match(re); if (h) errs.push(`${slug}: kalıp ifade "${h[0].trim()}" (OTOMASYON.md → Yasak kalıplar)`); }
  }
  assert.deepStrictEqual(errs, []);
});

test('ürünler: fotoğraf, YouTube ve Instagram kayıtları', () => {
  const errs = [];
  for (const p of URUN.products) {
    const e = (m) => errs.push(`${p.slug}: ${m}`);
    if (!Array.isArray(p.imgs) || p.imgs.length < 1 || p.imgs.length > 16) e('imgs 1–16 görsel olmalı');
    for (const u of [...p.imgs, p.card, ...(p.hero ? [p.hero] : [])]) if (!imgOk(u)) e('izinsiz görsel kaynağı/biçimi: ' + u);
    if (new Set(p.imgs).size !== p.imgs.length) e('tekrarlanan görsel');
    const vs = p.videos || [];
    for (const v of vs) {
      if (!Array.isArray(v) || v.length !== 4 || !/^[A-Za-z0-9_-]{11}$/.test(v[0]) || !v[1] || !v[2] || !/^(\d{1,2}(:\d{2}){1,2})?$/.test(v[3])) e('video biçimi [id, başlık, kanal, süre (boş olabilir)]: ' + JSON.stringify(v));
    }
    if (new Set(vs.map((v) => v[0])).size !== vs.length) e('tekrarlanan video');
    if (vs.length > 20) e('en fazla 20 video');
    const ig = p.instagram || [];
    for (const u of ig) if (!IG.test(u)) e('Instagram adresi biçimi/hesabı: ' + u);
    if (new Set(ig).size !== ig.length || ig.length > 8) e('Instagram: tekrar yok, en fazla 8');
  }
  for (const u of URUN.instagramGeneral || []) if (!IG.test(u)) errs.push('instagramGeneral: ' + u);
  assert.deepStrictEqual(errs, []);
});

test('kullanıcı yorumları: yalnızca kaynağı belli gerçek yorumlar', () => {
  const Y = C('yorumlar.json').yorumlar || {};
  const KAYNAK = { 'SUBLUE resmi mağaza': ['loox.io', 'store.sublue.com'], 'sualtiscooter.com': ['sualtiscooter.com', 'www.sualtiscooter.com'], 'store.sublue.com': ['store.sublue.com'], 'Google': ['www.google.com', 'maps.google.com', 'g.co', 'maps.app.goo.gl', 'goo.gl'], 'Trendyol': ['www.trendyol.com'], 'Hepsiburada': ['www.hepsiburada.com'], 'Amazon': ['www.amazon.com.tr', 'www.amazon.com', 'www.amazon.de'], 'YouTube': ['www.youtube.com', 'youtu.be'], 'Instagram': ['www.instagram.com'] };
  const errs = []; const seen = new Set();
  for (const [slug, list] of Object.entries(Y)) {
    if (!SLUGS.has(slug)) { errs.push('olmayan ürün: ' + slug); continue; }
    if (!Array.isArray(list)) { errs.push(slug + ': liste olmalı'); continue; }
    list.forEach((y, i) => {
      const e = (m) => errs.push(`${slug}#${i}: ${m}`);
      if (typeof y.ad !== 'string' || y.ad.length < 2 || y.ad.length > 40) e('ad 2–40 karakter');
      if (y.puan !== undefined && (!Number.isInteger(y.puan) || y.puan < 1 || y.puan > 5)) e('puan 1–5 tam sayı');
      if (typeof y.metin !== 'string' || y.metin.length < 15 || y.metin.length > 1500) e('metin 15–1500 karakter');
      if (/<|>/.test(y.metin || '') || /<|>/.test(y.ad || '')) e('HTML içeremez');
      if (y.tarih !== undefined && !validDate(y.tarih)) e('tarih YYYY-AA-GG, gelecekte olamaz');
      const hosts = KAYNAK[y.kaynak];
      if (!hosts) e('kaynak izinli listede değil: ' + y.kaynak);
      let h = ''; try { h = new URL(y.url).host; } catch { e('url geçersiz'); }
      if (hosts && h && (!y.url.startsWith('https://') || !hosts.includes(h))) e('url, kaynak sitesine ait olmalı: ' + y.url);
      if (y.ceviri !== undefined && !/^[a-z]{2}$/.test(y.ceviri)) e('çeviri/özet yorumda dil kodu (en, de…) zorunlu');
      if (/ - | – /.test(y.ad || '') || /@/.test(y.ad || '')) e('ad kaynakta göründüğü biçimde olmalı');
      const key = (y.metin || '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (seen.has(key)) e('aynı yorum iki kez'); seen.add(key);
    });
  }
  assert.deepStrictEqual(errs, []);
});

// Dış kaynaktan yeni yorum eklenmez (Emre'nin kararı, 2026-12-28); mevcutlar kalır ve değiştirilmez.
// Yorumlar 28.12.2026 hâliyle dondurulmuştur: sayı, ürün dağılımı ve içerik (özet) sabittir.
test('kullanıcı yorumları dondurulmuş: yeni dış yorum eklenmez, mevcutlar değişmez', async () => {
  const { createHash } = await import('node:crypto');
  const Y = C('yorumlar.json').yorumlar || {};
  const SAYI = { 'vapor-pro': 3, vapor: 3, 'navbow-plus': 4, navbow: 3, 'whiteshark-mixpro': 4, 'sublue-mix': 5, hagul: 5, 'h1-plus-waterproof': 2, 'bluenexus-pro': 1 };
  const say = Object.fromEntries(Object.entries(Y).map(([k, v]) => [k, Array.isArray(v) ? v.length : -1]));
  assert.deepStrictEqual(say, SAYI, 'yorum sayısı/ürünleri değişti: dış kaynaktan yeni yorum eklenmez (OTOMASYON.md Görev B/4)');
  assert.strictEqual(Object.values(say).reduce((a, b) => a + b, 0), 30);
  const ozet = createHash('sha256').update(JSON.stringify(Y)).digest('hex');
  assert.strictEqual(ozet, 'c0265776c68d408e72c52bca552e9bd5a99cdc60df223194905fdd4dff1fd9cb', 'mevcut yorumlar değiştirilmez');
});

// ---- kategori sayfaları, karşılaştırma ve yönlendirmeler: sayfaya doğrudan HTML olarak basılan içerik güvenli olmalı
const HTML_BAD = [/<(script|iframe|style|object|embed|form|input|link|meta|base|svg|math)\b/i, /\son[a-z]+\s*=/i, /javascript:|vbscript:|data:text\/html/i, /\bsrcdoc\s*=/i];
const htmlOk = (w, h, errs) => { if (typeof h === 'string') for (const re of HTML_BAD) if (re.test(h)) errs.push(`${w}: ${re}`); };
test('kategori sayfaları, karşılaştırma metni ve yönlendirmeler güvenli ve tutarlı', () => {
  const errs = [];
  const RES = new Set([...fs.readdirSync(path.join(ROOT, 'app'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name),
    'api', 'img', 'assets', '_next', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'favicon.ico']);
  const K = fs.existsSync(path.join(ROOT, 'content', 'kategoriler.json')) ? C('kategoriler.json').pages || [] : [];
  for (const k of K) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k.slug) || RES.has(k.slug)) errs.push('kategori adresi geçersiz veya mevcut bir sayfayla çakışıyor: ' + k.slug);
    for (const f of ['title', 'desc', 'h1', 'intro']) if (!k[f]) errs.push(`${k.slug}: ${f} eksik`);
    htmlOk(k.slug + '.intro', k.intro, errs);
    for (const s of k.sections || []) { htmlOk(`${k.slug}#${s.id}`, s.html, errs); if (!/^[a-z0-9-]+$/.test(s.id || '')) errs.push('bölüm kimliği: ' + s.id); }
    for (const p of k.products || []) if (!SLUGS.has(p)) errs.push(`${k.slug}: ürün yok ${p}`);
    for (const g of k.guides || []) if (!SIRA.order.includes(g)) errs.push(`${k.slug}: rehber yok ${g}`);
    for (const re of BAD) if (re.test(JSON.stringify(k))) errs.push(`${k.slug}: yasak ifade ${re}`);
  }
  for (const c of SIRA.categories) htmlOk('blog kategorisi ' + c.key, c.intro, errs);
  htmlOk('karsilastirma.guideHtml', C('karsilastirma.json').guideHtml, errs);
  for (const g of SIRA.order) htmlOk('rehber/' + g, fs.readFileSync(path.join(ROOT, 'content', 'rehber', g + '.html'), 'utf8').replace(/^<!--[\s\S]*?-->/, ''), errs);
  const Y = fs.existsSync(path.join(ROOT, 'content', 'yonlendirmeler.json')) ? C('yonlendirmeler.json') : {};
  for (const [a, b] of Object.entries(Y)) {
    if (!/^\/[a-z0-9/-]+$/.test(a)) errs.push('yönlendirme kaynağı: ' + a);
    if (!/^\/[a-z0-9/-]+(#[a-z0-9-]+)?$/.test(b)) errs.push('yönlendirme hedefi yalnızca site içi yol olmalı: ' + b);
    if (Y[b.split('#')[0]]) errs.push('zincirleme yönlendirme: ' + a);
    const [p, h] = b.split('#');
    const f = path.join(ROOT, 'content', p.slice(1) + '.html');
    if (p.startsWith('/rehber/') && !fs.existsSync(f)) errs.push('yönlendirme hedefi yok: ' + b);
    else if (h && p.startsWith('/rehber/') && !fs.readFileSync(f, 'utf8').includes(`id="${h}"`)) errs.push('çapa yok: ' + b);
  }
  assert.deepStrictEqual(errs, []);
});

// =============== sitemap lastmod (content/sayfa-tarihleri.json)
test('sayfa tarihleri güncel: sabit sayfa/ürün içeriği değişince "npm run tarihler" çalıştırılmış', async () => {
  const { spawnSync } = await import('node:child_process');
  const os = await import('node:os');
  const run = (env = {}) => spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'sayfa-tarihleri.mjs'), '--kontrol'], { encoding: 'utf8', env: { ...process.env, ...env } });
  const r = run();
  assert.strictEqual(r.status, 0, r.stderr);
  // eski özet → açıklayıcı hata
  const j = C('sayfa-tarihleri.json'); j.sayfalar['/hakkimizda/'].ozet = 'eski';
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tarih-')), 't.json'); fs.writeFileSync(f, JSON.stringify(j));
  const b = run({ SAYFA_TARIHLERI_DOSYA: f });
  assert.strictEqual(b.status, 1);
  assert.match(b.stderr, /\/hakkimizda\/.*\n[\s\S]*npm run tarihler çalıştırın/);
  for (const [r2, v] of Object.entries(j.sayfalar)) assert.match(v.tarih, /^\d{4}-\d{2}-\d{2}$/, r2);
});

// =============== arama başlığı ve açıklaması
test('başlık yardımcısı: yalnız uzun başlıkta site eki atılır, asıl kısım değişmez', () => {
  assert.strictEqual(kisaBaslik('Güvenli Kullanım Uyarıları | Sublue Türkiye'), 'Güvenli Kullanım Uyarıları | Sublue Türkiye');
  const uzun = 'Su Altı Scooter ile Video Çekimi: Kamera Nereye Takılır?';
  for (const ek of [' | Sublue Türkiye', ' | SUBLUE Türkiye', ' | Sublue Türkiye Blog']) assert.strictEqual(kisaBaslik(uzun + ek), uzun);
});

// =============== kılavuz değerleri (Emre'nin kararı, 2027-01-01: kılavuz ve sublue.com'da ne yazıyorsa o)
test('güvenlik bilgileri kılavuzla uyumlu: şamandıra 5 m, BN Pro 21 m³/saat', () => {
  const dosyalar = fs.readdirSync(path.join(ROOT, 'content'), { recursive: true }).map(String).filter((f) => /\.(json|html)$/.test(f) && !f.includes('yorumlar'));
  const errs = [];
  for (const f of dosyalar) {
    const s = fs.readFileSync(path.join(ROOT, 'content', f), 'utf8');
    for (const re of [/şamandıra(yla)?( takılıyken)?[^.;<"]{0,30}\b10 ?(m\b|metre)/i, /(?<![\d.,])18\s*(m³|m3|m&sup3;|m<sup>3|metreküp)|saatte\s+(yaklaşık\s+)?18(?![\d.,])/i]) { const m = re.exec(s); if (m) errs.push(`${f}: ${m[0]}`); }
  }
  assert.deepStrictEqual(errs, []);
});
test('BN Pro eski emiş değerinin bütün yazımları yakalanır', () => {
  const re = /(?<![\d.,])18\s*(m³|m3|m&sup3;|m<sup>3|metreküp)|saatte\s+(yaklaşık\s+)?18(?![\d.,])/i;
  for (const t of ['18 m³/saat', '18m³', '18 m3', '18 metreküp', 'saatte 18 m³', 'saatte yaklaşık 18']) assert.match(t, re);
  for (const t of ['21 m³/saat', '1,18 m³', 'saatte 180', '18 dk yüksek hız']) assert.doesNotMatch(t, re);
});
