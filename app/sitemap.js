import { SITE, SLUGS, NOT_SOLD, GUIDES, KPAGES, GCATS, PRICE_DATE } from '@/lib/site';
// lastmod: yazılarda yayın/güncelleme tarihi; ürünlerde son fiyat tarihi; diğer sayfalarda en yeni içerik tarihi
const GDATE = Object.fromEntries(GUIDES.map((g) => [`/${g.slug}/`, g.updated || g.date]));
const newest = (...d) => d.filter(Boolean).sort().pop();
const NEWEST_GUIDE = newest(...Object.values(GDATE));
const SABIT = '2026-12-09';

export default function sitemap() {
  const genel = newest(NEWEST_GUIDE, PRICE_DATE, SABIT);
  const rows = [
    ['/', genel], ['/blog/', NEWEST_GUIDE], ['/hangi-scooter/', genel], ['/karsilastirma/', newest(PRICE_DATE, SABIT)], ['/sss/', SABIT], ['/iletisim/', SABIT],
    ['/hakkimizda/', SABIT], ['/videos/', SABIT], ['/urun-ozellikleri/', SABIT], ['/guvenlik/', SABIT], ['/author/sublue/', NEWEST_GUIDE],
    ['/gizlilik/', SABIT], ['/cerez-politikasi/', SABIT],
    ...KPAGES.map((k) => [`/${k.slug}/`, newest(PRICE_DATE, k.updated || SABIT)]),
    ...SLUGS.filter((s) => !NOT_SOLD.has(s)).map((s) => [`/${s}/`, newest(PRICE_DATE, SABIT)]),
    ...GCATS.filter(([k]) => GUIDES.some((g) => g.cat === k)).map(([k]) => [`/category/${k}/`, NEWEST_GUIDE]),
    ...Object.entries(GDATE),
  ];
  return rows.map(([p, d]) => ({ url: SITE + p, lastModified: d }));
}
