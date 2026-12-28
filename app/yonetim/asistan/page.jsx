// Asistan yazışmaları (yalnız Emre): giriş formu, konuşma listesi (arama), yazışma görünümü, onaylı silme, günlük sayılar.
// Veriler lib/asistan-yonetim.js adminView() ile yalnız geçerli oturumda okunur. noindex; sitemap'te yok; robots.txt Disallow /yonetim/.
// Asistan yanıtları paneldeki güvenli çiziciyle (components/asistan/AsistanMd.jsx; HTML işlenmez, dış bağlantı yok) çizilir; kıyas
// tabloları yatay kaydırılır. Müşteri mesajları düz metindir.
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { adminView, COOKIE } from '@/lib/asistan-yonetim';
import { Md } from '@/components/asistan/AsistanMd.jsx';

export const dynamic = 'force-dynamic';
export const metadata = { title: { absolute: 'Asistan yazışmaları | Yönetim' }, robots: { index: false, follow: false } };

const ipOf = (h) => (h.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean).pop() || h.get('x-real-ip') || 'yerel';
const tarih = (iso) => (iso ? new Date(iso).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const usd = (n) => `${Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} USD`;
const ARAMA_JS = `(function(){var i=document.getElementById('yn-ara');if(!i)return;i.addEventListener('input',function(){var q=i.value.toLocaleLowerCase('tr-TR').trim();document.querySelectorAll('.yn-row').forEach(function(r){r.hidden=!!q&&r.getAttribute('data-t').indexOf(q)<0;});});})();document.querySelectorAll('form[data-onay]').forEach(function(f){f.addEventListener('submit',function(e){if(!confirm(f.getAttribute('data-onay')))e.preventDefault();});});`;

function Ozet({ stats }) {
  if (!stats.length) return null;
  return (
    <details className="yn-ozet"><summary>Günlük özet (son 14 gün)</summary>
      <table><thead><tr><th>Gün</th><th>Mesaj</th><th>Yeni konuşma</th><th>Harcama</th></tr></thead>
        <tbody>{stats.map((s) => <tr key={s.day}><td>{s.day.split('-').reverse().join('.')}</td><td>{s.messages}</td><td>{s.conversations}</td><td>{usd(s.usd)}</td></tr>)}</tbody></table>
    </details>
  );
}

export default async function Yonetim({ searchParams }) {
  const q = (await searchParams) || {};
  const c = await cookies();
  const h = await headers();
  const v = adminView({ session: c.get(COOKIE)?.value || '', ip: ipOf(h), query: { k: q.k, hata: q.hata, silindi: q.silindi } });
  if (v.kind === '404') notFound();
  if (v.kind === 'login') {
    return (
      <main className="yn wrap sec">
        <h1>Asistan yazışmaları</h1>
        <form className="yn-giris" method="post" action="/api/yonetim/asistan/giris">
          <label>Şifre<input type="password" name="sifre" autoComplete="current-password" required autoFocus /></label>
          {v.error && <p className="yn-hata" role="alert">{v.error}</p>}
          <button className="btn" type="submit">Giriş</button>
        </form>
      </main>
    );
  }
  return (
    <main className="yn wrap sec">
      <div className="yn-ust">
        <h1>Asistan yazışmaları</h1>
        <form method="post" action="/api/yonetim/asistan/cikis"><button className="btn btn-alt" type="submit">Çıkış</button></form>
      </div>
      {!v.storeOn && <p className="yn-hata">Yazışma kaydı kapalı: Easypanel'de ASISTAN_VERI_DIZIN (kalıcı volume) ve en az 32 karakterlik ASISTAN_SIFRE_ANAHTAR tanımlayın.</p>}
      {v.deleted && <p className="yn-not" role="status">Yazışma silindi.</p>}
      {v.deleteFailed && <p className="yn-hata" role="alert">Yazışma silinemedi (bulunamadı ya da dosya silinemedi). Sayfayı yenileyip tekrar deneyin.</p>}
      <p className="yn-not">Müşteri mesajları kişisel bilgiler gizlenmiş hâliyle saklanır (asıl metin saklanmaz). Kayıtlar şifrelidir ve süresi dolunca kendiliğinden silinir.</p>
      <Ozet stats={v.stats} />
      {v.kind === 'conv' ? (
        <section>
          <p><a href="/yonetim/asistan/">← Tüm yazışmalar</a></p>
          <ol className="yn-log">
            {v.messages.map((m, i) => (
              <li key={i} className={m.r === 'user' ? 'is-user' : 'is-bot'}>
                <small>{m.r === 'user' ? 'Müşteri' : m.r === 'assistant' ? 'Asistan' : 'Kayıt'} · {tarih(m.t)}{m.g && m.g.length ? ' · kişisel bilgi gizlendi' : ''}{m.h ? ' · temsilci gösterildi' : ''}{m.b ? ' · bütçe tavanı' : ''}{m.k ? ' · müşteri ayrıldı (yarım yanıt)' : ''}</small>
                {m.r === 'assistant' ? <div className="yn-md"><Md text={String(m.x || '')} /></div> : <p>{m.x}</p>}
              </li>
            ))}
          </ol>
          <form method="post" action="/api/yonetim/asistan/sil" data-onay="Bu yazışma kalıcı olarak silinsin mi?">
            <input type="hidden" name="id" value={v.id} /><input type="hidden" name="onay" value="evet" />
            <button className="btn" type="submit">Yazışmayı sil</button>
          </form>
        </section>
      ) : (
        <section>
          <label className="yn-ara">Ara<input id="yn-ara" type="search" placeholder="Yazışmalarda ara…" /></label>
          {v.items.length === 0 ? <p>Henüz yazışma yok.</p> : (
            <table className="yn-liste">
              <thead><tr><th>Son mesaj</th><th>Mesaj</th><th>İlk müşteri mesajı</th><th /></tr></thead>
              <tbody>{v.items.map((it) => (
                <tr key={it.id} className="yn-row" data-t={it.text}>
                  <td>{tarih(it.last)}</td>
                  <td>{it.count}{it.redacted && <span className="yn-etiket">kişisel bilgi gizlendi</span>}{it.handoff && <span className="yn-etiket">temsilci</span>}</td>
                  <td>{it.preview}</td>
                  <td><a href={`/yonetim/asistan/?k=${it.id}`}>Aç</a></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}
      <script dangerouslySetInnerHTML={{ __html: ARAMA_JS }} />
    </main>
  );
}
