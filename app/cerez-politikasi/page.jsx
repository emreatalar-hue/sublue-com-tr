import { legal, konumLd } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd, emailHtml } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/cerez-politikasi/', 'Çerez Politikası | SUBLUE Türkiye',
  'sublue.com.tr çerez politikası: kullanılan çerezler, amaçları ve tercihlerinizi nasıl değiştireceğiniz.');

export default function CerezPolitikasi() {
  return (
    <Shell cat={liveCatalog()}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Çerez Politikası</nav>
      <div className="legal-doc" dangerouslySetInnerHTML={{ __html: legal('cerez-politikasi.html', emailHtml()) }} />
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Çerez Politikası', '/cerez-politikasi/']])} />
    </Shell>
  );
}
