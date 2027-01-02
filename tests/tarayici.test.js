/**
 * Tarayıcı testleri (Playwright). Çalıştırma:  npm run test:browser
 * Gereksinim: npx playwright install   (Chromium, Firefox, WebKit/Safari; kurulu olmayan motor atlanır — CHROME=/yol/chrome ile sistem Chrome'u da kullanılabilir)
 * Kontroller: 43 sayfa × 6 genişlik (taşma, JS hatası, header, görünmeyen içerik); 7 cihaz profili (iPhone, Android, iPad, masaüstü);
 * arama, menü, model bulucu, karşılaştırma, SSS, galeri, renk seçimi, form, çerez durumları, localStorage kapalı, JS kapalı,
 * hareket azaltma, açık/kapalı saatleri, 404, canlı fiyatın sayfaya yansıması.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
import { createRequire } from 'node:module';
import { tmp } from './yardimci.mjs';
import { bundle, prerender, server } from './onizleme.mjs';

const require = createRequire(import.meta.url);
let pw = null;
for (const p of [undefined, ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)]) {
  try { pw = require(p ? require.resolve('playwright', { paths: [p] }) : 'playwright'); break; } catch { /* sonraki */ }
}
const { chromium } = pw || {};
const WIDTHS = [320, 390, 768, 1024, 1366, 1920];
const NETERR = /net::|Failed to load resource|ERR_|youtube|instagram|google|ytimg|cdn\.shopify|sublue\.fr|aliyuncs/i;
let app, feedSrv, BASE, browser, PAGES = [];

const skip = !chromium && 'playwright kurulu değil (npm i -D playwright)';

before(async () => {
  if (skip) return;
  // sahte besleme: Vapor Mavi stokta, 1 adet
  const li = '<?xml version="1.0"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>'
    + [[4, 'in stock', 205638.6, 194523, 2], [103, 'in stock', 206750.16, 194523, 1], [104, 'in stock', 206750.16, 200080.8, 1], [102, 'out of stock', 200080.8, 0, 0],
      [2, 'in stock', 83367, 73640.85, 49], [105, 'in stock', 83367, 73640.85, 1], [101, 'in stock', 96427.83, 0, 50], [99, 'in stock', 40016.16, 0, 10],
      [98, 'out of stock', 40016.16, 0, 0], [100, 'out of stock', 40016.16, 0, 0], [1, 'out of stock', 65304.15, 59746.35, 0], [91, 'out of stock', 65304.15, 59746.35, 0],
      [3, 'out of stock', 28900.56, 0, 0], [75, 'in stock', 66693.6, 0, 5], [25, 'in stock', 21675.42, 0, 5], [7, 'in stock', 14450.28, 0, 18]]
      .map(([i, a, p, sp, q]) => `<item><g:id>${i}</g:id><g:availability>${a}</g:availability><g:price>${p} TRY</g:price>${sp ? `<g:sale_price>${sp} TRY</g:sale_price>` : ''}<g:quantity>${q}</g:quantity></item>`).join('') + '</channel></rss>';
  feedSrv = http.createServer((q, s) => { const ok = q.url.includes('local_inventory'); s.writeHead(ok ? 200 : 404); s.end(ok ? li : ''); });
  await new Promise((r) => feedSrv.listen(0, '127.0.0.1', r));
  Object.assign(process.env, { DATA_DIR: tmp(), NO_PRICE_TIMER: '1', FEED_BASE: `http://127.0.0.1:${feedSrv.address().port}` });
  const H = await bundle();
  const dir = path.join(tmp(), 'site');
  const pages = await prerender(H, dir);
  PAGES = Object.keys(pages).filter((p) => p !== '/404').sort();
  app = server(H, pages, dir); await new Promise((r) => app.listen(0, '127.0.0.1', r));
  BASE = 'http://127.0.0.1:' + app.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
});
after(async () => { if (browser) await browser.close(); if (app) app.close(); if (feedSrv) feedSrv.close(); });

test('tüm sayfalar × 6 ekran genişliği', { skip }, async () => {
  const fails = [];
  await Promise.all(WIDTHS.map(async (w) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('sublue_consent', 'necessary'); } catch (e) {} });
    const pg = await ctx.newPage(); let errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !NETERR.test(m.text())) errs.push(m.text()); });
    for (const p of PAGES) {
      errs = [];
      await pg.goto(BASE + p, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(120);
      const ov = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (ov > 1) fails.push(`${w}px ${p}: yatay taşma ${ov}px`);
      if (errs.length) fails.push(`${w}px ${p}: JS hatası ${errs.slice(0, 2)}`);
      const hh = await pg.evaluate(() => (document.querySelector('header') || {}).offsetHeight || 0);
      if (hh > 90) fails.push(`${w}px ${p}: header ${hh}px`);
      // gerçek bir ziyaretçi gibi sayfayı adım adım kaydır; yavaş makinede animasyon gecikirse bir kez daha bak
      await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, document.body.scrollHeight); });
      const hidden = () => pg.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity === '0').length);
      await pg.waitForTimeout(300);
      let hid = await hidden();
      if (hid) {
        // gözden kaçan blok olursa (hızlı kaydırmada gözlemci tetiklenmemiş olabilir) yavaşça bir kez daha kaydır
        await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.5) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
        await pg.waitForTimeout(1200); hid = await hidden();
      }
      if (hid) fails.push(`${w}px ${p}: görünmeyen ${hid} blok`);
    }
    await ctx.close();
  }));
  assert.deepStrictEqual(fails, []);
});

test('etkileşimler', { skip }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } }); const pg = await ctx.newPage(); pg.setDefaultTimeout(6000);
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  // çerezler
  await pg.goto(BASE + '/iletisim/');
  assert.ok(await pg.isVisible('.ck'), 'çerez bannerı görünmeli');
  await pg.click('.ck-nec'); assert.ok(!(await pg.isVisible('.ck')));
  assert.ok(await pg.evaluate(() => !document.querySelector('.map iframe').src), 'gerekli-çerezde harita yüklenmemeli');
  await pg.reload(); assert.ok(!(await pg.isVisible('.ck')), 'tercih hatırlanmalı');
  await pg.click('.ck-open >> nth=0'); await pg.click('.ck-all'); await pg.waitForTimeout(200);
  assert.ok(await pg.evaluate(() => !!document.querySelector('.map iframe').src), 'tümünü kabul sonrası harita yüklenmeli');
  // e-posta koruması
  const src = await (await pg.request.get(BASE + '/iletisim/')).text();
  assert.ok(!src.includes('destek@batiteknoloji.com')); assert.ok((await pg.innerText('body')).includes('destek@batiteknoloji.com'));
  // arama
  await pg.goto(BASE + '/'); await pg.keyboard.press('/'); await pg.waitForTimeout(150);
  assert.ok(await pg.isVisible('.srch')); await pg.keyboard.type('navbow'); await pg.waitForTimeout(200);
  assert.ok((await pg.evaluate(() => document.querySelectorAll('.srch-res a').length)) >= 2);
  await pg.keyboard.type('xqzw'); await pg.waitForTimeout(150); assert.match((await pg.innerText('.srch-res')).toLowerCase(), /bulunamad/);
  await pg.keyboard.press('Escape'); assert.ok(!(await pg.isVisible('.srch')));
  // mega menü hizası
  await pg.click('.dd-btn'); await pg.waitForTimeout(150);
  const tops = await pg.evaluate(() => [...document.querySelectorAll('.mcol')].map((c) => Math.round(c.querySelector('a').getBoundingClientRect().top)));
  assert.strictEqual(new Set(tops).size, 1, 'mega menü hizalı olmalı ' + tops); await pg.keyboard.press('Escape');
  // fare ile menü: düğmeden aşağı inip bir ürüne tıklanabilmeli (aradaki boşlukta kapanmamalı)
  await pg.goto(BASE + '/'); await pg.mouse.move(5, 500);
  const bb = await pg.locator('.dd-btn').boundingBox(); await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await pg.waitForTimeout(150);
  const link = pg.locator('.mega .mcol a:not(.mcat)').first(); const lb = await link.boundingBox();
  await pg.mouse.move(bb.x + bb.width / 2, lb.y + lb.height / 2, { steps: 25 }); await pg.mouse.move(lb.x + 10, lb.y + lb.height / 2, { steps: 25 });
  assert.ok(await link.isVisible(), 'fare aşağı inerken mega menü açık kalmalı');
  const hedef = await link.getAttribute('href'); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForURL('**' + hedef);
  // klavye: Enter açar, Escape kapatır ve odağı düğmeye döndürür
  await pg.mouse.move(5, 600); await pg.waitForTimeout(400);
  await pg.focus('.dd-btn'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
  assert.ok(await pg.isVisible('.mega'), 'Enter ile menü açılmalı');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
  assert.ok(!(await pg.isVisible('.mega')), 'Escape menüyü kapatmalı');
  assert.strictEqual(await pg.$eval('.dd-btn', (e) => e.getAttribute('aria-expanded')), 'false');
  // model seçim testi (/hangi-scooter/)
  await pg.goto(BASE + '/hangi-scooter/');
  for (const v of ['tekne', 'deneyimli', 'hiz', 'hayir', 'pro']) { await pg.click(`.qz-step:not([hidden]) .qz-o[data-v="${v}"]`); await pg.waitForTimeout(80); }
  assert.ok(await pg.isVisible('.qz-res'), 'test sonuç vermeli');
  assert.strictEqual(await pg.$eval('.qz-c.best', (a) => a.getAttribute('href')), '/vapor-pro/', 'tekne + hız + en iyisi → VAPOR Pro');
  await pg.click('.qz-again'); assert.ok(await pg.isVisible('.qz-step[data-i="0"]'));
  // yaş sınırı: çocuk seçilirse yalnız Hagul EZ, aile (14+) seçilirse Navbow/VAPOR serisi çıkmaz
  for (const [kim, izin] of [['cocuk', ['/hagul/']], ['aile', ['/whiteshark-mixpro/', '/sublue-mix/', '/hagul/']]]) {
    await pg.goto(BASE + '/hangi-scooter/');
    for (const v of ['tekne', kim, 'hiz', 'hayir', 'pro']) { await pg.click(`.qz-step:not([hidden]) .qz-o[data-v="${v}"]`); await pg.waitForTimeout(80); }
    const r = await pg.$$eval('.qz-c', (a) => a.map((x) => x.getAttribute('href')));
    assert.ok(r.length && r.every((h) => izin.includes(h)), `${kim}: yaş sınırına uymayan öneri ${r}`);
  }
  // SSS
  await pg.goto(BASE + '/sss/'); await pg.fill('.fq-s', 'batarya'); await pg.waitForTimeout(150);
  assert.ok((await pg.evaluate(() => [...document.querySelectorAll('.faq')].filter((f) => f.offsetParent).length)) >= 1);
  await pg.fill('.fq-s', 'qqqzzz'); await pg.waitForTimeout(150); assert.ok(await pg.isVisible('.fq-none'));
  // ürün sayfası + canlı fiyat
  await pg.goto(BASE + '/vapor/'); await pg.waitForTimeout(1200);
  await pg.click(".vc[data-n='Aqua Mavi']");
  assert.strictEqual(await pg.innerText('.vstock'), '● Stokta', 'canlı beslemedeki stok sayfaya yansımalı');
  assert.match(await pg.innerText('.vqty'), /son 1 adet/i);
  assert.ok(!(await pg.isVisible('.plp')), 'üstü çizili eski fiyat gösterilmemeli');
  await pg.$eval('#main-img', (e) => e.click()); await pg.waitForTimeout(200);
  assert.ok(await pg.isVisible('.lb-x'), 'lightbox açılmalı');
  assert.match(await pg.$eval('.lb img', (e) => e.getAttribute('src') || ''), /^(https:\/\/|\/img\/[0-9a-f]+-\d+\.webp$)/, 'büyütülen görselin adresi geçerli olmalı');
  assert.strictEqual(await pg.evaluate(() => document.activeElement.className), 'lb-x', 'odak lightbox içinde olmalı');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  assert.ok(!(await pg.isVisible('.lb-x')));
  // sekmeler klavyeyle: sağ ok bir sonraki sekmeyi açar ve aria-selected güncellenir
  await pg.focus('.tabbar button.on'); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(80);
  const ikinci = await pg.$eval('.tabbar button:nth-of-type(2)', (e) => e.dataset.t);
  assert.strictEqual(ikinci, 'kullanim', 'ikinci sekme Kullanım Alanları olmalı');
  assert.strictEqual(await pg.$eval('.tabbar button[aria-selected="true"]', (e) => e.dataset.t), ikinci);
  await pg.keyboard.press('ArrowLeft');
  for (const t of await pg.$$('.tabbar button')) { await t.click(); await pg.waitForTimeout(50); }
  await pg.click(".vc[data-n='Dravit Gri']");
  assert.match((await pg.innerText('.vstock')).toLowerCase(), /stokta yok/);
  assert.match(await pg.getAttribute('.vbuy', 'href'), /pmu102/);
  assert.ok(await pg.isVisible('.vnotify'));
  await pg.click('.vnotify button'); await pg.waitForTimeout(100); assert.match((await pg.innerText('.vnotify .nf-msg')).toLowerCase(), /ad/);
  await pg.fill('.vnotify [name=ad]', 'Test Kişi'); await pg.fill('.vnotify [name=tel]', '12345'); await pg.click('.vnotify button');
  assert.match((await pg.innerText('.vnotify .nf-msg')).toLowerCase(), /telefon/);
  await pg.fill('.vnotify [name=tel]', '0532 171 48 64'); await pg.click('.vnotify button');
  assert.match((await pg.innerText('.vnotify .nf-msg')).toLowerCase(), /aydınlatma/);
  await pg.check('.vnotify [name=kvkk]'); await pg.click('.vnotify button'); await pg.waitForTimeout(500);
  assert.match(await pg.innerText('.vnotify .nf-msg'), /Teşekkürler Test/, 'form sunucuya gönderilmeli');
  const al = await pg.evaluate(() => { const b = document.querySelector('.vbox .btns').getBoundingClientRect(), t = document.querySelector('.vbox .trust').getBoundingClientRect(); return [Math.round(b.left - t.left), Math.round(b.right - t.right)]; });
  assert.ok(Math.abs(al[0]) <= 1 && Math.abs(al[1]) <= 1, 'butonlar hizalı olmalı ' + al);
  await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6)); await pg.waitForTimeout(300);
  assert.ok(await pg.isVisible('.sticky-buy'));
  // fotoğrafların altındaki 3 soru: masaüstünde galerinin altında, ilk soru açık, tıklayınca açılıp kapanıyor
  assert.strictEqual(await pg.evaluate(() => document.querySelectorAll('.pfaq details').length), 5);
  const pos = await pg.evaluate(() => { const g = document.querySelector('.gal').getBoundingClientRect(), f = document.querySelector('.pfaq').getBoundingClientRect(); return [Math.round(f.top - g.bottom), Math.round(f.left - g.left)]; });
  assert.ok(pos[0] >= 0 && pos[0] < 60 && Math.abs(pos[1]) <= 1, 'SSS fotoğrafların altında olmalı ' + pos);
  await pg.click('.pfaq details:nth-of-type(2) summary');
  assert.ok(await pg.evaluate(() => document.querySelectorAll('.pfaq details')[1].open), 'soru tıklayınca açılmalı');
  // rehber
  await pg.goto(BASE + '/blog/');
  const nG = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'rehber', '_sira.json'), 'utf8')).order.length;
  assert.strictEqual(await pg.evaluate(() => document.querySelectorAll('.gall .gcard').length), nG, 'tüm rehberler listelenmeli');
  await pg.click(".gch[data-c='yasam']"); await pg.waitForTimeout(100);
  const nH = await pg.evaluate(() => [...document.querySelectorAll('.gall .gcard')].filter((c) => !c.hidden).length);
  assert.ok(nH >= 1 && nH < nG, 'kategori filtresi çalışmalı');
  await pg.goto(BASE + '/su-alti-scooter-akusu-ve-performans/'); await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(300);
  assert.ok((await pg.evaluate(() => parseFloat(document.querySelector('.rprog span').style.width))) > 90);
  assert.strictEqual(await pg.evaluate(() => document.querySelector('a.sbanner').getAttribute('href')), '/su-alti-scooter/', 'yazı altında scooter görseli');
  // video oynatıcı (ürün sayfası)
  await pg.goto(BASE + '/videos/'); await pg.click('.pl-i:nth-child(2)'); await pg.waitForTimeout(200);
  assert.ok(await pg.evaluate(() => !!document.querySelector('.pl-main iframe')), 'video oynatılmalı');
  // eski WordPress kısa linki + 404
  await pg.goto(BASE + '/?p=1437'); assert.strictEqual(new URL(pg.url()).pathname, '/sublue-mix/');
  const r = await pg.goto(BASE + '/olmayan/sayfa/'); assert.strictEqual(r.status(), 404);
  assert.match(await pg.evaluate(() => getComputedStyle(document.querySelector('header')).position), /sticky|fixed/, '404 stilli olmalı');
  assert.deepStrictEqual(errs, []);
  await ctx.close();
  // mobil menü
  const m = await browser.newContext({ viewport: { width: 390, height: 844 } }); const mp = await m.newPage();
  await mp.goto(BASE + '/'); await mp.click('.ck-nec'); await mp.click('.burger'); await mp.waitForTimeout(200);
  assert.ok(await mp.isVisible('.nav a >> text=Blog')); await mp.click('.dd-btn'); await mp.waitForTimeout(150);
  assert.ok(await mp.isVisible('.mega a >> text=Navbow')); await m.close();
});

test('çerez onayı yokken hiçbir dış sunucuya istek gitmez (Google, YouTube, Instagram, Shopify…)', { skip }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } }); const pg = await ctx.newPage();
  const host = new URL(BASE).host; const dis = new Set();
  pg.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== host) dis.add(u.host + u.pathname.slice(0, 40)); });
  for (const p of ['/', '/vapor/', '/sublue-mix/', '/su-alti-scooter-akusu-ve-performans/', '/iletisim/', '/su-alti-scooter/', '/aksesuarlar/', '/hangi-scooter/']) {
    await pg.goto(BASE + p, { waitUntil: 'load' }); await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(400);
  }
  await ctx.close();
  assert.deepStrictEqual([...dis], [], 'onaysız dış istekler');
});

test('zor koşullar: localStorage kapalı, JS kapalı, hareket azaltma, açık/kapalı saatleri', { skip }, async () => {
  let ctx = await browser.newContext(); await ctx.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
  let pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  for (const p of ['/', '/navbow/', '/blog/', '/iletisim/']) { await pg.goto(BASE + p); await pg.waitForTimeout(200); }
  assert.deepStrictEqual(errs, []); await ctx.close();
  ctx = await browser.newContext({ javaScriptEnabled: false }); pg = await ctx.newPage();
  for (const p of ['/', '/vapor/', '/su-alti-scooter-akusu-ve-performans/']) {
    await pg.goto(BASE + p);
    const vis = await pg.evaluate(() => [...document.querySelectorAll('main h2, main h1, .gbody p')].filter((e) => { const s = getComputedStyle(e); return s.opacity !== '0' && s.visibility !== 'hidden' && e.offsetParent; }).length);
    assert.ok(vis >= 3, `JS kapalıyken ${p} içerik görünmeli`);
  }
  await ctx.close();
  ctx = await browser.newContext({ reducedMotion: 'reduce' }); pg = await ctx.newPage(); await pg.goto(BASE + '/'); await ctx.close();
  const cases = [['2026-12-02T07:00:00Z', /açığız/, false], ['2026-12-02T13:30:00Z', /dk içinde/, false], ['2026-12-04T15:00:00Z', /Pazartesi/, true],
    ['2026-12-05T09:00:00Z', /Pazartesi/, true], ['2026-11-30T05:00:00Z', /bugün/, true], ['2026-12-02T06:30:00Z', /bugün 10\.00'da görüşmek üzere/, true], ['2026-12-05T13:54:00Z', /Pazartesi 10\.00'da görüşmek üzere/, true]];
  for (const [iso, exp, closed] of cases) {
    ctx = await browser.newContext();
    await ctx.addInitScript((T) => { const t = new Date(T).getTime(); const D = Date; class F extends D { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } } window.Date = F; }, iso);
    pg = await ctx.newPage(); await pg.goto(BASE + '/'); await pg.waitForTimeout(100);
    const t = await pg.innerText('[data-open]');
    assert.match(t, exp, iso); assert.strictEqual(t.includes('kapalı'), closed, iso);
    await ctx.close();
  }
});

// Gerçek cihaz profilleri: ekran boyutu, piksel yoğunluğu, dokunmatik ve tarayıcı kimliği (user agent) ile
const DEVICES = ['iPhone SE', 'iPhone 15 Pro Max', 'Pixel 7', 'Galaxy S9+', 'iPad Mini', 'iPad Pro 11 landscape', 'Desktop Chrome'];
test('cihaz profilleri: iPhone, Android, iPad, masaüstü — temel akışlar', { skip }, async () => {
  const fails = []; const engines = {};
  // her cihaz kendi tarayıcı motoruyla açılır (iPhone/iPad → WebKit/Safari, Android → Chromium); motor kurulu değilse Chromium
  const engineFor = async (type) => {
    if (!(type in engines)) { try { engines[type] = type === 'chromium' ? browser : await pw[type].launch(); } catch { engines[type] = null; console.log(`# ${type} kurulu değil, Chromium ile test ediliyor (npx playwright install ${type})`); } }
    return engines[type] || browser;
  };
  for (const name of DEVICES) {
    const d = pw.devices[name]; if (!d) { fails.push('profil yok: ' + name); continue; }
    const { defaultBrowserType, ...opts } = d;
    const eng = await engineFor(defaultBrowserType);
    const ctx = await eng.newContext(opts); const pg = await ctx.newPage(); pg.setDefaultTimeout(6000);
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    try {
      await pg.goto(BASE + '/'); await pg.click('.ck-nec');
      const ov = async () => pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (await ov() > 1) fails.push(`${name}: ana sayfa taşıyor`);
      // menü: dar ekranda hamburger, genişte doğrudan
      if (await pg.isVisible('.burger')) { await pg[opts.hasTouch ? 'tap' : 'click']('.burger'); await pg.waitForTimeout(200); }
      await pg[opts.hasTouch ? 'tap' : 'click']('.dd-btn'); await pg.waitForTimeout(200);
      if (!(await pg.isVisible('.mega a >> text=Navbow'))) fails.push(`${name}: menüde ürünler görünmüyor`);
      // ürün sayfası: renk seçimi, fiyat, satın al bağlantısı
      await pg.goto(BASE + '/vapor/'); await pg.waitForTimeout(800);
      await pg[opts.hasTouch ? 'tap' : 'click'](".pd .vc[data-n='Şimşek Sarı']");
      if (!/pmu103/.test(await pg.getAttribute('.pd .vbuy', 'href'))) fails.push(`${name}: renk seçimi satın al bağlantısını değiştirmedi`);
      if (!/TL/.test(await pg.innerText('.pd .pv'))) fails.push(`${name}: fiyat yok`);
      if (await ov() > 1) fails.push(`${name}: ürün sayfası taşıyor`);
      // dokunma hedefleri: satın al / WhatsApp en az 40 px yüksek
      const hb = await pg.evaluate(() => [...document.querySelectorAll('.pd .btns .btn')].map((b) => Math.round(b.getBoundingClientRect().height)));
      if (hb.some((h) => h < 40)) fails.push(`${name}: küçük düğme ${hb}`);
      // alttaki satın alma bölümü ortalı
      const c = await pg.evaluate(() => { const s = document.querySelector('.cta').getBoundingClientRect(), v = document.querySelector('.cta .vchips').getBoundingClientRect(); return Math.round((v.left - s.left) - (s.right - v.right)); });
      if (Math.abs(c) > 2) fails.push(`${name}: alt satın alma bölümü ortalı değil (${c}px)`);
      // rehber ve karşılaştırma tablosu
      await pg.goto(BASE + '/su-alti-scooter-akusu-ve-performans/'); if (await ov() > 1) fails.push(`${name}: rehber taşıyor`);
      await pg.goto(BASE + '/karsilastirma/'); if (await ov() > 1) fails.push(`${name}: karşılaştırma taşıyor`);
      if (errs.length) fails.push(`${name}: JS hatası ${errs.slice(0, 2)}`);
    } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); }
    await ctx.close();
  }
  for (const e of Object.values(engines)) if (e && e !== browser) await e.close();
  assert.deepStrictEqual(fails, []);
});

test('renk/paket seçimi: fotoğraf o renge geçer, telefonda fotoğrafa kaydırır; açılışta kaydırma yok', { skip }, async () => {
  const fails = [];
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'img', 'manifest.json'), 'utf8')).images;
  const paket = { 'Alev Kırmızı ve Yedek Akü Paketi': man['/img/yerel/navbow-alev-kirmizi-yedek-aku.jpg'].id, 'Aktif Yeşil ve Yedek Akü Paketi': man['/img/yerel/navbow-aktif-yesil-yedek-aku.jpg'].id };
  for (const [w, h, tel] of [[390, 844, true], [1440, 900, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('sublue_consent', 'necessary'); } catch (e) {} });
    const pg = await ctx.newPage();
    await pg.goto(BASE + '/navbow/'); await pg.waitForTimeout(1200);
    if (await pg.evaluate(() => scrollY) !== 0) fails.push(`${w}: sayfa açılışında kaydırma yapıldı`);
    for (const n of await pg.$$eval('.pd .vc', (a) => a.map((x) => x.dataset.n))) {
      const sel = `.pd .vc[data-n="${n}"]`;
      await pg.evaluate((s) => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector(s).scrollIntoView({ block: 'center' }); document.documentElement.style.scrollBehavior = ''; }, sel);
      const y0 = await pg.evaluate(() => scrollY);
      await pg.click(sel); await pg.waitForTimeout(1000);
      const r = await pg.evaluate((s) => { const m = document.getElementById('main-img'), c = document.querySelector(s), t = document.querySelectorAll('.thumbs img')[+c.dataset.gi];
        const b = m.getBoundingClientRect(), hb = document.querySelector('.hdr').getBoundingClientRect().bottom;
        return { src: m.getAttribute('src'), want: t && t.dataset.full, top: b.top - hb, bottom: b.bottom, y: scrollY }; }, sel);
      if (!r.want || r.src !== r.want) fails.push(`${w} ${n}: ana fotoğraf seçilen renge geçmedi (${r.src})`);
      if (paket[n] && !r.src.includes(paket[n])) fails.push(`${w} ${n}: yedek bataryalı paket fotoğrafı açılmadı (${r.src})`);
      if (tel && (r.top < -2 || r.bottom > h + 2)) fails.push(`${w} ${n}: telefonda fotoğrafa kaydırılmadı (üst ${Math.round(r.top)}, alt ${Math.round(r.bottom)})`);
      if (!tel && r.y !== y0) fails.push(`${w} ${n}: masaüstünde gereksiz kaydırma (${y0} → ${r.y})`);
    }
    await ctx.close();
  }
  assert.deepStrictEqual(fails, []);
});

test('masaüstü tarayıcı motorları: Firefox ve Safari (WebKit) — sayfalar ve renk seçimi', { skip }, async () => {
  const fails = []; let ran = 0;
  for (const type of ['firefox', 'webkit']) {
    let b; try { b = await pw[type].launch(); } catch { console.log(`# ${type} kurulu değil, atlandı (npx playwright install ${type})`); continue; }
    ran++;
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    for (const p of ['/', '/vapor/', '/su-alti-scooter-akusu-ve-performans/', '/karsilastirma/', '/sss/', '/iletisim/']) {
      await pg.goto(BASE + p); await pg.waitForTimeout(300);
      if (await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 1) fails.push(`${type} ${p}: taşma`);
    }
    await pg.goto(BASE + '/vapor/'); await pg.waitForTimeout(800); await pg.click('.ck-nec');
    await pg.click(".pd .vc[data-n='Dravit Gri']");
    if (!/stokta yok/i.test(await pg.innerText('.pd .vstock'))) fails.push(`${type}: renk seçimi çalışmadı`);
    if (errs.length) fails.push(`${type}: JS hatası ${errs.slice(0, 2)}`);
    await b.close();
  }
  if (!ran) console.log('# Firefox/WebKit bu ortamda yok; GitHub Actions üzerinde çalışır');
  assert.deepStrictEqual(fails, []);
});
