'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Md } from './AsistanMd.jsx';

// Asistan sohbet paneli (pesinkaca components/PekaPanel.js uyarlaması; isim, destek formu ve görüşme no yok).
// Masaüstünde sağ altta ~380×560 pencere, dar ekranda tam ekran. role="dialog", odak panel içinde döner, Esc kapatır, liste aria-live;
// dokunma hedefleri ≥ 44 px. Model metni hafif Markdown olarak React öğeleriyle çizilir (./AsistanMd.jsx; HTML işlenmez); kıyas
// tabloları yatay kaydırılır, ilk sütun yapışkan. Konuşmanın tarayıcı kopyası bu sekmenin sessionStorage'ında (sb_asistan_v1) tutulur ve
// her mesajla sunucuya gönderilir; sunucunun imzaladığı asistan yanıtları (sig + müşteri mesajı sayısı n) geri gönderilir, konuşma sınırını
// sunucu bunlardan hesaplar. Konuşma belirteci (cid) tarayıcıda rastgele üretilir. Yazışma kaydı sunucuda açıksa (lib/asistan-kayit.js)
// gizlenmiş hâli orada da şifreli saklanır; "Yeni konuşma" yalnız tarayıcı kopyasını siler. Bütçe ya da konuşma sınırı dolunca giriş
// kutusu ve gönder düğmesi devre dışı kalır, açıklama ile WhatsApp / telefon gösterilir.
const KEY = 'sb_asistan_v1';
const load = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    return v && Array.isArray(v.msgs) ? v : null;
  } catch {
    return null;
  }
};
const save = (v) => {
  try {
    if (v) sessionStorage.setItem(KEY, JSON.stringify(v));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* gizli sekme ya da kota: konuşma yalnız bu sayfada sürer */
  }
};
const newCid = () => {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** SSE metnini olaylara böler (akış ve tek parça yanıt için ortak). */
function sseEvents(buf, onEvent) {
  let rest = buf;
  let i;
  while ((i = rest.indexOf('\n\n')) >= 0) {
    const chunk = rest.slice(0, i);
    rest = rest.slice(i + 2);
    let event = 'message';
    let data = '';
    for (const line of chunk.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    try {
      onEvent(event, data ? JSON.parse(data) : {});
    } catch {
      /* bozuk olay atlanır */
    }
  }
  return rest;
}

function Contacts({ cfg, intro, ref }) {
  return (
    <div className="as-card" ref={ref}>
      <p>{intro}</p>
      <div className="as-btns">
        <a className="as-btn as-wa" href={cfg.wa} target="_blank" rel="noopener noreferrer">WhatsApp&apos;tan yaz</a>
        <a className="as-btn as-ghost" href={cfg.tel}>Ara: {cfg.phone}</a>
      </div>
      {cfg.hours && <p className="as-meta">Çalışma saatleri: {cfg.hours}</p>}
    </div>
  );
}

export default function AsistanPanel({ cfg, onClose }) {
  const saved = useRef(load());
  const [cid, setCid] = useState(saved.current?.cid || '');
  const [msgs, setMsgs] = useState(saved.current?.msgs || []);
  const [live, setLive] = useState(null); // akan yanıt: { text, status }
  const [busy, setBusy] = useState(false);
  const [handoff, setHandoff] = useState(Boolean(saved.current?.handoff));
  const [budget, setBudget] = useState(false);
  const [limited, setLimited] = useState(false); // konuşma sınırı (sunucu: done { limit: 'turns' })
  const [text, setText] = useState('');
  const box = useRef(null);
  const list = useRef(null);
  const input = useRef(null);
  const card = useRef(null);
  const focusCard = useRef(false);
  const titleId = useId();
  const blocked = budget || limited;

  // "Temsilciyle görüş" ya da sınır dolunca odak iletişim kartının ilk bağlantısına taşınır (basılan düğme kaybolduğu için odak
  // sayfaya düşmesin; Esc ve odak tuzağı panel içinde çalışmaya devam eder). Kart yoksa giriş kutusuna.
  useEffect(() => {
    if (!focusCard.current) return;
    focusCard.current = false;
    const a = card.current?.querySelector('a[href]');
    if (a) a.focus();
    else input.current?.focus();
  }, [handoff, budget, limited, busy]);
  const focusInput = () => {
    if (input.current && !input.current.disabled) input.current.focus();
    else card.current?.querySelector('a[href]')?.focus();
  };

  useEffect(() => {
    if (msgs.length) save({ cid, msgs: msgs.slice(-60), handoff });
  }, [cid, msgs, handoff]);
  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, live, handoff, budget]);

  // Odak tuzağı ve Esc.
  const onKey = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...box.current.querySelectorAll('a[href], button:not([disabled]), textarea:not([disabled]), input:not([type="hidden"]), [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [onClose]
  );

  function reset() {
    save(null);
    setCid('');
    setMsgs([]);
    setHandoff(false);
    setBudget(false);
    setLimited(false);
    setLive(null);
    setText('');
    input.current?.focus();
  }

  async function send(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || busy || blocked || t.length > cfg.maxChars) return;
    const c = cid || newCid();
    if (!cid) setCid(c);
    setText('');
    setBusy(true);
    // Geçmiş: hata mesajları gönderilmez; sunucu imzasız asistan mesajlarını zaten modele vermez.
    const history = msgs.filter((m) => !m.error).slice(-cfg.history).map((m) => ({ role: m.role, text: m.text, ...(m.sig ? { sig: m.sig, n: m.n } : {}) }));
    const userIndex = msgs.length;
    setMsgs((m) => [...m, { role: 'user', text: t }]);
    let acc = '';
    let sources = null;
    let hosts = null;
    let sig = '';
    let n = 0;
    let stopped = false;
    let failed = '';
    setLive({ text: '', status: '' });
    const onEvent = (ev, d) => {
      if (ev === 'delta') {
        acc += d.t || '';
        setLive({ text: acc, status: '' });
      } else if (ev === 'status') setLive({ text: acc, status: d.text || '' });
      else if (ev === 'redacted') setMsgs((m) => m.map((x, k) => (k === userIndex && x.role === 'user' ? { ...x, redacted: true } : x)));
      else if (ev === 'handoff') setHandoff(true);
      else if (ev === 'budget') {
        setBudget(true);
        stopped = true;
      }
      else if (ev === 'sources') {
        sources = d.list?.length ? d.list : null;
        hosts = d.hosts?.length ? d.hosts : null;
      } else if (ev === 'done') {
        sig = d.sig || '';
        n = Number.isInteger(d.n) ? d.n : 0;
        if (d.limit === 'turns') {
          setLimited(true);
          stopped = true;
        }
      }
      else if (ev === 'error') failed = d.message || 'Bir sorun oluştu.';
    };
    try {
      const res = await fetch('/api/asistan/mesaj', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
        body: JSON.stringify({ cid: c, text: t, history }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('text/event-stream')) {
        const r = await res.json().catch(() => ({}));
        failed = r.error || 'Mesajınız iletilemedi. Lütfen tekrar deneyin.';
      } else if (res.body?.getReader) {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf = sseEvents(buf + dec.decode(value, { stream: true }).replace(/\r\n?/g, '\n'), onEvent);
        }
        sseEvents(`${buf}\n\n`, onEvent);
      } else {
        sseEvents(`${(await res.text()).replace(/\r\n?/g, '\n')}\n\n`, onEvent);
      }
    } catch {
      failed = 'Bağlantı kurulamadı. Lütfen tekrar deneyin.';
    }
    // Hata olursa akan metnin ardına hata metni eklenir (sunucunun kaydettiğiyle aynı: yarım yanıt + hazır metin).
    const final = failed ? (acc.trim() ? `${acc.trim()}\n\n${failed}` : failed) : acc;
    if (final) setMsgs((m) => [...m, { role: 'assistant', text: final, ...(failed ? { error: true } : {}), ...(sig && !failed ? { sig, n } : {}), ...(sources ? { sources } : {}), ...(hosts ? { hosts } : {}) }]);
    if (stopped) focusCard.current = true;
    setLive(null);
    setBusy(false);
    if (!stopped) setTimeout(focusInput, 0);
  }

  const over = text.length > cfg.maxChars;
  return (
    <div className="as-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={box} onKeyDown={onKey}>
      <header className="as-head">
        <span className="as-avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 2.5l2.2 5.3 5.3 2.2-5.3 2.2L12 17.5l-2.2-5.3L4.5 10l5.3-2.2Z" /></svg>
        </span>
        <h2 className="as-title" id={titleId}>{cfg.title}<span className="as-sub">Gerçek bir kişi değildir</span></h2>
        <button type="button" className="as-hbtn" onClick={reset} disabled={busy} title="Yeni konuşma">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          <span className="as-new-txt">Yeni<span className="sr-only"> konuşma</span></span>
        </button>
        <button type="button" className="as-hbtn" onClick={onClose} aria-label="Asistanı kapat">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      </header>
      <div className="as-list" ref={list} role="log" aria-live="polite" aria-busy={busy}>
        <div className="as-msg is-bot"><Md text={cfg.welcome} /></div>
        {msgs.map((m, i) => (
          <div key={i} className={`as-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}${m.error ? ' is-err' : ''}`}>
            {m.role === 'user' ? <p>{m.text}</p> : <Md text={m.text} hosts={m.hosts || null} />}
            {m.role === 'user' && m.redacted && <p className="as-redacted">{cfg.notice}</p>}
            {m.sources?.length > 0 && (
              <p className="as-src">
                Kaynaklar:{' '}
                {m.sources.map((s, j) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer nofollow">
                    {s.title || s.url}
                    {j < m.sources.length - 1 ? ', ' : ''}
                  </a>
                ))}
              </p>
            )}
          </div>
        ))}
        {live && (
          <div className="as-msg is-bot">
            {live.text ? <Md text={live.text} /> : null}
            {(!live.text || live.status) && (
              <p className="as-typing"><span className="as-dots" aria-hidden="true"><i /><i /><i /></span><span>{live.status || 'Yanıt hazırlanıyor…'}</span></p>
            )}
          </div>
        )}
        {handoff && !blocked && <Contacts ref={card} cfg={cfg} intro="Bir müşteri temsilcimizle görüşmek için:" />}
      </div>
      {blocked ? (
        <div className="as-blocked" role="status">
          <Contacts ref={card} cfg={cfg} intro={budget ? 'Asistan şu an yanıt veremiyor. Ekibimize buradan ulaşabilirsiniz:' : 'Konuşma sınırı doldu. "Yeni konuşma" ile yeniden başlayabilir ya da ekibimize buradan ulaşabilirsiniz:'} />
        </div>
      ) : (
        <p className="as-hint" id={`${titleId}-hint`}>{cfg.hint}</p>
      )}
      <form className="as-input" onSubmit={send}>
        <label className="sr-only" htmlFor={`${titleId}-in`}>Asistana mesajınız</label>
        <textarea id={`${titleId}-in`} ref={input} rows={1} value={text} placeholder={budget ? 'Asistan şu an yanıt veremiyor' : limited ? 'Konuşma sınırı doldu' : 'Sorunuzu yazın…'} disabled={blocked} maxLength={cfg.maxChars + 50}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }}
          aria-invalid={over} aria-describedby={blocked ? undefined : `${titleId}-hint`} />
        <button className="as-send" disabled={busy || blocked || !text.trim() || over} aria-label="Gönder">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M3 20.5 21 12 3 3.5l.01 6.6L15 12 3.01 13.9Z" /></svg>
        </button>
      </form>
      <p className="as-foot">
        {over ? <span className="as-err">En fazla {cfg.maxChars} karakter ({text.length}).</span> : <>Yapay zekâ yanıtları hatalı olabilir. <a href="/gizlilik/#asistan" target="_blank">Gizlilik</a></>}
        {!handoff && !blocked && (
          <button type="button" className="as-link" onClick={() => { focusCard.current = true; setHandoff(true); }}>Temsilciyle görüş</button>
        )}
      </p>
    </div>
  );
}
