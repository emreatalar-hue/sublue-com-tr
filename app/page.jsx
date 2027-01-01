// Ana sayfa: sublue.com.tr'nin kendi tasarımı (video hero, öne çıkan 4 model, kullanım amaçları, kategori ızgarası,
// karşılaştırma, videolar, blog, ödüller, satış noktaları, SSS). Stiller globals.css → ".h1v" bloğu.
import { tl } from '@/lib/util';
import { CATN, CONTACT, KPAGES, ORG, ORG_ID, SITE, STORES, boyut, img, newestGuides, GCATN, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd, InlineScript, ext } from '@/components/parcalar';
import { Shield, Chat, Pin } from '@/components/ikonlar';

export const revalidate = 600; // fiyat/stok değişince sayfa en geç 10 dk içinde yenilenir

export const metadata = meta('', '/', 'Sublue Su Altı Scooterları | Sublue Türkiye',
  "SUBLUE su altı scooter'ları, su altı drone'ları, H1 kılıflar ve havuz robotları. 2 yıl garanti; hafta içi 14.00'e kadar verilen siparişler aynı gün kargoda.");

const WP = '/wp-content/uploads/2024/09/';
const HERO_POSTER = '/img/68de57ff7987-1600.webp';
const DISCOVER = [['/img/0725451a75d9-960.webp', 960, 768], ['/img/bb399bd14688-960.webp', 960, 640], ['/img/49b83e23c531-960.webp', 960, 960]]; // [görsel, genişlik, yükseklik]
const FEATURED = [
  ['vapor', 'Tekne ve açık deniz', '/img/4bc90d4b334b-960.webp'],
  ['whiteshark-mixpro', 'Aile ve tatil', '/img/eac75b7500c4-960.webp'],
  ['navbow', 'Dalış ve fotoğraf', '/img/41aefbde06c6-960.webp'],
  ['hagul', 'İlk scooter ve havuz', '/img/803004d24ca2-960.webp'],
];
const USES = [
  ['Dalış ve Fotoğraf', 'Tüplü dalış ve su altı çekimi için sessiz, hafif Navbow. Pusula ve derinlik sensörü isteyenler için Navbow+.', 0, '/navbow/', 'Navbow modelini inceleyin'],
  ['Havuz, Koy ve Tekne', 'Basınca çalışan, bırakınca duran hafif modellerden tekneden açılan pompa-jet modellere kadar.', 1, '/su-alti-scooter/', 'Tüm scooter\'ları görün'],
  ['Hangisi Bana Uygun?', '5 soruyu yanıtlayın; test size bir model ve bir alternatif önersin.', 2, '/hangi-scooter/', 'Teste başlayın'],
];
const COMPARE = [
  ['vapor-pro', '12 km/sa', '120 dk (2 batarya)', '40 m', '8,7 kg', 'En güçlü: 249 N, 4 hız, otomatik temizleme'],
  ['vapor', '10 km/sa', '60 dk', '40 m', '8,6 kg', 'Pompa-jet, 4,3" ekran, 4 renk'],
  ['navbow', '2 m/s', '60 dk', '40 m', '3,4 kg*', '60 dB sessiz motor, fotoğraf platformu'],
  ['whiteshark-mixpro', '1,8 m/s', '60 dk', '40 m', '3,55 kg', 'İki hız, telefon tutucu kutuda'],
  ['sublue-mix', '1,5 m/s', '30 dk', '40 m', '3,5 kg', 'Tek hız, üç renk'],
  ['hagul', '1,4 m/s', '50 dk', '15 m', '3,5 kg', 'Çift tetik, başlangıç ve havuz için'],
];
// [video, kapak, başlık] — video1 ana sayfa banner videosuyla aynı olduğu için listede yok
const VIDEOS = [[2, 'Köpekbalıklarıyla dalış'], [3, 'Su altı heykelleri arasında'], [4, 'Berrak sularda keşif'], [5, 'Kumsaldan denize']].map(([i, t]) => [`${WP}video${i}.mp4`, `/assets/video/video${i}-poster.webp`, t]);
const AWARDS = [1, 2, 3, 4, 5, 6].map((i) => `${WP}x${i}.png`);
// satış noktası logolarının piksel boyutu (public/assets/magaza); site.json → stores[].key
const LOGO_BOYUT = { sualti: [326, 120], zentra: [721, 120], pesinkaca: [517, 120], teknoloji: [241, 85], atalar: [239, 120], marine: [467, 96] };
const FAQ = [
  ['Sublue ürünleri Türkiye garantili mi?', 'Evet. Ürünler garanti belgeli satılır ve 2 yıl garantilidir; bakım ve onarımı Türkiye ithalatçısı Erke Marine\'in yetkili servisi yapar.'],
  ['Sublue.com.tr kime ait?', "Sublue.com.tr, SUBLUE Türkiye ithalatçısı Erke Marine'in yetkili satıcısı Batı Teknoloji Elektronik Ticaret Ltd. Şti. tarafından işletilmektedir. Satış noktalarımızın hepsinde aynı garanti ve servis geçerlidir."],
  ['Nereden satın alabilirim?', 'Her ürün sayfasındaki "Satın Al" butonu sizi sualtiscooter.com\'daki ilgili renk ve pakete götürür; altında diğer satış noktalarımızın arama sonuçları yer alır. WhatsApp\'tan yazarak da sipariş verebilirsiniz.'],
  ['Kargo ne zaman çıkar, ürün nasıl gelir?', "Hafta içi 14.00'e kadar verilen siparişler aynı gün kargoya verilir. Ürün orijinal, açılmamış kutusunda gelir."],
  ['İzmir\'deki mağazanıza gelebilir miyim?', "Evet, mağazamız Bayraklı'da. Teşhir ürünümüz yok; ürünler kapalı kutusunda satılır. Gelip ürününüzü kapalı kutusunda teslim alabilir, model seçimi ve kullanımla ilgili sorularınızı yüz yüze sorabilirsiniz. Gelmeden önce WhatsApp'tan yazarsanız modelin stokta olup olmadığına bakarız."],
  ['Hangi modeli seçmeliyim?', 'Nerede kullanacağınız (havuz, şnorkel, tüplü dalış, tekne), kimin kullanacağı ve uçakla taşıyıp taşımayacağınız seçimi belirler. 30 saniyelik model seçim testini çözün ya da WhatsApp\'tan yazın.'],
];
// Ana sayfadaki dönen bannerlar (5 adet): [ürün, üst etiket, başlık, metin, buton, adres]
const SLIDES = [
  [null, 'Sublue Su Altı Scooterları · SUBLUE Türkiye', 'Dünyanın en mavi derinliklerini\nyorulmadan keşfedin.', "Su altı scooter'ları, su altı drone'ları, su geçirmez telefon kılıfları ve kablosuz havuz robotları. 2 yıl garanti; hafta içi 14.00'e kadar verilen siparişler aynı gün kargoda.", 'Scooter Modelleri', '/su-alti-scooter/'],
  ['vapor', 'Tekne ve açık deniz', 'SUBLUE VAPOR', 'Pervanesi gövdenin içinde dönen pompa-jet scooter. 10 km/sa hıza çıkar, 60 dakikaya kadar gider; dört renk seçeneği var.', "VAPOR'u İncele", '/vapor/'],
  ['navbow', 'Dalış ve fotoğraf', 'WhiteShark Navbow', 'Motor sesi 60 dB\'i geçmez. 2 m/s hıza çıkar, 40 metreye iner; kamera için iki montaj noktası var. Bataryası kabin bagajında taşınabilir, izin havayolunun kuralına bağlıdır.', "Navbow'u İncele", '/navbow/'],
  ['sublue-mix', 'Aile ve tatil', 'WhiteShark Mix', '3,5 kg, tek hız (1,5 m/s), üç renk. Ayar yok; basıp gidersiniz.', "Mix'i İncele", '/sublue-mix/'],
  ['hagul', 'Başlangıç ve havuz', 'Hagul EZ', 'İki tetiğe basınca çalışır, bırakınca durur. 15 metreye kadar iner; havuz ve sığ sular için.', "Hagul EZ'yi İncele", '/hagul/'],
];
const Arrow = () => <span aria-hidden="true">→</span>;

export default function Home() {
  const cat = liveCatalog();
  const from = (p) => {
    const ps = (cat.VARIANTS[p.slug] || []).filter((v) => v.s && v.p).map((v) => v.p);
    return ps.length ? tl(Math.min(...ps)) : '';
  };
  const chips = (p) => (p.highlights || []).slice(0, 3).map(([a, b]) => (b ? `${a} ${b.toLocaleLowerCase('tr')}` : a));
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (
    <Shell cat={cat}>
      <div className="h1v">
        <section className="hero hslider" aria-roledescription="carousel" aria-label="Öne çıkanlar">
          {SLIDES.map(([s, eyebrow, title, text, cta, href], i) => {
            const p = s ? cat.PM[s] : null;
            const bg = p ? img(p.hero || p.imgs[0], 1600) : HERO_POSTER;
            const f = p ? from(p) : '';
            return (
              <div key={i} className={`hs${i === 0 ? ' on' : ''}`} style={{ backgroundImage: `url(${bg})` }} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${SLIDES.length}`} aria-hidden={i === 0 ? undefined : 'true'}>
                {i === 0 && <video className="hero-v" src={`${WP}hero-video.mp4`} poster={HERO_POSTER} autoPlay muted loop playsInline preload="metadata" />}
                <div className="hero-o" />
                <div className="wrap hero-in">
                  {i === 0
                    ? <h1><span className="eyebrow">{eyebrow}</span>{title.split('\n').map((t, j) => <span key={j} className="h1-l">{j ? ' ' : ''}{t}</span>)}</h1>
                    : <p className="hs-t"><span className="eyebrow">{eyebrow}</span>{title}</p>}
                  <p>{text}{f && <><br /><b className="hs-f">{f}&apos;den başlayan fiyatlarla</b></>}</p>
                  <div className="hero-btns">
                    <a className="btn btn-pri btn-lg" href={href} tabIndex={i === 0 ? undefined : -1}>{cta} <Arrow /></a>
                    <a className="btn btn-ghost btn-lg" href="/hangi-scooter/" tabIndex={i === 0 ? undefined : -1}>Hangisi Bana Uygun?</a>
                  </div>
                </div>
              </div>
            );
          })}
          <button type="button" className="hs-nav prev" aria-label="Önceki">‹</button>
          <button type="button" className="hs-nav next" aria-label="Sonraki">›</button>
          <div className="hs-dots">{SLIDES.map((x, i) => <button key={i} type="button" className={i === 0 ? 'on' : ''} aria-label={`${i + 1}. görsel`} data-i={i} />)}</div>
        </section>
        <InlineScript code={`(function(){var r=document.querySelector('.hslider');if(!r)return;var S=r.querySelectorAll('.hs'),D=r.querySelectorAll('.hs-dots button'),n=S.length,c=0,t;
function go(i){c=(i+n)%n;S.forEach(function(s,j){var on=j===c;s.classList.toggle('on',on);if(on)s.removeAttribute('aria-hidden');else s.setAttribute('aria-hidden','true');s.querySelectorAll('a').forEach(function(a){if(on)a.removeAttribute('tabindex');else a.setAttribute('tabindex','-1')})});D.forEach(function(d,j){d.classList.toggle('on',j===c)})}
function play(){clearInterval(t);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t=setInterval(function(){go(c+1)},6000)}
r.querySelector('.prev').onclick=function(){go(c-1);play()};r.querySelector('.next').onclick=function(){go(c+1);play()};
D.forEach(function(d){d.onclick=function(){go(+d.dataset.i);play()}});r.addEventListener('mouseenter',function(){clearInterval(t)});r.addEventListener('mouseleave',play);
var x0=null;r.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});r.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40){go(c+(dx<0?1:-1));play()}x0=null});play();})();`} />

        <section className="trust"><div className="wrap trust-in">
          <div><Shield /><b>2 yıl garanti</b><span>Erke Marine yetkili servisi</span></div>
          <div><Shield /><b>Kapalı kutuda teslim</b><span>Orijinal, açılmamış kutusunda</span></div>
          <div><Pin /><b>Bayraklı&apos;da mağaza</b><span>Gelmeden önce WhatsApp&apos;tan haber verin</span></div>
          <div><Chat /><b>WhatsApp&apos;tan danışın</b><span>{CONTACT.saat}</span></div>
        </div></section>

        <section className="sec"><div className="wrap">
          <div className="sec-h"><h2>Öne Çıkan Modeller</h2><p className="lead">Tekne, dalış, aile ve havuz için birer SUBLUE scooter.</p></div>
          <div className="feats">{FEATURED.map(([s, k, bg]) => {
            const p = cat.PM[s];
            if (!p) return null;
            const f = from(p);
            return (
              <a key={s} className="feat" href={`/${s}/`} style={{ backgroundImage: `url(${bg})` }}>
                <div className="feat-b"><span>{k}</span><h3>{p.name}</h3>
                  <div className="chips">{chips(p).map((b) => <span key={b}>{b}</span>)}</div>
                  {f && <span className="feat-price">{f}&apos;den başlayan fiyatlarla</span>}
                  <span className="feat-cta">İncele <Arrow /></span></div>
              </a>
            );
          })}</div>
        </div></section>

        <section className="sec alt"><div className="wrap">
          <div className="sec-h"><h2>Size Hangisi Uygun?</h2><p className="lead">Önce nerede ve kimle kullanacağınıza bakın.</p></div>
          <div className="uses">{USES.map(([t, d, i, u, c]) => (
            <a key={t} className="use" href={u}><img src={DISCOVER[i][0]} width={DISCOVER[i][1]} height={DISCOVER[i][2]} alt="" loading="lazy" />
              <div className="use-b"><h3>{t}</h3><p>{d}</p><span>{c} <Arrow /></span></div></a>
          ))}</div>
        </div></section>

        <section className="sec" id="urunler"><div className="wrap">
          <div className="sec-h"><h2>Tüm Ürünler</h2><p className="lead">{cat.PRODUCTS.length} ürün, {KPAGES.length} ürün grubu. Ürün sayfalarında güncel fiyat ve stok, teknik değerler, sık sorulan sorular ve videolar var.</p></div>
          {KPAGES.map((k) => (
            <div key={k.slug} className="catrow">
              <div className="catrow-h"><h3>{k.h1}</h3><a href={`/${k.slug}/`}>Tümünü gör <Arrow /></a></div>
              <div className="grid">{k.products.map((s) => cat.PM[s]).filter(Boolean).map((p) => {
                const f = from(p);
                const ins = cat.isIn(p);
                return (
                  <a key={p.slug} className="pcard" href={`/${p.slug}/`}>
                    <div className="pcard-img"><img src={img(p.card, 480)} {...boyut(p.card, 480)} alt={p.name} loading="lazy" /></div>
                    <div className="pcard-b">
                      <span className="pcard-t">{CATN[p.cat]}</span><h3>{p.name}</h3><p>{p.tagline}</p>
                      <div className="chips">{chips(p).map((b) => <span key={b}>{b}</span>)}</div>
                      {p.cat === 'drone' || p.cat === 'aksesuar'
                        ? <span className="pcard-p mut">{p.cat === 'drone' ? 'Teklif alın' : 'Orijinal aksesuar'}</span>
                        : <span className={`pcard-p${ins ? '' : ' mut'}`}>{f ? `${f}'den başlayan` : ''}{f && ' · '}{ins ? 'Stokta' : p.notSold ? 'Bilgi ve talep için yazın' : 'Stoğa girince haber verelim'}</span>}
                      <span className="pcard-cta">İncele <Arrow /></span>
                    </div>
                  </a>
                );
              })}</div>
            </div>
          ))}
        </div></section>

        <section className="sec alt" id="karsilastir"><div className="wrap">
          <h2>Scooter Karşılaştırma</h2>
          <p className="lead">Modelleri temel değerleriyle yan yana görün. Tüm teknik değerler için <a href="/karsilastirma/">detaylı karşılaştırma sayfasına</a> bakın.</p>
          <div className="tbl-wrap"><table className="cmp">
            <thead><tr><th>Model</th><th>Maks. hız</th><th>Kullanım süresi</th><th>Derinlik</th><th>Ağırlık</th><th>Öne çıkan</th></tr></thead>
            <tbody>{COMPARE.filter(([s]) => cat.PM[s]).map(([s, ...r]) => (
              <tr key={s}><th scope="row"><a href={`/${s}/`}>{cat.PM[s].name}</a></th>{r.map((x, i) => <td key={i}>{x}</td>)}</tr>
            ))}</tbody>
          </table></div>
          <p className="fine">Hız ve süreler üretici test değerleridir; kullanıcı ağırlığı, ekipman, su sıcaklığı ve akıntıya göre değişebilir. *Bataryasız ağırlık.</p>
        </div></section>

        <section className="sec dark"><div className="wrap">
          <div className="sec-h"><h2>SUBLUE ile Su Altında</h2><p className="lead">SUBLUE scooter&apos;larla çekilmiş kısa videolar.</p></div>
          <div className="vgrid">{VIDEOS.map(([v, k, t]) => <figure key={v} className="vfig"><video className="vthumb" src={v} controls muted playsInline preload="none" poster={k} aria-label={t} /><figcaption>{t}</figcaption></figure>)}</div>
          <p className="center"><a className="btn btn-ghost" href="/videos/">Tüm videolar <Arrow /></a></p>
        </div></section>

        <section className="sec alt"><div className="wrap">
          <div className="catrow-h"><h2>Su Altı Scooter Rehberleri</h2><a href="/blog/">Tüm yazılar <Arrow /></a></div>
          <div className="grid">{newestGuides(3).map((g) => (
            <a key={g.slug} className="pcard post" href={`/${g.slug}/`}>
              <div className="pcard-img cover"><img src={img(g.img, 960)} {...boyut(g.img, 960)} alt={g.title} loading="lazy" /></div>
              <div className="pcard-b"><span className="pcard-t">{GCATN[g.cat]}</span><h3>{g.title}</h3><span className="pcard-cta">Yazıyı oku <Arrow /></span></div>
            </a>
          ))}</div>
        </div></section>

        <section className="sec awards"><div className="wrap">
          <h2 className="sm">Tasarım ve inovasyonda ödüllü</h2>
          <p className="lead">SUBLUE ürünlerinin aldığı ödüllerden bazıları.</p>
          <div className="awards-row">{AWARDS.map((x) => <img key={x} src={x} width="120" height="120" alt="Ödül" loading="lazy" />)}</div>
        </div></section>

        <section className="sec stores-sec" id="satis-noktalari"><div className="wrap">
          <h2>Satış Noktaları</h2><p className="lead">Bu mağazaların hepsinde aynı garanti ve servis geçerlidir.</p>
          <div className="stores">{STORES.map((s) => (
            <a key={s.key} className="store" href={s.url} {...ext}>
              {s.logo ? <img src={s.logo} width={LOGO_BOYUT[s.key]?.[0]} height={LOGO_BOYUT[s.key]?.[1]} alt="" loading="lazy" /> : null}
              <span className={s.logo ? 'store-n' : 'store-n store-l'}>{s.name}</span>
              <span className="store-d">{s.domain} ↗</span>
            </a>
          ))}</div>
        </div></section>

        <section className="sec"><div className="wrap narrow full">
          <h2>Sıkça Sorulan Sorular</h2>
          <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
          <p><a href="/sss/">Tüm sorular <Arrow /></a></p>
        </div></section>

        <section className="sec safety-teaser"><div className="wrap narrow full">
          <div className="note-box"><Shield /><div><h3>Kullanmadan önce okuyun</h3>
            <ul style={{ margin: '8px 0 12px 18px', lineHeight: 1.5 }}>
              <li>Yaş sınırına uyun: Hagul EZ 8, Mix ve MixPro 14, Navbow ve VAPOR serisi 16 yaş altı için önerilmez. Çocuklar ve gençler yalnız bir yetişkinin gözetiminde kullanır.</li>
              <li>Saçınızı, giysinizi ve parmaklarınızı pervaneden uzak tutun; uzun saç varsa bone takın.</li>
              <li>Bataryayı asla su içinde değiştirmeyin; ekipman ve elleriniz kuru olsun.</li>
            </ul>
            <a href="/guvenlik/">Tüm kullanım uyarıları <Arrow /></a></div></div>
        </div></section>

        <section className="cta-band"><div className="wrap cta-in">
          <div><h2>Bize yazın</h2><p>Nerede kullanacağınızı yazın, model önerelim. {CONTACT.saat} arası dönüyoruz.</p></div>
          <div className="cta-btns">
            <a className="btn btn-wa btn-lg" href={waBilgi('SUBLUE modelleri', 'Bana uygun modeli seçmek için yardım istiyorum.')} {...ext}>WhatsApp&apos;tan Sorun</a>
            <a className="btn btn-ghost btn-lg" href="/hangi-scooter/">30 Saniyelik Test</a>
          </div>
        </div></section>
      </div>
      <JsonLd data={ORG} /><JsonLd data={faqLd} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sublue Sea Scooter', alternateName: 'SUBLUE Türkiye', url: SITE + '/', inLanguage: 'tr-TR', publisher: { '@id': ORG_ID } }} />
    </Shell>
  );
}
