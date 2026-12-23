// Test düzeneği girişi: Next.js'in sayfa/metadata/route sözleşmesini taklit ederek tüm sayfaları gerçek React ile üretir.
import { renderToString } from 'react-dom/server';
import RootLayout, { metadata as rootMeta, viewport } from '../app/layout.jsx';
import * as Home from '../app/page.jsx';
import * as Kok from '../app/[slug]/page.jsx';
import * as BlogKat from '../app/category/[slug]/page.jsx';
import * as Hakk from '../app/hakkimizda/page.jsx';
import * as Guv from '../app/guvenlik/page.jsx';
import * as Ozl from '../app/urun-ozellikleri/page.jsx';
import * as Vid from '../app/videos/page.jsx';
import * as Yazar from '../app/author/sublue/page.jsx';
import * as Test from '../app/hangi-scooter/page.jsx';
import * as Kars from '../app/karsilastirma/page.jsx';
import * as Sss from '../app/sss/page.jsx';
import * as Ilet from '../app/iletisim/page.jsx';
import * as Giz from '../app/gizlilik/page.jsx';
import * as Cerez from '../app/cerez-politikasi/page.jsx';
import * as Blog from '../app/blog/page.jsx';
import * as NF from '../app/not-found.jsx';
import sitemap from '../app/sitemap.js';
import robots from '../app/robots.js';
import manifest from '../app/manifest.js';
import * as Fiyat from '../app/api/fiyat/route.js';
import * as Talep from '../app/api/talep/route.js';
import * as Saglik from '../app/saglik/route.js';
import * as Gorsel from '../app/api/gorsel/route.js';
import { proxy as middleware, config as mwConfig } from '../proxy.js';
import { wrapRequest } from './shim/next-server.js';
import { calls as revalidateCalls } from './shim/next-cache.js';
import { register } from '../instrumentation.js';

export const ROUTES = [
  ['/', Home, {}], ['/karsilastirma', Kars, {}], ['/sss', Sss, {}], ['/iletisim', Ilet, {}],
  ['/gizlilik', Giz, {}], ['/cerez-politikasi', Cerez, {}], ['/blog', Blog, {}], ['/hakkimizda', Hakk, {}], ['/guvenlik', Guv, {}],
  ['/urun-ozellikleri', Ozl, {}], ['/videos', Vid, {}], ['/author/sublue', Yazar, {}], ['/hangi-scooter', Test, {}],
  ...Kok.generateStaticParams().map((p) => [`/${p.slug}`, Kok, p]),
  ...BlogKat.generateStaticParams().map((p) => [`/category/${p.slug}`, BlogKat, p]),
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function headTags(m) {
  const t = [];
  t.push(`<meta charset="utf-8">`, `<meta name="viewport" content="width=${viewport.width}, initial-scale=${viewport.initialScale}">`);
  if (m.title) t.push(`<title>${esc(m.title.absolute || m.title)}</title>`);
  if (m.description) t.push(`<meta name="description" content="${esc(m.description)}">`);
  if (m.robots && m.robots.index === false) t.push(`<meta name="robots" content="noindex${m.robots.follow ? ', follow' : ''}">`);
  if (m.alternates && m.alternates.canonical) t.push(`<link rel="canonical" href="${esc(m.alternates.canonical)}">`);
  const og = m.openGraph;
  if (og) {
    for (const [k, v] of [['og:type', og.type], ['og:site_name', og.siteName], ['og:title', og.title], ['og:description', og.description], ['og:url', og.url], ['og:locale', og.locale]]) t.push(`<meta property="${k}" content="${esc(v)}">`);
    for (const i of og.images || []) {
      const o = typeof i === 'string' ? { url: i } : i;
      t.push(`<meta property="og:image" content="${esc(o.url)}">`);
      if (o.width) t.push(`<meta property="og:image:width" content="${o.width}">`);
      if (o.height) t.push(`<meta property="og:image:height" content="${o.height}">`);
      if (o.alt) t.push(`<meta property="og:image:alt" content="${esc(o.alt)}">`);
    }
  }
  if (m.twitter) t.push(`<meta name="twitter:card" content="${m.twitter.card}">`);
  t.push(`<meta name="theme-color" content="${viewport.themeColor}">`);
  for (const i of rootMeta.icons.icon) t.push(`<link rel="icon" href="${i.url}" type="${i.type}">`);
  t.push(`<link rel="apple-touch-icon" href="${rootMeta.icons.apple}">`, `<link rel="manifest" href="${rootMeta.manifest}">`, '<link rel="stylesheet" href="/assets/style.css">');
  return t.join('\n');
}

export async function renderRoute(mod, params, { notFoundPage = false } = {}) {
  const P = { params: Promise.resolve(params) };
  const m = { ...(mod.metadata || (mod.generateMetadata ? await mod.generateMetadata(P) : {})) };
  const el = await mod.default(P);
  const html = renderToString(<RootLayout>{el}</RootLayout>);
  return '<!DOCTYPE html>' + html.replace('<head>', '<head>' + headTags(m));
}

export async function renderNotFound() { return renderRoute(NF, {}); }

export { sitemap, robots, manifest, Fiyat, Talep, Saglik, Gorsel, middleware, mwConfig, wrapRequest, revalidateCalls, register, Kok };
