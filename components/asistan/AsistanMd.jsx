// Asistan yanıtlarının güvenli çizicisi (panel ve /yonetim/asistan ortak): lib/asistan-text.js parseMarkdownLight ağacını React öğeleriyle
// çizer (metindeki HTML hiçbir zaman HTML olarak işlenmez; ham HTML basılmaz). Bağlantı kısıtları çözümleyicidedir: site içi adresler ve yalnız `hosts` (o yanıtta
// web sonuçlarında geçen alan adları) içindeki https adresleri; hosts verilmezse dış bağlantı yok. Kıyas tabloları yatay kaydırılır
// (.as-tw), ilk sütun yapışkandır. Hook yok: sunucu ve istemci bileşenlerinde kullanılabilir.
import { parseMarkdownLight } from '@/lib/asistan-text.js';

function Inline({ nodes }) {
  return nodes.map((n, i) => {
    if (n.t === 'text') return <span key={i}>{n.v}</span>;
    if (n.t === 'br') return <br key={i} />;
    if (n.t === 'b') return <strong key={i}><Inline nodes={n.c} /></strong>;
    if (n.t === 'a')
      return n.external ? (
        <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow"><Inline nodes={n.c} /></a>
      ) : (
        <a key={i} href={n.href}><Inline nodes={n.c} /></a>
      );
    return null;
  });
}

export function Md({ text, hosts = null }) {
  return parseMarkdownLight(text, hosts).map((b, i) => {
    if (b.t === 'p') return <p key={i}><Inline nodes={b.c} /></p>;
    if (b.t === 'table')
      return (
        <div key={i} className="as-tw" role="region" aria-label="Karşılaştırma tablosu" tabIndex={0}>
          <table>
            <thead><tr>{b.head.map((c, j) => <th key={j} scope="col"><Inline nodes={c} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => (k === 0 ? <th key={k} scope="row"><Inline nodes={c} /></th> : <td key={k}><Inline nodes={c} /></td>))}</tr>)}</tbody>
          </table>
        </div>
      );
    const L = b.t === 'ol' ? 'ol' : 'ul';
    return <L key={i}>{b.items.map((c, j) => <li key={j}><Inline nodes={c} /></li>)}</L>;
  });
}

export default Md;
