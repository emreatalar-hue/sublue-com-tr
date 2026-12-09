// Sayfa başlığı, açıklama, kanonik adres ve Open Graph etiketleri (Next.js Metadata API)
import { SITE, seo } from './site.js';

/**
 * @param {string} oldPath  content/seo.json anahtarı (eski statik sitedeki yol, ör. "urunler/vapor.html")
 * @param {string} path     yeni temiz adres (ör. "/urunler/vapor")
 */
export function meta(oldPath, path, title, desc, { noindex = false, image, type = 'website' } = {}) {
  const s = seo(oldPath, title, desc);
  const url = SITE + (path === '/' ? '/' : path);
  return {
    title: { absolute: s.title },
    description: s.desc,
    alternates: noindex ? undefined : { canonical: url },
    robots: noindex ? { index: false } : undefined,
    openGraph: { type, siteName: 'Sublue Sea Scooter', title: s.title, description: s.desc, url, locale: 'tr_TR', images: [image ? (typeof image === 'string' ? { url: image, alt: s.title } : { ...image, alt: image.alt || s.title }) : { url: SITE + '/assets/og.jpg', width: 1200, height: 630, alt: 'Sublue Türkiye' }] },
    twitter: { card: 'summary_large_image' },
  };
}
