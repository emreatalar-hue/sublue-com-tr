// Eski adresler: /urun-ozellikleri/?specs_img=724 vb.
import { SITECFG, boyut, img, konumLd } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd } from '@/components/parcalar';

export const metadata = meta('', '/urun-ozellikleri/', 'Ürün Özellikleri | Sublue Su Altı Scooter Teknik Tabloları',
  'SUBLUE su altı scooter modellerinin karşılaştırmalı teknik özellikleri: hız, itki, derinlik, batarya, ağırlık.');
const NAMES = { 724: 'whiteshark-mixpro', 726: 'navbow', 725: 'navbow-plus', 1444: 'sublue-mix' };

export default async function Ozellikler({ searchParams }) {
  const cat = liveCatalog();
  const id = (await searchParams)?.specs_img;
  const sel = NAMES[id] ? [NAMES[id]] : null;
  const ps = cat.PRODUCTS.filter((p) => ['amiral', 'performans', 'aile', 'cocuk'].includes(p.cat) && (!sel || sel.includes(p.slug)));
  return (
    <Shell cat={cat}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Ürün Özellikleri</nav>
      <section className="wrap sec">
        <h1>{sel ? `${ps[0].name} Teknik Özellikleri` : 'Su Altı Scooter Teknik Özellikleri'}</h1>
        <p className="lead">Her modelin üretici verilerine dayanan teknik tablosu. Yan yana görmek için <a href="/karsilastirma/">karşılaştırma sayfasına</a> bakın.</p>
        {ps.map((p) => (
          <div key={p.slug} className="spec-blk" id={p.slug}>
            <h2><a href={`/${p.slug}/`}>{p.name}</a></h2>
            <table className="specs"><tbody>{p.specs.map(([a, b]) => <tr key={a}><th>{a}</th><td>{b}</td></tr>)}</tbody></table>
            {Object.entries(NAMES).filter(([, s]) => s === p.slug).map(([k]) => <img key={k} loading="lazy" src={img(SITECFG.specs[k], 1600)} {...boyut(SITECFG.specs[k], 1600)} alt={`${p.name} teknik özellikler`} style={{ width: '100%', borderRadius: 12, marginTop: 12 }} />)}
          </div>
        ))}
      </section>
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Ürün Özellikleri', '/urun-ozellikleri/']])} />
    </Shell>
  );
}
