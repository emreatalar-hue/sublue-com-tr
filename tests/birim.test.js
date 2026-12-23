// Birim testleri: fiyat servisi senaryoları, adres çevirici, canlı fiyatın sayfaya yansıması,
// ve üretilen 43 sayfada statik kontroller (kırık link/anchor, tekrar eden id, h1, alt, JSON-LD, sitemap)
import { test, before } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { createPriceService, parseFeed } from '../lib/fiyat.js';
import { smtpSend } from '../lib/mail.js';
import { createImageWatch } from '../lib/gorsel.js';
import { B, ROOT, tmp, feeds, fakeFetch, smtpServer } from './yardimci.mjs';
import { bundle, prerender } from './onizleme.mjs';

process.env.NO_PRICE_TIMER = '1';
process.env.DATA_DIR = tmp();
let H, URLS;
before(async () => { H = await bundle(); URLS = (await import('../lib/site.js')).priceUrls(); });

const mkSvc = (dir, map, extra = {}) => createPriceService({ base: B, urls: URLS, dataDir: dir, fetchImpl: fakeFetch(map), ...extra });
const both = (f) => ({ '/xml-cikti/google_local_inventory': f.li, '/xml-cikti/google_merchant2': f.m2 });

// =============== fiyat servisi
test('besleme ayrıştırma: CDATA, varlık kodları, yorumlar', () => {
  const r = parseFeed('<?xml version="1.0"?><!-- a --><rss version="2.0" xmlns:g="x"><channel><item><g:id>7</g:id><g:title><![CDATA[A & B]]></g:title><g:link>https://x/y?a=1&amp;b=2</g:link></item></channel></rss>');
  assert.deepStrictEqual(r, [{ id: '7', title: 'A & B', link: 'https://x/y?a=1&b=2' }]);
  assert.strictEqual(parseFeed('<html>hata sayfası</html>'), null);
});

test('normal: 16/16 ürün, liste fiyatı, adet, link', async () => {
  const r = await mkSvc(tmp(), both(feeds())).refresh();
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.fresh, true);
  assert.strictEqual(Object.keys(r.body.items).length, 17);
  assert.deepStrictEqual(r.body.items.pmu4, { price: 194523, list: 205638.6, stock: true, qty: 2, url: B + '/sublue-vapor-su-alti-deniz-scooter-pmu4' });
  assert.deepStrictEqual(r.body.items.pmu104, { price: 200080.8, list: 206750.16, stock: true, qty: 1, url: B + '/sublue-vapor-su-alti-deniz-scooter-mavi-pmu104' });
  assert.strictEqual(r.body.items.pmu99.list, null);
});

test('local_inventory çökerse merchant2 ile devam', async () => {
  const svc = mkSvc(tmp(), { '/xml-cikti/google_merchant2': feeds().m2 });
  const r = await svc.refresh();
  assert.strictEqual(r.body.fresh, true); assert.strictEqual(Object.keys(r.body.items).length, 17);
  assert.strictEqual(r.body.items.pmu4.qty, null);
  assert.match(svc.report(), /google_local_inventory okunamadı/);
});

test('%50 üstü fiyat sapması reddedilir, onayla ile kabul edilir', async () => {
  const d = tmp();
  await mkSvc(d, both(feeds())).refresh();
  const sent = []; const svc = mkSvc(d, both(feeds((r) => { r[99][1] = 4001.61; return r; })), { mailer: { send: async (s, t) => { sent.push(t); } } });
  const r = await svc.refresh();
  assert.strictEqual(r.body.items.pmu99.price, 40016.16, 'eski fiyat korunmalı');
  assert.match(svc.report(), /pmu99: 40016.16 → 4001.61/);
  assert.ok(sent.some((t) => /Şüpheli fiyat/.test(t)));
  assert.strictEqual((await svc.refresh({ approveJumps: true })).body.items.pmu99.price, 4001.61);
});

test('yeni SUBLUE ürünü/rengi tespit edilir, e-posta günde 1 kez', async () => {
  const f = feeds((r) => { r[106] = ['in stock', 206750.16, 194523, 3, 'Sublue Vapor Su Altı Deniz Scooter BEYAZ', 'sublue-vapor-beyaz-pmu106']; return r; });
  const sent = []; const svc = mkSvc(tmp(), both(f), { mailer: { send: async (s, t) => { sent.push(t); } } });
  await svc.refresh(); await svc.refresh();
  assert.match(svc.report(), /pmu106 — Sublue Vapor Su Altı Deniz Scooter BEYAZ/);
  assert.strictEqual(sent.filter((t) => /renk\/paket/.test(t)).length, 1);
  assert.strictEqual(svc.cached().extra.pmu106.title, 'Sublue Vapor Su Altı Deniz Scooter BEYAZ', 'yeni ürün sitede kullanılmak üzere saklanır');
  assert.ok(!/Başka Marka/.test(svc.report()));
});

test('beslemeden kaybolan ürün: eski fiyat kalır, stok yok', async () => {
  const d = tmp();
  await mkSvc(d, both(feeds())).refresh();
  const svc = mkSvc(d, both(feeds((r) => { delete r[99]; return r; })));
  const r = await svc.refresh();
  assert.strictEqual(r.body.items.pmu99.stock, false); assert.strictEqual(r.body.items.pmu99.stale, true);
});

test('başka siteye giden ürün adresi kullanılmaz', async () => {
  const f = feeds((r) => { r[2][5] = 'sublue-navbow-yeni-adres-pmu2'; return r; });
  const r = await mkSvc(tmp(), { ...both(f), '/xml-cikti/google_merchant2': f.m2.replace(`${B}/sublue-navbow-yeni-adres-pmu2`, 'https://kotu-site.com/x') }).refresh();
  assert.strictEqual(r.body.items.pmu2.url, B + '/sublue-navbow-su-alti-sea-scooter-pmu2');
});

test('beslemeler yoksa ürün sayfasından okunur', async () => {
  const page = (price, stock) => `<html><meta property="product:price:amount" content="${price}" />${'x'.repeat(300)}${stock ? '<a id="sepete_ekle_buton">' : '<div class="urun_stok_yok">'}</html>`;
  const map = {}; for (const [id, u] of Object.entries(URLS)) map[u.replace(B, '')] = page(1000 + Number(id.slice(3)), id !== 'pmu98');
  const r = await mkSvc(tmp(), map).refresh();
  assert.strictEqual(Object.keys(r.body.items).length, 17);
  assert.strictEqual(r.body.items.pmu98.stock, false); assert.strictEqual(r.body.items.pmu4.price, 1004);
});

test('tüm kaynaklar kapalı: önbellek korunur, yoksa 503; 6 saat sonra uyarı', async () => {
  const d = tmp(); let t = Date.now();
  await mkSvc(d, both(feeds()), { now: () => t }).refresh();
  const r = await mkSvc(d, {}).refresh();
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.fresh, false);
  assert.strictEqual((await mkSvc(tmp(), {}).refresh()).status, 503);
  const sent = []; t += 7 * 3600e3;
  await mkSvc(d, {}, { now: () => t, mailer: { send: async (s, x) => { sent.push(x); } } }).refresh();
  assert.ok(sent.some((x) => /6 saati aşkın/.test(x)));
});

test('aynı anda gelen istekler tek güncelleme yapar; cached() ağa çıkmaz', async () => {
  const f = fakeFetch(both(feeds())); let calls = 0;
  const svc = createPriceService({ base: B, urls: URLS, dataDir: tmp(), fetchImpl: async (u, o) => { calls++; await new Promise((r) => setTimeout(r, 30)); return f(u, o); } });
  assert.strictEqual(svc.cached(), null);
  await Promise.all([svc.current(), svc.current(), svc.current()]);
  assert.strictEqual(calls, 2);
  await svc.current(); assert.strictEqual(calls, 2);
  assert.strictEqual(svc.cached().items.pmu104.price, 200080.8); assert.strictEqual(calls, 2);
});

test('SMTP: doğru şifre gönderir, yanlış şifre hata verir', async () => {
  const mails = []; const s = smtpServer(mails); await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const cfg = { host: '127.0.0.1', port: s.address().port, plain: true, user: 'k' };
  await smtpSend({ ...cfg, pass: 'sifre' }, { from: 'a@b.c', to: 'd@e.f', subject: 'Konu ş', text: 'Merhaba' });
  assert.match(mails[0], /Merhaba/);
  await assert.rejects(smtpSend({ ...cfg, pass: 'yanlis' }, { from: 'a@b.c', to: 'd@e.f', subject: 's', text: 't' }), /SMTP/);
  s.close();
});

// =============== içerik katmanı
test('eski .html bağlantıları temiz adreslere çevrilir', async () => {
  const { cleanHref } = await import('../lib/site.js');
  const cases = [['gizlilik.html', '', '/gizlilik/'], ['../index.html#vapor', 'x/', '/#vapor'], ['cerez-politikasi.html#a', '', '/cerez-politikasi/#a'],
    ['https://a.com/x.html', '', 'https://a.com/x.html'], ['#b2', '', '#b2'], ['tel:123', '', 'tel:123'], ['/vapor/', '', '/vapor/']];
  for (const [h, d, want] of cases) assert.strictEqual(cleanHref(h, d), want, h);
});

test('canlı fiyat sayfaya yansır: önbellekteki fiyat/stok ürün sayfasında görünür', async () => {
  const { services } = await import('../lib/sunucu.js');
  const dir = services().DATA;
  const items = { pmu104: { price: 123456.78, list: null, stock: false, qty: 0, url: B + '/sublue-vapor-su-alti-deniz-scooter-mavi-pmu104' },
    pmu4: { price: 111111, list: 150000, stock: true, qty: 3, url: B + '/sublue-vapor-su-alti-deniz-scooter-pmu4' } };
  fs.writeFileSync(path.join(dir, 'fiyat.json'), JSON.stringify({ updated: '02.12.2026 15:30', fresh: true, items }));
  const html = await H.renderRoute(H.Kok, { slug: 'vapor' });
  assert.match(html, /data-pmu="pmu104"[^>]*data-s="0"[^>]*data-p="123\.456,78 TL"/, 'Mavi: yeni fiyat ve stok yok');
  assert.match(html, /<span class="pv" data-pmu="pmu4">111\.111,00 TL<\/span>/, 'seçili renk yeni fiyat');
  // üstü çizili fiyat / indirim yüzdesi gösterilmez (fiyat geçmişi tutulmadan yasal değil)
  assert.doesNotMatch(html, /<span class="pdisc">%\d/);
  assert.match(html, /02\.12\.2026 15:30/, 'fiyat tarihi');
  fs.rmSync(path.join(dir, 'fiyat.json'));
});

test('statik kontroller: tüm sayfalar, kırık link/anchor yok, tek h1, alt, JSON-LD, sitemap', async () => {
  const OUT = path.join(ROOT, '.onizleme', 'test-statik');
  const pages = await prerender(H, OUT);
  const errs = []; const ids = {};
  for (const [p, src] of Object.entries(pages)) {
    const idl = [...src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); ids[p] = new Set(idl);
    const dup = idl.filter((x, i) => idl.indexOf(x) !== i); if (dup.length) errs.push(`${p}: tekrar eden id ${dup}`);
    for (const bad of ['None</', '${', 'undefined', 'NaN', '[object Object]']) if (src.includes(bad)) errs.push(`${p}: kalıntı '${bad}'`);
    if (/href="(?!https?:)[^"]*\.html"/.test(src)) errs.push(`${p}: eski .html iç bağlantısı`);
    const h1 = (src.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) errs.push(`${p}: h1 sayısı ${h1}`);
    if (!/<title>[^<]+<\/title>/.test(src)) errs.push(`${p}: title yok`);
    const d = (src.match(/<meta name="description" content="([^"]*)"/) || [])[1] || ''; if (d.length < 50) errs.push(`${p}: description kısa`);
    if (p !== '/404' && !src.includes(`<link rel="canonical" href="https://sublue.com.tr${p === '/' ? '/' : p + '/'}">`)) errs.push(`${p}: canonical yok/yanlış`);
    for (const im of src.match(/<img\b[^>]*>/g) || []) if (!/\salt="/.test(im)) errs.push(`${p}: alt'sız img`);
    for (const m of src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { errs.push(`${p}: JSON-LD bozuk`); } }
  }
  let n = 0;
  // /wp-content/…: eski WordPress dosyaları; scripts/wp-varliklari.json listesindekileri iş akışı sunucuya indirir
  const WP = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'wp-varliklari.json'), 'utf8')));
  const statics = (u) => fs.existsSync(path.join(OUT, u)) || WP.has(u);
  for (const [p, src] of Object.entries(pages)) {
    for (const m of src.matchAll(/\s(?:href|src|action)="([^"]+)"/g)) {
      const u = m[1].replace(/&amp;/g, '&');
      if (/^(https?:|mailto:|tel:|javascript:|data:)/.test(u)) continue;
      n++;
      if (!u.startsWith('/') && !u.startsWith('#')) { errs.push(`${p}: göreli link ${u}`); continue; }
      if (m[0].includes('href') && /^\/[^?#]*[^/?#]$/.test(u) && !/\.[a-z0-9]{2,5}$/i.test(u.split(/[?#]/)[0]) && !u.startsWith('/api/') && u !== '/manifest.webmanifest') errs.push(`${p}: sonda "/" olmayan iç bağlantı ${u}`);
      const [pp0, frag] = u.split('#'); const pp = pp0.split('?')[0]; const tgt = pp === '' ? p : (pp.replace(/\/$/, '') || '/');
      if (['/api/talep', '/manifest.webmanifest'].includes(tgt)) continue;
      if (!pages[tgt] && !statics(tgt)) { errs.push(`${p}: kırık link ${u}`); continue; }
      if (frag && pages[tgt] && !ids[tgt].has(frag)) errs.push(`${p}: anchor yok ${u}`);
    }
  }
  for (const u of H.sitemap()) { const pth = new URL(u.url).pathname; if (!pages[pth.replace(/(.)\/$/, '$1')]) errs.push('sitemap: sayfa yok ' + pth); }
  fs.rmSync(OUT, { recursive: true, force: true });
  // yeni rehber yazısı eklendikçe sayfa sayısı artar (otomatik görev testleri bozmasın)
  // NOT_SOLD (sitemap dışı bırakılan ürünler) şu an boş; NOINDEX_PAGES: açık (200) ama "noindex, follow", sitemap dışı ince sayfalar
  const { NOT_SOLD, NOINDEX_PAGES } = await import('../lib/site.js');
  const smp = new Set(H.sitemap().map((u) => new URL(u.url).pathname));
  for (const p of NOINDEX_PAGES) {
    const src = pages[p.replace(/(.)\/$/, '$1')];
    assert.ok(src, 'noindex sayfası açık olmalı: ' + p);
    assert.match(src, /<meta name="robots" content="noindex, follow">/, p);
    assert.ok(!smp.has(p), 'noindex sayfası sitemap dışında olmalı: ' + p);
  }
  for (const [p, src] of Object.entries(pages)) if (/name="robots" content="noindex/.test(src) && p !== '/404') assert.ok(NOINDEX_PAGES.has(p + '/'), 'beklenmeyen noindex: ' + p);
  assert.strictEqual(Object.keys(pages).length, H.sitemap().length + 1 + NOT_SOLD.size + NOINDEX_PAGES.size, 'sitemap + 404 + bilgi sayfaları + noindex sayfalar');
  // görsel sitemap: ürünlerde 1-5 mutlak, kendi sunucumuzdaki görsel
  const { SLUGS } = await import('../lib/site.js');
  for (const u of H.sitemap()) for (const im of u.images || []) assert.match(im, /^https:\/\/sublue\.com\.tr\/(img|wp-content)\//, u.url);
  for (const s of SLUGS) { const e = H.sitemap().find((u) => u.url.endsWith(`/${s}/`)); assert.ok(e && e.images && e.images.length >= 1 && e.images.length <= 5, 'ürün görseli: ' + s); }
  assert.ok(Object.keys(pages).length >= 50);
  assert.ok(n > 2000, 'iç link sayısı ' + n);
  assert.deepStrictEqual(errs, []);
});

// =============== görsel bakımı
const imgFetch = (map, store) => async (url, o = {}) => {
  if (url.includes('/products.json')) return { ok: true, status: 200, json: async () => (url.includes('page=1') ? store() : { products: [] }) };
  const st = typeof map[url] === 'function' ? map[url]() : (map[url] ?? 200);
  if (st === 'ag') throw new Error('ağ hatası');
  return { ok: st < 400, status: st, body: null };
};
const storeOf = (imgs) => () => ({ products: [{ handle: 'vapor', title: 'VAPOR', images: imgs.map(([n, w]) => ({ src: `https://cdn.shopify.com/x/${n}?v=1`, width: w, height: w })) }] });

test('görsel bakımı: kırık adres 2 kontrolde gizlenir, ağ hatası alarm vermez, geri gelince açılır', async () => {
  const st = { 'https://a/1.jpg': 200, 'https://a/2.jpg': 404, 'https://a/3.jpg': 'ag' };
  const sent = []; const w = createImageWatch({ dataDir: tmp(), handles: {}, mailer: { send: async (s) => sent.push(s) }, fetchImpl: imgFetch(st, () => ({ products: [] })) });
  const urls = Object.keys(st);
  await w.run(urls); assert.strictEqual(w.broken().size, 0, 'tek 404 yetmez');
  await w.run(urls); assert.deepStrictEqual([...w.broken()], ['https://a/2.jpg']);
  assert.strictEqual(sent.filter((x) => /kaldırılmış/.test(x)).length, 1);
  st['https://a/2.jpg'] = 'ag'; await w.run(urls); assert.ok(w.broken().has('https://a/2.jpg'), 'ağ hatasında durum korunur');
  st['https://a/2.jpg'] = 200; await w.run(urls); assert.strictEqual(w.broken().size, 0, 'geri gelen görsel yeniden gösterilir');
});

test('görsel bakımı: resmi mağazadaki yeni yüksek çözünürlüklü fotoğraflar bildirilir (bir kez)', async () => {
  let imgs = [['a.jpg', 3000], ['b.jpg', 3000]];
  const sent = []; const d = tmp();
  const w = createImageWatch({ dataDir: d, handles: { vapor: 'vapor' }, mailer: { send: async (s, t) => sent.push(s + '\n' + t) }, fetchImpl: imgFetch({}, () => storeOf(imgs)()) });
  await w.run(['https://cdn.shopify.com/x/a.jpg?width=1600']);
  assert.strictEqual(sent.length, 0, 'ilk tarama yalnızca kaydeder');
  imgs = [...imgs, ['yeni.jpg', 5000], ['kucuk.jpg', 800]];
  await w.run(['https://cdn.shopify.com/x/a.jpg?width=1600']);
  const m = sent.find((x) => /yeni fotoğraf/.test(x));
  assert.ok(m && m.includes('yeni.jpg') && !m.includes('kucuk.jpg') && !m.includes('b.jpg'), m);
  assert.match(w.report(), /vapor: https:\/\/cdn\.shopify\.com\/x\/yeni\.jpg/);
  // siteye eklenince listeden düşer
  await w.run(['https://cdn.shopify.com/x/a.jpg?width=1600', 'https://cdn.shopify.com/x/yeni.jpg?width=1600']);
  assert.ok(!/yeni\.jpg/.test(w.report()));
});

test('kırık görsel sitede gizlenir, kart ilk sağlam fotoğrafa düşer', async () => {
  const { catalog, src, isLocal } = await import('../lib/site.js');
  const base = catalog(null);
  const v = base.PM.vapor;
  const c = catalog(null, new Set([src(v.card), src(v.imgs[0])]));
  // kendi sunucumuza alınmış görsel, kaynağı silinse de gösterilir; alınmamış olan gizlenir
  const kalan = v.imgs.filter((u) => isLocal(u) || (u !== v.card && u !== v.imgs[0]));
  assert.deepStrictEqual(c.PM.vapor.imgs, kalan);
  assert.strictEqual(c.PM.vapor.card, isLocal(v.card) ? v.card : kalan[0]);
  assert.strictEqual(catalog(null).PM.vapor.imgs.length, v.imgs.length, 'kırık yoksa dokunulmaz');
});

test('beslemeye yeni eklenen SUBLUE renk/paketi ilgili ürüne otomatik eklenir, tek başına aksesuar eklenmez', async () => {
  const { autoVariants, catalog } = await import('../lib/site.js');
  const u = (s) => 'https://www.sualtiscooter.com/' + s;
  const extra = {
    pmu901: { title: 'Sublue Navbow Su Altı Sea Scooter MAVİ + Yedek Akü Seti', price: 96000, stock: true, url: u('navbow-mavi-set-pmu901') },
    pmu902: { title: 'Sublue Navbow+ Su Altı Sea Scooter', price: 99000, stock: true, url: u('navbow-plus-pmu902') },
    pmu903: { title: 'Sublue Navbow+ Yedek Akü', price: 25000, stock: true, url: u('navbow-plus-aku-pmu903') },
    pmu904: { title: 'Sublue Vapor Pro Su Altı Deniz Scooter', price: 250000, stock: true, url: u('vapor-pro-pmu904') },
    pmu905: { title: 'Sublue WhiteShark Mix Pembe Su Altı Deniz Scooter', price: 40000, stock: true, url: u('mix-pembe-pmu905') },
    pmu906: { title: 'Sublue Navbow Su Altı Scooter', price: 70000, stock: true, url: 'https://kotu.example/pmu906' },
  };
  const a = autoVariants(extra);
  assert.deepStrictEqual(a.navbow.map((v) => [v.pmu, v.n]), [['pmu901', 'Mavi + Yedek Akü Seti']]);
  assert.deepStrictEqual(a['navbow-plus'].map((v) => v.pmu), ['pmu902'], 'Navbow+ ayrı ürün; yedek akü aksesuar sayılmaz');
  assert.deepStrictEqual(a['vapor-pro'].map((v) => v.pmu), ['pmu904']);
  assert.deepStrictEqual(a['sublue-mix'].map((v) => v.n), ['Pembe']);
  assert.ok(!Object.values(a).flat().some((v) => v.pmu === 'pmu906'), 'başka alan adındaki bağlantı alınmaz');
  const c = catalog({ updated: 'x', items: {}, extra });
  assert.ok(c.VARIANTS['vapor-pro'] && c.isIn(c.PM['vapor-pro']), 'variantı olmayan ürün beslemede çıkınca satın alınabilir olur');
  assert.ok(!c.isIn(c.PM['navbow-plus']) && c.PRODUCTS.some((p) => p.slug === 'navbow-plus'), 'satın alma kutusu olmayan ürün (notSold) listelenir ama beslemede çıksa da satın alınamaz');
  assert.ok(c.VARIANTS.navbow.some((v) => v.pmu === 'pmu901'));
});

// =============== rehber yazısı → ürün eşleştirme
test('yazıda geçen ürünler: ad, ek, uzun ad önceliği, bağlantı, aksesuar hariç', async () => {
  const { guideProducts: gp, GUIDES, productGuides } = await import('../lib/site.js');
  const eq = (html, exp, rel) => assert.deepStrictEqual(gp(`<p>${html}</p>`, rel), exp, html);
  eq('SUBLUE VAPOR Pro ile dalış', ['vapor-pro']);
  eq("VAPOR'un bataryası", ['vapor']);
  eq('VAPOR Pro&#x27;nun hızı', ['vapor-pro']);
  eq('Navbow+ ile', ['navbow-plus']);
  eq("Navbow'un menzili", ['navbow']);
  eq('Navbowx ve Vaporlar', []);
  eq('WhiteShark MixPro ailesi', ['whiteshark-mixpro']);
  eq('Mix ve MixPro', ['whiteshark-mixpro', 'sublue-mix']);
  eq('BN Pro havuzda', ['bluenexus-pro']);
  eq('BlueNexus Pro ve BlueNexus', ['bluenexus-pro', 'bluenexus']);
  eq('<b>H1+</b> kılıfı ile çekim', ['h1-plus-waterproof']);
  eq('<h1>Başlık</h1> H1 etiketi', []);
  eq('Su Geçirmez Sırt Çantası ve Hızlı Şarj Cihazı', []);
  eq('<a href="/hagul/">çocuk modeli</a>', ['hagul']);
  eq('<a href="/su-gecirmez-canta/#renk">çanta</a>', ['su-gecirmez-canta']);
  eq('metin', ['navbow'], ['navbow', 'yok-boyle-urun']);
  for (const g of GUIDES) for (const s of g.related) assert.ok(g.products.includes(s), g.slug + ' ' + s);
  const pg = productGuides('navbow');
  const firstNon = pg.findIndex((g) => !g.related.includes('navbow'));
  assert.ok(firstNon === -1 || pg.slice(firstNon).every((g) => !g.related.includes('navbow')), 'related önce');
});
