// İçerik katmanı: content/*.json ve content/rehber/*.html dosyalarını okur, canlı fiyatlarla birleştirir.
// Kod değiştirmeden içerik düzenlemek için yalnızca content/ klasörüne dokunmak yeterlidir.
import fs from 'node:fs';
import path from 'node:path';
import { quote, wordCount } from './util.js';

// turbopackIgnore: içerik çalışma anında okunur; Turbopack'in bütün projeyi izlemesini önler (content/ next.config.mjs → outputFileTracingIncludes ile eklenir)
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.CONTENT_DIR || path.join(process.cwd(), 'content'));
const readJSON = (f) => JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ ROOT, f), 'utf8'));

export const SITECFG = readJSON('site.json');
const URUN = readJSON('urunler.json');
export const AKS = readJSON('aksesuarlar.json');
export const SSS = readJSON('sss.json');
export const CMP = readJSON('karsilastirma.json');
export const HOME = readJSON('ana-sayfa.json');
const RSIRA = readJSON('rehber/_sira.json');
const SEO = readJSON('seo.json').pages;
export const YORUMLAR = readJSON('yorumlar.json').yorumlar || {};
/** Kategori ve yerel açılış sayfaları (content/kategoriler.json; yoksa boş) */
export const KPAGES = fs.existsSync(path.join(ROOT, 'kategoriler.json')) ? readJSON('kategoriler.json').pages || [] : [];
/** Ürün kategorisi → açılış sayfası (scooter alt kategorileri aynı sayfada bölüm olarak) */
const CAT2PAGE = { amiral: 'su-alti-scooter', performans: 'su-alti-scooter', aile: 'su-alti-scooter', cocuk: 'su-alti-scooter', goruntuleme: 'goruntuleme', havuz: 'havuz-temizleme', drone: 'arama-kurtarma-dronelari', aksesuar: 'aksesuarlar' };
/** Ürün kategorisinin açılış sayfası başlığı (konum çubuğu için); sayfa yoksa kategori adı */
export const catPageName = (key) => {
  const s = CAT2PAGE[key]; const k = s && KPAGES.find((x) => x.slug === s);
  return k ? k.h1.split(':')[0] : CATN[key];
};
export const catPage = (key) => {
  const s = CAT2PAGE[key];
  if (!s || !KPAGES.some((k) => k.slug === s)) return `/#${key}`;
  return s === 'su-alti-scooter' ? `/${s}/#${key}` : `/${s}/`;
};

export const SITE = SITECFG.site;
export const SS = SITECFG.shop;
export const CONTACT = SITECFG.contact;
export const SERVIS = SITECFG.servis;
export const INSTAGRAM = SITECFG.instagram;
export const IG_HANDLE = SITECFG.instagramHandle || 'sublueturkey';
export const WA = SITECFG.whatsapp;
export const GA_ID = process.env.GA_ID || SITECFG.gaId || '';
export const CATEGORIES = URUN.categories;
/** urunler.json fiyat tarihi ISO biçiminde (04.12.2026 → 2026-12-04) */
export const PRICE_DATE = (String(URUN.priceDate || '').match(/(\d{2})\.(\d{2})\.(\d{4})/) || []).slice(1).reverse().join('-') || null;
export const IG_GENERAL = URUN.instagramGeneral || [];
export const CATN = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.name]));
export const MAPQ = quote(SITECFG.mapQuery);
export const OOS_TXT = 'Bu ürün şu an stoklarda yok, talep için bize yazın.';
export const DISTRICTS = "Ürünler orijinal, açılmamış kutusunda gelir; İzmir Bayraklı'daki mağazamıza da uğrayabilirsiniz.";
/** Sayfa adresleri (eski WordPress yapısı: hepsi kökte ve sonda "/") */
export const pUrl = (slug) => `/${slug}/`;
/** Diğer satış noktaları: ürünün o mağazadaki arama sonucu (content/site.json → stores) */
export const STORES = SITECFG.stores || [];
export const storeLinks = (p) => STORES.map((s) => ({ ...s, href: s.search.replace('{q}', encodeURIComponent(p.search || p.name).replace(/%20/g, s.space || '+')) }));

export const short = (p) => p.short || p.name;
export const wa = (msg) => `https://wa.me/${WA}?text=${quote(msg)}`;
/** WhatsApp ön yazısı (Emre'nin kalıbı, 2026-12-31): "Merhaba Sublue Türkiye! … hakkında bilgi alabilir miyim?" */
export const bilgiMsg = (konu, ek = '') => `Merhaba Sublue Türkiye! ${konu} hakkında bilgi alabilir miyim?${ek ? ' ' + ek : ''}`;
export const waBilgi = (konu, ek = '') => wa(bilgiMsg(konu, ek));
/**
 * Görsel adresi. Shopify CDN görselleri (orijinali 6000 px'e kadar) istenen genişlikte, otomatik WebP/AVIF olarak sunulur:
 * img('DSC3963-2.jpg', 1600) → https://cdn.shopify.com/…/DSC3963-2.jpg?width=1600
 */
/** Görselin kaynak adresi (genişlik parametresi olmadan) */
// /wp-content/… : eski WordPress görselleri; public/wp-content altında aynen sunulur, manifest anahtarı sitenin tam adresidir
export const src = (u) => (u.startsWith('/wp-content/') ? 'https://sublue.com.tr' + u : u.startsWith('http') || u.startsWith('/') ? u : SITECFG.cdn + u);
/**
 * Kendi sunucumuza alınmış görseller (public/img; scripts/gorselleri-cek.mjs üretir, GitHub Actions günceller).
 * manifest: { "<kaynak adres>": { "id": "ab12…", "w": [480, 960, 1600] } }
 */
let LOCAL = {};
try { LOCAL = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'img', 'manifest.json'), 'utf8')).images || {}; } catch (e) { console.error('UYARI: görsel manifesti okunamadı, görseller kaynağından sunulacak:', e.message); }
export const isLocal = (u) => !!LOCAL[src(u)];
/** Mutlak adres (Open Graph / JSON-LD için): yerel görselde site adresi eklenir */
export const abs = (u) => (u.startsWith('/') ? SITE + u : u);
/** Paylaşım görseli: mümkünse ≥1200 px, gerçek genişlik/yükseklikle */
export const ogImage = (u, alt) => {
  const l = LOCAL[src(u)];
  if (!l) return { url: abs(img(u, 1200)), alt };
  const ws = [...l.w].sort((a, b) => a - b);
  const w = ws.find((x) => x >= 1200) || ws[ws.length - 1];
  const rw = Math.min(w, l.ow || w);
  return { url: abs(`/img/${l.id}-${w}.webp`), width: rw, height: l.ow && l.oh ? Math.round((rw * l.oh) / l.ow) : undefined, alt, type: 'image/webp' };
};
/** srcset: yerel görselde hazır boyutlar, Shopify'da istenen genişlikler; diğerlerinde boş */
export const srcset = (u, ws = [600, 900, 1200, 1600]) => {
  const l = LOCAL[src(u)];
  if (l && l.w && l.w.length > 1) return l.w.map((w) => `/img/${l.id}-${w}.webp ${w}w`).join(', ');
  return src(u).startsWith('https://cdn.shopify.com/') ? ws.map((w) => `${img(u, w)} ${w}w`).join(', ') : undefined;
};
export const img = (u, w) => {
  const url = src(u);
  const l = LOCAL[url];
  if (l && l.w && l.w.length) {
    // istenen genişliğe en yakın (eşit ya da büyük) hazır boyut; yoksa en büyüğü
    const ws = [...l.w].sort((a, b) => a - b);
    const pick = w ? ws.find((x) => x >= w) || ws[ws.length - 1] : ws[ws.length - 1];
    return `/img/${l.id}-${pick}.webp`;
  }
  if (url.startsWith('https://sublue.com.tr/wp-content/')) return url.slice('https://sublue.com.tr'.length);
  return w && url.startsWith('https://cdn.shopify.com/') ? `${url}${url.includes('?') ? '&' : '?'}width=${w}` : url;
};

/** <img> için gerçek piksel boyutu (width/height): img(u, w) ile aynı dosyanın ölçüsü; bilinmiyorsa boş nesne */
export const boyut = (u, w) => {
  const l = LOCAL[src(u)];
  if (!l || !l.ow || !l.oh || !l.w || !l.w.length) return {};
  const ws = [...l.w].sort((a, b) => a - b);
  const rw = Math.min((w && ws.find((x) => x >= w)) || ws[ws.length - 1], l.ow);
  return { width: rw, height: Math.round((rw * l.oh) / l.ow) };
};

/**
 * Eski statik sitedeki göreli .html bağlantılarını Next.js'teki temiz adreslere çevirir.
 * dir: bağlantının bulunduğu sayfanın eski klasörü ("" kök, "rehber/" rehber yazıları)
 *   ../urunler/vapor.html → /urunler/vapor · batarya-ve-bakim.html (rehber/ içinde) → /rehber/batarya-ve-bakim
 */
export function cleanHref(h, dir = '') {
  if (!h || /^(https?:|mailto:|tel:|#|javascript:|data:|\/)/i.test(h)) return h;
  const u = new URL(h, 'http://x/' + dir);
  if (!/\.html$/.test(u.pathname)) return h;
  const p = u.pathname.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '').replace(/(.)\/$/, '$1');
  return (p === '/' ? p : p + '/') + u.search + u.hash;
}
export const cleanLinks = (html, dir = '') => html.replace(/href="([^"]*)"/g, (m, h) => `href="${cleanHref(h, dir)}"`);

/** Arama motoru başlık/açıklamaları (content/seo.json; anahtarlar eski .html yollarıdır) */
export function seo(oldPath, title, desc) {
  const s = SEO[oldPath];
  return { title: (s && s.title) || title, desc: (s && s.desc) || desc };
}

// ---- ürünler (statik veri)
const BASE_PRODUCTS = URUN.products;
const BASE_VARIANTS = {};
for (const p of BASE_PRODUCTS) {
  if (p.variants) BASE_VARIANTS[p.slug] = p.variants.map((v) => ({ n: v.name, u: v.url, pmu: v.pmu, p: v.price, lp: v.listPrice, s: v.inStock, c: v.swatch }));
}
export const SLUGS = BASE_PRODUCTS.map((p) => p.slug);
export const NOT_SOLD = new Set(); // (eski) sitemap dışı bırakılan ürün yok
/** İnce sayfalar: açık kalır (200) ama "noindex, follow" alır ve sitemap'e girmez */
export const NOINDEX_PAGES = new Set(['/author/sublue/', '/category/uncategorized/']);
/** Sitemap lastmod: rota → { ozet, tarih } (scripts/sayfa-tarihleri.mjs üretir; "npm run tarihler") */
export const SAYFA_TARIHLERI = fs.existsSync(path.join(ROOT, 'sayfa-tarihleri.json')) ? readJSON('sayfa-tarihleri.json').sayfalar || {} : {};
/** Sitemap görselleri: yalnız kendi sunucumuzdaki görseller, mutlak adres (en çok n) */
const selfImgs = (us, n) => [...new Set(us.filter(Boolean))].map((u) => img(u, 1600)).filter((u) => u.startsWith('/')).slice(0, n).map(abs);
export const productImages = (slug, n = 5) => {
  const p = BASE_PRODUCTS.find((x) => x.slug === slug);
  return p ? selfImgs([p.imgs[0] || p.card, ...p.imgs], n) : [];
};
/** Kategori sayfasının kapak görseli (paylaşım görseliyle aynı: ilk ürünün ana görseli) */
export const kategoriImages = (k) => {
  const p = (k.products || []).map((s) => BASE_PRODUCTS.find((x) => x.slug === s)).find(Boolean);
  return p ? selfImgs([p.hero || p.imgs[0] || p.card], 1) : [];
};

/** Fiyat servisinin takip ettiği ürün kodları → sualtiscooter.com adresi */
export function priceUrls() {
  const u = {};
  for (const vs of Object.values(BASE_VARIANTS)) for (const v of vs) u[v.pmu] = v.u;
  for (const a of AKS.accessories) {
    const pm = a.url ? a.url.split('-').pop() : '';
    if (pm && pm in AKS.accPrice) u[pm] = a.url;
  }
  return u;
}

/**
 * Katalog: statik ürün verisi + (varsa) fiyat servisinin son önbelleği.
 * live = { updated, items: { pmu104: { price, list, stock, qty, url } } }
 */
/**
 * sualtiscooter.com beslemesine yeni eklenen SUBLUE ürünlerini (sitede tanımlı olmayan pmu) adına göre ilgili ürüne bağlar.
 * Örn. "Sublue Navbow Su Altı Sea Scooter YEŞİL + Yedek Akü Seti" → navbow ürününe "Yeşil + Yedek Akü Seti" seçeneği.
 * Tek başına aksesuar (yedek akü, batarya, şarj cihazı, çanta) ürün seçeneği sayılmaz; set/paket ("+", "set") sayılır.
 */
const FEED_MATCH = [
  ['vapor-pro', /\bvapor\s*pro\b/i], ['vapor', /\bvapor\b/i],
  ['navbow-plus', /\bnavbow\s*(\+|plus)/i], ['navbow', /\bnavbow\b/i],
  ['whiteshark-mixpro', /\bmix\s*pro\b/i], ['sublue-mix', /\bmix\b/i],
  ['hagul', /\b(hagul|sublue\s*ez)\b/i],
  ['h1-plus-waterproof', /\bh1\s*(\+|plus)/i], ['h1-waterproof', /\bh1\b/i],
  ['bluenexus-pro', /\b(bn\s*pro|bluenexus\s*pro)\b/i], ['bluenexus', /\bbluenexus\b/i],
];
const ACCESSORY = /(yedek\s*ak[üu]|batarya|şarj|sarj|çanta|canta|aksesuar|kılıf askı|yedek parça|pervane|filtre)/i;
const RENK = [[/ye[şs]il/i, '#c7d92b'], [/turkuaz/i, '#3ccfcf'], [/mavi/i, '#2a6fd6'], [/sar[ıi]/i, '#f2c200'], [/gr[iİ]/i, '#9aa0a6'],
  [/beyaz/i, '#f4f6f8'], [/siyah/i, '#1b1f24'], [/k[ıi]rm[ıi]z[ıi]/i, '#d23b2a'], [/turuncu/i, '#f26a1b'], [/pembe/i, '#f08bb0']];
const trTitle = (t) => t.toLocaleLowerCase('tr').replace(/(^|[\s+(\/-])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('tr'));
export function autoVariants(extra) {
  const KNOWN = new Set([...Object.values(BASE_VARIANTS).flat().map((v) => v.pmu), ...Object.keys(AKS.accPrice || {})]);
  const out = {};
  for (const [pmu, it] of Object.entries(extra || {})) {
    if (KNOWN.has(pmu) || !/^pmu\d+$/.test(pmu) || !it || !it.title || !it.url || !it.url.startsWith(SS + '/')) continue;
    const t = it.title;
    const bundle = /\s\+\s|\bset(i)?\b|paket/i.test(t); // "Navbow+" ürün adıdır; paket " + " ile yazılır
    if (ACCESSORY.test(t) && !bundle) continue;
    const hit = FEED_MATCH.find(([, re]) => re.test(t));
    if (!hit || !BASE_PRODUCTS.some((p) => p.slug === hit[0])) continue;
    let n = t.replace(/\bsublue\b|whiteshark|su\s*alt[ıi]|deniz|sea|scooter|robotu?|havuz|temizleyici/gi, ' ').replace(hit[1], ' ').replace(/\s+/g, ' ').trim();
    n = n ? trTitle(n) : 'Standart';
    const renk = RENK.find(([re]) => re.test(t));
    const c = renk ? renk[1] : '#9aa0a6';
    (out[hit[0]] ||= []).push({ n, u: it.url, pmu, p: it.price, lp: null, s: !!it.stock, c: bundle ? `linear-gradient(135deg,${c} 50%,#9aa0a6 50%)` : c, auto: true });
  }
  return out;
}

export function catalog(live, broken = new Set()) {
  const items = (live && live.items) || {};
  const VARIANTS = {};
  const AUTO = autoVariants((live && live.extra) || {});
  for (const slug of Object.keys(AUTO)) if (!BASE_VARIANTS[slug]) VARIANTS[slug] = AUTO[slug];
  for (const [slug, vs] of Object.entries(BASE_VARIANTS)) {
    VARIANTS[slug] = vs.map((v) => {
      const it = items[v.pmu];
      if (!it) return { ...v };
      // Üstü çizili "eski fiyat" gösterilmez: Ticari Reklam Yönetmeliği indirim öncesi fiyatın kanıtlanmasını (son 30 gün en düşük) ister,
      // sitede fiyat geçmişi tutulmuyor. Fiyat geçmişi eklenirse SHOW_LIST_PRICE açılabilir.
      return { ...v, p: it.price || v.p, lp: SHOW_LIST_PRICE ? it.list || null : null, s: typeof it.stock === 'boolean' ? it.stock : v.s,
        u: it.url && it.url.startsWith(SS + '/') ? it.url : v.u };
    });
    if (AUTO[slug]) VARIANTS[slug] = VARIANTS[slug].concat(AUTO[slug]); // beslemeye sonradan eklenen renk/paketler
  }
  // kaynağından kaldırılmış görseller (lib/gorsel.js tespit eder) gizlenir; kart/vitrin ilk sağlam fotoğrafa düşer
  const ok = (u) => u && (isLocal(u) || !broken.has(src(u))); // kendi sunucumuzdaki kopya kaynağı silinse de gösterilir
  const fixImgs = (p) => {
    if (!broken.size) return p;
    const imgs = p.imgs.filter(ok);
    const fb = imgs[0] || p.card;
    return { ...p, imgs, card: ok(p.card) ? p.card : fb, hero: p.hero && (ok(p.hero) ? p.hero : fb) };
  };
  // ALL = PRODUCTS: tüm ürün sayfaları. notSold: satın alma kutusu yerine bilgi/talep kutusu gösterilen ürün (ör. Navbow+)
  const ALL = BASE_PRODUCTS.map(fixImgs).map((p) => ({ ...p, buy: p.notSold ? [] : VARIANTS[p.slug] ? VARIANTS[p.slug].filter((v) => v.s).map((v) => [v.n, v.u]) : (p.buy || []) }));
  const PRODUCTS = ALL; // satın alma kutusu olmayan ürünler (notSold) da menü, kategori ve listelerde görünür
  const IN_STOCK = new Set(Object.keys(VARIANTS).filter((k) => VARIANTS[k].some((v) => v.s)));
  const accPrice = { ...AKS.accPrice };
  const accStock = {};
  for (const k of Object.keys(accPrice)) if (items[k] && typeof items[k].stock === 'boolean') accStock[k] = items[k].stock;
  for (const k of Object.keys(accPrice)) if (items[k] && items[k].price) accPrice[k] = items[k].price;
  const isIn = (p) => IN_STOCK.has(p.slug) && p.buy.length > 0;
  return { PRODUCTS, ALL, VARIANTS, IN_STOCK, accPrice, accStock, isIn, PM: Object.fromEntries(ALL.map((p) => [p.slug, p])),
    priceDate: (live && live.updated) || URUN.priceDate };
}

/** Sitede kullanılan tüm görsellerin tam adresleri (görsel bakım kontrolü için) */
export function usedImageUrls() {
  const u = [];
  for (const p of BASE_PRODUCTS) u.push(...p.imgs.map((x) => src(x)), src(p.card), ...(p.hero ? [src(p.hero)] : []));
  for (const a of AKS.accessories) u.push(src(a.img));
  return [...new Set(u)];
}
/** Ürün → SUBLUE resmi mağazasındaki karşılığı (content/urunler.json → storeHandle) */
export const STORE_HANDLES = Object.fromEntries(BASE_PRODUCTS.filter((p) => p.storeHandle).map((p) => [p.slug, p.storeHandle]));

// ---- rehber yazısı → geçen ürünler
// Ürün adından (SUBLUE öneki ve parantez atılarak) türetilen ada ek kısa adlar. Aksesuarlar metinle eşleşmez
// (genel kelimeler: "Sırt Çantası", "Hızlı Şarj Cihazı"); onlar yalnız related ya da bağlantıyla sayılır.
// Telefon kılıfları yalnız tam ad / "kılıf" bağlamında eşleşir (tek başına "H1" başlık etiketi vb. ile karışır).
const NAME_ALIASES = {
  'whiteshark-mixpro': ['MixPro', 'Mix Pro'], 'sublue-mix': ['Mix'], hagul: ['Hagul'], 'bluenexus-pro': ['BN Pro'],
  'whiteshark-mini-h': ['Mini H'], 'hetun-v-c': ['HeTun'],
  'h1-plus-waterproof': ['H1+ telefon kılıf*', 'H1+ kılıf*', 'H1+ akıllı*'], 'h1-waterproof': ['H1 telefon kılıf*', 'H1 kılıf*', 'H1 akıllı*'],
}; // sonda * : ad bir kelimenin başıdır, ek bitişik yazılabilir ("kılıfı", "kılıfla")
const NO_TEXT_MATCH_CATS = new Set(['aksesuar']);
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const L = '[\\p{L}\\p{N}]';
/**
 * Ürün listesinden ad eşleştiricisi kurar: (html) → [slug…]. Eşleşme büyük/küçük harf duyarsız, Unicode harf
 * sınırlı (Türkçe ekler "Navbow'un" eşleşir, "Navbowx" eşleşmez). Bir takma ad başka ürünün daha uzun takma adının
 * başıysa ("VAPOR" → "VAPOR Pro", "BlueNexus" → "BlueNexus Pro") o devam negatif lookahead ile dışlanır.
 */
export function productMatcher(products) {
  const slugs = new Set(products.map((p) => p.slug));
  const aliases = [];
  for (const p of products) {
    if (NO_TEXT_MATCH_CATS.has(p.cat)) continue;
    const base = p.name.replace(/^SUBLUE\s+/i, '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    for (const x of new Set([base, ...(NAME_ALIASES[p.slug] || [])])) aliases.push({ slug: p.slug, a: x.replace(/\*$/, ''), open: x.endsWith('*') });
  }
  const lc = (s) => s.toLowerCase().replace(/\s+/g, ' ');
  const rules = aliases.map(({ slug, a, open }) => {
    // aynı ürüne ait olmayan, bu adla başlayan daha uzun adların devamları
    const tails = aliases.filter((o) => o.slug !== slug && lc(o.a).length > lc(a).length && lc(o.a).startsWith(lc(a)))
      .map((o) => o.a.slice(a.length)).filter((t) => t.trim() && !new RegExp('^' + L, 'u').test(t) && t !== '+');
    const pat = reEsc(a).replace(/\s+/g, '\\s+');
    const neg = tails.map((t) => `(?!${reEsc(t).replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}+]))`).join('');
    return { slug, re: new RegExp(`(?<!${L})${pat}${open ? '' : '(?![\\p{L}\\p{N}+])'}${neg}`, 'iu') };
  });
  const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&#x27;|&#39;|&rsquo;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  return (html, related = []) => {
    const out = new Set(related.filter((s) => slugs.has(s)));
    for (const m of html.matchAll(/href="(?:https?:\/\/(?:www\.)?sublue\.com\.tr)?\/([a-z0-9-]+)\/?(?:[#?][^"]*)?"/g)) if (slugs.has(m[1])) out.add(m[1]);
    const t = text(html);
    for (const r of rules) if (r.re.test(t)) out.add(r.slug);
    return products.map((p) => p.slug).filter((s) => out.has(s)); // ürün listesi sırasında
  };
}
export const guideProducts = productMatcher(BASE_PRODUCTS);

// ---- rehber yazıları: <!-- {json} --> + gövde
export const GUIDES = RSIRA.order.map((slug) => {
  const raw = fs.readFileSync(path.join(ROOT, 'rehber', slug + '.html'), 'utf8');
  const m = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').match(/^<!--\n([\s\S]*?)\n-->/);
  if (!m) throw new Error('Rehber ön bilgisi okunamadı: ' + slug);
  const body = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').slice(m[0].length);
  const fm = JSON.parse(m[1]);
  const words = wordCount(body);
  // okuma süresi metinden hesaplanır (dakikada ~200 kelime); ön bilgideki elle yazılmış değer kullanılmaz
  const b = cleanLinks(body, '').replace(/<img([^>]*?) src="([^"]+)"/g, (m, a, u) => {
    const o = boyut(u, 1600);
    return `<img${a} src="${img(u, 1600)}"${o.width ? ` width="${o.width}" height="${o.height}"` : ''}`;
  });
  const g = { slug, date: '2026-11-29', related: [], ...fm, mins: Math.max(1, Math.round(words / 200)), body: b, words };
  return { ...g, products: guideProducts(b, g.related) }; // yazıda geçen ürünler (related + bağlantı + ad)
});
/** Ürünün geçtiği yazılar: önce related'da ürünü açıkça sayanlar, sonra diğerleri; grup içinde en yeni önce (eşitlikte _sira.json sırası) */
export const productGuides = (slug) => GUIDES.map((g, i) => [g, i]).filter(([g]) => g.products.includes(slug))
  .map(([g, i]) => [g, i, (g.related || []).includes(slug) ? 0 : 1])
  .sort((a, b) => a[2] - b[2] || (b[0].date > a[0].date ? 1 : b[0].date < a[0].date ? -1 : a[1] - b[1])).map(([g]) => g);
/** ISO tarih (2026-12-04) → 04.12.2026 */
export const trDate = (iso) => iso.split('-').reverse().join('.');
/** En yeni rehber yazıları (yayın tarihine göre; eşitlikte _sira.json sırası) */
export const newestGuides = (n) => [...GUIDES].map((g, i) => [g, i]).sort((a, b) => (b[0].date > a[0].date ? 1 : b[0].date < a[0].date ? -1 : a[1] - b[1])).slice(0, n).map(([g]) => g);
export const GCATS = RSIRA.categories.map((c) => [c.key, c.name]);
export const GCATN = Object.fromEntries(GCATS);
/** Blog kategorisi kısa girişi (_sira.json → categories[].intro; isteğe bağlı) */
export const GCAT_INTRO = Object.fromEntries(RSIRA.categories.filter((c) => c.intro).map((c) => [c.key, c.intro]));
/** BreadcrumbList: [[ad, yol], …]; sayfada görünen konum yoluyla aynı olmalı */
export const konumLd = (yol) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: yol.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) });

/** Rehberlerde kullanılabilen tüm YouTube videoları (ürün verisinden) */
export const YTALL = {};
for (const p of BASE_PRODUCTS) for (const v of p.videos || []) if (!(v[0] in YTALL)) YTALL[v[0]] = v;

export function legal(file, emailHtml) {
  const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  return cleanLinks(fs.readFileSync(path.join(ROOT, 'yasal', file), 'utf8')
    .replace(/\{\{unvan\}\}/g, e(CONTACT.unvan)).replace(/\{\{adres\}\}/g, e(CONTACT.adres))
    .replace(/\{\{kep_basvuru\}\}/g, CONTACT.kep ? `, kayıtlı elektronik posta (KEP) adresinizden ${e(CONTACT.kep)} KEP adresimize` : '') // KEP yalnız site.json'da doluysa
    .replace(/\{\{eposta\}\}/g, emailHtml).replace(/\{\{tel\}\}/g, CONTACT.tel));
}

// Tek işletme kaydı: ana sayfa ve iletişim aynı @id'yi kullanır, rehber yazıları buna bağlanır
export const ORG_ID = SITE + '/#isletme';
export const SHOW_LIST_PRICE = false;
export const ORG = { '@context': 'https://schema.org', '@type': ['Store', 'LocalBusiness'], '@id': ORG_ID, name: 'SUBLUE Türkiye', alternateName: 'Sublue Sea Scooter', legalName: CONTACT.unvan, url: SITE, telephone: CONTACT.tel_href,
  logo: SITE + '/assets/icon-512.png', image: SITE + '/assets/og.jpg', sameAs: [INSTAGRAM, 'https://www.youtube.com/@ErkeMarine', 'https://www.erkemarine.com/'],
  address: { '@type': 'PostalAddress', streetAddress: 'Mansuroğlu Mah. 288 Sokak No:31A', addressLocality: 'Bayraklı', addressRegion: 'İzmir', addressCountry: 'TR' },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '17:00' }] };
