#!/usr/bin/env node
// Sitede kullanılan tüm dış görselleri kendi sunucumuza alır: public/img/<id>-<genişlik>.webp + public/img/manifest.json
// lib/site.js img() manifestte olan görseli yerelden sunar; olmayan görsel eskisi gibi kaynağından gelir.
// Çalıştırma (GitHub Actions "Görseller" iş akışı yapar): npm i --no-save sharp && node scripts/gorselleri-cek.mjs
// Yeni görsel eklendikçe yalnızca eksikler indirilir; kaynağı silinen görselin kopyası korunur.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const require = createRequire(import.meta.url);
const sharp = require(require.resolve('sharp', { paths: [ROOT, ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)] }));
const site = await import(path.join(ROOT, 'lib', 'site.js'));

const OUT = path.join(ROOT, 'public', 'img');
const MAN = path.join(OUT, 'manifest.json');
const WIDTHS = [480, 960, 1600, 2400]; // 2400: ürün görselini büyütme (zoom) penceresi için yüksek çözünürlük
const SURUM = 2; // biçim değişince eski kayıtlar yeniden üretilir (2: 2400 px eklendi, kaynakların tam boyutlu orijinali)
// Yalnızca SUBLUE'nun resmi/bilinen görsel sunucuları ve YouTube küçük resimleri indirilir (içerikteki her adres değil)
const ALLOWED = new Set(['sublue.com.tr', 'cdn.shopify.com', 'sublue.fr', 'www.sublue.fr', 'sublue.cn', 'www.sublue.cn', 'www.sublue.com', 'store.sublue.com', 'sublue-statics.oss-us-west-1.aliyuncs.com', 'i.ytimg.com']);
const hostOk = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && ALLOWED.has(x.hostname); } catch { return false; } };
const MAX = 25 * 1024 * 1024; // indirilen dosya en fazla 25 MB
const OPTS = { failOn: 'truncated', limitInputPixels: 60e6 }; // yarım/bozuk dosya ve "piksel bombası" reddedilir
const perm = (m) => Object.assign(new Error(m), { kalici: true });
const IMG_RE = /https?:\/\/[^\s"'()<>]+?\.(?:jpe?g|png|webp|gif|avif)(?:\?[^\s"'()<>]*)?/gi;

fs.mkdirSync(OUT, { recursive: true });
const man = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : { images: {}, failed: {} };
man.images ||= {}; man.failed ||= {};

// 1) kullanılan görseller: ürünler/aksesuarlar (göreli CDN adresleri dahil) + içerikteki tüm mutlak görsel adresleri
const urls = new Set(site.usedImageUrls());
for (const g of site.GUIDES) if (g.img) urls.add(site.src(g.img));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const f of walk(path.join(ROOT, 'content'))) {
  if (!/\.(json|html)$/.test(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(IMG_RE)) urls.add(m[0].replace(/&amp;/g, '&'));
  // eski WordPress görselleri (göreli /wp-content/… adresleri)
  for (const m of txt.matchAll(/\/wp-content\/[^\s"'()<>\\]+?\.(?:jpe?g|png|webp)/gi)) urls.add(site.src(m[0]));
}
// YouTube video küçük resimleri: çerez onayı olmadan Google'a istek gitmesin diye onlar da yerelden sunulur
for (const v of Object.keys(site.YTALL || {})) urls.add(`https://i.ytimg.com/vi/${v}/hqdefault.jpg`);
for (const g of site.GUIDES) for (const v of g.videos || []) urls.add(`https://i.ytimg.com/vi/${Array.isArray(v) ? v[0] : v}/hqdefault.jpg`);
const eski = (u) => man.images[u] && (man.images[u].v || 1) < SURUM;
const todo = [...urls].filter((u) => hostOk(u) && (!man.images[u] || eski(u)));
console.log(`kullanılan görsel: ${urls.size} · zaten yerelde: ${Object.keys(man.images).length} · indirilecek: ${todo.length}`);

async function fetchBuf(u) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; sublue.com.tr image mirror)' }, signal: AbortSignal.timeout(60000) });
      if (r.status === 404 || r.status === 410) throw Object.assign(new Error('HTTP ' + r.status), { kalici: true });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (!hostOk(r.url)) throw perm('izinsiz alana yönlendirildi');
      if (!/^image\//i.test(r.headers.get('content-type') || '')) throw perm('görsel değil: ' + r.headers.get('content-type'));
      if (+(r.headers.get('content-length') || 0) > MAX) throw perm('çok büyük');
      const parts = []; let n = 0;
      for await (const c of r.body) { n += c.length; if (n > MAX) throw perm('çok büyük'); parts.push(c); }
      return Buffer.concat(parts);
    } catch (e) {
      if (e.kalici || i === 2) throw e;
      await new Promise((res) => setTimeout(res, 2000 * (i + 1)));
    }
  }
}

/**
 * En yüksek çözünürlüklü kaynak adayları (sırayla denenir, en büyük görsel kullanılır):
 *  - WordPress (sublue.fr): "-1024x576.jpg" gibi küçültülmüş kopyanın orijinali ("…​.jpg")
 *  - Shopify (store.sublue.com CDN): adres zaten orijinali verir; boyut parametreleri kaldırılır
 */
function adaylar(u) {
  const c = [];
  const wp = u.match(/^(https?:\/\/[^?#]+?)-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp))(\?.*)?$/i);
  if (wp) { c.push(wp[1] + wp[2]); c.push(wp[1].replace(/-min$/, '') + wp[2]); }
  if (/cdn\.shopify\.com/.test(u)) c.push(u.replace(/([?&])(width|height|crop)=[^&]*/g, '$1').replace(/[?&]+$/, ''));
  c.push(u);
  return [...new Set(c)];
}
async function enIyi(u) {
  let best = null;
  for (const a of adaylar(u)) {
    try {
      const buf = await fetchBuf(a);
      const meta = await sharp(buf, OPTS).metadata();
      if (!meta.width || !['jpeg', 'png', 'webp', 'gif', 'avif', 'heif'].includes(meta.format)) continue;
      if (!best || meta.width > best.meta.width) best = { buf, meta, src: a };
    } catch { /* aday yoksa sıradakine */ }
  }
  if (!best) throw new Error('hiçbir kaynaktan indirilemedi');
  return best;
}

let ok = 0, bad = 0;
async function one(u) {
  try {
    const { buf, meta: m0, src: kaynak } = await enIyi(u);
    const meta = m0;
    // çok büyük/bozuk dosyalara karşı sınır (piksel bombası)
    if ((meta.width || 0) * (meta.height || 0) > 80e6) throw new Error('görsel çok büyük: ' + meta.width + 'x' + meta.height);
    // dosya adı: mevcut kayıtta eski kimlik korunur; yeni görselde içerik özeti (değişen içerik = yeni ad, önbellek sorunu olmaz)
    const k = (man.images[u] && man.images[u].id) || crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12), ws = [];
    const base = sharp(buf, OPTS).rotate();
    for (const w of WIDTHS) {
      // küçük orijinal büyütülmez: orijinalden geniş boyut üretilmez (en küçük boyut her zaman üretilir)
      if (ws.length && meta.width && w > meta.width * 1.15) break;
      await base.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(OUT, `${k}-${w}.webp`));
      ws.push(w);
    }
    // eski sürümden kalan, artık üretilmeyen boyut dosyaları silinir
    for (const w of (man.images[u] && man.images[u].w) || []) if (!ws.includes(w)) fs.rmSync(path.join(OUT, `${k}-${w}.webp`), { force: true });
    man.images[u] = { id: k, w: ws, ow: meta.width || null, oh: meta.height || null, v: SURUM, kaynak: kaynak !== u ? kaynak : undefined, alindi: new Date().toISOString().slice(0, 10) };
    delete man.failed[u]; ok++;
  } catch (e) {
    man.failed[u] = String(e.message || e).slice(0, 120); bad++;
    console.warn('alınamadı:', u, '→', man.failed[u]);
  }
}
const q = [...todo];
await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) await one(q.shift()); }));

// artık kullanılmayan görseller silinmez (geri dönüş ihtimaline karşı); manifest sıralı yazılır
man.images = Object.fromEntries(Object.entries(man.images).sort(([a], [b]) => a.localeCompare(b)));
man.failed = Object.fromEntries(Object.entries(man.failed).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(MAN, JSON.stringify(man, null, 1) + '\n');
console.log(`alındı: ${ok} · alınamadı: ${bad} · toplam yerel: ${Object.keys(man.images).length}`);
