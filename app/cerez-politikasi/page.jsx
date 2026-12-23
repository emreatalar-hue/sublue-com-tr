import { legal } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, emailHtml } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/cerez-politikasi/', 'Çerez Politikası | SUBLUE Türkiye',
  'sublue.com.tr çerez politikası: kullanılan çerezler, amaçları ve tercihlerinizi nasıl değiştireceğiniz.');

export default function CerezPolitikasi() {
  return <Shell cat={liveCatalog()}><div className="legal-doc" dangerouslySetInnerHTML={{ __html: legal('cerez-politikasi.html', emailHtml()) }} /></Shell>;
}
