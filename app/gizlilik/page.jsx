import { legal, konumLd } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd, emailHtml } from '@/components/parcalar';
import { withAsistan } from '@/lib/asistan-gizlilik';

// Yapay zekâ asistanı bölümü çalışma anındaki ortama bağlıdır (ASISTAN=1): sayfa her istekte üretilir (derlemede ortam değişkeni yok).
export const dynamic = 'force-dynamic';
export const metadata = meta('', '/gizlilik/', 'Gizlilik ve Çerezler | SUBLUE Türkiye', 'sublue.com.tr gizlilik ve KVKK bilgilendirmesi: hangi kişisel verilerin hangi amaçla işlendiği, saklama süreleri, çerezler ve haklarınız.');

export default function Gizlilik() {
  // metin: content/yasal/gizlilik.html ({{unvan}}, {{adres}}, {{kep_basvuru}}, {{eposta}}, {{tel}} yer tutucularıyla)
  // Asistan açıkken bölüm ve "Yurt dışına aktarım" eki eklenir; kapalıyken metin aynen (lib/asistan-gizlilik.js withAsistan).
  const html = withAsistan(legal('gizlilik.html', emailHtml()));
  return (
    <Shell cat={liveCatalog()}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Gizlilik</nav>
      <div className="legal-doc" dangerouslySetInnerHTML={{ __html: html }} />
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Gizlilik', '/gizlilik/']])} />
    </Shell>
  );
}
