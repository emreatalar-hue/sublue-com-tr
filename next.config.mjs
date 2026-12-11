import fs from 'node:fs';
import path from 'node:path';

// Eski statik sitenin .html adresleri için: sitede gerçekten var olan sayfaların adresleri (derleme anında content/'ten okunur)
const ICERIK = path.join(process.cwd(), 'content');
const oku = (f) => JSON.parse(fs.readFileSync(path.join(ICERIK, f), 'utf8'));
const URUN_SLUGLARI = oku('urunler.json').products.map((p) => p.slug);
const SAYFA_SLUGLARI = [
  'blog', 'hangi-scooter', 'karsilastirma', 'sss', 'iletisim', 'hakkimizda', 'videos', 'urun-ozellikleri', 'guvenlik', 'gizlilik', 'cerez-politikasi',
  ...URUN_SLUGLARI,
  ...(fs.existsSync(path.join(ICERIK, 'kategoriler.json')) ? oku('kategoriler.json').pages || [] : []).map((k) => k.slug),
  ...oku('rehber/_sira.json').order,
];
const secenek = (liste) => [...new Set(liste)].map((s) => s.replace(/[^a-z0-9-]/gi, '')).filter(Boolean).join('|');

/** @type {import('next').NextConfig} */
const SECURITY = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  // İçerik Güvenlik Politikası önce yalnızca "rapor" modunda: hiçbir şeyi engellemez, tarayıcı konsolunda ihlalleri gösterir.
  // Bir hafta sorunsuz çalışınca anahtar 'Content-Security-Policy' yapılarak zorunlu hâle getirilebilir.
  { key: 'Content-Security-Policy-Report-Only', value: [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.instagram.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.g.doubleclick.net https://www.google.com",
    "frame-src https://www.youtube-nocookie.com https://www.instagram.com https://www.google.com https://maps.google.com",
    'report-uri /api/csp'].join('; ') },
];

export default {
  // Eski WordPress adresleri sonda "/" ile bitiyordu: Google'daki adreslerin aynen kalması için şart
  trailingSlash: true,
  // "/" yönlendirmesini proxy.js yapar: /api/* ve /saglik sonda "/" olmadan çalışır, sayfalar 301 ile "/"lu adrese gider
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  // içerik dosyaları sunucuda çalışma anında okunur
  outputFileTracingIncludes: { '/**': ['./content/**/*'] },
  // Easypanel sunucusunda derleme 1024 MB bellekte kalsın: sayfalar tek işçiyle üretilir. Next 16 varsayılan olarak Turbopack ile derler;
  // webpackMemoryOptimizations yalnız `next build --webpack` ile geçerlidir (yedek olarak duruyor).
  // (Bellek sınırı NODE_OPTIONS ile Dockerfile'da; CI'daki "Easypanel provası" aynı derlemeyi 1024 MB'lık kapta dener.)
  experimental: { cpus: 1, workerThreads: false, webpackMemoryOptimizations: true },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY },
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      // kendi sunucumuzdaki görseller (public/img) değişmez: 1 yıl önbellek
      { source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/img/manifest.json', headers: [{ key: 'Cache-Control', value: 'no-store' }, { key: 'X-Robots-Tag', value: 'noindex' }] },
      { source: '/assets/app.js', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/wp-content/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] },
    ];
  },
  // Eski adresler sunucu içinde yeni karşılıklarına bağlanır (yönlendirme değil). proxy.js'te değil burada: iç yeniden yazım
  // istek adresinden/X-Forwarded-Proto başlığından bağımsızdır (proxy'deki rewrite https iç isteğe dönüp 500 verebiliyordu).
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/api/:ad([^/.]+)\\.php', destination: '/api/:ad' },
        { source: '/favicon.ico', destination: '/assets/favicon.svg' },
      ],
    };
  },
  // Eski WordPress'e özgü ve kaldırılan ürün adresleri → yeni karşılıkları (301). ?p= / ?page_id= kısa linkleri proxy.js içinde.
  async redirects() {
    // eski adresler hem "/"lu hem "/"suz gelebilir (eşleşme katıdır): ikisi için de kural üret; .xml kuralı tek kalır
    const kalici = (source, destination) => (source.endsWith('.xml') ? [source] : [source, source + '/']).map((s) => ({ source: s, destination, statusCode: 301 }));
    return [
      kalici('/feed', '/blog/'), kalici('/comments/feed', '/blog/'), kalici('/page/:n', '/blog/'), kalici('/author/sublue/feed', '/author/sublue/'),
      kalici('/category/:slug/feed', '/category/:slug/'), kalici('/category/:slug/page/:n', '/category/:slug/'),
      kalici('/wp-sitemap-:rest(.*).xml', '/sitemap.xml'), kalici('/videolar', '/videos/'), kalici('/rehber', '/blog/'),
      // satıştan kalkan modeller (Tini, Altivs, Swii) ve yalnızca onlara ait aksesuarlar
      kalici('/tini', '/su-alti-scooter/'), kalici('/altivs', '/su-alti-scooter/'), kalici('/swii-kickboard', '/su-alti-scooter/'),
      kalici('/tini-destek-tutamaci', '/aksesuarlar/'), kalici('/tini-sisme-kickboard', '/aksesuarlar/'), kalici('/paddleboard', '/aksesuarlar/'),
      kalici('/:slug/feed', '/:slug/'),
      // eski statik site: /vapor.html, /urunler/vapor.html → /vapor/ (yalnız var olan sayfalar; olmayan .html adresleri 404 kalır)
      { source: '/index.html', destination: '/', statusCode: 301 },
      { source: `/:slug(${secenek(SAYFA_SLUGLARI)})\\.html`, destination: '/:slug/', statusCode: 301 },
      { source: `/urunler/:slug(${secenek(URUN_SLUGLARI)})\\.html`, destination: '/:slug/', statusCode: 301 },
    ].flat();
  },
};
