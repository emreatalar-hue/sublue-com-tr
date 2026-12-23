// Testler için ortak yardımcılar: sahte sualtiscooter beslemesi, sahte fetch, sahte SMTP sunucusu
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const B = 'https://www.sualtiscooter.com';
export const KEY = 'test-anahtari-1234567890abcdef';
export const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sublue-'));

// gerçek beslemeyle aynı yapı: id → [stok, liste fiyatı, indirimli fiyat, adet, başlık, adres]
export const ROWS = {
  1: ['out of stock', 65304.15, 59746.35, 0, 'Sublue WhiteShark MixPro Beyaz Su Altı Deniz Scooter', 'sublue-whiteshark-mixpro-beyaz-su-alti-deniz-scooter-pmu1'],
  2: ['in stock', 83367.00, 73640.85, 49, 'Sublue Navbow Su Altı Sea Scooter', 'sublue-navbow-su-alti-sea-scooter-pmu2'],
  3: ['out of stock', 28900.56, null, 0, 'Sublue Hagul Su Altı Deniz Scooter', 'sublue-hagul-su-alti-deniz-scooter-pmu3'],
  4: ['in stock', 205638.60, 194523.00, 2, 'Sublue Vapor Su Altı Deniz Scooter', 'sublue-vapor-su-alti-deniz-scooter-pmu4'],
  7: ['in stock', 14450.28, null, 18, 'Sublue WhiteShark MixPro Batarya', 'sublue-whiteshark-mixpro-batarya-pmu7'],
  25: ['in stock', 21675.42, null, 5, 'Sublue Navbow Yedek Akü', 'sublue-navbow-yedek-aku-pmu25'],
  75: ['in stock', 66693.60, null, 5, 'Sublue Vapor Su Altı Deniz Scooter Yedek Akü', 'sublue-vapor-su-alti-deniz-scooter-yedek-aku-pmu75'],
  91: ['out of stock', 65304.15, 59746.35, 0, 'Sublue WhiteShark MixPro Siyah Su Altı Deniz Scooter', 'sublue-whiteshark-mixpro-siyah-su-alti-deniz-scooter-pmu91'],
  98: ['out of stock', 40016.16, null, 0, 'Sublue WhiteShark Mix Turkuaz Su Altı Deniz Scooter', 'sublue-whiteshark-mix-turkuaz-su-alti-deniz-scooter-pmu98'],
  99: ['in stock', 40016.16, null, 10, 'Sublue WhiteShark Mix Uzay Mavi Su Altı Deniz Scooter', 'sublue-whiteshark-mix-uzay-mavi-su-alti-deniz-scooter-pmu99'],
  100: ['out of stock', 40016.16, null, 0, 'Sublue WhiteShark Mix Beyaz Su Altı Deniz Scooter', 'sublue-whiteshark-mix-beyaz-su-alti-deniz-scooter-pmu100'],
  101: ['in stock', 96427.83, null, 50, 'Sublue Navbow Su Altı Sea Scooter + Yedek Akü', 'sublue-navbow-su-alti-sea-scooter-yedek-aku-pmu101'],
  109: ['in stock', 96427.83, null, 5, 'Sublue Navbow Su Altı Sea Scooter YEŞİL + Yedek Akü Seti', 'sublue-navbow-su-alti-sea-scooter-yesil-yedek-aku-seti-pmu109'],
  102: ['out of stock', 200080.80, null, 0, 'Sublue Vapor Su Altı Deniz Scooter GRİ', 'sublue-vapor-su-alti-deniz-scooter-gri-pmu102'],
  103: ['in stock', 206750.16, 194523.00, 1, 'Sublue Vapor Su Altı Deniz Scooter SARI', 'sublue-vapor-su-alti-deniz-scooter-sari-pmu103'],
  104: ['in stock', 206750.16, 200080.80, 1, 'Sublue Vapor Su Altı Deniz Scooter MAVİ', 'sublue-vapor-su-alti-deniz-scooter-mavi-pmu104'],
  105: ['in stock', 83367.00, 73640.85, 1, 'Sublue Navbow Su Altı Sea Scooter YEŞİL', 'sublue-navbow-su-alti-sea-scooter-yesil-pmu105'],
  50: ['in stock', 1500.00, null, 3, 'Başka Marka Maske', 'baska-marka-maske-pmu50'],
};

export function feeds(mut = (r) => r) {
  const rows = mut(JSON.parse(JSON.stringify(ROWS)));
  const li = '<?xml version="1.0" encoding="UTF-8"?><!-- yorum --><rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>x</title>'
    + Object.entries(rows).map(([i, [a, p, sp, q]]) => `<item><g:id>${i}</g:id><g:store_code>STORE_1</g:store_code><g:availability>${a}</g:availability><g:price>${p.toFixed(2)} TRY</g:price>${sp ? `<g:sale_price>${sp.toFixed(2)} TRY</g:sale_price>` : ''}<g:quantity>${q}</g:quantity></item>\n`).join('') + '</channel></rss>';
  const m2 = '<?xml version="1.0" encoding="UTF-8"?><rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>x</title>'
    + Object.entries(rows).map(([i, [a, p, sp, , t, sl]]) => `<item><g:id>${i}</g:id><g:title>${t}</g:title><g:description>KUTU &amp;Uuml; açıklama</g:description><g:link>${B}/${sl}</g:link><g:price>${p.toFixed(2)} TRY</g:price>${sp ? `<g:sale_price>${sp.toFixed(2)} TRY</g:sale_price>` : ''}<g:availability>${a.replace(' ', '_')}</g:availability></item>`).join('') + '</channel></rss>';
  return { li, m2 };
}

export function fakeFetch(map) {
  return async (url) => {
    const body = map[url.replace(B, '')];
    if (body === undefined) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    const b = Buffer.from(body); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) };
  };
}

/** Sahte SMTP sunucusu (düz bağlantı, AUTH LOGIN; şifre "sifre") — gelen e-postalar mails dizisine düşer */
export function smtpServer(mails) {
  return net.createServer((c) => {
    let data = false, buf = '';
    c.write('220 test ESMTP\r\n');
    c.on('data', (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (data) { if (line === '.') { data = false; c.write('250 tamam\r\n'); } else mails[mails.length - 1] += line + '\n'; continue; }
        if (/^EHLO/.test(line)) c.write('250-test\r\n250 AUTH LOGIN\r\n');
        else if (line === 'AUTH LOGIN') c.write('334 VXNlcm5hbWU6\r\n');
        else if (/^[A-Za-z0-9+/=]+$/.test(line) && !/^(QUIT|DATA)$/.test(line)) c.write(Buffer.from(line, 'base64').toString() === 'sifre' ? '235 ok\r\n' : '334 UGFzc3dvcmQ6\r\n');
        else if (/^(MAIL|RCPT)/.test(line)) c.write('250 ok\r\n');
        else if (line === 'DATA') { data = true; mails.push(''); c.write('354 devam\r\n'); }
        else if (line === 'QUIT') { c.write('221 bye\r\n'); c.end(); }
      }
    });
  });
}
