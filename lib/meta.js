// Sayfa başlığı, açıklama, kanonik adres ve Open Graph etiketleri (Next.js Metadata API)
import { SITE, seo } from './site.js';

/** Arama sonucunda kesilmemesi için başlık üst sınırı; OTOMASYON.md ve tests/icerik.test.js ile aynı */
export const TITLE_MAX = 65;
export const DESC_MAX = 160;
/** Başlık sınırı aşıyorsa yalnız sondaki site ekini ("| Sublue Türkiye", "| Sublue Türkiye Blog") atar; başlığın asıl kısmına dokunmaz */
export const kisaBaslik = (t) => (t.length > TITLE_MAX ? t.replace(/\s+\|\s+sublue türkiye(\s+blog)?$/i, '') : t);

/**
 * @param {string} oldPath  content/seo.json anahtarı (eski statik sitedeki yol, ör. "urunler/vapor.html")
 * @param {string} path     yeni temiz adres (ör. "/urunler/vapor")
 */
export function meta(oldPath, path, title, desc, { noindex = false, image, type = 'website' } = {}) {
  const s0 = seo(oldPath, title, desc);
  const s = { ...s0, title: kisaBaslik(s0.title) };
  const url = SITE + (path === '/' ? '/' : path);
  return {
    title: { absolute: s.title },
    description: s.desc,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: { type, siteName: 'Sublue Sea Scooter', title: s.title, description: s.desc, url, locale: 'tr_TR', images: [image ? (typeof image === 'string' ? { url: image, alt: s.title } : { ...image, alt: image.alt || s.title }) : { url: SITE + '/assets/og.jpg', width: 1200, height: 630, alt: 'Sublue Türkiye' }] },
    twitter: { card: 'summary_large_image' },
  };
}
