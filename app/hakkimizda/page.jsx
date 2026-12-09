import { ORG, SITECFG, CONTACT, MAPQ, wa } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, Trust, JsonLd, ext } from '@/components/parcalar';
import { Ic } from '@/components/ikonlar';

export const revalidate = 3600;
export const metadata = meta('', '/hakkimizda/', 'Hakkımızda | Sublue Türkiye',
  "SUBLUE Türkiye: su altı scooter, su altı drone ve havuz robotlarında Türkiye ithalatçısı Erke Marine güvencesi, 2 yıl garanti ve İzmir mağazası.");

export default function Hakkimizda() {
  return (
    <Shell cat={liveCatalog()}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Hakkımızda</nav>
      <section className="wrap sec narrow">
        <h1>Hakkımızda</h1>
        <p className="lead">Su altını herkes için erişilebilir kılan teknoloji; Türkiye garantisi ve yerinde destekle.</p>
        <h2>SUBLUE</h2>
        <p>SUBLUE, akıllı su altı ekipmanları geliştiren ve üreten bir teknoloji markasıdır. Bireysel kullanıcılar için su altı scooter&apos;ları ve akıllı su geçirmez kılıflar, ev ve işletmeler için kablosuz havuz robotları, profesyoneller için ise ticari sınıf su altı drone&apos;ları (ROV) üretir. Yüzlerce teknik patente sahip olan marka, ürünleriyle CES İnovasyon Ödülleri gibi uluslararası ödüller almıştır.</p>
        <h2>SUBLUE Türkiye</h2>
        <p>SUBLUE ürünleri Türkiye&apos;ye <a href={SITECFG.importer.url} {...ext}>Erke Marine</a> tarafından ithal edilir. Bu sitede satılan tüm ürünler Erke Marine güvencesiyle <b>2 yıl garantilidir</b>; bakım, orijinal yedek parça ve onarım yetkili servis tarafından yapılır.</p>
        <p>sublue.com.tr, Erke Marine&apos;in yetkili satıcısı <b>{CONTACT.unvan}</b> tarafından işletilir. Online siparişler sualtiscooter.com mağazamız üzerinden güvenli ödemeyle tamamlanır; hafta içi 14.00&apos;e kadar verilen siparişler aynı gün kargoya verilir.</p>
        <h2>Mağazamıza davetlisiniz</h2>
        <p>{CONTACT.adres} adresindeki mağazamızda SUBLUE ürünlerini yakından görebilirsiniz. Model seçimi, kullanım ve bakım konusunda yüz yüze danışmanlık veriyoruz. Satılan tüm ürünler orijinal, açılmamış kapalı kutusunda teslim edilir; kutuyu ilk açan siz olursunuz. Ziyaretten önce <a href={wa('Merhaba, mağazanızı ziyaret etmek istiyorum. Hangi gün uygun?')} {...ext}>WhatsApp&apos;tan haber verirseniz</a> ilgilendiğiniz modeli hazır ederiz.</p>
        <ul className="ticks">
          <li><Ic n="check" size={18} /> Erke Marine Türkiye garantisi, 2 yıl</li>
          <li><Ic n="check" size={18} /> Yetkili servis ve orijinal yedek parça</li>
          <li><Ic n="check" size={18} /> Satış öncesi ve sonrası Türkçe destek</li>
          <li><Ic n="check" size={18} /> Su Altı Scooter, Batı Marine, Batı Teknoloji ve Atalar Makina mağazalarında aynı güvence</li>
        </ul>
        <p><a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${MAPQ}`} {...ext}>Yol Tarifi Al</a> <a className="btn btn-alt" href="/iletisim/">İletişim</a></p>
        <Trust stok={false} />
      </section>
      <JsonLd data={ORG} />
    </Shell>
  );
}
