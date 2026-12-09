// POST /api/talep   "Stoğa girince haber ver" formu → data/talepler.csv + e-posta
import { services } from '@/lib/sunucu';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const LIMIT = 16 * 1024;
const json = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Gövde parça parça okunur; sınır aşılınca hemen kesilir (Content-Length olmayan "chunked" isteklerde de)
async function readCapped(req, limit) {
  const r = req.body && req.body.getReader ? req.body.getReader() : null;
  if (!r) return new Uint8Array(0);
  const parts = []; let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.byteLength;
    if (n > limit) { try { await r.cancel(); } catch {} throw new Error('büyük'); }
    parts.push(value);
  }
  return Buffer.concat(parts.map((x) => Buffer.from(x)));
}

async function readFields(req) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > LIMIT) throw new Error('büyük');
  const buf = await readCapped(req, LIMIT);
  const ct = req.headers.get('content-type') || '';
  if (ct.includes('multipart/form-data') || ct.includes('application/x-www-form-urlencoded')) {
    const fd = await new Request('http://x', { method: 'POST', headers: { 'content-type': ct }, body: buf }).formData();
    return Object.fromEntries([...fd.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '']));
  }
  return Object.fromEntries(new URLSearchParams(Buffer.from(buf).toString('utf8')));
}

function handle(req, method, fields) {
  const h = req.headers;
  // Ziyaretçi IP'si: X-Forwarded-For listesinin SON öğesi (ters vekilin/Next sunucusunun eklediği; ziyaretçi taklit edemez)
  const ip = (h.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean).pop() || h.get('x-real-ip') || 'yerel';
  const r = services().talep.handle({ method, fields, ip, origin: h.get('origin') || h.get('referer') || '', host: h.get('host') || '' });
  return json(r.status, r.body);
}

export async function POST(req) {
  let fields;
  try { fields = await readFields(req); } catch { return json(413, { ok: false, error: 'İstek çok büyük.' }); }
  return handle(req, 'POST', fields);
}
export function GET(req) { return handle(req, 'GET', {}); }
