import { SSS, konumLd, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, JsonLd, ext } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/sss/', 'Sıkça Sorulan Sorular | SUBLUE Türkiye',
  'SUBLUE su altı scooter ve havuz robotları hakkında sıkça sorulan sorular: model seçimi, kargo, garanti, bakım, şarj, uçuş ve servis.');

export default function Sss() {
  const cat = liveCatalog();
  const allq = SSS.groups.flatMap((g) => g.items);
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: allq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) };
  return (
    <Shell cat={cat}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Sıkça Sorulan Sorular</nav>
      <section className="wrap sec narrow full">
        <h1>Sıkça Sorulan Sorular</h1>
        <p className="lead">{allq.length} soru ve cevap. Aradığınızı bulamazsanız WhatsApp&apos;tan yazın.</p>
        <input className="fq-s" type="text" placeholder="Sorularda ara: garanti, şarj, kargo…" aria-label="Sorularda ara" />
        <div className="fq-cs">
          <button type="button" className="fq-c on" data-c="*">Tümü</button>
          {SSS.groups.map((g, i) => <button key={i} type="button" className="fq-c" data-c={i}>{g.name}</button>)}
        </div>
        {SSS.groups.map((g, i) => (
          <div key={i} className="fq-g" data-c={i}>
            <h2>{g.name}</h2>
            {g.items.map((x, j) => <details key={j} className="faq"><summary>{x.q}</summary><p>{x.a}</p></details>)}
          </div>
        ))}
        <p className="fq-none" hidden>Eşleşen soru bulunamadı.</p>
        <div className="btns" style={{ marginTop: 24 }}><a className="btn btn-wa" href={waBilgi('SUBLUE ürünleri')} {...ext}>WhatsApp&apos;tan Sorun</a></div>
      </section>
      <JsonLd data={faqLd} />
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Sıkça Sorulan Sorular', '/sss/']])} />
    </Shell>
  );
}
