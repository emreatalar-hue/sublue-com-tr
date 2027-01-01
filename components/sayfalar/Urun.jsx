import { notFound } from 'next/navigation';
import { CATN, productGuides, SITE, srcset, catPage, catPageName, abs, ogImage, SERVIS, SLUGS, IG_GENERAL, DISTRICTS, short, boyut, img, bilgiMsg, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, BuyBlock, StoreLinks, Card, GuideCard, Videos, Insta, Modes, Share, StickyBar, RecentlyViewed, Yorumlar, JsonLd, colorIndex, InlineScript, js, ext } from '@/components/parcalar';
import { Ic, pickIcon, Truck, Pin, Shield } from '@/components/ikonlar';

const SCHEMA_CAT = { amiral: 'Su altı scooter', performans: 'Su altı scooter', aile: 'Su altı scooter', cocuk: 'Su altı scooter', goruntuleme: 'Su altı görüntüleme ekipmanı', havuz: 'Havuz robotu', drone: 'Su altı drone', aksesuar: 'Su altı scooter aksesuarı' };


export function urunMeta(slug) {
  const p = liveCatalog().PM[slug];
  if (!p) return {};
  return meta('', `/${slug}/`, p.title || `${p.name} | Sublue Türkiye`, p.summary || [...p.intro].slice(0, 155).join(''), { image: ogImage(p.imgs[0] || p.card, p.name) });
}

export default function Urun({ slug }) {
  const cat = liveCatalog();
  const p = cat.PM[slug];
  if (!p) notFound();

  // galeri: büyük görsel 1600 px, küçük önizleme 160 px, büyütme penceresi 2400 px
  const gal = (p.imgs.length ? p.imgs : [p.card]).map((u) => ({ u, main: img(u, 1600), thumb: img(u, 160), zoom: img(u, 2400) }));
  const vs = cat.VARIANTS[p.slug];
  const rel = cat.PRODUCTS.filter((q) => q.cat === p.cat && q.slug !== p.slug);
  const ins = cat.isIn(p);
  const nv = (p.videos || []).length;

  const pld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, brand: { '@type': 'Brand', name: 'SUBLUE' }, description: p.intro, category: SCHEMA_CAT[p.cat] || CATN[p.cat], image: gal.slice(0, 3).map((g) => abs(g.main)) };
  // Satış sualtiscooter.com'da tamamlanır: bu sayfa "mağaza teklifi" değil, fiyat aralığı (AggregateOffer) bildirir.
  // Fiyatı olmayan üründe Product işaretlemesi hiç basılmaz (Search Console "geçersiz öğe" uyarısı vermesin).
  const prices = (vs || []).map((v) => v.p).filter((x) => typeof x === 'number' && x > 0);
  if (prices.length) {
    if (vs[0].pmu) pld.sku = vs[0].pmu;
    pld.offers = { '@type': 'AggregateOffer', priceCurrency: 'TRY', lowPrice: Math.min(...prices).toFixed(2), highPrice: Math.max(...prices).toFixed(2), offerCount: prices.length,
      availability: 'https://schema.org/' + (vs.some((v) => v.s) ? 'InStock' : 'OutOfStock'), url: `${SITE}/${p.slug}/` };
  }
  const allGuides = productGuides(p.slug); // yazıda ürün adı, bağlantısı ya da related'da geçen tüm yazılar
  const guides = allGuides.slice(0, 6);
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: SITE + '/' },
    ...(catPage(p.cat).startsWith('/#') ? [] : [{ '@type': 'ListItem', position: 2, name: catPageName(p.cat), item: SITE + catPage(p.cat).split('#')[0] }]),
    { '@type': 'ListItem', position: catPage(p.cat).startsWith('/#') ? 2 : 3, name: p.name, item: `${SITE}/${p.slug}/` }] };
  const faq = p.faq || [];
  const faqLd = faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) } : null;

  const tabs = [
    ['ozellik', 'Özellikler', <div className="feats">{p.features.map(([t, d], i) => (
      <div key={i} className="feat"><div className="f-ic"><Ic n={pickIcon(t) !== 'star' ? pickIcon(t) : pickIcon(d)} /></div><h3>{t}</h3><p>{d}</p></div>))}</div>],
    // uses: kime / hangi işe uygun; steps: kullanım adımları (content/urunler.json)
    ...(p.uses ? [['kullanim', 'Kullanım Alanları', <>
      <ul className="uses">{p.uses.map((u) => <li key={u}><Ic n="check" size={18} /> {u}</li>)}</ul>
      {p.steps && <div className="ksteps"><h3>Nasıl kullanılır?</h3><ol>{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        {['amiral', 'performans', 'aile', 'cocuk'].includes(p.cat) && <p className="note">Suya girmeden önce <a href="/guvenlik/">güvenli kullanım uyarılarının</a> tamamını ve ürünün kılavuzunu okuyun.</p>}</div>}
    </>]] : []),
    ['teknik', 'Teknik Özellikler', <div className="tech">
      <table className="specs"><tbody>{p.specs.map(([a, b], i) => <tr key={i}><th><Ic n={pickIcon(a)} size={18} /> {a}</th><td>{b}</td></tr>)}</tbody></table>
      {p.box && <div className="boxl"><h3><Ic n="box" /> Kutu içeriği</h3><ul>{p.box.map((x, i) => <li key={i}><Ic n="check" size={18} /> {x}</li>)}</ul></div>}
    </div>],
    ...(nv ? [['video', `Videolar (${nv})`, <Videos p={p} />]] : []),
    ...(p.notSold ? [] : [['instagram', 'Instagram', <Insta p={p} general={IG_GENERAL} />]]),
  ];
  const alt = p.notSold && p.altSlug ? cat.PM[p.altSlug] : null;

  return (
    <Shell cat={cat} waMsg={bilgiMsg(p.name)}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href={catPage(p.cat)}>{catPageName(p.cat)}</a> › {short(p)}</nav>
      <section className="wrap phead">
        <small>{CATN[p.cat]}</small><h1>{p.h1 || p.name}</h1><p className="tag">{p.tagline}</p>
        {/* telefonda tanıtım ilk satırlarla kısalır, fotoğraf erken görünür; tam metin her zaman sayfada (CSS → .pint-t) */}
        <input type="checkbox" id="pint-t" className="pint-t" aria-controls="urun-tanitim" /><p className="pint" id="urun-tanitim">{p.intro}</p>
        <label htmlFor="pint-t" className="pint-more"><span>Devamını oku</span><span>Daha az göster</span></label>
        <div className="badges">
          {p.notSold ? <span className="bdg">● Bilgi ve talep için bize yazın</span>
            : p.cat === 'drone' || p.cat === 'aksesuar' ? <span className="bdg">● Fiyat ve stok için bize yazın</span> : <span className={`bdg ${ins ? 'in' : 'out'}`}>{ins ? '● Stokta' : '● Stokta yok'}</span>}
          {!p.notSold && <span className="bdg"><Shield /> 2 yıl garanti · Erke Marine güvencesi</span>}
        </div>
      </section>
      <section className="wrap pd">
        <div className="gal">
          <img id="main-img" className="zoomable" src={gal[0].main} {...boyut(gal[0].u, 1600)} alt={p.name} fetchPriority="high" decoding="async"
            srcSet={srcset(gal[0].u)} sizes="(max-width: 860px) 100vw, 50vw" title="Büyütmek için tıklayın" data-zoom={gal[0].zoom} />
          <div className="thumbs">{gal.length > 1 && gal.map((g, i) => (
            <img key={i} src={g.thumb} data-full={g.main} data-zoom={g.zoom} loading="lazy" decoding="async" width="72" height="72" alt={`${p.name} görsel ${i + 1}`} />))}</div>
        </div>
        <div className="info">
          <div className="hl">{p.highlights.map(([a, b], i) => <div key={i}><Ic n={pickIcon(b + ' ' + a)} size={28} /><b>{a}</b><span>{b}</span></div>)}</div>
          {!vs && p.colors.length > 0 && (p.colorImgs
            ? <div className="colors cchips" role="group" aria-label="Renk fotoğrafları"><span>Renkler:</span> {p.colors.map((c) => (
              <button key={c} type="button" className="cchip" data-gi={colorIndex(p, c)} aria-pressed="false">{c}</button>))}</div>
            : <div className="colors"><span>Renkler / Versiyonlar:</span> {p.colors.join(' · ')}</div>)}
          {p.notSold
            ? <div className="nsold" role="note"><b>{short(p)} hakkında bilgi ve talep için bize yazın.</b>
              <p>Model, fiyat ve teslim bilgisi için WhatsApp&apos;tan ulaşabilirsiniz.{alt && <> Benzer kullanım için <a href={`/${alt.slug}/`}>{short(alt)}</a> modeline de göz atabilirsiniz.</>}</p>
              <a className="btn" href={waBilgi(short(p))} {...ext}>WhatsApp&apos;tan Yazın</a>
              {alt && <a className="btn btn-alt" href={`/${alt.slug}/`}>{short(alt).replace('SUBLUE ', '')} modelini inceleyin</a>}</div>
            : <><div className="buy"><BuyBlock p={p} cat={cat} /></div><StoreLinks p={p} /></>}
          <Share p={p} />
        </div>
        {faq.length > 0 && (
          <section className="pfaq" aria-labelledby="pfaq-h">
            <h2 id="pfaq-h"><Ic n="star" size={18} /> Sık sorulan sorular</h2>
            {faq.map((x, i) => <details key={i} open={i === 0}><summary>{x.q}</summary><p>{x.a}</p></details>)}
            <p className="pfaq-more">Başka sorunuz mu var? <a href={waBilgi(p.name)} {...ext} data-ev="whatsapp_click">WhatsApp&apos;tan sorun</a> · <a href="/sss/">Tüm sorular</a> · <a href="/hangi-scooter/">Hangi model bana uygun?</a></p>
          </section>
        )}
      </section>
      {p.modes && <section className="wrap sec"><Modes p={p} /></section>}
      <section className="wrap sec ptabs">
        <div className="tabbar" role="tablist">{tabs.map(([k, lbl], i) => <button key={k} type="button" role="tab" data-t={k} className={i === 0 ? 'on' : undefined}>{lbl}</button>)}</div>
        {tabs.map(([k, lbl, c]) => <div key={k} className="pane" id={`t-${k}`} data-t={k}><h2 className="pane-h">{lbl}</h2>{c}</div>)}
      </section>
      {!p.notSold && <Yorumlar p={p} />}
      {!p.notSold && <section className="wrap sec cta pcta reveal"><BuyBlock p={p} cat={cat} ozet /></section>}
      {guides.length > 0 && <section className="wrap sec"><h2>İlgili yazılar</h2><div className="gcards">{guides.map((g) => <GuideCard key={g.slug} g={g} />)}</div>
        {allGuides.length > guides.length && <p className="gmore"><a className="btn btn-alt" href="/blog/">Tüm yazılar →</a></p>}</section>}
      {rel.length > 0 && <section className="wrap sec"><h2>Aynı kategoride</h2><div className="grid">{rel.map((q) => <Card key={q.slug} p={q} cat={cat} />)}</div></section>}
      {!p.notSold && <section className="wrap sec reveal">
        <div className="svc"><div><h2><Ic n="shield" /> Servis ve teknik destek</h2><p>{short(p)} için bakım, onarım, yedek parça ve garanti işlemleri Türkiye ithalatçısı Erke Marine yetkili servisinde yapılır. Garanti süresi 2 yıldır.</p></div>
          <a className="btn btn-alt" href={SERVIS} {...ext}>Servis</a></div>
      </section>}
      <RecentlyViewed />
      {!p.notSold && <StickyBar p={p} cat={cat} />}
      <InlineScript code={`window.CUR=${js({ slug: p.slug, n: p.name, u: `${p.slug}/`, t: p.tagline })};`} />
      {pld.offers && !p.notSold && <JsonLd data={pld} />}<JsonLd data={bc} />{faqLd && <JsonLd data={faqLd} />}
    </Shell>
  );
}
