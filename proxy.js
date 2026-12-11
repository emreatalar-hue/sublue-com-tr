// www.sublue.com.tr → sublue.com.tr; eski WordPress kısa linkleri (?p=ID, ?page_id=ID) → kalıcı adres (301).
// HTTPS'e yönlendirmeyi Easypanel yapar. Diğer eski adresler next.config.mjs → redirects().
// Next.js 16: eski adı middleware.js; proxy her zaman Node.js çalışma ortamında çalışır.
import { NextResponse } from 'next/server';

const IDS = {
  1437: 'sublue-mix', 1355: 'vapor', 721: 'urun-ozellikleri', 711: 'videos', 707: 'aksesuarlar', 705: 'aksesuarlar',
  703: 'aksesuarlar', 701: 'kaydirmaz-etiket', 699: 'fast-charge-b', 697: 'fast-charge-a', 695: 'su-gecirmez-canta',
  693: 'dalis-kayisi', 691: 'fotografik-temel-aparati', 689: 'bluenexus', 687: 'h1-plus-waterproof', 685: 'h1-waterproof',
  683: 'hetun-v-c', 681: 'whiteshark-mini-h', 679: 'hagul', 677: 'su-alti-scooter', 675: 'su-alti-scooter', 673: 'navbow-plus', 671: 'navbow',
  474: 'su-alti-scooter', 128: 'whiteshark-mixpro', 120: 'hakkimizda', 90: 'iletisim', 12: '',
  1351: 'su-alti-scooterlari-hakkinda-bilmeniz-gereken-her-sey-baslangic-rehberi', 1347: 'su-alti-scooter-akusu-ve-performans',
  1342: 'su-alti-scooter-aksesuarlari-ile-dalis-deneyiminizi-iyilestirin', 1338: 'su-alti-scooter-yorumlari-kullanici-deneyimlerinden-ogrenmeniz-gerekenler',
  1334: 'su-alti-scooter-nasil-kullanilir-baslangic-rehberi', 1330: 'su-alti-scooter-ozellikleri-hiz-batarya-ve-performansin-sirlari',
  1326: 'su-alti-scooter-markalari-hangi-marka-sizin-icin-en-iyi-secim', 1322: 'su-alti-kesiflerinde-basari-en-iyi-su-alti-scooter-modelleri',
  1317: 'su-alti-scooter-fiyatlari-kalite-ve-performansa-gore-secim-yapin',
};

export function proxy(req) {
  const url = req.nextUrl;
  // Yalnızca Host başlığı ve sabit hedef: açık yönlendirme olmaz
  const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
  if (host === 'www.sublue.com.tr') {
    const wp = url.pathname;
    const slash = wp !== '/' && !wp.endsWith('/') && !wp.startsWith('/api/') && wp !== '/saglik' && !/\.[a-z0-9]{2,12}$/i.test(wp) ? '/' : '';
    return NextResponse.redirect(`https://sublue.com.tr${wp}${slash}${url.search}`, 301);
  }
  const ORIGIN = host === 'sublue.com.tr' ? 'https://sublue.com.tr' : url.origin;
  // sayfa adresleri her zaman "/" ile biter (eski WordPress adresleri); API, sağlık ve dosya adresleri hariç
  const p = url.pathname;
  if (p !== '/' && !p.endsWith('/') && !p.startsWith('/api/') && p !== '/saglik' && !/\.[a-z0-9]{2,12}$/i.test(p)) {
    return NextResponse.redirect(`${ORIGIN}${p}/${url.search}`, 301);
  }
  if (url.pathname === '/') {
    const id = url.searchParams.get('p') || url.searchParams.get('page_id');
    if (id && Object.prototype.hasOwnProperty.call(IDS, id)) return NextResponse.redirect(`${ORIGIN}${IDS[id] ? `/${IDS[id]}/` : '/'}`, 301);
  }
  if (url.pathname.startsWith('/api/') && url.pathname.endsWith('.php')) {
    const u = url.clone(); u.pathname = url.pathname.slice(0, -4);
    return NextResponse.rewrite(u);
  }
  if (url.pathname === '/favicon.ico') return NextResponse.rewrite(new URL('/assets/favicon.svg', req.url));
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/|assets/|img/|wp-content/|\\.well-known/).*)'] };
