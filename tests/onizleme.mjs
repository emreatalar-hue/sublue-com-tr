#!/usr/bin/env node
// Next.js kurulu olmadan da çalışan test düzeneği:
//   node tests/onizleme.mjs            → .onizleme/site klasörüne tüm sayfaları üretir (statik önizleme)
//   import { harness } from './onizleme.mjs' → testler için sayfa üretici + mini sunucu
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const NODE_PATHS = (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean);
const req = (m) => require(require.resolve(m, { paths: [ROOT, ...NODE_PATHS] }));

export async function bundle() {
  process.chdir(ROOT); // Next.js gibi: içerik proje kökünden okunur
  const esbuild = req('esbuild');
  // Süreç başına ayrı dosya: npm test dosyaları paralel çalışır; ortak dosya yeniden yazılırken
  // başka bir süreç onu yarım/boş okuyup dışa aktarımsız modül alabiliyordu (renderRoute is not a function).
  const out = path.join(ROOT, '.onizleme', `giris-${process.pid}.mjs`);
  const alias = { 'next/script': './tests/shim/next-script.jsx', 'next/navigation': './tests/shim/next-navigation.js', 'next/cache': './tests/shim/next-cache.js', 'next/server': './tests/shim/next-server.js' };
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'tests', 'onizleme-giris.jsx')], outfile: out, bundle: true, platform: 'node', format: 'esm', target: 'node18',
    jsx: 'automatic', loader: { '.js': 'jsx', '.css': 'empty' }, nodePaths: NODE_PATHS, logLevel: 'error', absWorkingDir: ROOT,
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
    plugins: [{ name: 'yollar', setup(b) {
      b.onResolve({ filter: /^@\// }, (a) => b.resolve('./' + a.path.slice(2), { resolveDir: ROOT, kind: a.kind }));
      b.onResolve({ filter: /^next\/(script|navigation|cache|server)$/ }, (a) => b.resolve(alias[a.path], { resolveDir: ROOT, kind: a.kind }));
    } }],
  });
  try { return await import(pathToFileURL(out).href + '?t=' + Date.now()); }
  finally { fs.rmSync(out, { force: true }); }
}

/** Tüm sayfaları üretip bir klasöre yazar (yeni adres yapısı: /urunler/vapor → urunler/vapor/index.html) */
export async function prerender(H, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  const pages = {};
  for (const [p, mod, params] of H.ROUTES) pages[p] = await H.renderRoute(mod, params);
  pages['/404'] = await H.renderNotFound();
  for (const [p, html] of Object.entries(pages)) {
    const f = p === '/404' ? path.join(dir, '404.html') : path.join(dir, p, 'index.html');
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
  }
  fs.cpSync(path.join(ROOT, 'public'), dir, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'app', 'globals.css'), path.join(dir, 'assets', 'style.css'));
  return pages;
}

// next.config.mjs → rewrites().beforeFiles: Next gibi proxy'den sonra, rota/dosya aramasından önce uygulanır.
// Kalıp dili Next'inkinin küçük bir alt kümesi: sabit metin, `\\.` kaçışı ve `:ad` / `:ad(düzenli ifade)` parametreleri.
let RW;
async function yenidenYazimlar() {
  if (RW) return RW;
  const cfg = (await import(pathToFileURL(path.join(ROOT, 'next.config.mjs')).href)).default;
  const r = cfg.rewrites ? await cfg.rewrites() : [];
  const liste = Array.isArray(r) ? r : (r.beforeFiles || []);
  RW = liste.map(({ source, destination }) => {
    let re = '';
    for (let i = 0; i < source.length;) {
      const m = /^:(\w+)(?:\(((?:[^()]|\([^()]*\))*)\))?/.exec(source.slice(i));
      if (m) { re += `(?<${m[1]}>${m[2] || '[^/]+'})`; i += m[0].length; continue; }
      if (source[i] === '\\') { re += source.slice(i, i + 2); i += 2; continue; }
      re += source[i].replace(/[.*+?^${}()|[\]\/]/g, '\\$&'); i++;
    }
    return { re: new RegExp('^' + re + '$'), destination };
  });
  return RW;
}

/** Next.js'in istek akışını taklit eden mini sunucu: middleware → route handler → sayfa / statik dosya */
export function server(H, pages, dir) {
  const types = { '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  return http.createServer(async (nreq, res) => {
    try {
      const chunks = []; for await (const c of nreq) chunks.push(c);
      const body = Buffer.concat(chunks);
      const headers = new Headers();
      for (const [k, v] of Object.entries(nreq.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      headers.set('x-forwarded-for', [nreq.headers['x-forwarded-for'], nreq.socket.remoteAddress].filter(Boolean).join(', '));
      const url = 'http://' + (nreq.headers.host || 'localhost') + nreq.url;
      let request = H.wrapRequest(new Request(url, { method: nreq.method, headers, body: ['GET', 'HEAD'].includes(nreq.method) ? undefined : body }));
      const sendResp = async (r) => { res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); };
      let pathname = new URL(url).pathname;
      if (!/^\/(_next\/|assets\/|favicon)/.test(pathname)) {
        const mw = H.middleware(request);
        if (mw.headers.get('location')) return sendResp(mw);
        const rw = mw.headers.get('x-middleware-rewrite');
        if (rw) { pathname = new URL(rw).pathname; request = H.wrapRequest(new Request(rw, { method: request.method, headers, body: ['GET', 'HEAD'].includes(nreq.method) ? undefined : body })); }
      }
      for (const { re, destination } of await yenidenYazimlar()) {
        const m = re.exec(pathname); if (!m) continue;
        const u = new URL(request.url); u.pathname = destination.replace(/:(\w+)/g, (_, k) => m.groups?.[k] ?? '');
        pathname = u.pathname; request = H.wrapRequest(new Request(u, { method: request.method, headers, body: ['GET', 'HEAD'].includes(nreq.method) ? undefined : body }));
        break;
      }
      const route = { '/api/fiyat': H.Fiyat, '/api/talep': H.Talep, '/api/gorsel': H.Gorsel, '/saglik': H.Saglik }[pathname];
      if (route) {
        const fn = route[nreq.method];
        if (!fn) return sendResp(new Response('İzin verilmeyen yöntem', { status: 405 }));
        return sendResp(await fn(request));
      }
      if (pathname === '/sitemap.xml') {
        const x = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + H.sitemap().map((u) => `<url><loc>${u.url}</loc><lastmod>${u.lastModified}</lastmod></url>`).join('') + '</urlset>';
        return sendResp(new Response(x, { headers: { 'Content-Type': 'application/xml' } }));
      }
      if (pathname === '/robots.txt') {
        const r = H.robots();
        return sendResp(new Response(`User-Agent: ${r.rules.userAgent}\nAllow: ${r.rules.allow}\n${[].concat(r.rules.disallow).map((d) => `Disallow: ${d}`).join('\n')}\n\nSitemap: ${r.sitemap}\n`, { headers: { 'Content-Type': 'text/plain' } }));
      }
      if (pathname === '/manifest.webmanifest') return sendResp(Response.json(H.manifest()));
      const key = pathname.replace(/\/$/, '') || '/';
      if (pages[key]) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(pages[key]); }
      const f = path.join(dir, decodeURIComponent(pathname));
      if (f.startsWith(dir) && fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); return res.end(fs.readFileSync(f)); }
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(pages['/404']);
    } catch (e) { console.error(e); res.writeHead(500); res.end(String(e && e.stack)); }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.env.NO_PRICE_TIMER = '1';
  const H = await bundle();
  const dir = path.join(ROOT, '.onizleme', 'site');
  const pages = await prerender(H, dir);
  console.log('ok', Object.keys(pages).length, 'sayfa →', path.relative(ROOT, dir));
  if (process.argv.includes('--serve')) {
    const port = Number(process.env.PORT || 3100);
    server(H, pages, dir).listen(port, () => console.log('http://127.0.0.1:' + port));
  }
}
