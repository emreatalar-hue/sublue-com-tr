import { legal } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, emailHtml } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/gizlilik/', 'Gizlilik ve Çerezler | SUBLUE Türkiye', 'sublue.com.tr gizlilik ve KVKK bilgilendirmesi: hangi kişisel verilerin hangi amaçla işlendiği, saklama süreleri, çerezler ve haklarınız.');

export default function Gizlilik() {
  // metin: content/yasal/gizlilik.html ({{unvan}}, {{adres}}, {{kep_basvuru}}, {{eposta}}, {{tel}} yer tutucularıyla)
  return <Shell cat={liveCatalog()}><div className="legal-doc" dangerouslySetInnerHTML={{ __html: legal('gizlilik.html', emailHtml()) }} /></Shell>;
}
