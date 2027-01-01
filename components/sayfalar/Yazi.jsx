import { notFound } from 'next/navigation';
import { GUIDES, GCATN, SITE, ORG_ID, YTALL, trDate, img, ogImage, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, Card, GuideCard, Player, ScooterBanner, JsonLd, ext } from '@/components/parcalar';
import { Ic } from '@/components/ikonlar';



export function yaziMeta(slug) {
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) return {};
  return meta('', `/${slug}/`, `${g.title} | Sublue Türkiye`, g.metaDesc || g.desc, { image: ogImage(g.img, g.title), type: 'article' });
}

/** Yazıdaki <h2> başlıklarına sıra numaralı kimlik verir ve içindekiler listesini çıkarır */
function withToc(html) {
  const heads = [];
  const body = html.replace(/<h2>(.*?)<\/h2>/g, (m, inner) => {
    const id = 'b' + (heads.length + 1);
    heads.push([id, inner.replace(/<[^>]+>/g, '')]);
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { body, heads };
}
// Kısa uyarı notu yalnız kullanım, güvenlik ve aileyle ilgili yazılarda görünür
const DISC_CATS = new Set(['su-alti-scooter-nasil-kullanilir', 'aile', 'yasam']);
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");

export default function Rehber({ slug }) {
  const gi = GUIDES.findIndex((x) => x.slug === slug);
  if (gi < 0) notFound();
  const g = GUIDES[gi];
  const cat = liveCatalog();

  const gv = (g.videos || []).filter((i) => YTALL[i]).map((i) => YTALL[i]);
  const { body, heads } = withToc(g.body);
  const vid = 'b' + (heads.length + 1);
  if (gv.length) heads.push([vid, 'Videolar']);
  const kaynaklar = g.kaynaklar || []; // [[ad, adres], …] yazının ön bilgisinden
  if (kaynaklar.length) heads.push(['kaynaklar', 'Kaynaklar']);
  const rel = g.related.filter((x) => cat.PM[x]).map((x) => cat.PM[x]);
  let others = GUIDES.filter((x) => x.slug !== g.slug && x.cat === g.cat).slice(0, 2);
  others = others.concat(GUIDES.filter((x) => x.slug !== g.slug && !others.includes(x)).slice(0, 3 - others.length));
  const nxt = GUIDES[(gi + 1) % GUIDES.length];

  const ald = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: g.title, description: g.desc, inLanguage: 'tr',
    datePublished: g.date, dateModified: g.updated || g.date, wordCount: g.words,
    author: { '@type': 'Organization', '@id': ORG_ID, name: 'Sublue Türkiye', url: SITE + '/author/sublue/' }, publisher: { '@type': 'Organization', '@id': ORG_ID, name: 'Sublue Türkiye', logo: { '@type': 'ImageObject', url: SITE + '/assets/icon-512.png' } },
    mainEntityOfPage: `${SITE}/${g.slug}/`, image: ogImage(g.img).url, ...(g.kaynaklar && g.kaynaklar.length ? { citation: g.kaynaklar.map(([, url]) => url) } : {}) };
  const gbc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + '/blog/' },
    { '@type': 'ListItem', position: 3, name: GCATN[g.cat], item: `${SITE}/category/${g.cat}/` },
    { '@type': 'ListItem', position: 4, name: g.title, item: `${SITE}/${g.slug}/` }] };

  return (
    <Shell cat={cat}>
      <div className="rprog" aria-hidden="true"><span /></div>
      <article className="gart">
        <header className="ghero" style={{ backgroundImage: `url('${img(g.img, 1600)}')` }}>
          <div className="wrap">
            <nav className="bc" aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="/blog/">Blog</a> › <a href={`/category/${g.cat}/`}>{GCATN[g.cat]}</a></nav>
            <h1>{g.title}</h1><p>{g.desc}</p>
            <div className="gmeta"><Ic n="book" size={16} /> <span>{g.mins} dk okuma · Yayın: <time dateTime={g.date}>{trDate(g.date)}</time>{g.updated && <> · Güncelleme: <time dateTime={g.updated}>{trDate(g.updated)}</time></>} · <a href="/author/sublue/">Sublue Türkiye</a></span></div>
          </div>
        </header>
        <div className="wrap glay">
          <aside className="gtoc">
            {heads.length > 0 && <><b>Bu yazıda</b>
            <ol>{heads.map(([i, t]) => <li key={i}><a href={`#${i}`}>{decode(t)}</a></li>)}</ol></>}
            <div className="gtoc-cta"><p>Sorunuz mu var?</p><a className="btn btn-wa sm" href={waBilgi(`"${g.title}" yazınız`)} {...ext}>WhatsApp&apos;tan Sorun</a></div>
          </aside>
          <div className="gbody">
            {g.kisaCevap && <div className="tip gkisa"><b>Kısa cevap:</b> {g.kisaCevap}</div>}
            <div className="gtext" dangerouslySetInnerHTML={{ __html: body }} />
            {gv.length > 0 && (
              <>
                <h2 id={vid}>Videolar</h2>
                <p>Bu konuyla ilgili videolar. Oynatmak için listeden birine dokunun.</p>
                <div className="gvid"><Player vs={gv} /></div>
              </>
            )}
            {kaynaklar.length > 0 && <section className="gsrc" aria-labelledby="kaynaklar"><h2 id="kaynaklar">Kaynaklar</h2><ul>{kaynaklar.map(([ad, url]) => <li key={url}><a href={url} {...ext}>{ad}</a></li>)}</ul></section>}
            <div className="gnext"><span>Sıradaki yazı</span><a href={`/${nxt.slug}/`}>{nxt.title} →</a></div>
            {DISC_CATS.has(g.cat) && <p className="gdisc">Teknik değerler üretici verisidir. Suya girmeden önce ürünün kullanım kılavuzunu ve yerel kuralları esas alın.</p>}
          </div>
        </div>
      </article>
      <ScooterBanner p={{ hero: 'Sublue-May-Underwater-15.jpg', imgs: [] }} />
      {rel.length > 0 && <section className="wrap sec"><h2>Yazıda geçen ürünler</h2><div className="grid">{rel.map((p) => <Card key={p.slug} p={p} cat={cat} />)}</div></section>}
      <section className="wrap sec"><h2>Diğer yazılar</h2><div className="gcards">{others.map((x) => <GuideCard key={x.slug} g={x} />)}</div></section>
      <JsonLd data={ald} /><JsonLd data={gbc} />
    </Shell>
  );
}
