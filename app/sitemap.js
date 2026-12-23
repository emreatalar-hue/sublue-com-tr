import { SITE, SLUGS, NOT_SOLD, NOINDEX_PAGES, GUIDES, KPAGES, GCATS, PRICE_DATE, SAYFA_TARIHLERI, productImages, kategoriImages } from '@/lib/site';
// lastmod: yazılarda yayın/güncelleme tarihi; ürünlerde son fiyat tarihi ya da içerik tarihi; sabit sayfalarda içerik tarihi
// (content/sayfa-tarihleri.json — içerik özeti değişince "npm run tarihler" günceller); diğer sayfalarda en yeni içerik tarihi
const GDATE = Object.fromEntries(GUIDES.map((g) => [`/${g.slug}/`, g.updated || g.date]));
const newest = (...d) => d.filter(Boolean).sort().pop();
const NEWEST_GUIDE = newest(...Object.values(GDATE));
const SABIT = '2026-12-09'; // ana sayfa/kategori tabanı ve kaydı olmayan rota için
const T = (p) => (SAYFA_TARIHLERI[p] && SAYFA_TARIHLERI[p].tarih) || SABIT;

export default function sitemap() {
  const genel = newest(NEWEST_GUIDE, PRICE_DATE, SABIT);
  const rows = [
    ['/', genel], ['/blog/', NEWEST_GUIDE], ['/hangi-scooter/', genel], ['/karsilastirma/', newest(PRICE_DATE, T('/karsilastirma/'))],
    ...['/sss/', '/iletisim/', '/hakkimizda/', '/videos/', '/urun-ozellikleri/', '/guvenlik/', '/author/sublue/', '/gizlilik/', '/cerez-politikasi/']
      .map((p) => [p, p === '/author/sublue/' ? NEWEST_GUIDE : T(p)]),
    ...KPAGES.map((k) => [`/${k.slug}/`, newest(PRICE_DATE, k.updated || SABIT), kategoriImages(k)]),
    ...SLUGS.filter((s) => !NOT_SOLD.has(s)).map((s) => [`/${s}/`, newest(PRICE_DATE, T(`/${s}/`)), productImages(s)]),
    ...GCATS.filter(([k]) => GUIDES.some((g) => g.cat === k)).map(([k]) => [`/category/${k}/`, NEWEST_GUIDE]),
    ...Object.entries(GDATE),
  ];
  // ince sayfalar (NOINDEX_PAGES) açık kalır ama sitemap'e girmez
  return rows.filter(([p]) => !NOINDEX_PAGES.has(p)).map(([p, d, images]) => ({ url: SITE + p, lastModified: d, ...(images && images.length ? { images } : {}) }));
}
