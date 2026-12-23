// GET /api/gorsel?durum=ANAHTAR    görsel bakım raporu (kırık görseller, resmi mağazadaki yeni fotoğraflar)
// GET /api/gorsel?kontrol=ANAHTAR  kontrolü hemen çalıştır ve sayfaları tazele
import { revalidatePath } from 'next/cache';
import { services, keyOk } from '@/lib/sunucu';
import { usedImageUrls } from '@/lib/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const text = (status, body) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const { gorsel } = services();
  if (q.has('kontrol')) {
    if (!keyOk(q.get('kontrol'))) return text(403, 'Yetkisiz');
    await gorsel.run(usedImageUrls());
    try { revalidatePath('/', 'layout'); } catch { /* sayfalar en geç 10 dk içinde yenilenir */ }
    return text(200, gorsel.report());
  }
  if (!keyOk(q.get('durum'))) return text(403, 'Yetkisiz');
  return text(200, gorsel.report());
}
