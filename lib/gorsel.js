// Ürün fotoğraflarının sürekli bakımı (günde bir kez, sunucuda otomatik):
//  1) Sitede kullanılan her görsel adresi kontrol edilir. Kaynağı kaldırılan (404/410) görsel, art arda iki kontrolde
//     erişilemezse sitede otomatik gizlenir; ürün kartı galerideki ilk sağlam fotoğrafa düşer. Geri gelirse yeniden gösterilir.
//  2) SUBLUE'nun resmi küresel mağazası (store.sublue.com) taranır. Takip edilen ürünlere eklenen YENİ fotoğraflar ve
//     mağazaya eklenen yeni ürünler bulunur ve e-postayla bildirilir (görsel önizleme bağlantılarıyla).
//  Durum: data/gorsel.json · rapor: /api/gorsel?durum=ANAHTAR · hemen çalıştır: /api/gorsel?kontrol=ANAHTAR
import fs from 'node:fs';
import path from 'node:path';

const DAY = 24 * 3600e3;

export function createImageWatch({ dataDir, mailer = null, log = () => {}, fetchImpl = globalThis.fetch, now = () => Date.now(),
  storeBase = 'https://store.sublue.com', handles = {}, timeoutMs = 15000 } = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'gorsel.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { fails: {}, broken: [], seen: {}, fresh: {}, products: null, mailed: {} }; } };
  const save = (s) => { const t = file + '.tmp'; fs.writeFileSync(t, JSON.stringify(s, null, 1)); fs.renameSync(t, file); };
  let state = read();
  let running = null;

  const timed = async (url, opts = {}) => {
    // Zaman aşımı gövde okumayı da kapsar (yanıt başlığı gelip gövde takılırsa kontrol sonsuza dek beklemesin)
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeoutMs);
    if (t.unref) t.unref();
    return fetchImpl(url, { ...opts, signal: ac.signal, headers: { 'User-Agent': 'sublue.com.tr gorsel-kontrol', ...(opts.headers || {}) } });
  };

  /** Bir adres kalıcı olarak yok mu? Ağ hatası "bilinmiyor" sayılır (yanlış alarm vermemek için). */
  async function probe(url) {
    try {
      let r = await timed(url, { method: 'HEAD' });
      if (r.status === 405 || r.status === 403) r = await timed(url, { method: 'GET', headers: { Range: 'bytes=0-0' } });
      if (r.body && r.body.cancel) r.body.cancel().catch(() => {});
      return r.status === 404 || r.status === 410 ? 'yok' : r.status < 400 ? 'var' : 'bilinmiyor';
    } catch { return 'bilinmiyor'; }
  }

  async function checkUrls(urls) {
    const uniq = [...new Set(urls)];
    const res = {};
    for (let i = 0; i < uniq.length; i += 6) {
      const part = await Promise.all(uniq.slice(i, i + 6).map(async (u) => [u, await probe(u)]));
      for (const [u, s] of part) res[u] = s;
    }
    const fails = {};
    for (const [u, s] of Object.entries(res)) {
      if (s === 'yok') fails[u] = (state.fails[u] || 0) + 1;
      else if (s === 'bilinmiyor' && state.fails[u]) fails[u] = state.fails[u]; // bilinmiyorsa önceki durumu koru
    }
    const broken = Object.keys(fails).filter((u) => fails[u] >= 2);
    const added = broken.filter((u) => !state.broken.includes(u));
    const restored = state.broken.filter((u) => !broken.includes(u) && u in res);
    state.fails = fails; state.broken = broken;
    return { checked: uniq.length, broken, added, restored };
  }

  /** Resmi mağazadaki takip edilen ürünlerin fotoğraflarını tarar; ilk taramada yalnızca mevcutları kaydeder. */
  async function scanStore(usedUrls) {
    const prods = [];
    for (let page = 1; page <= 4; page++) {
      const r = await timed(`${storeBase}/products.json?limit=250&page=${page}`);
      if (!r.ok) throw new Error('mağaza okunamadı: HTTP ' + r.status);
      const j = await r.json();
      prods.push(...(j.products || []));
      if (!j.products || j.products.length < 250) break;
    }
    const used = new Set([...usedUrls].map((u) => u.split('?')[0].split('/').pop()));
    const first = !state.seen || !Object.keys(state.seen).length;
    const fresh = {};
    for (const [slug, handle] of Object.entries(handles)) {
      const p = prods.find((x) => x.handle === handle);
      if (!p) continue;
      const srcs = p.images.map((i) => ({ src: i.src.split('?')[0], w: i.width, h: i.height }));
      const seen = new Set(state.seen[slug] || []);
      const nw = first ? [] : srcs.filter((i) => !seen.has(i.src) && !used.has(i.src.split('/').pop()) && i.w >= 1200);
      if (nw.length) fresh[slug] = [...(state.fresh[slug] || []), ...nw];
      else if (state.fresh[slug]) fresh[slug] = state.fresh[slug].filter((i) => !used.has(i.src.split('/').pop()));
      state.seen[slug] = srcs.map((i) => i.src);
    }
    const handlesNow = prods.map((p) => p.handle);
    const newProducts = state.products ? prods.filter((p) => !state.products.includes(p.handle)).map((p) => ({ handle: p.handle, title: p.title, images: p.images.length })) : [];
    state.products = handlesNow;
    const added = Object.fromEntries(Object.entries(fresh).map(([k, v]) => [k, v.filter((i) => !(state.fresh[k] || []).some((o) => o.src === i.src))]).filter(([, v]) => v.length));
    state.fresh = fresh;
    return { first, added, newProducts };
  }

  async function mailOnce(topic, subject, text) {
    const day = new Date(now()).toISOString().slice(0, 10);
    if (state.mailed[topic] === day || !mailer) return;
    state.mailed[topic] = day;
    try { await mailer.send(subject, text); } catch (e) { log('görsel e-postası gönderilemedi: ' + e.message); }
  }

  /** Tam kontrol: adresler + mağaza taraması + gerekirse e-posta */
  async function run(usedUrls) {
    if (running) return running;
    running = (async () => {
      const out = { at: new Date(now()).toISOString() };
      out.urls = await checkUrls(usedUrls);
      try { out.store = await scanStore(usedUrls); } catch (e) { out.storeError = e.message; }
      state.last = out.at; state.lastResult = { checked: out.urls.checked, broken: out.urls.broken.length, storeError: out.storeError || null };
      save(state);
      if (out.urls.added.length) {
        await mailOnce('kirik', `sublue.com.tr: ${out.urls.added.length} ürün görseli kaynağından kaldırılmış`,
          `Aşağıdaki görseller kaynak sitede artık yok. Kendi sunucumuzda kopyası olanlar gösterilmeye devam ediyor; kopyası olmayanlar sitede otomatik gizlendi.\n\n${out.urls.added.join('\n')}\n\nYerine yeni fotoğraf seçmek için tools/ek_veri.json dosyasında ürünün görsel listesini (imgs_drop / imgs_add; renk fotoğrafıysa color_imgs) güncelleyip "python3 tools/icerik_uret.py" çalıştırın (content/urunler.json elle düzenlenmez).`);
      }
      const nAdded = out.store ? Object.values(out.store.added).reduce((s, v) => s + v.length, 0) : 0;
      if (nAdded || (out.store && out.store.newProducts.length)) {
        const lines = [];
        for (const [slug, imgs] of Object.entries(out.store.added)) {
          lines.push(`\n${slug} — ${imgs.length} yeni fotoğraf:`);
          for (const i of imgs) lines.push(`  ${i.src}?width=1200   (${i.w}×${i.h})`);
        }
        if (out.store.newProducts.length) {
          lines.push('\nMağazaya eklenen yeni ürünler:');
          for (const p of out.store.newProducts) lines.push(`  ${p.title} (${p.images} fotoğraf) — ${storeBase}/products/${p.handle}`);
        }
        await mailOnce('yeni', `sublue.com.tr: SUBLUE resmi mağazasında ${nAdded} yeni fotoğraf`,
          `SUBLUE'nun resmi mağazasında (store.sublue.com) sitede henüz kullanılmayan yeni, yüksek çözünürlüklü fotoğraflar var.\nBeğendiklerinizin dosya adını tools/ek_veri.json içinde ilgili ürünün "imgs_add" listesine ekleyip "python3 tools/icerik_uret.py" çalıştırın (content/urunler.json elle düzenlenmez).\n${lines.join('\n')}\n`);
      }
      log(`görsel kontrolü: ${out.urls.checked} adres, ${out.urls.broken.length} kırık${nAdded ? `, ${nAdded} yeni fotoğraf` : ''}${out.storeError ? ', mağaza: ' + out.storeError : ''}`);
      return out;
    })().finally(() => { running = null; });
    return running;
  }

  return {
    run,
    broken: () => new Set(state.broken),
    due: () => !state.last || now() - Date.parse(state.last) > DAY - 60e3,
    report() {
      const lines = [`Son görsel kontrolü : ${state.last || 'henüz yapılmadı'}`];
      if (state.lastResult) lines.push(`Kontrol edilen adres : ${state.lastResult.checked}`, `Gizlenen (kırık)     : ${state.broken.length}`);
      if (state.lastResult && state.lastResult.storeError) lines.push(`Mağaza taraması      : HATA — ${state.lastResult.storeError}`);
      for (const u of state.broken) lines.push('  kırık: ' + u);
      const fresh = Object.entries(state.fresh || {}).filter(([, v]) => v.length);
      lines.push('', fresh.length ? 'Resmi mağazada sitede kullanılmayan yeni fotoğraflar:' : 'Resmi mağazada yeni fotoğraf yok.');
      for (const [slug, v] of fresh) for (const i of v) lines.push(`  ${slug}: ${i.src}?width=1200 (${i.w}×${i.h})`);
      return lines.join('\n') + '\n';
    },
  };
}
