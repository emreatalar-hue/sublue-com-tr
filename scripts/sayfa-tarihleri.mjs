// Sitemap lastmod tarihleri: content/sayfa-tarihleri.json (rota → { ozet, tarih })
// Sabit sayfalar: app/<sayfa>/page.jsx + doğrudan kullandığı content dosyaları (ortak bileşenler katılmaz).
// Ürünler: content/urunler.json'daki ürün nesnesi (fiyat/stok alanları hariç). Blog yazıları katılmaz (kendi tarihleri var).
// Özet değiştiyse tarih = bugün (Europe/Istanbul); değişmediyse eski tarih kalır.
//   node scripts/sayfa-tarihleri.mjs            → dosyayı günceller ("npm run tarihler")
//   node scripts/sayfa-tarihleri.mjs --kontrol  → güncel değilse hata verir (npm test)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOSYA = process.env.SAYFA_TARIHLERI_DOSYA || path.join(ROOT, 'content', 'sayfa-tarihleri.json');
const KONTROL = process.argv.includes('--kontrol');
const VARSAYILAN = '2026-12-09';
const DEGISKEN = new Set(['price', 'listPrice', 'inStock']); // sürekli değişen alanlar (canlı fiyat/stok)

// "dosya#a,b.c": dosyanın yalnız bu (noktalı) alanları özetlenir (site.json gibi ortak ayar dosyalarında yalnız sayfanın kullandığı bölüm)
const SABIT = {
  '/sss/': ['app/sss/page.jsx', 'content/sss.json'],
  '/iletisim/': ['app/iletisim/page.jsx', 'content/site.json#contact,mapQuery,instagram,instagramHandle,whatsapp'],
  '/hakkimizda/': ['app/hakkimizda/page.jsx', 'content/site.json#importer,contact.unvan,contact.adres,mapQuery,stores,whatsapp'],
  '/videos/': ['app/videos/page.jsx', 'content/site.json#instagram,instagramHandle'],
  '/urun-ozellikleri/': ['app/urun-ozellikleri/page.jsx', 'content/site.json#specs'],
  '/guvenlik/': ['app/guvenlik/page.jsx', 'content/site.json#safety,servis'],
  '/gizlilik/': ['app/gizlilik/page.jsx', 'content/yasal/gizlilik.html', 'content/yasal/gizlilik-asistan.html', 'content/site.json#contact.unvan,contact.adres,contact.tel,contact.eposta'],
  '/cerez-politikasi/': ['app/cerez-politikasi/page.jsx', 'content/yasal/cerez-politikasi.html', 'content/site.json#contact.unvan,contact.adres,contact.tel,contact.eposta'],
  '/karsilastirma/': ['app/karsilastirma/page.jsx', 'content/karsilastirma.json'],
};

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
// anahtar sırası özeti etkilemesin; fiyat/stok alanları çıkarılır
const sabitle = (v) => (Array.isArray(v) ? v.map(sabitle) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).filter((k) => !DEGISKEN.has(k)).sort().map((k) => [k, sabitle(v[k])])) : v);
const al = (o, yol) => yol.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
const parca = (oku, f) => {
  const [dosya, alanlar] = f.split('#'); const t = oku(dosya);
  if (t == null || !alanlar) return t ?? '';
  const j = JSON.parse(t); return JSON.stringify(alanlar.split(',').map((a) => [a, sabitle(al(j, a) ?? null)]));
};
const dosyaOzeti = (oku, files) => sha(files.map((f) => `${f}\n${parca(oku, f)}`).join('\0'));
const gercek = (files) => [...new Set(files.map((f) => f.split('#')[0]))];
const urunOzetleri = (json) => Object.fromEntries(JSON.parse(json).products.map((p) => [`/${p.slug}/`, sha(JSON.stringify(sabitle(p)))]));

const okuYerel = (f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : null);
function ozetler() {
  const o = {};
  for (const [r, files] of Object.entries(SABIT)) o[r] = dosyaOzeti(okuYerel, files);
  Object.assign(o, urunOzetleri(okuYerel('content/urunler.json')));
  return o;
}

// ---- ilk tarih (dosyada kaydı olmayan rota): içeriğin git'te ilk göründüğü commit tarihi
const git = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }); } catch { return null; } };
const GIT = git('rev-parse', '--is-inside-work-tree')?.trim() === 'true';
const gitOku = (rev) => (f) => git('show', `${rev}:${f}`);
const bugun = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
// git geçmişinde (yeniden eskiye) içeriğin bu özetle kesintisiz göründüğü en eski commit; çalışma ağacı HEAD'den farklıysa bugün
const gecmis = (files, ozetle) => (git('log', '--format=%H %cs', '--', ...files) || '').trim().split('\n').filter(Boolean).map((l) => {
  const [h, d] = l.split(' '); let oz = {}; try { oz = ozetle(h); } catch { /* bozuk eski sürüm */ } return { d, oz };
});
let urunGecmisi;
function ilkTarih(r, ozet) {
  if (!GIT) return VARSAYILAN;
  const c = SABIT[r]
    ? gecmis(gercek(SABIT[r]), (h) => ({ [r]: dosyaOzeti(gitOku(h), SABIT[r]) }))
    : (urunGecmisi ??= gecmis(['content/urunler.json'], (h) => { const j = git('show', `${h}:content/urunler.json`); return j ? urunOzetleri(j) : {}; }));
  let t = null;
  for (const x of c) { if (x.oz[r] !== ozet) break; t = x.d; }
  return t || bugun();
}

const eski = fs.existsSync(DOSYA) ? JSON.parse(fs.readFileSync(DOSYA, 'utf8')).sayfalar || {} : {};
const yeni = ozetler();

if (KONTROL) {
  const sorun = [
    ...Object.keys(yeni).filter((r) => !eski[r]).map((r) => `${r}: kayıt yok`),
    ...Object.keys(yeni).filter((r) => eski[r] && eski[r].ozet !== yeni[r]).map((r) => `${r}: içerik değişmiş, tarih güncellenmemiş`),
    ...Object.keys(eski).filter((r) => !yeni[r]).map((r) => `${r}: artık yok`),
    ...Object.entries(eski).filter(([, v]) => !/^\d{4}-\d{2}-\d{2}$/.test(v.tarih || '')).map(([r]) => `${r}: tarih geçersiz`),
  ];
  if (sorun.length) {
    console.error(`content/sayfa-tarihleri.json güncel değil (sitemap lastmod):\n  ${sorun.join('\n  ')}\nÇözüm: npm run tarihler çalıştırın ve dosyayı değişiklikle birlikte gönderin.`);
    process.exit(1);
  }
  console.log(`sayfa tarihleri güncel (${Object.keys(yeni).length} rota)`);
} else {
  const sayfalar = {}; const degisen = [];
  for (const [r, ozet] of Object.entries(yeni)) {
    if (eski[r] && eski[r].ozet === ozet) { sayfalar[r] = eski[r]; continue; }
    const tarih = eski[r] ? bugun() : ilkTarih(r, ozet);
    sayfalar[r] = { ozet, tarih }; degisen.push(`${r} → ${tarih}`);
  }
  const out = { _aciklama: 'Sitemap lastmod tarihleri; elle düzenlemeyin: sabit sayfa veya ürün içeriği değişince "npm run tarihler" çalıştırın (scripts/sayfa-tarihleri.mjs).', sayfalar };
  fs.writeFileSync(DOSYA, JSON.stringify(out, null, 1) + '\n');
  console.log(degisen.length ? `güncellendi:\n  ${degisen.join('\n  ')}` : 'değişiklik yok');
}
