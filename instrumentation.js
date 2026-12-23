// Next.js sunucusu açılınca bir kez çalışır: fiyatları arka planda 30 dakikada bir yeniler (cron gerekmez).
// Buradaki hiçbir hata siteyi durdurmamalı: yakalanır ve kayda yazılır.
// ÖNEMLİ: import, `if (process.env.NEXT_RUNTIME === 'nodejs')` bloğunun İÇİNDE kalmalı; Next.js bu dosyayı edge ortamı için de
// derler ve bu kalıbı görünce Node.js modüllerini edge derlemesinden çıkarır. "değilse return" biçimi derlemeyi bozar.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (process.env.NEXT_PHASE === 'phase-production-build') return;
    try {
      const { startPriceTimer } = await import('./lib/sunucu.js');
      startPriceTimer();
    } catch (e) {
      console.error(new Date().toISOString(), 'UYARI: arka plan görevleri başlatılamadı, site çalışmaya devam ediyor:', e && e.stack ? e.stack : e);
    }
  }
}
