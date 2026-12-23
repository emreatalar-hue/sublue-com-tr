// İzleme servisleri için: sunucu ayakta mı? "basladi": sunucunun (son yayının) başlama zamanı — otomatik yayının çalıştığını dışarıdan doğrulamak için
export const dynamic = 'force-dynamic';
const BASLADI = new Date().toISOString();
export function GET() {
  return Response.json({ ok: true, basladi: BASLADI }, { headers: { 'Cache-Control': 'no-store' } });
}
