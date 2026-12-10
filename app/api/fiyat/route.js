// GET /api/fiyat                  canlı fiyat/stok JSON (30 dk önbellek; app.js sayfadaki fiyatları bununla tazeler)
// GET /api/fiyat?durum=ANAHTAR    okunabilir sağlık raporu
// GET /api/fiyat?yenile=ANAHTAR   önbelleği hemen yenile (&onayla=1: %50'den büyük fiyat değişimini onayla)
// GET /api/fiyat?sayfalar=ANAHTAR yalnızca sayfaları yeniden üret (fiyat zamanlayıcısı ve fiyat denetimi kullanır)
import { revalidatePath } from 'next/cache';
import { services, keyOk, internalOk } from '@/lib/sunucu';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const text = (status, body, extra = {}) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...extra } });

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const { fiyat } = services();
  if (q.has('durum')) {
    if (!keyOk(q.get('durum'))) return text(403, 'Yetkisiz');
    return text(200, fiyat.report(), { 'Cache-Control': 'no-store' });
  }
  if (q.has('sayfalar')) {
    const k = q.get('sayfalar');
    if (!(keyOk(k) || internalOk(k))) return text(403, 'Yetkisiz');
    try { revalidatePath('/', 'layout'); } catch (e) { return text(500, 'Yenilenemedi: ' + e.message); }
    return Response.json({ ok: true, yenilendi: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } });
  }
  const force = q.has('yenile') && keyOk(q.get('yenile'));
  if (q.has('yenile') && !force) return text(403, 'Yetkisiz');
  const r = await fiyat.current({ force, approveJumps: force && q.get('onayla') === '1' });
  if (force) { try { revalidatePath('/', 'layout'); } catch { /* sayfalar en geç 10 dk içinde zaten yenilenir */ } }
  return Response.json(r.body, { status: r.status, headers: { 'Cache-Control': force ? 'no-store' : 'public, max-age=300' } });
}
