// Ortak sayfa parçaları: üst bar, menü, alt bilgi, ürün kartı, satın alma kutusu, video oynatıcı, Instagram…
// Hepsi sunucu bileşenidir; etkileşimler public/assets/app.js tarafından eklenir (aynı sınıf adları).
import { Fragment } from 'react';
import { tl, pyRound, quote } from '@/lib/util';
import { CATEGORIES, catPage, boyut, KPAGES, CONTACT, SERVIS, INSTAGRAM, IG_HANDLE, SS, SITE, GUIDES, GCATN, OOS_TXT, DISTRICTS, YORUMLAR, SITECFG, trDate, short, wa, img, srcset, storeLinks, newestGuides, bilgiMsg } from '@/lib/site';
import { Logo, IgIcon, Truck, Pin, Shield, Chat, Ic } from './ikonlar';

/** <script> içine güvenle gömülecek JSON */
export const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
export const JsonLd = ({ data }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: js(data) }} />;
export const InlineScript = ({ code }) => <script dangerouslySetInnerHTML={{ __html: code }} />;
const ext = { target: '_blank', rel: 'noopener' };

/** E-posta adresi, botlardan gizlenmiş (app.js tıklanınca mailto açar) */
export function Email({ cls = '' }) {
  const [u, d] = CONTACT.eposta.split('@');
  const rev = (s) => [...s].reverse().join('');
  return (
    <a className={`em ${cls}`} href="#" data-u={rev(u)} data-d={rev(d)} rel="nofollow">
      {u}<span className="at">@</span>
      <span className="hidden-d" dangerouslySetInnerHTML={{ __html: [...d].map((c) => `&#${c.codePointAt(0)};`).join('') }} />
    </a>
  );
}
export function emailHtml() {
  const [u, d] = CONTACT.eposta.split('@');
  const rev = (s) => [...s].reverse().join('');
  return `<a class="em " href="#" data-u="${rev(u)}" data-d="${rev(d)}" rel="nofollow">${u}<span class="at">&#64;</span><span class="hidden-d">${[...d].map((c) => `&#${c.codePointAt(0)};`).join('')}</span></a>`;
}

/** Arama kutusunun veri listesi */
function searchData(cat) {
  return [
    ...cat.PRODUCTS.map((p) => ({ n: p.name, c: CATEGORIES.find((c) => c.key === p.cat).name, t: p.summary || p.tagline, u: `${p.slug}/`, s: cat.isIn(p) })),
    { n: 'Aksesuarlar', c: 'Sayfa', t: 'Batarya, şarj cihazı, sırt çantası, kamera aksesuarları', u: 'aksesuarlar/', s: true },
    { n: 'Model Karşılaştırma', c: 'Sayfa', t: 'Hız, süre, derinlik karşılaştırması', u: 'karsilastirma/', s: true },
    { n: 'Sıkça Sorulan Sorular', c: 'Sayfa', t: 'Teslimat, şarj, uçuş, servis', u: 'sss/', s: true },
    { n: 'İletişim', c: 'Sayfa', t: 'Adres, telefon, harita', u: 'iletisim/', s: true },
    { n: 'Hangi scooter bana uygun?', c: 'Test', t: '30 saniyelik model seçim testi', u: 'hangi-scooter/', s: true },
    { n: 'Blog', c: 'Sayfa', t: 'Rehberler, tatil önerileri, bakım ve kullanım yazıları', u: 'blog/', s: true },
    ...GUIDES.map((g) => ({ n: g.title, c: 'Blog', t: [...g.desc].slice(0, 90).join(''), u: `${g.slug}/`, s: true })),
  ];
}

/** Sayfa iskeleti: üst bar + menü + <main> + alt bilgi + WhatsApp düğmesi */
export function Shell({ cat, waMsg = bilgiMsg('SUBLUE ürünleri'), children }) {
  const waLink = wa(waMsg);
  return (
    <>
      <a className="skip" href="#icerik">İçeriğe geç</a>
      <div className="topbar"><div className="wrap">
        <span><b className="open-now" data-open="" hidden />WhatsApp: <a href={waLink} {...ext} data-ev="whatsapp_click">{CONTACT.gsm}</a><span className="tb-hours"> · {CONTACT.saat}</span></span>
        <a className="tb-ig" href={INSTAGRAM} {...ext} aria-label={`Instagram: @${IG_HANDLE}`}><IgIcon />@{IG_HANDLE}</a>
      </div></div>
      <header className="hdr">
        <div className="wrap hdr-in">
          <a className="logo" href="/" aria-label="Sublue Türkiye ana sayfa"><Logo /></a>
          <div className="hdr-act">
            <button type="button" className="srch-btn" aria-label="Ürün ara">🔍</button>
            <button className="burger" type="button" aria-label="Menü" aria-expanded="false">☰</button>
          </div>
          <nav className="nav" aria-label="Ana menü">
            <div className="dd">
              <button type="button" className="dd-btn" aria-expanded="false">Ürünler <span className="car">▾</span></button>
              <div className="mega">
                {CATEGORIES.map((c) => (
                  <div className="mcol" key={c.key}>
                    <a className="mcat" href={catPage(c.key)}>{c.name}</a>
                    {cat.PRODUCTS.filter((p) => p.cat === c.key).map((p) => <a key={p.slug} href={`/${p.slug}/`}>{short(p).replace('SUBLUE ', '')}</a>)}
                  </div>
                ))}
              </div>
            </div>
            <a href="/hangi-scooter/">Hangi Scooter?</a><a href="/karsilastirma/">Karşılaştır</a><a href="/blog/">Blog</a><a href="/videos/">Videolar</a><a href="/sss/">SSS</a>
            <a href="/hakkimizda/">Hakkımızda</a><a href="/iletisim/">İletişim</a>
          </nav>
        </div>
      </header>
      <main id="icerik" tabIndex={-1}>{children}</main>
      <footer className="ftr">
        <div className="wrap ftr-in">
          <div className="ftr-about">
            <div className="logo"><Logo /></div>
            <p><b>SUBLUE Türkiye</b> olarak SUBLUE ürünlerini İzmir Bayraklı&apos;daki mağazamızdan Türkiye&apos;nin her yerine gönderiyoruz. Su altı scooter&apos;ları, su altı drone&apos;ları, su geçirmez telefon kılıfları ve kablosuz havuz robotlarının Türkçe bilgisi, güncel fiyatı ve stok durumu burada.</p>
            <p>Ürünler <b>2 yıl garantilidir</b>; bakım, yedek parça ve onarım Türkiye ithalatçısı <a href={SITECFG.importer.url} {...ext}>{SITECFG.importer.name}</a>&apos;in yetkili servisinde yapılır. Hafta içi 14.00&apos;e kadar verilen siparişler aynı gün kargoya verilir.</p>
            <p><b>Mağazaya gelmek isterseniz</b> önceden WhatsApp&apos;tan haber verin; model seçiminde ve kullanımda yüz yüze yardımcı oluruz.</p>
            <p className="fc">{CONTACT.adres}<br />Tel: <a href={`tel:${CONTACT.tel_href}`}>{CONTACT.tel}</a><br />WhatsApp: <a href={waLink} {...ext}>{CONTACT.gsm}</a><br /><Email /><br />{CONTACT.saat}</p>
          </div>
          <div><h2>Ürünler</h2>{cat.PRODUCTS.filter((p) => p.cat !== 'aksesuar').map((p) => <a key={p.slug} href={`/${p.slug}/`}>{short(p)}</a>)}</div>
          <div>
            <h2>Kategoriler</h2>{KPAGES.map((k) => <a key={k.slug} href={`/${k.slug}/`}>{k.h1}</a>)}
            <h2 className="ftr-h2">Son yazılar</h2>{newestGuides(4).map((g) => <a key={g.slug} href={`/${g.slug}/`}>{g.title}</a>)}
          </div>
          <div>
            <h2>Kurumsal</h2>
            <a href="/hakkimizda/">Hakkımızda</a><a href="/hangi-scooter/">Hangi Scooter Bana Uygun?</a><a href="/karsilastirma/">Model Karşılaştırma</a><a href="/urun-ozellikleri/">Ürün Özellikleri</a><a href="/guvenlik/">Güvenli Kullanım</a>
            <a href="/videos/">Videolar</a><a href="/blog/">Blog</a><a href="/sss/">Sıkça Sorulan Sorular</a><a href="/iletisim/">İletişim</a><a href={SERVIS} {...ext}>Yetkili Servis</a>
            <a href={INSTAGRAM} {...ext}>Instagram · @{IG_HANDLE}</a>
            <h2 className="ftr-h2">Yasal</h2>
            <a href="/gizlilik/">Gizlilik ve KVKK</a><a href="/cerez-politikasi/">Çerez Politikası</a><button type="button" className="ck-open flink">Çerez Ayarları</button>
            <a href={`${SS}/satis-sozlesmesi`} {...ext}>Mesafeli Satış Sözleşmesi</a><a href={`${SS}/ariza-iade-takibi`} {...ext}>Arıza / İade / Cayma Formu</a>
          </div>
        </div>
        <div className="wrap legal">
          <p><b>Bu site, SUBLUE Türkiye ithalatçısı Erke Marine&apos;in yetkili satıcısı Batı Teknoloji Elektronik Ticaret Limited Şirketi tarafından işletilmektedir.</b> Online satışlar sualtiscooter.com mağazamız üzerinden güvenli ödeme ile tamamlanır.</p>
          <p className="kunye">Unvan: {CONTACT.unvan} · Vergi Dairesi: {CONTACT.vergi_dairesi} · VKN: {CONTACT.vkn}{CONTACT.mersis ? <> · MERSİS: {CONTACT.mersis}</> : null}{CONTACT.kep ? <> · KEP: {CONTACT.kep}</> : null}{CONTACT.oda ? <> · Kayıtlı olduğu meslek odası: {CONTACT.oda}</> : null}{CONTACT.etbis ? ' · ETBİS\'e kayıtlıdır' : ''} · Adres: {CONTACT.adres}</p>
          <p>SUBLUE ve ilgili ürün adları SUBLUE&apos;nun tescilli markalarıdır. © 2027 sublue.com.tr · Tüm hakları saklıdır.</p>
        </div>
        <button type="button" className="totop" aria-label="Yukarı çık">↑</button>
        <div className="ck ck-mini" role="dialog" aria-live="polite" aria-label="Çerez tercihleri" hidden>
          <div className="ck-in">
            <p>Çerez kullanıyoruz · <a className="ck-l" href="/cerez-politikasi/">Politika</a> · <button type="button" className="ck-x ck-nec">Yalnızca zorunlu</button></p>
            <div className="ck-b"><button type="button" className="btn sm ck-all">Kabul</button></div>
          </div>
        </div>
        <div className="srch" hidden>
          <div className="srch-box">
            <input type="text" inputMode="search" placeholder="Ürün ara: VAPOR, havuz robotu, kamera…" aria-label="Ürün ara" />
            <button type="button" className="srch-x" aria-label="Kapat">×</button>
            <div className="srch-res" />
          </div>
        </div>
        <InlineScript code={`window.SITE_PRE="/";window.SEARCH=${js(searchData(cat))};`} />
      </footer>
      <a className="wa-float" href={waLink} {...ext} aria-label="WhatsApp ile yazın"><Chat /><span>WhatsApp</span></a>
    </>
  );
}

// ozet: ürün sayfasının alt satın alma bölümü (kutu bilgisi üstte bir kez yazılır); garanti: ürün sayfasında garanti rozeti zaten var
export function Trust({ stok = true, ozet = false, garanti = true }) {
  if (ozet && !stok) return null;
  return (
    <ul className="trust">
      {stok && <li><Truck /><span>Hafta içi 14.00&apos;e kadar verilen siparişler aynı gün kargoda</span></li>}
      {!ozet && <li><Pin /><span>{DISTRICTS} <a href="/iletisim/">Yol tarifi</a></span></li>}
      {!ozet && garanti && <li><Shield /><span>2 yıl garanti · Türkiye ithalatçısı Erke Marine güvencesi</span></li>}
    </ul>
  );
}

export function NotifyForm({ p, color = '' }) {
  return (
    <form className="notify" action="/api/talep" method="post" noValidate>
      <div className="nf-h"><Ic n="bell" size={18} /><b>Stoğa girince haber ver</b></div>
      <p className="nf-p">Telefon numaranızı bırakın; ürün stoğa girdiğinde ya da ön sipariş açıldığında sizi ilk biz arayalım.</p>
      <div className="nf-row">
        <input name="ad" autoComplete="name" aria-label="Adınız Soyadınız" placeholder="Adınız Soyadınız" required maxLength={80} />
        <input name="tel" type="tel" inputMode="tel" autoComplete="tel" aria-label="Cep telefonu" placeholder="05xx xxx xx xx" required maxLength={20} />
      </div>
      <input type="hidden" name="urun" value={p.name} /><input type="hidden" name="renk" value={color} />
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label className="nf-k"><input type="checkbox" name="kvkk" value="1" required /> <span><a href="/gizlilik/#form">Aydınlatma metnini</a> okudum. Ürün stoğa girdiğinde talebim üzerine telefon/WhatsApp ile aranacağımı biliyorum.</span></label>
      <button className="btn" type="submit">Haber Ver</button><p className="nf-msg" role="status" aria-live="polite" />
    </form>
  );
}

/** Renk adına göre galerideki fotoğrafın sırası (yoksa ''): content/urunler.json → colorImgs [[kelime, görsel]] */
export function colorIndex(p, name) {
  const n = (name || '').toLocaleLowerCase('tr');
  const hit = (p.colorImgs || []).find(([k]) => n.includes(k.toLocaleLowerCase('tr')));
  const i = hit ? (p.imgs || []).indexOf(hit[1]) : -1;
  return i >= 0 ? String(i) : '';
}

/** Renk/paket seçimi + fiyat + stok + satın al / WhatsApp */
export function BuyBlock({ p, cat, ozet = false }) {
  const vs = cat.VARIANTS[p.slug];
  if (vs) {
    const cur = vs.find((v) => v.s) || vs[0];
    const ins = cur.s;
    const nm = p.name.endsWith(cur.n) ? p.name : `${p.name} (${cur.n})`; // "Hagul EZ (Hagul EZ)" tekrarı olmasın
    const qwa = ins ? bilgiMsg(nm) : bilgiMsg(nm, 'Talepte bulunmak istiyorum.');
    return (
      <div className="vbox" data-prod={p.name}>
        <div className="vlab">Renk / paket: <b className="vname">{cur.n}</b></div>
        <div className="vchips" role="group" aria-label="Renk seçimi">
          {vs.map((v) => (
            <button key={v.pmu} type="button" className={`vc${v === cur ? ' on' : ''}${v.s ? '' : ' vx'}`} data-n={v.n} data-u={v.u} data-pmu={v.pmu}
              data-s={v.s ? 1 : 0} data-gi={colorIndex(p, v.n)} data-p={v.p ? tl(v.p) : ''} data-lp={v.lp ? tl(v.lp) : ''} data-q="" aria-pressed={v === cur ? 'true' : 'false'}
              title={v.n + (v.s ? '' : ' — stokta yok')}>
              <i style={{ background: v.c }} /><span>{v.n}</span>
            </button>
          ))}
        </div>
        <div className="vprice">
          <div className="pvr">
            <span className="pv" data-pmu={cur.pmu}>{tl(cur.p)}</span>
          </div>
          <small>sualtiscooter.com fiyatı · <span className="pdate">{cat.priceDate}</span> · KDV dahil</small>
        </div>
        <div className={`stock ${ins ? 'in' : 'out'} vstock`}>● {ins ? 'Stokta' : 'Bu renk şu an stokta yok'}</div><div className="vqty" hidden />
        <p className="oos voos" hidden={ins}>Bu renk şu an stokta yok; başka bir renk seçebilir ya da talep bırakabilirsiniz.</p>
        <Trust ozet={ozet} garanti={false} />
        <div className="btns">
          <a className="btn vbuy" href={cur.u} {...ext} data-ev="buy_click">{ins ? 'Satın Al' : "sualtiscooter.com'da Gör"}</a>
          <a className="btn btn-wa vwa" href={wa(qwa)} {...ext} data-ev="whatsapp_click">{ins ? "WhatsApp'tan Sor" : "WhatsApp'tan Talep Et"}</a>
        </div>
        <div className="vnotify" hidden={ins}><NotifyForm p={p} color={cur.n} /></div>
        <p className="note">Her renk ve paket seçeneği, sualtiscooter.com&apos;daki kendi ürün sayfasına yönlenir. Fiyat ve stok bilgisi düzenli olarak güncellenir.</p>
      </div>
    );
  }
  if (p.quote || p.cat === 'drone' || p.cat === 'aksesuar') {
    const q3 = p.quote || p.cat === 'drone' ? bilgiMsg(p.name, 'Fiyat teklifi almak istiyorum.') : bilgiMsg(p.name);
    return (
      <>
        <div className="oosb">
          <p className="oos">{p.cat === 'drone' ? 'Kurumsal ve bireysel kullanım için ihtiyacınıza göre fiyat teklifi hazırlıyoruz.' : 'Güncel fiyat ve stok bilgisi için bize yazın; aynı gün dönüş yapıyoruz.'}</p>
          <div className="btns"><a className="btn btn-wa" href={wa(q3)} {...ext} data-ev="whatsapp_click">{p.cat === 'drone' ? "WhatsApp'tan Teklif Al" : "WhatsApp'tan Sor"}</a></div>
        </div>
        <Trust stok={false} ozet={ozet} garanti={false} />
      </>
    );
  }
  const q2 = bilgiMsg(p.name, 'Stoğa girdiğinde haber verebilir misiniz?');
  return (
    <>
      <div className="oosb">
        <div className="stock out">● Stokta yok</div><p className="oos">{OOS_TXT}</p>
        <div className="btns"><a className="btn btn-wa" href={wa(q2)} {...ext} data-ev="whatsapp_click">WhatsApp&apos;tan Talep Et</a></div>
      </div>
      <Trust stok={false} ozet={ozet} garanti={false} /><NotifyForm p={p} />
    </>
  );
}

/** YouTube oynatıcı + liste (çerez onayı olmadan YouTube yüklenmez; app.js yönetir) */
export function Player({ vs }) {
  const first = vs[0];
  return (
    <div className="pl">
      <a className="pl-main" href={`https://www.youtube.com/watch?v=${first[0]}`} {...ext} data-yt={first[0]}>
        <div className="vid-th"><img loading="lazy" decoding="async" src={img(`https://i.ytimg.com/vi/${first[0]}/hqdefault.jpg`, 480)} width="480" height="360" alt="" /><span className="play">▶</span></div>
        <div className="pl-cap"><b>{first[1]}</b><span>{first[2]} · {first[3]}</span></div>
      </a>
      <div className="pl-list" aria-label="Video listesi">
        {vs.map(([vid, title, ch, dur], i) => (
          <a key={vid} className={`pl-i${i === 0 ? ' on' : ''}`} href={`https://www.youtube.com/watch?v=${vid}`} {...ext} data-yt={vid}>
            <span className="pl-th"><img loading="lazy" decoding="async" src={img(`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, 480)} width="480" height="360" alt="" /><em>{dur}</em></span>
            <span className="pl-t"><b>{title}</b><small>{ch}</small></span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function Videos({ p }) {
  const vs = p.videos || [];
  if (!vs.length) return null;
  const nm = short(p).replace('SUBLUE ', '');
  return (
    <>
      <Player vs={vs} />
      <p className="more-yt"><a href={`https://www.youtube.com/results?search_query=${quote('SUBLUE ' + nm)}`} {...ext}>YouTube&apos;da daha fazla {nm} videosu →</a></p>
    </>
  );
}

export function Insta({ p, general }) {
  const posts = [...new Set([...(p.instagram || []), ...general])].slice(0, 4);
  const tag = p.igTag || 'sublue';
  return (
    <>
      <div className="igs">
        {posts.map((u) => {
          const kind = u.includes('/reel/') ? 'Reel' : 'Gönderi';
          const who = (u.match(/instagram\.com\/([^/]+)\/(?:p|reel)\//) || [, IG_HANDLE])[1];
          return (
            <blockquote key={u} className="instagram-media" data-instgrm-permalink={u} data-instgrm-version="14">
              <a href={u} {...ext} className="ig-fb"><IgIcon /><b>@{who}</b><span>Instagram {kind} · görüntülemek için dokunun</span></a>
            </blockquote>
          );
        })}
      </div>
      <p className="more-yt"><a href={INSTAGRAM} {...ext}>@{IG_HANDLE} hesabını takip edin</a> · <a href={`https://www.instagram.com/explore/tags/${tag}/`} {...ext}>#{tag} paylaşımları →</a></p>
    </>
  );
}

export function Modes({ p }) {
  const ms = p.modes;
  if (!ms) return null;
  const mx = Math.max(...ms.map((m) => m[1]));
  return (
    <div className="modes" data-max={mx.toFixed(3)}>
      <h3><Ic n="speed" /> Hız modunu deneyin</h3>
      <div className="m-btns">{ms.map(([l, v], i) => <button key={l} type="button" data-v={v.toFixed(3)} className={i === ms.length - 1 ? 'sel' : undefined}>{l}</button>)}</div>
      <div className="gauge"><i /></div>
      <div className="m-out"><div><b className="m-ms">—</b><span>m/s</span></div><div><b className="m-kmh">—</b><span>km/sa</span></div><div><b className="m-min">—</b><span>1 dakikada (m)</span></div></div>
      <p className="hint">Teorik değerlerdir; akıntı, yük ve kullanım şekline göre değişir.</p>
    </div>
  );
}

export function Share({ p }) {
  const url = `${SITE}/${p.slug}/`;
  return (
    <div className="share">
      <span>Paylaş:</span>
      <a href={`https://wa.me/?text=${quote(p.name + ' — ' + url)}`} {...ext}>WhatsApp</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${quote(url)}`} {...ext}>Facebook</a>
      <a href={`https://twitter.com/intent/tweet?url=${quote(url)}&text=${quote(p.name)}`} {...ext}>X</a>
      <button type="button" className="ig-share" data-url={url} data-title={p.name}>Instagram</button>
      <button type="button" className="copy" data-url={url}>Bağlantıyı kopyala</button>
    </div>
  );
}

export function StickyBar({ p, cat }) {
  let b, sub;
  if (cat.isIn(p)) {
    const cur = cat.VARIANTS[p.slug].find((v) => v.s);
    b = <a className="btn sbuy" href={cur.u} {...ext} data-ev="buy_click">Satın Al</a>;
    sub = <><span className="spv">{tl(cur.p)}</span> · KDV dahil · Stokta</>;
  } else {
    b = <a className="btn btn-wa" href={wa(bilgiMsg(p.name, 'Talepte bulunmak istiyorum.'))} {...ext} data-ev="whatsapp_click">Talep Et</a>;
    sub = 'Stokta yok · talep için yazın';
  }
  return <div className="sticky-buy"><div><b>{short(p)}</b><span>{sub}</span></div>{b}</div>;
}

export function PriceFrom({ p, cat }) {
  const vs = cat.VARIANTS[p.slug];
  if (!vs) return null;
  let ps = vs.filter((v) => v.s).map((v) => v.p);
  if (!ps.length) ps = vs.map((v) => v.p);
  const lab = vs.some((v) => v.s) ? '' : 'Son satış fiyatı: ';
  return <p className="cprice">{lab}{tl(Math.min(...ps))}{new Set(ps).size > 1 ? "'den başlayan" : ''} <small>KDV dahil</small></p>;
}

export function Card({ p, cat }) {
  const ins = cat.isIn(p);
  return (
    <a className="card" href={`/${p.slug}/`}>
      <div className="card-img"><img loading="lazy" decoding="async" src={img(p.card, 480)} {...boyut(p.card, 480)} srcSet={srcset(p.card)} sizes="(max-width: 600px) 92vw, (max-width: 1024px) 45vw, 360px" alt={p.name} /></div>
      <div className="card-body">
        {p.cat === 'drone' || p.cat === 'aksesuar' ? <span className="pill">{p.cat === 'drone' ? 'Teklif alın' : 'Orijinal aksesuar'}</span> : <span className={`pill${ins ? ' on' : ''}`}>{ins ? 'Stokta' : p.notSold ? 'Bilgi ve talep' : 'Stokta yok'}</span>}
        <h3>{short(p)}</h3><PriceFrom p={p} cat={cat} /><p className="tagl">{p.tagline}</p><p>{p.summary || ''}</p><span className="more">İncele →</span>
      </div>
    </a>
  );
}

/** H: başlık düzeyi; kartlar doğrudan h1'in altındaysa (blog listesi) "h2" verilir, görünüm aynıdır */
export function GuideCard({ g, H = 'h3' }) {
  return (
    <a className="gcard" href={`/${g.slug}/`} data-gc={g.cat}>
      <div className="gc-img"><img loading="lazy" decoding="async" src={img(g.img, 480)} {...boyut(g.img, 480)} srcSet={srcset(g.img)} sizes="(max-width: 600px) 92vw, (max-width: 1024px) 45vw, 380px" alt="" /></div>
      <div className="gc-b"><span className="gc-c">{GCATN[g.cat]} · {g.mins} dk okuma</span><H>{g.title}</H><p>{g.desc}</p><span className="more">Oku →</span></div>
    </a>
  );
}

const DIL = { en: 'İngilizce', de: 'Almanca', fr: 'Fransızca', es: 'İspanyolca', it: 'İtalyanca', ru: 'Rusça', ar: 'Arapça', nl: 'Felemenkçe', pl: 'Lehçe' };
const Stars = ({ n }) => <span className="ystar" role="img" aria-label={`5 üzerinden ${n}`}>{'★★★★★'.slice(0, n)}<i>{'★★★★★'.slice(n)}</i></span>;

/**
 * SUBLUE küresel kullanıcı yorumları (content/yorumlar.json): resmi SUBLUE mağazasındaki (store.sublue.com) kullanıcı yorumlarından, Türkçe özet. Her yorum kaynağına bağlantı verir.
 * Dış kaynaktan yeni yorum eklenmez (Emre'nin kararı, 2026-12-28); mevcutlar kalır (tests/icerik.test.js dondurur).
 * Not: Başka sitelerden alınan yorumlar için yapılandırılmış veri (AggregateRating) eklenmez; Google kurallarına aykırıdır.
 */
export function Yorumlar({ p }) {
  const ys = YORUMLAR[p.slug] || [];
  if (!ys.length) return null;
  return (
    <section className="wrap sec yorumlar" id="yorumlar" aria-labelledby="yorum-h">
      <div className="y-head"><h2 id="yorum-h">SUBLUE küresel kullanıcı yorumları</h2><span className="y-say">SUBLUE resmi küresel mağazasından (store.sublue.com) {ys.length} kullanıcı yorumu</span></div>
      <div className="y-list">
        {ys.slice(0, 12).map((y, i) => (
          <figure key={i} className="y">
            {(y.puan || y.tarih) && <div className="y-top">{y.puan ? <Stars n={y.puan} /> : <span />}{y.tarih && <time dateTime={y.tarih}>{trDate(y.tarih)}</time>}</div>}
            <blockquote>“{y.metin}”</blockquote>
            <figcaption><b>{y.ad}</b> · <a href={y.url} {...ext} rel="noopener nofollow">{y.kaynak}</a>{y.ceviri ? ` · ${DIL[y.ceviri] || y.ceviri} yorumdan özetlendi` : ''}</figcaption>
          </figure>
        ))}
      </div>
      <p className="y-not">Yorumlar SUBLUE&apos;nun resmi küresel mağazasında (store.sublue.com) yayımlanan kullanıcı yorumlarından alınmıştır; yabancı dildeki yorumlar Türkçeye özetlenmiştir, özgün metin her yorumun kaynak bağlantısındadır. Adlar kaynakta göründüğü gibidir. Bu yorumlar sublue.com.tr, Erke Marine ya da Türkiye&apos;deki diğer satış noktalarımızdan alışveriş yapan müşterilere ait değildir.</p>
    </section>
  );
}

export const RecentlyViewed = () => <section className="wrap sec rv-wrap" hidden><h2>Son baktığınız ürünler</h2><div className="rv" /></section>;
export { Fragment, ext };

/** Diğer satış noktaları: her mağazada ürünün arama sonucu */
export function StoreLinks({ p }) {
  const ls = storeLinks(p);
  if (!ls.length) return null;
  return (
    <div className="stores">
      <b>Diğer satış noktalarımız</b>
      <div className="st-list">{ls.map((s) => <a key={s.key} href={s.href} {...ext} rel="noopener nofollow" data-ev="store_click">{s.name}<small>{s.domain}</small></a>)}</div>
    </div>
  );
}

/** Blog yazılarının altında: tam genişlik SUBLUE su altı scooter görseli → /su-alti-scooter/ */
export function ScooterBanner({ p }) {
  const u = p ? p.hero || p.imgs[0] : null;
  if (!u) return null;
  return (
    <a className="sbanner" href="/su-alti-scooter/" aria-label="SUBLUE su altı scooter modellerini inceleyin">
      <img src={img(u, 2400)} {...boyut(u, 2400)} srcSet={srcset(u)} sizes="100vw" alt="SUBLUE su altı scooter ile su altında" loading="lazy" decoding="async" />
      <span className="sb-in"><small>SUBLUE Su Altı Scooter</small><b>VAPOR Pro&apos;dan Hagul EZ&apos;ye tüm scooter modelleri</b><span className="btn">Modelleri İncele →</span></span>
    </a>
  );
}
