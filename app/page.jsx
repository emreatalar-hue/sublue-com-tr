// Ana sayfa: sublue.com.tr'nin kendi tasarımı (video hero, öne çıkan 4 model, kullanım amaçları, kategori ızgarası,
// karşılaştırma, videolar, blog, ödüller, satış noktaları, SSS). Stiller globals.css → ".h1v" bloğu.
import { tl } from '@/lib/util';
import { CATN, KPAGES, ORG, ORG_ID, SITE, STORES, wa, img, newestGuides, GCATN } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd, InlineScript, ext } from '@/components/parcalar';
import { Shield, Chat, Pin } from '@/components/ikonlar';

export const revalidate = 600; // fiyat/stok değişince sayfa en geç 10 dk içinde yenilenir

export const metadata = meta('', '/', 'Sublue Su Altı Scooterları | Sublue Türkiye',
  "SUBLUE su altı scooter'ları (VAPOR Pro, VAPOR, Navbow, MixPro, Mix, Hagul EZ), su altı drone'ları, H1 kılıflar ve BlueNexus havuz robotları. Erke Marine güvencesi, 2 yıl garanti, aynı gün kargo.");

const WP = '/wp-content/uploads/2024/09/';
const HERO_POSTER = '/img/68de57ff7987-1600.webp';
const DISCOVER = ['/img/0725451a75d9-960.webp', '/img/bb399bd14688-960.webp', '/img/49b83e23c531-960.webp'];
const FEATURED = [
  ['vapor', 'Su altında motosiklet hissi', '/img/4bc90d4b334b-960.webp'],
  ['whiteshark-mixpro', 'Sınırları aşın', '/img/eac75b7500c4-960.webp'],
  ['navbow', 'Sonsuzluğa dalın', '/img/41aefbde06c6-960.webp'],
  ['hagul', 'Özgürce yüzün', '/img/803004d24ca2-960.webp'],
];
const USES = [
  ['Profesyonel Dalış', 'Su altı çekimi, fotoğrafçılık, rehberlik ve deniz koruma çalışmaları için güçlü, sessiz ve sensörlü scooter\'lar.', 0, '/navbow/', 'Navbow modelini inceleyin'],
  ['Su Altı Eğlencesi', 'Havuzda, denizde, yat tatilinde; tüm aile için bas-git kolaylığında scooter\'lar.', 1, '/su-alti-scooter/', 'Tüm scooter\'ları görün'],
  ['Hangisi Bana Uygun?', 'Nerede, kimle ve nasıl kullanacağınızı söyleyin; 30 saniyelik testle size en uygun modeli önerelim.', 2, '/hangi-scooter/', 'Teste başlayın'],
];
const COMPARE = [
  ['vapor-pro', '12 km/sa', '120 dk (2 batarya)', '40 m', '8,7 kg', 'En güçlü: 249 N, 4 hız, otomatik temizleme'],
  ['vapor', '10 km/sa', '60 dk', '40 m', '8,6 kg', 'Pompa-jet, 4,3" ekran, 4 renk'],
  ['navbow', '2 m/s', '60 dk', '40 m', '3,4 kg*', '60 dB sessiz motor, fotoğraf platformu'],
  ['whiteshark-mixpro', '1,8 m/s', '60 dk', '40 m', '3,55 kg', 'Aile dostu, iki hız, telefon tutucu'],
  ['sublue-mix', '1,5 m/s', '30 dk', '40 m', '3,5 kg', 'En kolay kullanım, üç renk'],
  ['hagul', '1,4 m/s', '50 dk', '15 m', '3,5 kg', 'Çift tetik, başlangıç ve havuz için'],
];
// [video, kapak, başlık] — video1 ana sayfa banner videosuyla aynı olduğu için listede yok
const VIDEOS = [[2, 'Köpekbalıklarıyla dalış'], [3, 'Su altı heykelleri arasında'], [4, 'Berrak sularda keşif'], [5, 'Kumsaldan denize']].map(([i, t]) => [`${WP}video${i}.mp4`, `/assets/video/video${i}-poster.webp`, t]);
const AWARDS = [1, 2, 3, 4, 5, 6].map((i) => `${WP}x${i}.png`);
const FAQ = [
  ['Sublue ürünleri Türkiye garantili mi?', 'Evet. Tüm cihazlar SUBLUE Türkiye ithalatçısı Erke Marine güvencesiyle 2 yıl garantilidir; bakım ve onarım yetkili servis tarafından yapılır.'],
  ['Sublue.com.tr kime ait?', "Sublue.com.tr, SUBLUE Türkiye ithalatçısı Erke Marine'in yetkili satıcısı Batı Teknoloji Elektronik Ticaret Ltd. Şti. tarafından işletilmektedir. Sayfalardaki satış noktalarında aynı garanti ve servis güvencesi geçerlidir."],
  ['Nereden satın alabilirim?', 'Her ürün sayfasındaki "Satın Al" butonu sizi sualtiscooter.com\'daki ilgili renk ve pakete götürür; altında diğer satış noktalarımızın arama sonuçları yer alır. WhatsApp\'tan yazarak da sipariş verebilirsiniz.'],
  ['Kargo ne zaman çıkar, ürün nasıl gelir?', "Hafta içi 14.00'e kadar verilen siparişler aynı gün kargoya verilir. Tüm ürünler orijinal, açılmamış kapalı kutusunda teslim edilir."],
  ['İzmir\'deki mağazanıza gelebilir miyim?', "Elbette, mağazamıza bekleriz. Model seçimi ve kullanım için yüz yüze danışmanlık veriyoruz. Gelmeden önce WhatsApp'tan haber verirseniz ilgilendiğiniz modeli hazırlarız."],
  ['Hangi modeli seçmeliyim?', 'Kullanım amacınız (havuz, şnorkel, tüplü dalış, tekne), kullanıcıların yaşı ve seyahat planınız seçimi belirler. 30 saniyelik model seçim testimizi çözün ya da WhatsApp\'tan yazın.'],
];
// Ana sayfadaki dönen bannerlar (5 adet): [ürün, üst etiket, başlık, metin, buton, adres]
const SLIDES = [
  [null, 'Sublue Su Altı Scooterları · SUBLUE Türkiye', 'Dünyanın en mavi derinliklerini yorulmadan keşfedin.', "Su altı scooter'ları, su altı drone'ları, akıllı su geçirmez kılıflar ve kablosuz havuz robotları. Erke Marine güvencesi, 2 yıl garanti ve uzman danışmanlıkla.", "Scooter'ları Keşfet", '/su-alti-scooter/'],
  ['vapor', 'Amiral gemisi', 'SUBLUE VAPOR', '10 km/sa hız, 210 N pompa-jet itki ve 60 dakikalık batarya. Dört renk seçeneğiyle su altında motosiklet hissi.', "VAPOR'u İncele", '/vapor/'],
  ['navbow', 'Dalış ve fotoğraf', 'Navbow ile sessizce keşfedin', '137 N itki, 2 m/s hız, 40 m derinlik ve kamera için iki montaj noktası. Havayolu onayıyla kabin bagajında taşınabilir.', "Navbow'u İncele", '/navbow/'],
  ['sublue-mix', 'Aile ve tatil', 'Tüm ailenin su altı oyuncağı', 'WhiteShark Mix: kolay kullanım, 1,5 m/s hız ve üç renk seçeneği. Herkes birkaç dakikada alışır.', "Mix'i İncele", '/sublue-mix/'],
  ['hagul', 'Başlangıç ve havuz', 'Hagul EZ ile ilk keşfiniz', 'Çift tetikli güvenli kullanım, 1,4 m/s hız, 50 dakika ve 15 m derinlik. Havuz ve sığ sular için.', "Hagul EZ'yi İncele", '/hagul/'],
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
                    ? <h1><span className="eyebrow">{eyebrow}</span>{title}</h1>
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
          <div><Shield /><b>2 yıl garanti</b><span>Erke Marine Türkiye güvencesi</span></div>
          <div><Shield /><b>Yetkili servis</b><span>Orijinal parça, uzman teknik destek</span></div>
          <div><Pin /><b>Mağazamıza bekleriz</b><span>Orijinal, açılmamış kapalı kutu</span></div>
          <div><Chat /><b>Uzman danışmanlık</b><span>WhatsApp&apos;tan doğru modeli seçin</span></div>
        </div></section>

        <section className="sec"><div className="wrap">
          <div className="sec-h"><h2>Öne Çıkan Modeller</h2><p className="lead">En çok tercih edilen dört Sublue scooter. Her biri farklı bir su deneyimi için tasarlandı.</p></div>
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
          <div className="sec-h"><h2>Size Hangisi Uygun?</h2><p className="lead">Önce nasıl kullanacağınızı düşünün; doğru model kendiliğinden ortaya çıkar.</p></div>
          <div className="uses">{USES.map(([t, d, i, u, c]) => (
            <a key={t} className="use" href={u}><img src={DISCOVER[i]} alt="" loading="lazy" />
              <div className="use-b"><h3>{t}</h3><p>{d}</p><span>{c} <Arrow /></span></div></a>
          ))}</div>
        </div></section>

        <section className="sec" id="urunler"><div className="wrap">
          <div className="sec-h"><h2>Tüm Ürünler</h2><p className="lead">{cat.PRODUCTS.length} ürün, {KPAGES.length} kategori. Her ürün sayfasında güncel fiyat ve stok, teknik özellikler, en çok sorulan sorular ve videolar yer alır.</p></div>
          {KPAGES.map((k) => (
            <div key={k.slug} className="catrow">
              <div className="catrow-h"><h3>{k.h1}</h3><a href={`/${k.slug}/`}>Tümünü gör <Arrow /></a></div>
              <div className="grid">{k.products.map((s) => cat.PM[s]).filter(Boolean).map((p) => {
                const f = from(p);
                const ins = cat.isIn(p);
                return (
                  <a key={p.slug} className="pcard" href={`/${p.slug}/`}>
                    <div className="pcard-img"><img src={img(p.card, 480)} alt={p.name} loading="lazy" /></div>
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
          <div className="sec-h"><h2>Sublue ile Su Altında</h2><p className="lead">Binlerce su tutkunu Sublue ile keşfe çıkıyor. Videoları izleyin, sıradaki macerayı planlayın.</p></div>
          <div className="vgrid">{VIDEOS.map(([v, k, t]) => <figure key={v} className="vfig"><video className="vthumb" src={v} controls muted playsInline preload="none" poster={k} aria-label={t} /><figcaption>{t}</figcaption></figure>)}</div>
          <p className="center"><a className="btn btn-ghost" href="/videos/">Tüm videolar <Arrow /></a></p>
        </div></section>

        <section className="sec alt"><div className="wrap">
          <div className="catrow-h"><h2>Su Altı Scooter Rehberleri</h2><a href="/blog/">Tüm yazılar <Arrow /></a></div>
          <div className="grid">{newestGuides(3).map((g) => (
            <a key={g.slug} className="pcard post" href={`/${g.slug}/`}>
              <div className="pcard-img cover"><img src={img(g.img, 960)} alt={g.title} loading="lazy" /></div>
              <div className="pcard-b"><span className="pcard-t">{GCATN[g.cat]}</span><h3>{g.title}</h3><span className="pcard-cta">Yazıyı oku <Arrow /></span></div>
            </a>
          ))}</div>
        </div></section>

        <section className="sec awards"><div className="wrap">
          <h2 className="sm">Tasarım ve inovasyonda ödüllü</h2>
          <p className="lead">Sublue ürünleri, Tüketici Teknoloji Derneği (CTA) tarafından verilen CES İnovasyon Ödülleri başta olmak üzere pek çok uluslararası ödülle tanındı.</p>
          <div className="awards-row">{AWARDS.map((x) => <img key={x} src={x} alt="Ödül" loading="lazy" />)}</div>
        </div></section>

        <section className="sec stores-sec" id="satis-noktalari"><div className="wrap">
          <h2>Satış Noktaları</h2><p className="lead">Hangisinden alırsanız alın, Erke Marine güvencesi ve 2 yıl garanti geçerlidir.</p>
          <div className="stores">{STORES.map((s) => (
            <a key={s.key} className="store" href={s.url} {...ext}>
              {s.logo ? <img src={s.logo} alt="" loading="lazy" /> : null}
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
          <div className="note-box"><Shield /><div><h3>Güvenliğiniz önceliğimiz</h3>
            <p>Su altı ekipmanları doğru kullanıldığında son derece güvenlidir. Can yeleği, yaş sınırları, batarya ve pervane güvenliği gibi konularda kullanım uyarılarımızı mutlaka okuyun.</p>
            <a href="/guvenlik/">Güvenli kullanım uyarılarını okuyun <Arrow /></a></div></div>
        </div></section>

        <section className="cta-band"><div className="wrap cta-in">
          <div><h2>Hangi model size uygun, emin değil misiniz?</h2><p>Kullanım amacınızı yazın, uzman ekibimiz size en doğru Sublue modelini önersin.</p></div>
          <div className="cta-btns">
            <a className="btn btn-wa btn-lg" href={wa('Merhaba, bana uygun Sublue modelini seçmek için yardım istiyorum.')} {...ext}>WhatsApp&apos;tan Sorun</a>
            <a className="btn btn-ghost btn-lg" href="/hangi-scooter/">30 Saniyelik Test</a>
          </div>
        </div></section>
      </div>
      <JsonLd data={ORG} /><JsonLd data={faqLd} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sublue Sea Scooter', alternateName: 'SUBLUE Türkiye', url: SITE + '/', inLanguage: 'tr-TR', publisher: { '@id': ORG_ID } }} />
    </Shell>
  );
}
