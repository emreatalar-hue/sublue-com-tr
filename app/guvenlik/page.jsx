import { SITECFG, SERVIS, konumLd } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd, ext } from '@/components/parcalar';

export const revalidate = 3600;
export const metadata = meta('', '/guvenlik/', 'Güvenli Kullanım Uyarıları | Sublue Türkiye',
  'SUBLUE su altı scooter ve ekipmanları için güvenli kullanım uyarıları: alan kontrolü, can yeleği, çocuklar, batarya ve bakım.');

export default function Guvenlik() {
  return (
    <Shell cat={liveCatalog()}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Güvenli Kullanım</nav>
      <section className="wrap sec narrow">
        <h1>Güvenli Kullanım Uyarıları</h1>
        <p className="lead">SUBLUE ürünlerini kullanmadan önce aşağıdaki uyarıların tamamını okuyun ve ürünü kullanacak herkesle paylaşın.</p>
        <ol className="safety">{SITECFG.safety.map((s) => <li key={s}>{s}</li>)}</ol>
        <div className="svc"><div><h2>Servis ve garanti</h2><p>Onarım yalnızca Erke Marine yetkili servisi tarafından yapılır; yetkisiz müdahale garantiyi geçersiz kılar. Garanti süresi 2 yıldır.</p></div>
          <a className="btn btn-alt" href={SERVIS} {...ext}>Yetkili Servis</a></div>
      </section>
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Güvenli Kullanım', '/guvenlik/']])} />
    </Shell>
  );
}
