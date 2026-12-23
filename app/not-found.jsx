import { wa } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { Shell, ext } from '@/components/parcalar';

export const metadata = { title: { absolute: 'Sayfa bulunamadı | SUBLUE Türkiye' }, robots: { index: false },
  description: 'Aradığınız sayfa taşınmış veya kaldırılmış olabilir. SUBLUE Türkiye ana sayfasından ürünlere, blog yazılarına ve iletişim bilgilerine ulaşabilirsiniz.' };

export default function NotFound() {
  return (
    <Shell cat={liveCatalog()}>
      <section className="wrap sec nf">
        <h1>Sayfa bulunamadı</h1><p className="lead">Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</p>
        <div className="btns" style={{ justifyContent: 'center' }}><a className="btn" href="/">Ana Sayfaya Dön</a><a className="btn btn-wa" href={wa('Merhaba, sitede aradığımı bulamadım.')} {...ext}>WhatsApp&apos;tan Sorun</a></div>
      </section>
    </Shell>
  );
}
