// Yapay zekâ alışveriş asistanı ayarları ve maliyet hesabı. Saf modül: dosyaya ve ağa dokunmaz.
// Emre'nin isteği (2026-12-28): "Peşin kaça'da yer alan yapay zekâ asistanını buraya kur. İsim vermeyelim. Ürünler için araştırma yapsın.
// Bilmediği ürünler hakkında konuşmasın." pesinkaca.com lib/peka-config.js'in uyarlamasıdır (aynı sınırlar, aynı fiyat tablosu).
//
// Ortam değişkenleri (değerleri yalnız Easypanel'de; README.md → "Yapay zekâ asistanı"):
//   ASISTAN=1                    asistanı AÇAR (varsayılan kapalı). Tanımsız / başka değer → düğme yok, /api/asistan/* uçları 404,
//                                gizlilik metninde asistan bölümü yok. ANTHROPIC_API_KEY de gerekir.
//   ANTHROPIC_API_KEY            Anthropic API anahtarı (yalnız sunucuda; tarayıcıya hiç gitmez).
//   ASISTAN_MODEL                model kimliği (varsayılan pesinkaca ile aynı: claude-sonnet-5-6).
//   ASISTAN_GUNLUK_LIMIT_USD     günlük harcama tavanı, ABD doları (varsayılan 5). Dolunca API çağrılmaz; WhatsApp / telefon gösterilir.
//   ASISTAN_EFFORT / ASISTAN_THINKING   düşünme derinliği (varsayılan effort low, thinking gönderilmez; pesinkaca ile aynı).
//   ASISTAN_FIYAT_GIRDI / _CIKTI / _ONBELLEK_YAZ / _ONBELLEK_OKU   milyon token başına USD (fiyat tablosunu ezer)
//   ASISTAN_FIYAT_ARAMA          web araması başına USD (varsayılan 0,01)
//   ASISTAN_API_URL              YALNIZ testler / ekran görüntüleri için sahte API adresi (üretimde tanımlanmaz).

export const DEFAULT_MODEL = 'claude-sonnet-5-6';
/** Başlık (isim yok; Emre'nin kararı: "İsim vermeyelim"). */
export const TITLE = 'SUBLUE Türkiye yapay zekâ asistanı';

// Sınırlar (pesinkaca ile aynı; maliyet ve kötüye kullanım için).
export const LIMITS = Object.freeze({
  messageChars: 1000, // müşteri mesajı en çok
  turns: 30, // bir konuşmada en çok müşteri mesajı
  maxTokens: 2000, // bir API çağrısında en çok çıktı token'ı (düşünme dahil)
  historyMessages: 24, // tarayıcının gönderdiği ve modele giden önceki mesaj sayısı (son N)
  historyChars: 2000, // geçmişteki tek mesaj en çok (asistan metni de kırpılır)
  historyTotalChars: 24_000, // geçmişin toplamı en çok
  toolRounds: 4, // bir müşteri mesajında en çok API çağrısı (araç döngüsü)
  callTimeoutMs: 45_000, // tek API çağrısı en çok (web araması dahil)
  turnMs: 170_000, // bir müşteri mesajının toplam süresi (uç maxDuration 180 sn)
  // Web hakları (Emre'nin kararı, 2026-12-28: rakip ürünle teknik kıyas): araç tanımındaki üst sınır kıyas içindir (arama 3, okuma 4);
  // kıyas dışındaki sorularda istem en çok 2 arama / 3 okuma ister (pesinkaca ile aynı).
  webSearches: 3, // bir müşteri mesajında en çok web araması (kıyas)
  webFetches: 4, // bir müşteri mesajında en çok sayfa okuma (kıyas)
  webSearchesNormal: 2,
  webFetchesNormal: 3,
  ipMessages10m: [20, 600], // IP başına 10 dakikada 20 mesaj
  ipMessagesDay: [60, 86400], // IP başına günde 60 mesaj
  bodyBytes: 64_000, // istek gövdesi en çok (24 mesajlık geçmiş dahil)
});

// Model fiyatları (milyon token başına USD; pesinkaca lib/peka-config.js PRICES ile aynı, 2026-12-24).
// cacheWrite: 5 dakikalık önbellek yazımı; cacheRead: önbellekten okuma. Tabloda olmayan model için varsayılan modelin fiyatı.
export const PRICES = Object.freeze({
  'claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  'claude-sonnet-5-6': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  'claude-opus-5-6': { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
});
export const WEB_SEARCH_USD = 0.01; // 1.000 arama 10 USD

const num = (v, def, { min = 0, max = 1e9 } = {}) => {
  if (v === undefined || v === null || String(v).trim() === '') return def;
  const n = Number(String(v).trim().replace(',', '.'));
  return Number.isFinite(n) && n >= min && n <= max ? n : def;
};

/** Asistan açık mı: yalnız ASISTAN=1 VE API anahtarı varsa (varsayılan kapalı; Emre açar). */
export const asistanEnabled = (env = process.env) => String(env.ASISTAN ?? '').trim() === '1' && Boolean(String(env.ANTHROPIC_API_KEY || '').trim());

export const asistanModel = (env = process.env) => {
  const m = String(env.ASISTAN_MODEL || '').trim();
  return /^[a-z0-9][a-z0-9.-]{2,80}$/.test(m) ? m : DEFAULT_MODEL;
};

export const dailyLimitUsd = (env = process.env) => num(env.ASISTAN_GUNLUK_LIMIT_USD, 5, { min: 0, max: 10_000 });

/** Sahte API adresi yalnız açıkça http(s) verildiyse; varsayılan Anthropic Messages API. */
export const apiUrl = (env = process.env) => {
  const u = String(env.ASISTAN_API_URL || '').trim();
  return /^https?:\/\/[^\s"'<>]+$/.test(u) ? u : 'https://api.anthropic.com/v1/messages';
};

/** Fiyat tablosu (ortamdaki değerler tabloyu ezer). */
export function priceTable(model = asistanModel(), env = process.env) {
  const base = PRICES[model] || PRICES[DEFAULT_MODEL];
  return {
    input: num(env.ASISTAN_FIYAT_GIRDI, base.input, { max: 1000 }),
    output: num(env.ASISTAN_FIYAT_CIKTI, base.output, { max: 1000 }),
    cacheWrite: num(env.ASISTAN_FIYAT_ONBELLEK_YAZ, base.cacheWrite, { max: 1000 }),
    cacheRead: num(env.ASISTAN_FIYAT_ONBELLEK_OKU, base.cacheRead, { max: 1000 }),
    search: num(env.ASISTAN_FIYAT_ARAMA, WEB_SEARCH_USD, { max: 10 }),
  };
}

const int = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);

/**
 * API yanıtının `usage` alanından maliyet (USD). Web okuma ayrıca ücretlenmez (içerik girdi token'ı sayılır).
 * Dönüş: { usd, input, output, cacheWrite, cacheRead, searches, fetches }.
 */
export function costOf(usage, prices = priceTable()) {
  const u = usage || {};
  const input = int(u.input_tokens);
  const output = int(u.output_tokens);
  const cacheWrite = int(u.cache_creation_input_tokens);
  const cacheRead = int(u.cache_read_input_tokens);
  const searches = int(u.server_tool_use?.web_search_requests);
  const fetches = int(u.server_tool_use?.web_fetch_requests);
  const usd = (input * prices.input + output * prices.output + cacheWrite * prices.cacheWrite + cacheRead * prices.cacheRead) / 1e6 + searches * prices.search;
  return { usd: Math.round(usd * 1e6) / 1e6, input, output, cacheWrite, cacheRead, searches, fetches };
}

/** İki maliyet kaydını toplar. */
export const addCost = (a, b) => ({
  usd: Math.round(((a?.usd || 0) + (b?.usd || 0)) * 1e6) / 1e6,
  input: (a?.input || 0) + (b?.input || 0),
  output: (a?.output || 0) + (b?.output || 0),
  cacheWrite: (a?.cacheWrite || 0) + (b?.cacheWrite || 0),
  cacheRead: (a?.cacheRead || 0) + (b?.cacheRead || 0),
  searches: (a?.searches || 0) + (b?.searches || 0),
  fetches: (a?.fetches || 0) + (b?.fetches || 0),
});

/** Bütçe kapısı: bugünkü harcama tavana ulaştıysa true (tavan 0 ise asistan API çağırmaz). */
export const budgetReached = (spentUsd, limitUsd = dailyLimitUsd()) => !(Number(spentUsd || 0) < Number(limitUsd));

/** İstanbul takvim günü (YYYY-MM-DD). */
export const istanbulDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
