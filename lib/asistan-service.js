// Asistan uç işlemleri (app/api/asistan/[action]/route.js ince bir kabuktur; testler bu modülü doğrudan çağırır).
// pesinkaca lib/peka-service.js uyarlaması. Sıra: doğrulama → hız sınırı → (konuşma sınırı / bütçe kapısı) → model.
// Veritabanı yok:
// - Konuşma geçmişi müşterinin tarayıcısındadır (sessionStorage) ve her istekte gönderilir. Sunucu sayısını, boyutunu ve rolünü doğrular;
//   asistan mesajları yalnız bu sunucunun imzaladığı (HMAC) metinlerse modele gider — tarayıcıdan uydurma "asistan" geçmişi gönderilip
//   modele talimat verilemez (istem enjeksiyonu). Geçmiş modele yalnız düz metin olarak, araç blokları olmadan ve kırpılarak gider.
// - Hız sınırı, imza anahtarı ve (kayıt kapalıysa) günlük harcama sayacı BELLEKTEDİR (globalThis): sunucu yeniden başlayınca sıfırlanır
//   (eski imzalar geçersizleşir; o konuşmadaki eski asistan yanıtları modele gitmez, müşteri mesajları gider). Kayıt açıksa
//   (lib/asistan-kayit.js) günlük harcama gunluk.json'dan okunur ve yeniden başlatmada korunur.
// - Konuşma sınırı (30 müşteri mesajı) istemcinin bildirdiği sayıya dayanmaz: her asistan yanıtının imzası o ana kadarki müşteri mesajı
//   sayısını (n) da kapsar; sunucu sayıyı imzalı geçmişten (en büyük geçerli n + ondan sonraki müşteri mesajları) ve kayıt açıksa
//   kayıttaki müşteri mesajlarından hesaplar.
// - Müşteri bağlantıyı keserse (signal) model çağrısı iptal edilir; o ana kadarki kullanım harcamaya yazılır.
// - IP adresi yalnız hız sınırı anahtarında (tuzlu özet olarak) kullanılır, saklanmaz. Sunucu günlüğüne yalnız sayılar yazılır.
import crypto from 'node:crypto';
import { WA, CONTACT, catalog as staticCatalog } from './site.js';
import { quote } from './util.js';
import { handoffText, wantsHuman, redactInfo, REDACTED_NOTICE, setNeverNames } from './asistan-text.js';
import { LIMITS, TITLE, budgetReached, dailyLimitUsd, asistanEnabled, istanbulDate } from './asistan-config.js';
import { welcomeText, hintText } from './asistan-prompt.js';
import { runTurn, BUDGET_TEXT, TURNS_TEXT, FALLBACK_TEXT } from './asistan-chat.js';
import { storeFromEnv, convId, retentionDays } from './asistan-kayit.js';

const G = (globalThis.__sublueAsistan ??= {});
G.secret ??= crypto.randomBytes(32);
G.salt ??= crypto.randomBytes(16);
G.hits ??= new Map();
G.spend ??= { day: '', usd: 0 };

const SLOW = 'Çok sık mesaj gönderdiniz. Lütfen biraz bekleyip tekrar deneyin; acil sorularınız için WhatsApp ya da telefonla bize ulaşabilirsiniz.';
const log = (m) => console.log(new Date().toISOString(), m);

/** Asistan mesajı imzası (yalnız bu sunucu süreci üretebilir): metin + o yanıta kadarki müşteri mesajı sayısı (n). */
export const signText = (text, n = 0) => crypto.createHmac('sha256', G.secret).update(`asistan:${n}:`).update(String(text)).digest('base64url');
const validN = (n) => Number.isInteger(n) && n >= 0 && n <= 100_000;
const sigOk = (text, sig, n) => {
  if (typeof sig !== 'string' || sig.length !== 43 || !validN(n)) return false;
  const a = Buffer.from(signText(text, n));
  const b = Buffer.from(sig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

/** Bellekte kayan pencere hız sınırı (IP tuzlu özetle; ham IP tutulmaz). */
export function rateLimit(key, max, windowSec, now = Date.now()) {
  const k = crypto.createHash('sha256').update(G.salt).update(key).digest('base64url').slice(0, 22);
  const arr = (G.hits.get(k) || []).filter((t) => t > now - windowSec * 1000);
  if (arr.length >= max) {
    G.hits.set(k, arr);
    return false;
  }
  arr.push(now);
  G.hits.set(k, arr);
  // En çok 24 saat: saatte bir (ya da çok kayıt birikince) son 24 saatte isteği olmayan anahtarlar silinir.
  if (G.hits.size > 5000 || now - (G.pruned || 0) > 3600e3) {
    G.pruned = now;
    for (const [kk, v] of G.hits) if (!v.some((t) => t > now - 86400e3)) G.hits.delete(kk);
  }
  return true;
}

/** Günlük harcama (İstanbul günü): kayıt açıksa dosyadan (yeniden başlatmada korunur), değilse bellekten. */
function spendApi(store) {
  const roll = () => {
    const d = istanbulDate();
    if (G.spend.day !== d) G.spend = { day: d, usd: store.enabled ? store.todaySpend() : 0 };
  };
  return {
    today: async () => {
      roll();
      return G.spend.usd;
    },
    add: async (c) => {
      roll();
      G.spend.usd = Math.round((G.spend.usd + (c?.usd || 0)) * 1e6) / 1e6;
      if (store.enabled && c?.usd) store.addStats({ usd: c.usd });
    },
  };
}

/** Temsilci düğmeleri: WhatsApp (content/site.json whatsapp) + telefon (contact.tel). */
export const contacts = () => ({ wa: `https://wa.me/${WA}?text=${quote(handoffText())}`, tel: `tel:${CONTACT.tel_href}`, phone: CONTACT.tel, hours: CONTACT.saat });

/** Tarayıcının panel için ihtiyaç duyduğu ayarlar (GET /api/asistan/ayar). Kapalıyken null (uç 200 { acik: false } döner).
 * Karşılama ve kalıcı not yazışma kaydının açık olup olmadığına göre (saklanır / saklanmaz). */
export const widgetConfig = (env = process.env) => {
  if (!asistanEnabled(env)) return null;
  const kayit = storeFromEnv(env, log).enabled;
  const gun = retentionDays(env);
  return { acik: true, enabled: true, title: TITLE, welcome: welcomeText(kayit, gun), hint: hintText(kayit, gun), notice: REDACTED_NOTICE, maxChars: LIMITS.messageChars, turns: LIMITS.turns, history: LIMITS.historyMessages, ...contacts() };
};

// Katalogdaki ürün adları gizlemede ad sayılmaz ("Merhaba Navbow,"): ilk istekte bir kez eklenir.
let namesSet = false;
function ensureNames() {
  if (namesSet) return;
  namesSet = true;
  try {
    setNeverNames(staticCatalog(null).ALL.flatMap((p) => [p.name, p.name.replace(/^SUBLUE\s+/i, ''), ...p.name.replace(/^SUBLUE\s+/i, '').split(/\s+/).filter((w) => w.length >= 3 && /[A-Z]/.test(w[0]))]));
  } catch (e) {
    log('[asistan] ürün adları okunamadı: ' + e.message);
  }
}

const oneMsg = (v, max) =>
  String(v ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);

/** Konuşma belirteci: 43 karakter base64url (32 bayt; tarayıcıda üretilir). */
export const validConvToken = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t);

/**
 * İstek gövdesi doğrulaması. Dönüş: { value: { text, history, userTurns, cid } } ya da { error, status }.
 * history: tarayıcının gönderdiği [{ role, text, sig?, n? }] — en çok LIMITS.historyMessages; her mesaj LIMITS.historyChars ile kırpılır,
 * toplam LIMITS.historyTotalChars; imzasız/yanlış imzalı asistan mesajı atılır; bilinmeyen alanlar (ör. eski `turns`) yok sayılır.
 * userTurns (önceki müşteri mesajı sayısı) sunucuda hesaplanır: en büyük geçerli imzalı n + ondan sonraki müşteri mesajları; geçmiş
 * kırpılsa da imzalı n sayıyı taşır. İmzasız geçmişte yalnız gönderilen müşteri mesajları sayılır.
 */
export function validateMessage(b) {
  const raw = String(b?.text ?? '');
  const text = oneMsg(raw, LIMITS.messageChars + 1);
  if (!text) return { status: 400, error: 'Mesajınızı yazın.' };
  if (text.length > LIMITS.messageChars) return { status: 400, error: `Mesajınız en fazla ${LIMITS.messageChars} karakter olabilir.` };
  const cid = b?.cid === undefined || b?.cid === null || b?.cid === '' ? null : b.cid;
  if (cid !== null && !validConvToken(cid)) return { status: 400, error: 'Konuşma bulunamadı. "Yeni konuşma" ile yeniden başlayın.' };
  const all = Array.isArray(b?.history) ? b.history : [];
  const src = all.slice(-LIMITS.historyMessages);
  // Konuşma sınırı için sayım (kırpılmadan önceki listede, en çok 200 öğe; modele giden geçmişten bağımsız).
  let signedN = 0;
  let after = 0;
  let plainUsers = 0;
  for (const m of all.slice(-200)) {
    if (!m || typeof m !== 'object' || typeof m.text !== 'string') continue;
    if (m.role === 'user' && oneMsg(m.text, 10)) {
      after++;
      plainUsers++;
    } else if (m.role === 'assistant' && validN(m.n) && m.n >= signedN && sigOk(oneMsg(m.text, 20_000), m.sig, m.n)) {
      signedN = m.n;
      after = 0;
    }
  }
  const history = [];
  let total = 0;
  let dropped = 0;
  for (const m of src) {
    if (!m || typeof m !== 'object' || (m.role !== 'user' && m.role !== 'assistant') || typeof m.text !== 'string') {
      dropped++;
      continue;
    }
    const full = oneMsg(m.text, 20_000);
    if (!full) continue;
    if (m.role === 'assistant' && !sigOk(full, m.sig, m.n)) {
      dropped++;
      continue;
    }
    const t = full.slice(0, LIMITS.historyChars);
    if (total + t.length > LIMITS.historyTotalChars) break;
    total += t.length;
    history.push({ role: m.role, text: t });
  }
  return { value: { text, history, userTurns: Math.max(signedN + after, plainUsers), cid, dropped } };
}

/** Müşteri mesajı ön denetimi (akış açılmadan). Dönüş: { status, error? , value? }. */
export function prepareMessage(body, ip, env = process.env) {
  if (!asistanEnabled(env)) return { status: 404, error: 'Bulunamadı.' };
  const v = validateMessage(body);
  if (v.error) return v;
  if (!rateLimit(`msg10:${ip}`, ...LIMITS.ipMessages10m) || !rateLimit(`msgday:${ip}`, ...LIMITS.ipMessagesDay)) return { status: 429, error: SLOW };
  return { status: 200, value: v.value };
}

/**
 * Yanıt akışı. emit(event, data) olayları tarayıcıya iletir.
 * Olaylar: delta { t }, status { text }, redacted { notice }, handoff { wa, tel, phone, hours }, budget, sources { list, hosts },
 * done { sig? } (sig: asistan metninin imzası; tarayıcı geçmişte geri gönderir), error { message }.
 */
export async function streamMessage({ value }, emit, { fetchImpl = fetch, env = process.env, catalog, signal } = {}) {
  ensureNames();
  const store = storeFromEnv(env, log);
  const id = value.cid ? convId(value.cid) : null;
  // Önceki müşteri mesajı sayısı: imzalı geçmişten (validateMessage) ve kayıt açıksa kayıttan (büyük olan).
  let prior = value.userTurns;
  if (store.enabled && id) {
    try {
      prior = Math.max(prior, (store.get(id) || []).filter((m) => m.r === 'user').length);
    } catch {
      /* kayıt okunamadı: imzalı sayı kullanılır */
    }
  }
  const turnNo = prior + 1;
  const save = (rec) => {
    if (!store.enabled || !id) return;
    try {
      store.append(id, rec);
    } catch (e) {
      log('[asistan] yazışma kaydedilemedi: ' + (e.code || e.message));
    }
  };
  const c = contacts();
  let handed = false;
  const handoff = async () => {
    handed = true;
    emit('handoff', c);
  };
  // Kişisel veri gizlendiyse müşteriye not gösterilir; modele (ve kayda) yalnız gizlenmiş kopya gider.
  const red = redactInfo(value.text);
  if (red.changed) emit('redacted', { notice: REDACTED_NOTICE });
  const isNew = store.enabled && id && !store.exists(id);
  save({ r: 'user', x: red.text, ...(red.changed ? { g: red.kinds } : {}) });
  if (store.enabled) {
    try {
      store.addStats({ messages: 1, conversations: isNew ? 1 : 0 });
    } catch {
      /* özet yazılamadı */
    }
  }
  if (prior >= LIMITS.turns) {
    emit('handoff', c);
    emit('delta', { t: TURNS_TEXT });
    save({ r: 'assistant', x: TURNS_TEXT, h: true });
    emit('done', { limit: 'turns' });
    return;
  }
  if (wantsHuman(value.text)) await handoff();
  const spend = spendApi(store);
  if (budgetReached(await spend.today(), dailyLimitUsd(env))) {
    emit('budget', c);
    emit('delta', { t: BUDGET_TEXT });
    save({ r: 'assistant', x: BUDGET_TEXT, b: true });
    emit('done', { budget: true });
    log('[asistan] mesaj: 1 · bütçe tavanı dolu, API çağrılmadı');
    return;
  }
  const cat = catalog || (await import('./sunucu.js')).liveCatalog();
  try {
    const r = await runTurn({ history: value.history, userText: value.text, emit: (e, d) => (e === 'budget' ? emit('budget', c) : emit(e, d)), spend, catalog: cat, onHandoff: handoff, fetchImpl, env, signal });
    save({ r: 'assistant', x: r.text, ...(handed || r.meta.handoff ? { h: true } : {}), ...(r.meta.budget ? { b: true } : {}) });
    const canned = r.meta.budget || r.meta.fallback;
    emit('done', canned ? {} : { sig: signText(oneMsg(r.text, 20_000), turnNo), n: turnNo });
    log(`[asistan] mesaj: 1 · çağrı: ${r.meta.rounds} · araç: ${r.meta.tools.length} · maliyet: ${r.cost.usd} USD · bugün: ${await spend.today()} USD`);
  } catch (err) {
    if (signal?.aborted) {
      // Müşteri bağlantıyı kesti: çağrı iptal edildi, kullanım runTurn'de harcamaya yazıldı; yarım yanıt (varsa) kayda düşer.
      const partial = String(err.partial || '').trim();
      if (partial) save({ r: 'assistant', x: partial, k: true });
      log(`[asistan] mesaj: 1 · müşteri bağlantıyı kesti, çağrı iptal edildi · bugün: ${await spend.today()} USD`);
      return;
    }
    log(`[asistan] yanıt üretilemedi (${err.status || 'ag'})`);
    const partial = String(err.partial || '').trim();
    const text = partial ? `${partial}\n\n${FALLBACK_TEXT}` : FALLBACK_TEXT;
    save({ r: 'assistant', x: text, h: true });
    emit('handoff', c);
    emit('error', { message: FALLBACK_TEXT });
  }
}
