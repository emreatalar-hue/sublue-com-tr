// İzleme servisleri için: sunucu ayakta mı?
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
