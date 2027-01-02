/**
 * Canlı fiyat & stok servisi
 * Kaynak sırası: google_local_inventory → google_merchant2 → ürün sayfaları → son önbellek.
 * Kontroller: fiyat aralığı, %50'den büyük ani sapmaların reddi, beslemede olmayan ürünler "stok yok".
 * Uyarılar (konu başına günde 1 e-posta): kaynaklar 6 saattir okunamıyor, yeni SUBLUE ürünü, ürün kayboldu, şüpheli fiyat.
 */
import fs from 'node:fs';
import path from 'node:path';

const TTL_MS = 30 * 60 * 1000;
const MIN_PRICE = 500, MAX_PRICE = 2000000, MAX_JUMP = 0.5;

const cp = (n) => { try { return String.fromCodePoint(n); } catch { return ''; } }; // bozuk karakter kodu tüm yenilemeyi durdurmasın
// Yarım yazılmış dosya okunmasın: önce geçici dosyaya yaz, sonra tek adımda yerine taşı
const writeAtomic = (f, s) => { fs.writeFileSync(f + '.tmp', s); fs.renameSync(f + '.tmp', f); };
function decodeEntities(s) {
  return String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => cp(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => cp(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/** Google Merchant RSS beslemesindeki <item> kayıtlarını {id, title, link, price, sale_price, availability, quantity} olarak döndürür */
function parseFeed(xml) {
  if (typeof xml !== 'string' || !/<rss[\s>]/.test(xml) || !/<channel[\s>]/.test(xml)) return null;
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = {};
    for (const t of m[1].matchAll(/<g:([a-z_]+)>([\s\S]*?)<\/g:\1>/g)) it[t[1]] = decodeEntities(t[2]).trim();
    if (it.id) items.push(it);
  }
  return items;
}

const money = (s) => { const m = String(s || '').replace(',', '.').match(/([0-9]+(?:\.[0-9]+)?)/); return m ? parseFloat(m[1]) : null; };
const inStock = (a) => ['in stock', 'in_stock'].includes(String(a || '').trim().toLowerCase());

function createPriceService(opts) {
  const { base = 'https://www.sualtiscooter.com', urls, dataDir, mailer = null, log = () => {}, fetchImpl = globalThis.fetch, now = () => Date.now() } = opts;
  const cacheFile = path.join(dataDir, 'fiyat.json');
  const stateFile = path.join(dataDir, 'fiyat_durum.json');
  fs.mkdirSync(dataDir, { recursive: true });
  const want = Object.keys(urls);
  let inflight = null, failAt = 0;

  const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

  async function get(url, timeoutMs = 15000) {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const r = await fetchImpl(url, { signal: ac.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SublueTurkiyePriceBot/3.0; +https://sublue.com.tr)' } });
      if (!r.ok) return null;
      const buf = Buffer.from(await r.arrayBuffer());
      return buf.length > 200 ? buf : null;
    } catch { return null; } finally { clearTimeout(t); }
  }

  function istanbulStamp(ms) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
  }

  async function refresh({ approveJumps = false } = {}) {
    const errors = [], rejected = [], unknown = [], sources = [];
    const prev = readJson(cacheFile, { items: {} }).items || {};
    const found = {};

    const li = await get(base + '/xml-cikti/google_local_inventory');
    const liItems = li && parseFeed(li.toString('utf8'));
    if (liItems) {
      for (const g of liItems) {
        const p = money(g.price), sp = money(g.sale_price);
        found['pmu' + g.id] = { price: sp || p, list: sp && p && p > sp ? p : null, stock: inStock(g.availability),
          qty: g.quantity !== undefined && g.quantity !== '' ? parseInt(g.quantity, 10) : null, url: null, title: null };
      }
      sources.push(`local_inventory (${liItems.length} ürün)`);
    } else errors.push('google_local_inventory okunamadı');

    const m2 = await get(base + '/xml-cikti/google_merchant2');
    const m2Items = m2 && parseFeed(m2.toString('utf8'));
    if (m2Items) {
      for (const g of m2Items) {
        const id = 'pmu' + g.id;
        if (!found[id]) {
          const p = money(g.price), sp = money(g.sale_price);
          found[id] = { price: sp || p, list: sp && p && p > sp ? p : null, stock: inStock(g.availability), qty: null, url: null, title: null };
        }
        found[id].url = g.link || null; found[id].title = g.title || null;
        if (/sublue/i.test(g.title || '') && !urls[id]) unknown.push(`${id} — ${g.title}${g.link ? ' — ' + g.link : ''}`);
      }
      sources.push('merchant2');
    } else errors.push('google_merchant2 okunamadı');

    for (const id of want.filter((x) => !found[x])) {         // son çare: ürün sayfası
      const h = await get(urls[id], 12000);
      if (!h) continue;
      const s = h.toString('latin1');
      const pm = s.match(/product:price:amount"\s+content="([0-9.]+)"/);
      const b = s.indexOf('id="sepete_ekle_buton"'), o = s.indexOf('urun_stok_yok');
      found[id] = { price: pm ? parseFloat(pm[1]) : null, list: null, stock: b >= 0 && (o < 0 || b < o), qty: null, url: urls[id], title: null };
      sources.push('sayfa:' + id);
    }

    const items = {};
    for (const id of want) {
      const f = found[id];
      if (!f) { if (prev[id]) items[id] = { ...prev[id], stock: false, qty: null, stale: true }; continue; }
      let ok = f.price !== null && f.price >= MIN_PRICE && f.price <= MAX_PRICE;
      if (ok && prev[id] && prev[id].price > 0 && !approveJumps) {
        const jump = Math.abs(f.price - prev[id].price) / prev[id].price;
        if (jump > MAX_JUMP) { ok = false; rejected.push(`${id}: ${prev[id].price} → ${f.price} (%${Math.round(jump * 100)} sapma; onaylamak için &onayla=1)`); }
      }
      if (!ok) { if (prev[id]) items[id] = prev[id]; else if (f.price !== null) rejected.push(`${id}: geçersiz fiyat ${f.price}`); continue; }
      items[id] = { price: Math.round(f.price * 100) / 100, list: f.list ? Math.round(f.list * 100) / 100 : null, stock: !!f.stock, qty: f.qty,
        url: f.url && f.url.startsWith(base + '/') ? f.url : urls[id] };
    }
    // beslemede olup sitede tanımlı olmayan SUBLUE ürünleri (yeni renk/paket): site bunları ilgili ürüne otomatik ekleyebilsin
    const extra = {};
    for (const [id, f] of Object.entries(found)) {
      if (urls[id] || !f.title || !/sublue/i.test(f.title)) continue;
      if (f.price === null || f.price < MIN_PRICE || f.price > MAX_PRICE || !f.url || !f.url.startsWith(base + '/')) continue;
      extra[id] = { title: String(f.title).slice(0, 160), price: Math.round(f.price * 100) / 100, stock: !!f.stock, qty: f.qty, url: f.url };
    }
    const missing = want.filter((x) => !found[x]);
    const fresh = Object.keys(found).length > 0 && want.filter((x) => found[x]).length >= want.length * 0.5;

    const t = now(), stamp = istanbulStamp(t);
    const st = readJson(stateFile, {});
    Object.assign(st, { last_try: stamp, errors, missing, rejected, unknown });
    if (fresh) Object.assign(st, { last_ok: stamp, last_ok_ts: t, source: sources.join(' + ') });

    const alerts = {};
    if (!fresh && st.last_ok_ts && t - st.last_ok_ts > 6 * 3600e3) alerts.kaynak = 'Fiyat kaynakları 6 saati aşkın süredir okunamıyor.\nHatalar: ' + errors.join('; ');
    if (unknown.length) alerts.yeni = "sualtiscooter.com beslemesinde sitede tanımlı olmayan SUBLUE ürün(ler)i var. Adı bir ürüne uyan renk/paketler sitede o ürüne otomatik eklendi (adı beslemedeki gibi görünür); güzel bir ad ve renk için tools/izmir_urunler.json'a (ürünün variants listesi) eklenip `python3 tools/icerik_uret.py` çalıştırılabilir:\n" + unknown.join('\n');
    if (fresh && missing.length) alerts.eksik = 'Sitede tanımlı şu ürünler beslemede yok (kaldırılmış veya kodu değişmiş olabilir):\n' + missing.join(', ');
    if (rejected.length) alerts.sapma = 'Şüpheli fiyat değişimi nedeniyle reddedilen değerler (eski fiyat gösterilmeye devam ediyor):\n' + rejected.join('\n');
    for (const [k, msg] of Object.entries(alerts)) {
      if (t - (st['alert_' + k] || 0) > 86400e3 && mailer) {
        mailer.send('sublue.com.tr fiyat servisi uyarısı', msg + '\n\nDurum raporu: /api/fiyat?durum=<ANAHTAR>\n').catch((e) => log('uyarı e-postası gönderilemedi: ' + e.message));
        st['alert_' + k] = t;
      }
    }
    writeAtomic(stateFile, JSON.stringify(st, null, 1));

    if (!Object.keys(items).length) { failAt = now(); return { status: 503, body: { items: {} } }; }
    const out = { updated: fresh ? stamp : (st.last_ok || stamp), fresh, items, extra };
    if (fresh || !fs.existsSync(cacheFile)) writeAtomic(cacheFile, JSON.stringify(out));
    else fs.utimesSync(cacheFile, new Date(t), new Date(t));
    return { status: 200, body: out };
  }

  /** Ziyaretçi isteği: önbellek tazeyse onu, değilse (tek seferde) yenileyip döndürür */
  //  - önbellek eskiyse ziyaretçi beklemez: eski veri hemen döner, yenileme arka planda yapılır
  //  - hiç önbellek yokken kaynaklar okunamadıysa 5 dk boyunca yeniden denenmez (mağaza sitesini yormamak için)
  async function current({ force = false, approveJumps = false } = {}) {
    const has = fs.existsSync(cacheFile);
    if (!force && has && now() - fs.statSync(cacheFile).mtimeMs < TTL_MS) return { status: 200, body: readJson(cacheFile, { items: {} }) };
    if (!force && !has && failAt && now() - failAt < 5 * 60e3) return { status: 503, body: { items: {} } };
    if (!inflight) inflight = refresh({ approveJumps }).finally(() => { inflight = null; });
    if (!force && has) { inflight.catch(() => {}); return { status: 200, body: readJson(cacheFile, { items: {} }) }; }
    return inflight;
  }

  function report() {
    const st = readJson(stateFile, {}); const c = readJson(cacheFile, null);
    const L = ['SUBLUE Türkiye fiyat servisi — durum raporu', '========================================',
      'Son başarılı güncelleme : ' + (st.last_ok || '—'), 'Son deneme             : ' + (st.last_try || '—'),
      'Kullanılan kaynak      : ' + (st.source || '—'), `Ürün sayısı            : ${c ? Object.keys(c.items).length : 0} / ${want.length}`,
      'Hatalar                : ' + (st.errors && st.errors.length ? '\n  - ' + st.errors.join('\n  - ') : 'yok'),
      'Beslemede olmayan      : ' + (st.missing && st.missing.length ? st.missing.join(', ') : 'yok'),
      'Reddedilen değerler    : ' + (st.rejected && st.rejected.length ? '\n  - ' + st.rejected.join('\n  - ') : 'yok'),
      'Yeni SUBLUE ürünleri   : ' + (st.unknown && st.unknown.length ? '\n  - ' + st.unknown.join('\n  - ') : 'yok'), ''];
    if (c) for (const [id, it] of Object.entries(c.items)) {
      L.push(`${id.padEnd(7)} ${(it.stock ? 'STOKTA' : 'stok yok').padEnd(12)} ${(it.price.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/\.(\d\d)$/, ',$1') + ' TL').padStart(14)} ${it.qty !== null && it.qty !== undefined ? '(adet: ' + it.qty + ') ' : ''}${it.url}`);
    }
    return L.join('\n') + '\n';
  }

  /** Sayfa üretimi için: ağa çıkmadan son önbelleği döndürür (yoksa null) */
  function cached() { return readJson(cacheFile, null); }

  return { current, refresh, report, cached };
}

export { createPriceService, parseFeed };
