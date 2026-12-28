// Asistan yazışmaları yönetimi (lib/asistan-yonetim.js). Şifre (≥12 karakter) ya da yazışma kaydı yapılandırılmamışsa veya IP kısıtına
// uymayan istekte 404.
//   POST /api/yonetim/asistan/giris  (form: sifre)      → oturum çerezi, /yonetim/asistan/'a döner (IP başına 10 dk'da 5, toplam 30 deneme)
//   POST /api/yonetim/asistan/cikis                    → çerez silinir
//   POST /api/yonetim/asistan/sil    (form: id, onay)  → yazışma silinir (oturum + kaynak denetimi); ?silindi=1 başarılı, ?silindi=0 başarısız
import { adminVisible, passwordOk, loginAllowed, makeSession, sessionOk, cookieHeader, cookieValue, removeConversation } from '../../../../../lib/asistan-yonetim.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PAGE = '/yonetim/asistan/';
const ipOf = (h) => (h.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean).pop() || h.get('x-real-ip') || 'yerel';
const hostOf = (u) => { try { return new URL(u).host.toLowerCase(); } catch { return ''; } };
const go = (to, cookie) => new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });
const notFound = () => new Response('Bulunamadı.', { status: 404, headers: { 'Cache-Control': 'no-store' } });

async function form(req) {
  if (Number(req.headers.get('content-length') || 0) > 4096) return {};
  const t = await req.text();
  return t.length > 4096 ? {} : Object.fromEntries(new URLSearchParams(t));
}

export function GET() { return notFound(); }

export async function POST(request, { params }) {
  const { action } = await params;
  const h = request.headers;
  const ip = ipOf(h);
  if (!adminVisible(ip) || !['giris', 'cikis', 'sil'].includes(action)) return notFound();
  // Kaynak denetimi (CSRF): form bu sitenin sayfasından gelmeli.
  const origin = h.get('origin') || h.get('referer') || '';
  if (!origin || hostOf(origin) !== String(h.get('host') || '').toLowerCase()) return new Response('Geçersiz istek kaynağı.', { status: 403 });
  const f = await form(request);
  if (action === 'giris') {
    if (!loginAllowed(ip)) return go(PAGE + '?hata=cok');
    if (!passwordOk(f.sifre)) return go(PAGE + '?hata=1');
    return go(PAGE, cookieHeader(makeSession()));
  }
  if (action === 'cikis') return go(PAGE, cookieHeader('', 0));
  if (!sessionOk(cookieValue(h.get('cookie')))) return go(PAGE);
  if (f.onay !== 'evet') return go(PAGE);
  let ok = false;
  try {
    ok = removeConversation(f.id);
  } catch (e) {
    console.error('[asistan] yazışma silinemedi:', e.code || e.message);
  }
  return go(PAGE + (ok ? '?silindi=1' : '?silindi=0'));
}
