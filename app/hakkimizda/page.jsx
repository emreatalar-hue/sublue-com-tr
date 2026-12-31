import { ORG, SITECFG, CONTACT, MAPQ, STORES, konumLd, waBilgi } from '@/lib/site';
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
      <section className="wrap sec hakk">
        <h1>Hakkımızda</h1>
        <p className="lead">SUBLUE ürünlerini İzmir Bayraklı&apos;daki mağazamızdan ve sualtiscooter.com üzerinden satıyoruz.</p>
        <h2>SUBLUE</h2>
        <p>SUBLUE, Sublue Technology Inc. şirketinin markası. Su altı scooter&apos;ları, su geçirmez telefon kılıfları, kablosuz havuz robotları ve su altı drone&apos;ları (ROV) geliştirip üretiyor. Şirket, kendini taşınabilir ve eğlence amaçlı su altı scooter&apos;ının öncülerinden biri olarak tanımlıyor; Deepinfar&apos;ın su altı robotiği ve deniz mühendisliği birikimine dayandığını belirtiyor.</p>
        <p>SUBLUE&apos;nun açıkladığı rakamlara göre 80&apos;den fazla ülke ve bölgede 150.000&apos;den fazla cihaz satıldı; şirketin 190&apos;dan fazla teknik patenti var. Ofisleri Los Angeles, Fort Lauderdale, Amsterdam, Tianjin ve Shenzhen&apos;de.</p>
        <h2>SUBLUE Türkiye</h2>
        <p>SUBLUE ürünlerini Türkiye&apos;ye <a href={SITECFG.importer.url} {...ext}>Erke Marine</a> ithal ediyor. Bu sitedeki ürünler <b>2 yıl garantilidir</b>; bakım, orijinal yedek parça ve onarım Erke Marine&apos;in yetkili servisinde yapılır.</p>
        <p>sublue.com.tr, Erke Marine&apos;in yetkili satıcısı <b>{CONTACT.unvan}</b> tarafından işletilir. Online siparişler sualtiscooter.com mağazamızda tamamlanır; hafta içi 14.00&apos;e kadar verilen siparişler aynı gün kargoya verilir.</p>
        <h2>Mağaza</h2>
        <p>{CONTACT.adres} adresindeki mağazamızda teşhir ürünü yok: bütün ürünler orijinal, açılmamış kapalı kutusunda satılır ve kutuyu ilk açan siz olursunuz. Mağazaya gelip ürününüzü kapalı kutusunda teslim alabilir, model seçimi, kullanım ve bakımla ilgili sorularınızı yüz yüze sorabilirsiniz. Gelmeden önce <a href={waBilgi('SUBLUE ürünleri', 'Mağazanıza gelmek istiyorum, hangi gün uygun?')} {...ext}>WhatsApp&apos;tan yazarsanız</a> ilgilendiğiniz modelin stokta olup olmadığına bakarız.</p>
        <ul className="ticks">
          <li><Ic n="check" size={18} /> {STORES.map((x) => x.name).join(', ')} mağazalarında da aynı garanti ve servis geçerli</li>
          <li><Ic n="check" size={18} /> Satış öncesi ve sonrası Türkçe destek: {CONTACT.saat}</li>
        </ul>
        <p><a className="btn" href={`https://www.google.com/maps/search/?api=1&query=${MAPQ}`} {...ext}>Yol Tarifi Al</a> <a className="btn btn-alt" href="/iletisim/">İletişim</a></p>
        <Trust stok={false} />
      </section>
      <JsonLd data={ORG} />
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Hakkımızda', '/hakkimizda/']])} />
    </Shell>
  );
}
