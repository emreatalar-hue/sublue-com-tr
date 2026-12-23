// İçerik Güvenlik Politikası (CSP) ihlal raporları: tarayıcılar buraya gönderir, sunucu günlüğüne yazılır (rapor modu denemesi için).
// Kötüye kullanıma karşı: gövde 8 KB ile sınırlı, dakikada en fazla 30 kayıt.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const G = globalThis.__cspLog || (globalThis.__cspLog = { t: 0, n: 0 });

export async function POST(req) {
  const now = Date.now();
  if (now - G.t > 60e3) { G.t = now; G.n = 0; }
  if (++G.n <= 30) {
    try {
      const txt = (await req.text()).slice(0, 8192);
      const j = JSON.parse(txt); const r = j['csp-report'] || (Array.isArray(j) ? j[0] && j[0].body : j) || {};
      console.log(new Date().toISOString(), 'CSP:', (r['violated-directive'] || r.effectiveDirective || '?'), '→', (r['blocked-uri'] || r.blockedURL || '?'), 'sayfa:', (r['document-uri'] || r.documentURL || '?'));
    } catch { /* geçersiz rapor yok sayılır */ }
  }
  return new Response(null, { status: 204 });
}
