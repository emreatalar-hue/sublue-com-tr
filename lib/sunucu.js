// Sunucu tarafı servisler (tek örnek): fiyat servisi, stok talebi, e-posta.
// Yalnızca sunucuda (route handler, sayfa üretimi, instrumentation) kullanılır.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createPriceService } from './fiyat.js';
import { createTalep } from './talep.js';
import { createMailer } from './mail.js';
import { createImageWatch } from './gorsel.js';
import { priceUrls, SS, catalog, usedImageUrls, STORE_HANDLES } from './site.js';

const G = (globalThis.__sublueturkiye ??= {});
const ENV = process.env;
const log = (m) => console.log(new Date().toISOString(), m);

/** Veri klasörü yazılabilir değilse (ör. birim izinleri) site çökmesin: geçici klasöre düş ve kayda açıkça yaz. */
function writableDataDir() {
  const want = path.resolve(ENV.DATA_DIR || path.join(process.cwd(), 'data'));
  try {
    fs.mkdirSync(want, { recursive: true });
    fs.accessSync(want, fs.constants.W_OK);
    return want;
  } catch (e) {
    const tmp = path.join(os.tmpdir(), 'sublueturkiye-data');
    fs.mkdirSync(tmp, { recursive: true });
    log(`UYARI: veri klasörü yazılamıyor (${want}: ${e.code || e.message}); geçici klasör kullanılıyor: ${tmp}. Talepler ve önbellek yeniden başlatmada kaybolur — birim izinlerini kontrol edin.`);
    return tmp;
  }
}

export function services() {
  if (!G.s) {
    const DATA = writableDataDir();
    const mailer = createMailer(ENV, DATA);
    G.s = {
      DATA, mailer, log,
      fiyat: createPriceService({ base: ENV.FEED_BASE || SS, urls: priceUrls(), dataDir: DATA, mailer, log }),
      talep: createTalep({ dataDir: DATA, mailer, log }),
      gorsel: createImageWatch({ dataDir: DATA, mailer, log, handles: STORE_HANDLES, storeBase: ENV.STORE_BASE || 'https://store.sublue.com' }),
    };
  }
  return G.s;
}

/** Sayfalar için katalog: son fiyat önbelleği + statik veri (ağa çıkmaz, hızlıdır) */
export function liveCatalog() {
  let live = null, broken = new Set();
  try { live = services().fiyat.cached(); } catch { live = null; }
  try { broken = services().gorsel.broken(); } catch { /* görsel durumu okunamazsa tümü gösterilir */ }
  return catalog(live, broken);
}

/** Fiyatları arka planda 30 dakikada bir yeniler (instrumentation.js çağırır; cron gerekmez) */
export function startPriceTimer() {
  if (G.timer || ENV.NO_PRICE_TIMER === '1') return;
  const { fiyat } = services();
  const tick = () => fiyat.current({ force: true }).catch((e) => log('fiyat yenileme hatası: ' + e.message));
  tick();
  G.timer = setInterval(tick, 30 * 60 * 1000);
  if (G.timer.unref) G.timer.unref();
  // görsel bakımı: açılıştan 2 dk sonra (son kontrol 24 saatten eskiyse) ve her saat başı "zamanı geldi mi" kontrolü
  const g = () => { const s = services(); if (s.gorsel.due()) s.gorsel.run(usedImageUrls()).catch((e) => log('görsel kontrol hatası: ' + e.message)); };
  G.gtimer1 = setTimeout(g, 2 * 60 * 1000); if (G.gtimer1.unref) G.gtimer1.unref();
  G.gtimer = setInterval(g, 60 * 60 * 1000); if (G.gtimer.unref) G.gtimer.unref();
  const s = services();
  log(`sublue.com.tr · veri: ${s.DATA} · e-posta: ${s.mailer.configured ? 'SMTP' : 'dosyaya (SMTP tanımsız)'}${keyLen() >= 16 ? '' : ' · UYARI: SUBLUE_KEY tanımsız/kısa, durum ve yenile kapalı'}`);
}

const keyLen = () => (ENV.SUBLUE_KEY || '').length;
export function keyOk(k) {
  const KEY = ENV.SUBLUE_KEY || '';
  const h = (s) => crypto.createHash('sha256').update(String(s)).digest(); // eşit uzunluklu özetler: çok baytlı girdide hata vermez
  return KEY.length >= 16 && typeof k === 'string' && crypto.timingSafeEqual(h(k), h(KEY));
}
