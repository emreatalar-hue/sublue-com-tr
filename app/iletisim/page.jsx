import { CONTACT, INSTAGRAM, IG_HANDLE, MAPQ, ORG, konumLd, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, Email, JsonLd, ext } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/iletisim/', 'İletişim | SUBLUE Türkiye', `SUBLUE Türkiye iletişim: ${CONTACT.adres}, ${CONTACT.tel}, WhatsApp ${CONTACT.gsm}.`);

export default function Iletisim() {
  const cat = liveCatalog();
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${MAPQ}`;
  const waLink = waBilgi('SUBLUE ürünleri');
  return (
    <Shell cat={cat}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › İletişim</nav>
      <section className="wrap sec">
        <h1>İletişim</h1><p className="lead">Ürünler, stok, fiyat ve servis için bize ulaşın.</p>
        <div className="contact">
          <div className="ccard">
            <h2>{CONTACT.unvan}</h2>
            <p><b>Adres</b><br />{CONTACT.adres}</p>
            <p><b>Telefon</b><br /><a href={`tel:${CONTACT.tel_href}`}>{CONTACT.tel}</a></p>
            <p><b>WhatsApp / GSM</b><br /><a href={waLink} {...ext}>{CONTACT.gsm}</a></p>
            <p><b>E-posta</b><br /><Email /></p>
            <p><b>Çalışma saatleri</b><br />{CONTACT.saat}</p>
            <p><b>Instagram</b><br /><a href={INSTAGRAM} {...ext}>@{IG_HANDLE}</a></p>
            <div className="btns"><a className="btn btn-wa" href={waLink} {...ext}>WhatsApp&apos;tan Yazın</a><a className="btn btn-alt" href={mapsLink} {...ext}>Yol Tarifi Al</a></div>
          </div>
          <div className="map blocked">
            <iframe className="consent-frame" title={`Harita: ${CONTACT.adres}`} data-src={`https://www.google.com/maps?q=${MAPQ}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <div className="map-off"><p>Haritayı görmek için <button type="button" className="ck-open">çerez tercihlerinden</button> harici içeriklere izin verin.</p></div>
            <a className="map-fb" href={mapsLink} {...ext}><b>📍 {CONTACT.adres}</b><span>Haritada açmak için dokunun</span></a>
          </div>
        </div>
      </section>
      <JsonLd data={{ ...ORG, hasMap: mapsLink }} />
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['İletişim', '/iletisim/']])} />
    </Shell>
  );
}
