'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// Asistanın sağ alttaki düğmesi (pesinkaca components/PekaLauncher.js uyarlaması; isim yok). Panel (AsistanPanel.jsx) ayrı pakettir:
// düğmenin üzerine gelince / dokununca / odaklanınca önceden, tıklanınca yüklenir. Açık durumu sessionStorage'da; geniş ekranda sayfa
// değişince panel boşta yeniden açılır. Düğme WhatsApp düğmesinin üstünde durur (globals.css → .as-fab).
const OPEN_KEY = 'sb_asistan_acik';
let loader = null;
const loadPanel = () => (loader ||= import('./AsistanPanel.jsx').then((m) => m.default));

export default function AsistanLauncher({ cfg }) {
  const [Panel, setPanel] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const fab = useRef(null);

  const show = useCallback(async () => {
    setBusy(true);
    try {
      const P = await loadPanel();
      setPanel(() => P);
      setOpen(true);
      try { sessionStorage.setItem(OPEN_KEY, '1'); } catch { /* gizli sekme */ }
    } catch {
      loader = null;
    } finally {
      setBusy(false);
    }
  }, []);

  const hide = useCallback(() => {
    setOpen(false);
    try { sessionStorage.removeItem(OPEN_KEY); } catch { /* gizli sekme */ }
    setTimeout(() => fab.current?.focus(), 0);
  }, []);

  useEffect(() => {
    let was = false;
    try { was = sessionStorage.getItem(OPEN_KEY) === '1'; } catch { /* gizli sekme */ }
    // Dar ekranda panel tüm ekranı kaplar; yeni sayfayı örtmesin diye yeniden açılmaz.
    if (!was || !window.matchMedia('(min-width: 761px)').matches) return;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    const id = idle(() => show());
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, [show]);

  useEffect(() => {
    document.body.classList.toggle('as-open', open);
  }, [open]);

  return (
    <>
      {!open && (
        <button ref={fab} type="button" className="as-fab" aria-haspopup="dialog" aria-label="Yapay zekâ asistanına soru sorun"
          onPointerEnter={loadPanel} onFocus={loadPanel} onTouchStart={loadPanel} onClick={show} disabled={busy}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path fill="#0a1222" d="M12 5.6l1.1 2.6 2.6 1.1-2.6 1.1L12 13l-1.1-2.6-2.6-1.1 2.6-1.1Z" /></svg>
          <span>Soru sor</span>
        </button>
      )}
      {open && Panel && <Panel cfg={cfg} onClose={hide} />}
    </>
  );
}
