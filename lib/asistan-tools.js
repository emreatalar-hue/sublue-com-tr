// Yapay zekâ asistanının bizim sunucuda çalışan araçları: katalog araması ve ürün ayrıntısı (pesinkaca lib/peka-tools.js uyarlaması).
// Kaynak YALNIZ sitenin kendi kataloğudur: content/urunler.json (özellikler, teknik tablo, kutu içeriği, SSS), content/aksesuarlar.json,
// content/karsilastirma.json, content/kategoriler.json ve canlı fiyat/stok (lib/sunucu.js liveCatalog → lib/site.js catalog).
// Fiyat ve stok metinleri ürün sayfasındaki satın alma kutusuyla aynı kurallarla üretilir (components/parcalar.jsx BuyBlock / PriceFrom:
// tl() biçimi, "KDV dahil", "sualtiscooter.com fiyatı"); model bu metinleri olduğu gibi aktarır. Dış adrese istek yoktur.
import { AKS, CMP, CATN, catPage, catPageName, OOS_TXT, short } from './site.js';
import { tl } from './util.js';

const clip = (s, n) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};
/** Aramada karşılaştırma için sadeleştirme: küçük harf, Türkçe harfler ve işaretler düz, "+" → " plus". */
export const fold = (s) =>
  String(s ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/\+/g, ' plus ')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// Karşılaştırma tablolarındaki sütun adları → ürün adresi (content/karsilastirma.json)
const CMP_SLUG = { 'bn-pro': 'bluenexus-pro', bluenexus: 'bluenexus', h1: 'h1-waterproof', 'h1-plus': 'h1-plus-waterproof' };
const SC_LABELS = [['speedText', 'En yüksek hız'], ['modes', 'Hız modu'], ['thrust', 'İtki'], ['runtimeText', 'Çalışma süresi'], ['depthText', 'Derinlik'], ['weightText', 'Ağırlık'], ['battery', 'Batarya'], ['charge', 'Şarj'], ['screen', 'Ekran'], ['app', 'Uygulama'], ['camera', 'Kamera montajı'], ['airline', 'Havayolu']];

/** Karşılaştırma tablosundaki satırlar (yoksa undefined). */
export function comparisonOf(slug) {
  const sc = (CMP.scooters || []).find((r) => r.slug === slug);
  if (sc) return Object.fromEntries(SC_LABELS.filter(([k]) => sc[k] !== undefined && sc[k] !== '').map(([k, l]) => [l, String(sc[k])]));
  for (const t of [CMP.pool, CMP.cases].filter(Boolean)) {
    const i = (t.cols || []).findIndex((c) => (CMP_SLUG[c] || c) === slug);
    if (i >= 0) return Object.fromEntries(t.rows.map((r) => [r[0], String(r[i + 1])]));
  }
  return undefined;
}

/**
 * Ürünün sitede gösterilen satın alma bilgisi (components/parcalar.jsx BuyBlock ile aynı sıra ve metinler):
 * renk/paket seçenekleri varsa her birinin fiyatı ve stoğu; Navbow+ gibi bilgi/talep ürünü; teklif (drone) ve aksesuar ürünü; stokta yok.
 * "Türkiye'de satılmıyor" gibi bir ifade üretilmez (site kuralı).
 */
export function buyInfo(p, cat) {
  if (p.notSold) {
    const alt = p.altSlug && cat.PM[p.altSlug];
    return {
      price: 'Fiyat ve teslim bilgisi için bize yazın (bilgi ve talep)',
      stock: 'Bilgi ve talep için bize yazın',
      how: `Model, fiyat ve teslim bilgisi için WhatsApp'tan ulaşabilirsiniz.${alt ? ` Benzer kullanım için ${short(alt)} modeline de göz atabilirsiniz (/${alt.slug}/).` : ''}`,
    };
  }
  const vs = cat.VARIANTS[p.slug];
  if (vs && vs.length) {
    const inStock = vs.filter((v) => v.s);
    const ps = (inStock.length ? inStock : vs).map((v) => v.p).filter((x) => typeof x === 'number' && x > 0);
    const from = ps.length ? `${tl(Math.min(...ps))}${new Set(ps).size > 1 ? "'den başlayan" : ''} (KDV dahil)` : 'Fiyat için bize yazın';
    return {
      price: inStock.length ? from : `Son satış fiyatı: ${from}`,
      price_note: `sualtiscooter.com fiyatı · ${cat.priceDate} · KDV dahil`,
      stock: inStock.length ? 'Stokta' : 'Stokta yok',
      options: vs.map((v) => ({ name: v.n, price: typeof v.p === 'number' && v.p > 0 ? `${tl(v.p)} (KDV dahil)` : 'Fiyat için bize yazın', stock: v.s ? 'Stokta' : 'Stokta yok' })),
      how: inStock.length
        ? "Ürün sayfasında renk/paket seçilir; \"Satın Al\" düğmesi o seçeneğin sualtiscooter.com'daki sayfasına götürür, sipariş ve ödeme orada tamamlanır. WhatsApp'tan da sorabilirsiniz."
        : 'Şu an stokta yok: ürün sayfasındaki "Stoğa girince haber ver" formu ya da WhatsApp ile talep bırakılabilir.',
    };
  }
  if (p.quote || p.cat === 'drone') return { price: "Fiyat teklifi için WhatsApp'tan yazın", stock: 'Teklif ile', how: 'Kurumsal ve bireysel kullanım için ihtiyaca göre fiyat teklifi hazırlanır; ürün sayfasındaki "WhatsApp\'tan Teklif Al" düğmesiyle yazılır.' };
  if (p.cat === 'aksesuar') return { price: "Güncel fiyat ve stok için WhatsApp'tan sorun", stock: 'Bilgi için bize yazın', how: "Güncel fiyat ve stok bilgisi için WhatsApp'tan yazılır; aynı gün dönüş yapılır." };
  return { price: 'Fiyat için bize yazın', stock: 'Stokta yok', how: `${OOS_TXT} Ürün sayfasındaki "Stoğa girince haber ver" formu da kullanılabilir.` };
}

/** Aksesuarlar sayfasındaki diğer orijinal aksesuarlar (content/aksesuarlar.json; fiyatı canlı olanlar KDV dahil). */
export function accessoryOf(a, cat) {
  const pm = a.url ? a.url.split('-').pop() : '';
  const price = pm in cat.accPrice ? `${tl(cat.accPrice[pm])} (KDV dahil)` : "Fiyat ve stok için WhatsApp'tan sorun";
  const st = cat.accStock[pm];
  return {
    name: a.title,
    category: 'Aksesuarlar',
    summary: clip(a.desc, 300),
    price,
    stock: st === true ? 'Stokta' : st === false ? 'Stokta yok' : 'Bilgi için bize yazın',
    url: '/aksesuarlar/',
  };
}

/** Arama sonucu satırı (modele gönderilen kısa biçim). */
export function summaryOf(p, cat) {
  const b = buyInfo(p, cat);
  return { name: p.name, slug: p.slug, category: catPageName(p.cat) || CATN[p.cat], summary: clip(p.summary || p.tagline, 220), price: b.price, stock: b.stock, url: `/${p.slug}/` };
}

/** Ürün ayrıntısı (modele gönderilen biçim). */
export function detailOf(p, cat) {
  const b = buyInfo(p, cat);
  const cp = catPage(p.cat);
  return {
    name: p.name,
    slug: p.slug,
    url: `/${p.slug}/`,
    category: catPageName(p.cat) || CATN[p.cat],
    category_url: cp.startsWith('/#') ? undefined : cp,
    tagline: clip(p.tagline, 240) || undefined,
    summary: clip(p.summary, 400) || undefined,
    intro: clip(p.intro, 1200) || undefined,
    highlights: (p.highlights || []).map(([a, c]) => `${a} — ${c}`),
    specs: Object.fromEntries((p.specs || []).slice(0, 40).map(([k, v]) => [clip(k, 80), clip(v, 300)])),
    comparison: comparisonOf(p.slug),
    features: (p.features || []).slice(0, 12).map(([t, d]) => `${clip(t, 120)}: ${clip(d, 360)}`),
    in_the_box: p.box && p.box.length ? p.box.slice(0, 30) : undefined,
    colors: p.colors && p.colors.length ? p.colors : undefined,
    faq: (p.faq || []).slice(0, 10).map((x) => ({ q: clip(x.q, 200), a: clip(x.a, 600) })),
    ...b,
  };
}

const score = (q, hay) => {
  const words = fold(q).split(' ').filter((w) => w.length >= 2);
  if (!words.length) return 0;
  const h = ` ${fold(hay)} `;
  let s = 0;
  for (const w of words) if (h.includes(` ${w}`)) s += w.length >= 4 ? 2 : 1;
  return s;
};

const NOT_FOUND_NOTE =
  'Bu aramayla sitenin kataloğunda ürün bulunamadı. SUBLUE ürünü değilse bu ürün sitemizde yok: satış bilgisi verme; müşteri bir SUBLUE modeliyle teknik kıyas istiyorsa KIYASLAMA kurallarına uy (tam marka + model adı/kodu, web kaynağı). Katalogdaki modeller: ';

/** search_products: katalogda ad, model, kategori ve özetle arar. Dönüş: { total, products } (en çok 8) ya da not. */
export function searchProductsTool(input, cat) {
  const q = clip(input?.query, 120);
  if (q.length < 2) return { error: 'Arama sözcüğü en az 2 karakter olmalı.' };
  const rows = [];
  for (const p of cat.ALL) {
    // Ürün adı/model kodu en ağır; kategori adı ve özet daha hafif.
    const s = score(q, `${p.name} ${p.slug} ${p.search || ''}`) * 3 + score(q, `${catPageName(p.cat) || ''} ${CATN[p.cat] || ''}`) * 2 + score(q, `${p.summary || ''} ${p.tagline || ''}`);
    // Model adının tamamı sorulduysa öne ("Navbow" → Navbow, Navbow+'tan önce).
    const nm = fold(p.name.replace(/^SUBLUE\s+/i, '').replace(/\s*\([^)]*\)/g, ''));
    const fq = fold(q);
    const exact = s > 0 && (fq === nm || ` ${fq} `.includes(` ${nm} `)) ? (fq === nm ? 10 : 4) : 0;
    if (s > 0) rows.push([s + exact, summaryOf(p, cat)]);
  }
  for (const a of AKS.accessories || []) {
    const s = score(q, a.title) * 3 + score(q, `aksesuar ${a.desc}`);
    if (s > 0) rows.push([s, accessoryOf(a, cat)]);
  }
  rows.sort((a, b) => b[0] - a[0]);
  if (!rows.length) return { total: 0, products: [], note: NOT_FOUND_NOTE + cat.ALL.map((p) => `${p.name} (/${p.slug}/)`).join(', ') };
  return { total: rows.length, products: rows.slice(0, 8).map(([, r]) => r) };
}

/** get_product: tek ürünün ayrıntısı (adres kısa adıyla: /vapor/ → "vapor"). */
export function getProductTool(input, cat) {
  const slug = String(input?.slug || '').trim().replace(/^\/+|\/+$/g, '').slice(0, 120);
  const p = /^[a-z0-9-]{1,120}$/.test(slug) ? cat.PM[slug] : null;
  if (!p) return { error: 'Ürün sitenin kataloğunda bulunamadı. search_products ile arayın; katalogda yoksa bu ürün sitemizde yoktur (satış bilgisi verme).' };
  return detailOf(p, cat);
}

/** Araç çağrısını çalıştırır. cat: lib/sunucu.js liveCatalog() (testlerde lib/site.js catalog()). */
export async function runTool(name, input, cat) {
  if (name === 'search_products') return searchProductsTool(input, cat);
  if (name === 'get_product') return getProductTool(input, cat);
  return { error: 'Bilinmeyen araç.' };
}
