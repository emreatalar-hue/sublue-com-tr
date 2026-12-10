// Kökteki tüm sayfalar (eski sublue.com.tr adresleri aynen): ürün (/vapor/), kategori (/su-alti-scooter/), blog yazısı (/su-alti-scooter-akusu-ve-performans/)
import { notFound } from 'next/navigation';
import { SLUGS, KPAGES, GUIDES } from '@/lib/site';
import Urun, { urunMeta } from '@/components/sayfalar/Urun';
import Kategori, { kategoriMeta } from '@/components/sayfalar/Kategori';
import Yazi, { yaziMeta } from '@/components/sayfalar/Yazi';

export const revalidate = 600; // fiyat/stok değişince en geç 10 dk içinde yenilenir
// dynamicParams=false + revalidatePath('/', 'layout') birlikte Next 15'te bu sayfaları 404'e düşürüyor; tanımsız adres zaten aşağıda notFound() ile 404

const tur = (slug) => (SLUGS.includes(slug) ? 'urun' : KPAGES.some((k) => k.slug === slug) ? 'kategori' : GUIDES.some((g) => g.slug === slug) ? 'yazi' : null);

export function generateStaticParams() {
  return [...SLUGS, ...KPAGES.map((k) => k.slug), ...GUIDES.map((g) => g.slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const t = tur(slug);
  return t === 'urun' ? urunMeta(slug) : t === 'kategori' ? kategoriMeta(slug) : t === 'yazi' ? yaziMeta(slug) : {};
}

export default async function Sayfa({ params }) {
  const { slug } = await params;
  const t = tur(slug);
  if (t === 'urun') return <Urun slug={slug} />;
  if (t === 'kategori') return <Kategori kategori={slug} />;
  if (t === 'yazi') return <Yazi slug={slug} />;
  notFound();
}
