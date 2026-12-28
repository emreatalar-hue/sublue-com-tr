// Asistan yazışmalarının şifreli kaydı (Emre'nin kararı, 2026-12-28: "müşteriyle olan konuşmaları görebileyim").
// - Yalnız GİZLENMİŞ hâl saklanır: müşteri mesajı redactInfo sonrası (modele giden) metindir; asıl metin hiçbir zaman diske yazılmaz.
//   Asistan yanıtları olduğu gibi saklanır. IP, tarayıcı bilgisi ve konuşma belirteci saklanmaz (dosya adı belirtecin SHA-256 özetidir).
// - Konum: ASISTAN_VERI_DIZIN (Easypanel'de kalıcı volume). Her konuşma bir dosya (<özet>.jsonl); her satır AES-256-GCM ile ayrı şifreli
//   ("v1:" + base64url(iv | etiket | şifreli metin)). Anahtar ASISTAN_SIFRE_ANAHTAR (en az 32 karakter; SHA-256 ile 32 bayta indirilir).
//   Dizin ya da anahtar yoksa veya dizin yazılamazsa saklama KAPALI, asistan yine çalışır (stdout'a tek satır uyarı).
// - Saklama süresi ASISTAN_SAKLAMA_GUN (varsayılan 90; 1–365): son mesajından bu kadar gün geçen konuşma silinir. Toplam boyut
//   ASISTAN_DISK_MB (varsayılan 200) aşılırsa en eski konuşmalar silinir. Temizlik yazma sırasında en çok saatte bir ve yönetim
//   sayfası açılınca çalışır.
// - Günlük özet (gunluk.json): yalnız sayılar (mesaj, konuşma, harcama USD); metin yok, şifresiz.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const num = (v, def, min, max) => {
  const n = Number(String(v ?? '').trim().replace(',', '.'));
  return String(v ?? '').trim() !== '' && Number.isFinite(n) && n >= min && n <= max ? n : def;
};
export const retentionDays = (env = process.env) => Math.round(num(env.ASISTAN_SAKLAMA_GUN, 90, 1, 365));
export const diskLimitBytes = (env = process.env) => Math.round(num(env.ASISTAN_DISK_MB, 200, 1, 100_000) * 1024 * 1024);
/** Şifreleme anahtarı (en az 32 karakter) → 32 bayt; yoksa null. */
export const keyFrom = (raw) => (String(raw || '').length >= 32 ? crypto.createHash('sha256').update(String(raw)).digest() : null);

export function encrypt(key, obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return 'v1:' + Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64url');
}
export function decrypt(key, line) {
  if (!String(line).startsWith('v1:')) throw new Error('bilinmeyen kayıt biçimi');
  const b = Buffer.from(String(line).slice(3), 'base64url');
  const d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
}

/** Konuşma belirteci (tarayıcıda, 43 karakter base64url) → kayıt kimliği (özet; belirteç kendisi saklanmaz). */
export const convId = (token) => crypto.createHash('sha256').update('asistan:' + String(token)).digest('hex').slice(0, 32);
export const validId = (id) => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);

const istanbulDay = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });

/**
 * Kayıt deposu. dir/key yoksa ya da dizin yazılamazsa { enabled: false } döner (tüm işlemler boş çalışır).
 * now: test için saat.
 */
export function createStore({ dir, key, days = 90, maxBytes = 200 * 1024 * 1024, now = () => Date.now(), log = console.log } = {}) {
  const off = { enabled: false, append() {}, list: () => [], get: () => null, remove: () => false, cleanup: () => 0, addStats() {}, stats: () => [], todaySpend: () => 0 };
  if (!dir || !key) return off;
  const kdir = path.join(dir, 'konusmalar');
  try {
    fs.mkdirSync(kdir, { recursive: true, mode: 0o700 });
    fs.accessSync(kdir, fs.constants.W_OK);
  } catch (e) {
    log(`[asistan] UYARI: yazışma kaydı kapalı (${dir} yazılamıyor: ${e.code || e.message}); asistan çalışmaya devam eder.`);
    return off;
  }
  const file = (id) => path.join(kdir, `${id}.jsonl`);
  const statsFile = path.join(dir, 'gunluk.json');
  let lastClean = 0;

  function files() {
    return fs.readdirSync(kdir).filter((f) => /^[a-f0-9]{32}\.jsonl$/.test(f)).map((f) => {
      const st = fs.statSync(path.join(kdir, f));
      return { id: f.slice(0, 32), mtime: st.mtimeMs, size: st.size };
    });
  }

  /** Süresi dolan ve disk sınırını aşan konuşmaları siler. Dönüş: silinen sayısı. */
  function cleanup() {
    lastClean = now();
    let n = 0;
    let all = files();
    const limit = now() - days * 86400e3;
    for (const f of all) if (f.mtime < limit) { fs.rmSync(file(f.id), { force: true }); n++; }
    all = files().sort((a, b) => a.mtime - b.mtime);
    let total = all.reduce((s, f) => s + f.size, 0);
    while (total > maxBytes && all.length) {
      const f = all.shift();
      fs.rmSync(file(f.id), { force: true });
      total -= f.size;
      n++;
    }
    return n;
  }

  /** Bir kayıt ekler: { r: 'user'|'assistant', x: metin (müşteri metni GİZLENMİŞ), g?: gizlenen türler, h?: temsilci, b?: bütçe }. */
  function append(id, rec) {
    if (!validId(id)) return;
    fs.appendFileSync(file(id), encrypt(key, { t: new Date(now()).toISOString(), ...rec }) + '\n', { mode: 0o600 });
    if (now() - lastClean > 3600e3) cleanup();
  }

  function read(id) {
    if (!validId(id) || !fs.existsSync(file(id))) return null;
    const out = [];
    for (const line of fs.readFileSync(file(id), 'utf8').split('\n')) {
      if (!line) continue;
      try { out.push(decrypt(key, line)); } catch { out.push({ t: '', r: 'hata', x: '(kayıt çözülemedi: anahtar değişmiş olabilir)' }); }
    }
    return out;
  }

  /** Konuşma listesi (en yeni önce, en çok `limit`): tarih, mesaj sayısı, gizleme etiketi, ilk müşteri mesajının önizlemesi. */
  function list({ limit = 300 } = {}) {
    return files().sort((a, b) => b.mtime - a.mtime).slice(0, limit).map((f) => {
      const msgs = read(f.id) || [];
      const first = msgs.find((m) => m.r === 'user');
      return {
        id: f.id,
        started: msgs[0]?.t || '',
        last: new Date(f.mtime).toISOString(),
        count: msgs.length,
        userCount: msgs.filter((m) => m.r === 'user').length,
        redacted: msgs.some((m) => m.g && m.g.length),
        handoff: msgs.some((m) => m.h),
        preview: first ? String(first.x).slice(0, 140) : '',
        text: msgs.map((m) => m.x).join('\n').toLocaleLowerCase('tr-TR').slice(0, 20_000), // sayfa içi arama için
      };
    });
  }

  function remove(id) {
    if (!validId(id) || !fs.existsSync(file(id))) return false;
    fs.rmSync(file(id), { force: true });
    return true;
  }

  function readStats() {
    try { return JSON.parse(fs.readFileSync(statsFile, 'utf8')); } catch { return {}; }
  }
  /** Günlük özet: mesaj sayısı, yeni konuşma, harcama (yalnız sayılar). Son 120 gün tutulur. */
  function addStats({ messages = 0, conversations = 0, usd = 0 } = {}) {
    const s = readStats();
    const d = istanbulDay(now());
    const r = (s[d] ||= { messages: 0, conversations: 0, usd: 0 });
    r.messages += messages;
    r.conversations += conversations;
    r.usd = Math.round((r.usd + usd) * 1e6) / 1e6;
    const keep = Object.keys(s).sort().slice(-120);
    const out = Object.fromEntries(keep.map((k) => [k, s[k]]));
    const tmp = statsFile + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(out));
    fs.renameSync(tmp, statsFile);
  }
  const stats = (n = 14) => Object.entries(readStats()).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, n).map(([day, v]) => ({ day, ...v }));
  const todaySpend = () => Number(readStats()[istanbulDay(now())]?.usd || 0);

  return { enabled: true, dir, append, read, get: read, list, remove, cleanup, addStats, stats, todaySpend, exists: (id) => validId(id) && fs.existsSync(file(id)) };
}

/** Ortamdan depo (süreç başına tek örnek; globalThis). */
export function storeFromEnv(env = process.env, log = console.log) {
  const G = (globalThis.__sublueAsistan ??= {});
  const sig = [env.ASISTAN_VERI_DIZIN, env.ASISTAN_SIFRE_ANAHTAR, env.ASISTAN_SAKLAMA_GUN, env.ASISTAN_DISK_MB].join('|');
  if (G.store && G.storeSig === sig) return G.store;
  const dir = String(env.ASISTAN_VERI_DIZIN || '').trim();
  const key = keyFrom(env.ASISTAN_SIFRE_ANAHTAR);
  if (!dir || !key) {
    if (dir || env.ASISTAN_SIFRE_ANAHTAR) log('[asistan] UYARI: yazışma kaydı kapalı (ASISTAN_VERI_DIZIN ve en az 32 karakterlik ASISTAN_SIFRE_ANAHTAR birlikte gerekir).');
  }
  G.store = createStore({ dir: dir ? path.resolve(/*turbopackIgnore: true*/ dir) : '', key, days: retentionDays(env), maxBytes: diskLimitBytes(env), log });
  G.storeSig = sig;
  return G.store;
}
