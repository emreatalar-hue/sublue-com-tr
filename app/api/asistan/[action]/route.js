// Yapay zekâ asistanı uçları (lib/asistan-service.js). Asistan kapalıyken (ASISTAN=1 ve ANTHROPIC_API_KEY yoksa) /ayar 200 { acik: false }
// döner (tarayıcı konsolunda hata olmasın), diğer uçlar 404.
//   GET  /api/asistan/ayar   → panel ayarları (karşılama metni, sınırlar, WhatsApp/telefon)
//   POST /api/asistan/mesaj  { text, history: [{ role, text, sig?, n? }], cid } → text/event-stream (SSE); hata akış açılmadan JSON döner
// POST'ta kaynak (Origin) denetimi, gövde sınırı ve IP başına hız sınırı. IP saklanmaz. Müşteri bağlantıyı keserse (akış iptali ya da
// request.signal) model çağrısı iptal edilir; o ana kadarki kullanım harcamaya yazılır.
import { prepareMessage, streamMessage, widgetConfig } from '../../../../lib/asistan-service.js';
import { LIMITS } from '../../../../lib/asistan-config.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Bir mesaj en çok LIMITS.toolRounds (4) × LIMITS.callTimeoutMs (45 sn) çağrı ve LIMITS.turnMs (170 sn) toplam sürer.
export const maxDuration = 180;

const NO_STORE = { 'Cache-Control': 'no-store' };
const fail = (status, error) => Response.json({ ok: false, error }, { status, headers: NO_STORE });
// Ziyaretçi IP'si: X-Forwarded-For listesinin SON öğesi (ters vekilin eklediği; app/api/talep ile aynı)
const ipOf = (h) => (h.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean).pop() || h.get('x-real-ip') || 'yerel';
const hostOf = (u) => { try { return new URL(u).host.toLowerCase(); } catch { return ''; } };

export async function GET(request, { params }) {
  const { action } = await params;
  if (action !== 'ayar') return fail(404, 'Bulunamadı.');
  const cfg = widgetConfig();
  return Response.json(cfg || { acik: false }, { headers: NO_STORE });
}

async function readJson(req, limit) {
  if (Number(req.headers.get('content-length') || 0) > limit) throw new Error('büyük');
  const r = req.body && req.body.getReader ? req.body.getReader() : null;
  if (!r) return {};
  const parts = []; let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.byteLength;
    if (n > limit) { try { await r.cancel(); } catch {} throw new Error('büyük'); }
    parts.push(Buffer.from(value));
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8') || '{}');
}

export async function POST(request, { params }) {
  const { action } = await params;
  if (!widgetConfig() || action !== 'mesaj') return fail(404, 'Bulunamadı.');
  const h = request.headers;
  const origin = h.get('origin') || '';
  if (!origin || hostOf(origin) !== String(h.get('host') || '').toLowerCase()) return fail(403, 'Geçersiz istek kaynağı.');
  let body;
  try { body = await readJson(request, LIMITS.bodyBytes); } catch { return fail(400, 'Geçersiz istek.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'Geçersiz istek.');
  const prep = prepareMessage(body, ipOf(h));
  if (prep.error) return fail(prep.status, prep.error);
  const enc = new TextEncoder();
  // Müşteri bağlantıyı kesince (akış iptal edilir ya da istek sinyali düşer) model çağrısı iptal edilir.
  const ac = new AbortController();
  const stop = () => { if (!ac.signal.aborted) ac.abort(); };
  if (request.signal) {
    if (request.signal.aborted) stop();
    else request.signal.addEventListener('abort', stop, { once: true });
  }
  let open = true;
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event, data) => {
        if (!open) return;
        try { controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data ?? {})}\n\n`)); } catch { open = false; stop(); }
      };
      try {
        await streamMessage(prep, emit, { signal: ac.signal });
      } catch (err) {
        console.error('[asistan akış]', err.message);
        emit('error', { message: 'Bir sorun oluştu. Lütfen tekrar deneyin.' });
      } finally {
        request.signal?.removeEventListener?.('abort', stop);
        if (open) try { controller.close(); } catch {}
      }
    },
    cancel() {
      open = false;
      stop();
    },
  });
  return new Response(stream, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } });
}
