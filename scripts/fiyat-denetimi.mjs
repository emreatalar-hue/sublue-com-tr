// Canlı sitede fiyat tutarlılığı denetimi (GitHub Actions "Fiyat denetimi" iş akışı çalıştırır; elle: node scripts/fiyat-denetimi.mjs)
// 1) /api/fiyat (sitenin sualtiscooter.com'dan aldığı canlı fiyat/stok) güncel mi?
// 2) Bu veriden sayfaların göstermesi gereken fiyatlar hesaplanır (lib/site.js catalog: sayfalarla aynı kod) ve
//    ürün sayfaları, ana sayfa, "Hangi scooter" testi ve kategori sayfasıyla karşılaştırılır.
// 3) Fark varsa ve SUBLUE_KEY tanımlıysa sayfalar yeniden üretilir (/api/fiyat?sayfalar=…) ve tekrar denenir.
// Hâlâ fark varsa çıkış kodu 1: GitHub iş akışı kırmızı olur ve depo sahibine e-posta gider.
import { catalog } from '../lib/site.js';
import { tl } from '../lib/util.js';

const BASE = (process.env.SITE || 'https://sublue.com.tr').replace(/\/$/, '');
const KEY = process.env.SUBLUE_KEY || '';
const MAX_AGE_MIN = Number(process.env.MAX_AGE_MIN || 120);
const QUIZ = ['vapor-pro', 'vapor', 'navbow', 'whiteshark-mixpro', 'sublue-mix', 'hagul'];
const HOME = ['vapor', 'whiteshark-mixpro', 'navbow', 'hagul'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, type = 'text', deneme = 3) {
  let r;
  try { r = await fetch(BASE + path + (path.includes('?') ? '&' : '?') + 'denetim=' + Date.now(), { headers: { 'User-Agent': 'sublue-fiyat-denetimi' }, redirect: 'follow' }); } catch (e) {
    // "fetch failed" tek başına bilgi vermez; asıl ağ hatasını (ECONNRESET, UND_ERR_CONNECT_TIMEOUT, ENOTFOUND…) ekle
    const c = e.cause || {};
    r = { ok: false, status: e.message + (c.code || c.message ? ` (${c.code || c.message})` : '') };
  }
  if (!r.ok) {   // geçici 502/ağ hatası (GitHub sunucusundan anlık erişim kopması): 15 sn ve 30 sn arayla iki kez daha dene
    if (deneme > 1) { console.log(`${path}: HTTP ${r.status}, yeniden deneniyor`); await sleep(deneme === 3 ? 15000 : 30000); return get(path, type, deneme - 1); }
    throw new Error(`${path} → HTTP ${r.status}`);
  }
  return type === 'json' ? r.json() : r.text();
}

// "10.12.2026 17:25" (İstanbul) → dakika cinsinden yaş
function ageMin(s) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})/.exec(s || '');
  if (!m) return Infinity;
  const t = Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4] - 3, +m[5]); // İstanbul = UTC+3 (yaz saati yok)
  return (Date.now() - t) / 60000;
}

const fromPrice = (cat, slug) => {
  const ps = (cat.VARIANTS[slug] || []).filter((v) => v.s && v.p).map((v) => v.p);
  return ps.length ? tl(Math.min(...ps)) : '';
};

async function check() {
  const sorun = [];
  const live = await get('/api/fiyat', 'json');
  if (!live || !live.items || !Object.keys(live.items).length) return { sorun: ['/api/fiyat boş döndü (sualtiscooter.com beslemesi okunamıyor olabilir)'], live };
  const yas = ageMin(live.updated);
  if (yas > MAX_AGE_MIN) sorun.push(`Fiyat verisi eski: son güncelleme ${live.updated} (${Math.round(yas)} dk önce; sınır ${MAX_AGE_MIN} dk)`);
  const cat = catalog(live);

  // "Hangi scooter" testi: sayfadaki window.QZ verisi
  const quiz = await get('/hangi-scooter/');
  const m = /<script>window\.QZ=(\{.*?\});\(function\(\)/s.exec(quiz);
  let d = null;
  try { d = m ? JSON.parse(m[1]).d || {} : null; } catch { d = null; }
  if (!d) sorun.push('/hangi-scooter/: test verisi (window.QZ) okunamadı');
  else {
    for (const s of QUIZ) {
      if (!d[s]) continue;
      const want = fromPrice(cat, s);
      if ((d[s].f || '') !== want) sorun.push(`/hangi-scooter/ ${s}: sayfada "${d[s].f || '—'}", olması gereken "${want || '—'}"`);
    }
  }

  // Ana sayfa öne çıkan ürünler ve kategori sayfası: "… 'den başlayan" fiyatları
  const home = await get('/');
  const kat = await get('/su-alti-scooter/');
  for (const s of HOME) {
    const want = fromPrice(cat, s);
    if (want && !home.includes(want)) sorun.push(`Ana sayfa ${s}: "${want}" fiyatı görünmüyor`);
  }
  for (const s of QUIZ) {
    const want = fromPrice(cat, s);
    if (want && !kat.includes(want)) sorun.push(`/su-alti-scooter/ ${s}: "${want}" fiyatı görünmüyor`);
  }

  // Ürün sayfaları: stoktaki her rengin fiyatı sayfada olmalı
  for (const s of QUIZ) {
    const vs = (cat.VARIANTS[s] || []).filter((v) => v.s && v.p);
    if (!vs.length) continue;
    const html = await get(`/${s}/`);
    for (const v of vs) if (!html.includes(tl(v.p))) sorun.push(`/${s}/ ${v.n}: "${tl(v.p)}" fiyatı sayfada yok`);
  }
  return { sorun, live };
}

const guvenli = async () => { try { return await check(); } catch (e) { return { sorun: ['Site okunamadı: ' + e.message], live: null }; } };
let { sorun, live } = await guvenli();
console.log(`Fiyat verisi: ${live && live.updated} · ${Object.keys((live && live.items) || {}).length} kayıt`);
if (sorun.length && KEY) {
  console.log('Fark bulundu, sayfalar yeniden üretiliyor:\n- ' + sorun.join('\n- '));
  const r = await fetch(`${BASE}/api/fiyat?sayfalar=${encodeURIComponent(KEY)}`);
  console.log('Yenileme isteği:', r.status);
  // ISR: yenilemeden sonraki ilk istek yeni sayfayı üretir; iki tur bekleyip yeniden denenir
  for (let i = 0; i < 2 && sorun.length; i++) { await sleep(20000); ({ sorun } = await guvenli()); }
}
if (sorun.length) {
  console.log('::error::Fiyat tutarsızlığı:\n- ' + sorun.join('\n- '));
  process.exit(1);
}
console.log('Tüm sayfalar canlı fiyatlarla tutarlı.');
