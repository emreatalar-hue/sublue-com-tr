import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, Player, JsonLd, ext } from '@/components/parcalar';
import { INSTAGRAM, IG_HANDLE, konumLd } from '@/lib/site';

export const revalidate = 3600;
export const metadata = meta('', '/videos/', 'Videolar | Sublue Su Altı Scooter Videoları',
  'SUBLUE VAPOR, Navbow, MixPro, Mix, Hagul EZ, H1 ve havuz robotu videoları: tanıtımlar, kullanıcı incelemeleri ve Türkçe denemeler.');

export default function Videolar() {
  const cat = liveCatalog();
  const ps = cat.ALL.filter((p) => (p.videos || []).length);
  return (
    <Shell cat={cat}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Videolar</nav>
      <section className="wrap sec"><h1>Videolar</h1>
        <p className="lead">Tanıtım filmleri, kullanıcı incelemeleri ve Türkçe videolar. Videolar siz oynatınca çerezsiz modda açılır. Daha fazlası için <a href={INSTAGRAM} {...ext}>@{IG_HANDLE}</a>.</p></section>
      {ps.map((p) => (
        <section key={p.slug} className="wrap sec" id={p.slug}>
          <h2><a href={`/${p.slug}/`}>{p.name}</a></h2>
          <Player vs={p.videos} />
        </section>
      ))}
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Videolar', '/videos/']])} />
    </Shell>
  );
}
