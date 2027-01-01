import { GUIDES, konumLd } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, GuideCard, JsonLd } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/author/sublue/', 'Sublue Türkiye Yazıları | Sublue Türkiye', "Sublue Türkiye'nin su altı scooter, tatil, havuz ve aile yazıları.", { noindex: true });

export default function Yazar() {
  return (
    <Shell cat={liveCatalog()}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="/blog/">Blog</a> › Sublue Türkiye</nav>
      <section className="wrap sec"><h1>Sublue Türkiye</h1>
        <p className="lead">SUBLUE&apos;nun Türkiye ithalatçısı Erke Marine&apos;in yetkili satıcısı olarak hazırladığımız yazılar. Ürünlerin bakımı ve onarımı Erke Marine&apos;in yetkili servisinde yapılır.</p>
        <div className="gcards gall">{GUIDES.map((g) => <GuideCard key={g.slug} g={g} H="h2" />)}</div></section>
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Blog', '/blog/'], ['Sublue Türkiye', '/author/sublue/']])} />
    </Shell>
  );
}
