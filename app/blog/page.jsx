import { GUIDES, GCATS, img, konumLd, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, GuideCard, JsonLd, ext } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/blog/', 'Blog | Sublue Türkiye',
  'Su altı scooter rehberleri, tatil ve koy önerileri, havuz robotu bakımı, çocuklarla kullanım ve SUBLUE modelleri üzerine yazılar.');

export default function BlogIndex() {
  return (
    <Shell cat={liveCatalog()}>
      <section className="ghero gidx" style={{ backgroundImage: `url('${img(GUIDES[0].img, 1600)}')` }}>
        <div className="wrap">
          <nav className="bc" aria-label="Konum"><a href="/">Ana Sayfa</a> › <span>Blog</span></nav>
          <h1>Sublue Türkiye Blog</h1>
          <p>Scooter seçimi, bakım, seyahat, havuz robotları ve çocuklarla kullanım üzerine {GUIDES.length} yazı.</p>
        </div>
      </section>
      <section className="wrap sec">
        <div className="gfilter">
          <input className="gsearch" type="text" placeholder="Yazılarda ara: batarya, tatil, çocuk, havuz…" aria-label="Yazılarda ara" />
          <div className="gchips">
            <button className="gch on" data-c="">Tümü</button>
            {GCATS.filter(([k]) => GUIDES.some((x) => x.cat === k)).map(([k, n]) => <button key={k} className="gch" data-c={k}>{n}</button>)}
          </div>
        </div>
        <div className="gcards gall">{GUIDES.map((x) => <GuideCard key={x.slug} g={x} H="h2" />)}</div>
        <p className="gnone" hidden>Aramanızla eşleşen yazı bulunamadı.</p>
      </section>
      <section className="wrap sec">
        <div className="svc wa-mod"><div><h2>Sorunuzu doğrudan yazın</h2><p>Hafta içi 10.00–17.00 arası WhatsApp&apos;tan dönüyoruz.</p></div>
          <a className="btn btn-wa" href={waBilgi('SUBLUE ürünleri')} {...ext}>WhatsApp&apos;tan Sorun</a></div>
      </section>
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Blog', '/blog/']])} />
    </Shell>
  );
}
