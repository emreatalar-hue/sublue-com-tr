// Asistan yazışmalarının yönetim sayfası (/yonetim/asistan) için giriş ve veri katmanı (Emre'nin kararı, 2026-12-28).
// - Görünürlük (şefin kararı): sayfa ve uçlar YALNIZ ASISTAN_YONETIM_SIFRE en az 12 karakter VE yazışma kaydı yapılandırılmışsa
//   (ASISTAN_VERI_DIZIN + geçerli ASISTAN_SIFRE_ANAHTAR, dizin yazılabilir) açıktır; aksi hâlde 404. ASISTAN=1 aranmaz: asistan sonradan
//   kapatılsa da eski yazışmalar okunabilir. Şifre 12 karakterden kısaysa yönetim kapalıdır (stdout'a bir kez tek satır uyarı).
//   İsteğe bağlı ASISTAN_YONETIM_IP: virgüllü IP listesi; listede olmayan IP'ye 404.
// - Giriş kendi formuyla (HTTP Basic değil): şifre SHA-256 özetleri sabit zamanlı karşılaştırılır; IP başına 10 dakikada 5 deneme ve
//   tüm IP'ler için toplam 10 dakikada 30 deneme (aşılınca herkes için 10 dakika kilit). Deneme kayıtları bellekte (globalThis),
//   en çok 10 dakika ve en çok 2000 IP özeti tutulur (periyodik temizlik).
// - Oturum: imzalı çerez (HMAC-SHA256; anahtar şifre + ASISTAN_SIFRE_ANAHTAR'dan türetilir; şifre değişince eski oturumlar düşer),
//   HttpOnly + Secure + SameSite=Strict, 8 saat. Silme ve çıkış POST'unda kaynak (Origin) ve çerez denetlenir (CSRF).
// - adminView(): sayfanın göstereceği veriyi YALNIZ geçerli oturumda döndürür (oturumsuz istekte yazışma verisi yoktur).
import crypto from 'node:crypto';
import { storeFromEnv, validId } from './asistan-kayit.js';

export const COOKIE = 'sb_yonetim';
export const SESSION_SEC = 8 * 3600;
export const MIN_PASSWORD = 12;
export const LOGIN = Object.freeze({ windowMs: 600e3, perIp: 5, global: 30, lockMs: 600e3, maxKeys: 2000 });
const G = (globalThis.__sublueAsistanYonetim ??= { tries: new Map(), salt: crypto.randomBytes(16) });
G.global ??= [];
G.lockUntil ??= 0;
G.pruned ??= 0;

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
/** Şifre tanımlı ve en az 12 karakter mi (kısaysa yönetim kapalı; bir kez uyarı). */
export const adminEnabled = (env = process.env, log = console.log) => {
  const pw = String(env.ASISTAN_YONETIM_SIFRE || '');
  if (pw.length >= MIN_PASSWORD) return true;
  const w = pw.length ? sha('uyari:' + pw).toString('base64url') : '';
  if (w && G.warnedShort !== w) {
    G.warnedShort = w; // aynı (kısa) şifre için bir kez
    log(`[asistan] UYARI: yönetim sayfası kapalı (ASISTAN_YONETIM_SIFRE en az ${MIN_PASSWORD} karakter olmalı).`);
  }
  return false;
};
/** IP kısıtı (ASISTAN_YONETIM_IP tanımlıysa). */
export function ipAllowed(ip, env = process.env) {
  const list = String(env.ASISTAN_YONETIM_IP || '').split(',').map((s) => s.trim()).filter(Boolean);
  return !list.length || list.includes(String(ip || '').trim());
}
/** Sayfa/uç erişilebilir mi: şifre (≥12) + yazışma kaydı yapılandırılmış + IP uygun (ASISTAN=1 aranmaz). Değilse 404 verilir. */
export const adminVisible = (ip, env = process.env) => adminEnabled(env) && storeFromEnv(env).enabled && ipAllowed(ip, env);

/** Şifre denetimi (sabit zamanlı; uzunluk sızdırmaz). */
export function passwordOk(pw, env = process.env) {
  if (!adminEnabled(env) || typeof pw !== 'string' || !pw) return false;
  return crypto.timingSafeEqual(sha('yonetim:' + pw), sha('yonetim:' + env.ASISTAN_YONETIM_SIFRE));
}

/** Deneme kayıtlarının temizliği: süresi geçenler silinir; yine de çok kayıt varsa en eskiler atılır (en çok LOGIN.maxKeys). */
export function pruneTries(now = Date.now()) {
  G.pruned = now;
  const since = now - LOGIN.windowMs;
  for (const [k, v] of G.tries) {
    const keep = v.filter((t) => t > since);
    if (keep.length) G.tries.set(k, keep);
    else G.tries.delete(k);
  }
  while (G.tries.size > LOGIN.maxKeys) G.tries.delete(G.tries.keys().next().value);
  G.global = G.global.filter((t) => t > since);
}
/** Test ve bakım için: deneme sayaçlarını sıfırlar. */
export const resetTries = () => {
  G.tries.clear();
  G.global = [];
  G.lockUntil = 0;
};
/** Bellekteki deneme kaydı sayısı (test). */
export const triesSize = () => G.tries.size;

/**
 * Giriş denemesi hız sınırı: IP başına 10 dakikada 5 (başarılı denemeler de sayılır) ve tüm IP'ler için 10 dakikada 30; genel tavan
 * aşılınca herkes için LOGIN.lockMs kilit. Reddedilen denemeler sayılmaz (kilit uzamaz).
 */
export function loginAllowed(ip, now = Date.now()) {
  if (now - G.pruned > 60e3 || G.tries.size > LOGIN.maxKeys) pruneTries(now);
  if (now < G.lockUntil) return false;
  const since = now - LOGIN.windowMs;
  G.global = G.global.filter((t) => t > since);
  if (G.global.length >= LOGIN.global) {
    G.lockUntil = now + LOGIN.lockMs;
    console.log('[asistan] UYARI: yönetim girişinde genel deneme tavanı aşıldı; giriş 10 dakika kilitli.');
    return false;
  }
  const k = crypto.createHash('sha256').update(G.salt).update(String(ip)).digest('base64url');
  const arr = (G.tries.get(k) || []).filter((t) => t > since);
  if (arr.length >= LOGIN.perIp) {
    G.tries.set(k, arr);
    return false;
  }
  arr.push(now);
  G.tries.set(k, arr);
  G.global.push(now);
  return true;
}

const sessKey = (env) => sha('oturum:' + String(env.ASISTAN_YONETIM_SIFRE || '') + ':' + String(env.ASISTAN_SIFRE_ANAHTAR || ''));
const mac = (exp, env) => crypto.createHmac('sha256', sessKey(env)).update('yonetim-oturum:' + exp).digest('base64url');
/** Yeni oturum çerezi değeri. */
export const makeSession = (env = process.env, now = Date.now()) => {
  const exp = Math.floor(now / 1000) + SESSION_SEC;
  return `${exp}.${mac(exp, env)}`;
};
/** Oturum geçerli mi. */
export function sessionOk(value, env = process.env, now = Date.now()) {
  if (!adminEnabled(env)) return false;
  const m = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(String(value || ''));
  if (!m || Number(m[1]) < now / 1000 || Number(m[1]) > now / 1000 + SESSION_SEC + 60) return false;
  const a = Buffer.from(mac(m[1], env));
  const b = Buffer.from(m[2]);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const cookieHeader = (value, maxAge = SESSION_SEC) => `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
/** Çerez başlığından oturum değeri. */
export const cookieValue = (header) => {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]*)`).exec(String(header || ''));
  return m ? m[1] : '';
};

/**
 * Sayfanın göstereceği veri. Dönüş: { kind: '404' } | { kind: 'login', error } | { kind: 'list', items, stats, storeOn }
 * | { kind: 'conv', id, messages, stats, storeOn }. Yazışma verisi yalnız geçerli oturumda döner.
 */
export function adminView({ session, ip, query = {}, env = process.env }) {
  if (!adminVisible(ip, env)) return { kind: '404' };
  if (!sessionOk(session, env)) return { kind: 'login', error: query.hata === 'cok' ? 'Çok fazla deneme yapıldı. 10 dakika sonra tekrar deneyin.' : query.hata ? 'Şifre yanlış.' : '' };
  const store = storeFromEnv(env);
  const base = { storeOn: store.enabled, stats: store.enabled ? store.stats(14) : [], deleted: query.silindi === '1', deleteFailed: query.silindi === '0' };
  if (!store.enabled) return { kind: 'list', items: [], ...base };
  store.cleanup();
  if (query.k && validId(String(query.k))) {
    const messages = store.get(String(query.k));
    if (messages) return { kind: 'conv', id: String(query.k), messages, ...base };
  }
  return { kind: 'list', items: store.list(), ...base };
}

/** Silme: oturum + kaynak denetimi sonrası. Dönüş: true/false. */
export function removeConversation(id, env = process.env) {
  const store = storeFromEnv(env);
  return store.enabled && store.remove(String(id || ''));
}
