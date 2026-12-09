/**
 * "Stoğa girince haber ver" formu
 * Doğrulama, bot tuzağı, kaynak (Origin) kontrolü, hız sınırı (IP başına 10 dk'da 5),
 * data/talepler.csv (Excel uyumlu, ; ayraçlı, UTF-8 BOM) + e-posta bildirimi.
 * IP adresi saklanmaz; hız sınırı için yalnızca bellekte, günlük tuzlu özet olarak tutulur.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const PHONE = /^(\+?90)?0?5\d{9}$/;
const clean = (v, max) => [...String(v || '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()].slice(0, max).join('');
// Excel formül enjeksiyonuna karşı (=, +, -, @ ile başlayan hücre metin olarak saklanır)
const csvCell = (s) => { s = /^[=+\-@]/.test(s) ? "'" + s : s; return /[;"\n\r']/.test(s) || /\s/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const hostOf = (u) => { try { return new URL(u).host.toLowerCase(); } catch { return ''; } };

function createTalep({ dataDir, mailer, log = () => {}, now = () => Date.now() }) {
  const csv = path.join(dataDir, 'talepler.csv');
  const hits = new Map();
  const SALT = crypto.randomBytes(16); // süreç başına gizli tuz: IP özeti geri çevrilemez
  let allHits = []; // tüm site için saatlik üst sınır (e-posta selini önler)
  fs.mkdirSync(dataDir, { recursive: true });

  function stamp() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(new Date(now())).map((x) => [x.type, x.value]));
    return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
  }

  /** @returns {{status:number, body:{ok:boolean, error:string}}} */
  function handle({ method, fields, ip, origin, host }) {
    const out = (ok, error = '', status = 200) => ({ status, body: { ok, error } });
    if (method !== 'POST') return out(false, 'Geçersiz istek.', 405);
    if (origin && host && hostOf(origin) !== host.toLowerCase()) return out(false, 'Geçersiz kaynak.');
    if (fields.website) return out(true); // bot tuzağı: sessizce kabul et, kaydetme

    const ad = clean(fields.ad, 80), tel = clean(fields.tel, 20).replace(/[^\d+]/g, '');
    const urun = clean(fields.urun, 120), renk = clean(fields.renk, 60);
    if ([...ad].length < 2) return out(false, 'Lütfen adınızı yazın.');
    if (!PHONE.test(tel)) return out(false, 'Lütfen geçerli bir cep telefonu yazın.');
    if (!fields.kvkk) return out(false, 'Lütfen aydınlatma metnini okuduğunuzu işaretleyin.');

    const day = new Date(now()).toISOString().slice(0, 10);
    const ipKey = String(ip).includes(':') ? String(ip).split(':').slice(0, 4).join(':') : String(ip); // IPv6: /64 bloğu
    const key = crypto.createHash('sha256').update(SALT).update(ipKey + day).digest('hex').slice(0, 16);
    allHits = allHits.filter((t) => t > now() - 3600e3);
    if (allHits.length >= 30) return out(false, 'Çok fazla deneme yapıldı, lütfen biraz sonra tekrar deneyin.');
    const recent = (hits.get(key) || []).filter((t) => t > now() - 600e3);
    if (recent.length >= 5) return out(false, 'Çok fazla deneme yapıldı, lütfen biraz sonra tekrar deneyin.');
    recent.push(now()); hits.set(key, recent); allHits.push(now());
    for (const [k, v] of hits) if (!v.some((t) => t > now() - 600e3)) hits.delete(k); // IP özeti en fazla 10 dk tutulur

    const isNew = !fs.existsSync(csv);
    const row = [stamp(), ad, tel, urun, renk, 'Aydınlatma okundu (v2026-12)'].map(csvCell).join(';') + '\r\n';
    fs.appendFileSync(csv, (isNew ? '﻿Tarih;Ad Soyad;Telefon;Ürün;Renk;Onay\r\n' : '') + row);

    const dg = tel.replace(/\D/g, ''); const waTel = dg.startsWith('90') ? dg : dg.startsWith('0') ? '9' + dg : '90' + dg;
    mailer.send(`Stok talebi: ${urun}`, `Yeni stok bildirimi talebi\n\nTarih: ${stamp()}\nAd Soyad: ${ad}\nTelefon: ${tel}\nÜrün: ${urun}\nRenk/Paket: ${renk}\n\nWhatsApp: https://wa.me/${waTel}\n`)
      .catch((e) => log('talep e-postası gönderilemedi: ' + e.message));
    return out(true);
  }
  return { handle };
}

export { createTalep };
