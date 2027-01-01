// Eski WordPress blog kategori adresleri (/category/<slug>/) korunur
import { notFound } from 'next/navigation';
import { GUIDES, GCATS, GCAT_INTRO, NOINDEX_PAGES, konumLd, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, GuideCard, JsonLd, ext } from '@/components/parcalar';

export const revalidate = 600;
export const dynamicParams = false;
export const generateStaticParams = () => GCATS.filter(([k]) => GUIDES.some((g) => g.cat === k)).map(([slug]) => ({ slug }));
const find = (slug) => GCATS.find(([k]) => k === slug);

export async function generateMetadata({ params }) {
  const c = find((await params).slug);
  return c ? meta('', `/category/${c[0]}/`, `${c[1]} | Sublue Türkiye Blog`, `${c[1]}: su altı scooter rehberleri, kullanım önerileri ve SUBLUE ürün yazıları.`, { noindex: NOINDEX_PAGES.has(`/category/${c[0]}/`) }) : {};
}

export default async function BlogKategori({ params }) {
  const c = find((await params).slug);
  if (!c) notFound();
  const ps = GUIDES.filter((g) => g.cat === c[0]);
  return (
    <Shell cat={liveCatalog()}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="/blog/">Blog</a> › {c[1]}</nav>
      <section className="wrap sec"><h1>{c[1]}</h1>
        {GCAT_INTRO[c[0]] && <p className="lead kbody" dangerouslySetInnerHTML={{ __html: GCAT_INTRO[c[0]] }} />}
        <p className="lead">{ps.length} yazı</p>
        <div className="gcards gall">{ps.map((x) => <GuideCard key={x.slug} g={x} H="h2" />)}</div></section>
      <section className="wrap sec"><div className="svc wa-mod"><div><h2>Sorunuz mu var?</h2><p>Model seçimi ve kullanım için WhatsApp&apos;tan yazın.</p></div>
        <a className="btn btn-wa" href={waBilgi('SUBLUE ürünleri')} {...ext}>WhatsApp&apos;tan Sorun</a></div></section>
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Blog', '/blog/'], [c[1], `/category/${c[0]}/`]])} />
    </Shell>
  );
}
