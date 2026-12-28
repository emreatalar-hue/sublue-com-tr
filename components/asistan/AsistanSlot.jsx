'use client';
import { lazy, Suspense, useEffect, useState } from 'react';

// Yapay zekâ asistanı yükleyicisi (pesinkaca components/PekaSlot.js uyarlaması). Sayfalar önbellekli (ISR) üretildiği için asistanın açık
// olup olmadığı derlemede değil, çalışma anında öğrenilir: tarayıcı boşta kalınca /api/asistan/ayar sorulur (sonuç bu sekmede 10 dk
// saklanır). Kapalıyken uç 404 döner ve hiçbir şey çizilmez; düğme (AsistanLauncher) ve panel (AsistanPanel) kodu yalnız açıkken iner.
const Launcher = lazy(() => import('./AsistanLauncher.jsx'));
const KEY = 'sb_asistan_ayar';

export default function AsistanSlot() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    if (window.location.pathname.startsWith('/yonetim/')) return;
    let off = false;
    const run = () => {
      try {
        const c = JSON.parse(sessionStorage.getItem(KEY) || 'null');
        if (c && Date.now() - c.at < 600e3) return void (c.cfg && !off && setCfg(c.cfg));
      } catch { /* gizli sekme */ }
      fetch('/api/asistan/ayar', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
        .then((c) => {
          const ok = c && c.enabled ? c : null;
          try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), cfg: ok })); } catch { /* gizli sekme */ }
          if (ok && !off) setCfg(ok);
        });
    };
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    const id = idle(run, { timeout: 4000 });
    return () => { off = true; (window.cancelIdleCallback || clearTimeout)(id); };
  }, []);
  if (!cfg) return null;
  return <Suspense fallback={null}><Launcher cfg={cfg} /></Suspense>;
}
