import { CMP, cleanLinks, konumLd, waBilgi } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { pyNum } from '@/lib/util';
import { Shell, JsonLd, ext } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/karsilastirma/', 'SUBLUE Karşılaştırma: Scooter, Havuz Robotu ve Kılıf | SUBLUE Türkiye',
  'SUBLUE VAPOR Pro, VAPOR, Navbow, MixPro, Mix, Hagul EZ, BN Pro, BlueNexus, H1 ve H1+ modellerinin ayrıntılı karşılaştırması.');

const COLS = ['Model', 'En yüksek hız', 'Hız modu', 'İtki', 'Çalışma süresi', 'Derinlik', 'Ağırlık', 'Batarya', 'Şarj', 'Ekran', 'Uygulama', 'Kamera montajı', 'Havayolu', 'Renkler', 'Stok'];
const NUMC = new Set([1, 4, 5, 6]);
const METS = [['hiz', 'Hız (m/s)', 'speed', 3.3], ['sure', 'Süre (dk)', 'runtime', 60], ['derinlik', 'Derinlik (m)', 'depth', 40], ['agirlik', 'Ağırlık (kg)', 'weight', 8.7]];
// hız ve ağırlık ondalıklı değerlerdir (2 → "2.0"); 0 ağırlık "belirtilmemiş" anlamında tam sayıdır
const attrVal = (k, v) => (k === 'speed' || (k === 'weight' && v !== 0) ? pyNum(v, true) : String(v));
const GUIDE_HTML = cleanLinks(CMP.guideHtml);
// Renk sütunu: varyant adlarından yalnız renk ("Alev Kırmızı ve Yedek Akü Paketi" → "Alev Kırmızı"); ürün adıyla aynı varyant (Hagul EZ) renk sayılmaz
const renkler = (names, model) => [...new Set(names.map((n) => n.split(' (')[0].replace(/\s+ve\s+.*(paket|akü|batarya).*$/i, '').trim()))]
  .filter((n) => n && !model.toLocaleLowerCase('tr').includes(n.toLocaleLowerCase('tr')));

export default function Karsilastirma() {
  const cat = liveCatalog();
  const stk = (sl) => (cat.IN_STOCK.has(sl) ? <span className="in">Stokta</span> : cat.PM[sl]?.notSold ? <span>Bilgi ve talep</span> : <span className="out">Yok</span>);
  const nm = (sl) => cat.PM[sl].name.replace('SUBLUE ', '');
  const SC = CMP.scooters;
  const twoCol = (t) => [...t.rows.map(([a, b, c]) => [a, b, c]), ['Stok', stk(t.cols[0]), stk(t.cols[1])]]
    .map(([a, b, c], i) => <tr key={i}><th>{a}</th><td>{b}</td><td>{c}</td></tr>);
  return (
    <Shell cat={cat}>
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Karşılaştırma</nav>
      <section className="wrap sec">
        <h1>SUBLUE Modellerini Karşılaştırın</h1>
        <p className="lead">Su altı scooter&apos;ları, havuz robotları ve telefon kılıflarını tek sayfada karşılaştırın. Değerler üretici verileridir; çalışma süresi hız ve kullanıma göre değişir. “—” üreticinin belirtmediği değerdir.</p>
        <div className="jump"><a href="#grafik">Grafik</a><a href="#scooter">Scooter tablosu</a><a href="#havuz">Havuz robotları</a><a href="#kilif">Telefon kılıfları</a><a href="#rehber">Hangi model?</a></div>
      </section>
      <section className="wrap sec reveal" id="grafik">
        <h2>Bir bakışta scooter&apos;lar</h2>
        <div className="mets">{METS.map(([k, lbl, , mx]) => <button key={k} type="button" data-k={k} data-max={mx} className={k === 'hiz' ? 'sel' : undefined}>{lbl}</button>)}</div>
        <div className="bars">
          {SC.map((r) => (
            <div key={r.slug} className="bar" data-m={r.slug} {...Object.fromEntries(METS.map(([k, , f]) => [`data-${k}`, attrVal(f, r[f])]))}>
              <span className="bl">{nm(r.slug)}</span><span className="bt"><i style={{ width: `${(r.speed / 3.3 * 100).toFixed(0)}%` }} /></span>
              <span className="bv">{pyNum(r.speed, true).replace('.', ',')}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap sec reveal" id="scooter">
        <h2>Su altı scooter&apos;ları: ayrıntılı tablo</h2>
        <div className="cmp-pick" aria-label="Karşılaştırılacak modeller">{SC.map((r) => <label key={r.slug}><input type="checkbox" defaultChecked data-m={r.slug} /> {nm(r.slug)}</label>)}</div>
        <p className="hint">Modelleri seçin veya çıkarın; hız, süre, derinlik ve ağırlık başlıklarına tıklayarak sıralayın. Tablo yana kaydırılabilir.</p>
        <div className="scroll">
          <table className="cmp" id="cmp">
            <thead><tr>{COLS.map((c, i) => <th key={c} data-sort={NUMC.has(i) ? 'num' : (i === 0 ? '' : undefined)}>{c}</th>)}</tr></thead>
            <tbody>
              {SC.map((r) => {
                const p = cat.PM[r.slug];
                const cells = [<a href={`/${r.slug}/`}>{nm(r.slug)}</a>, r.speedText, r.modes, r.thrust, r.runtimeText, r.depthText, r.weightText, r.battery, r.charge, r.screen, r.app, r.camera, r.airline,
                  renkler(cat.VARIANTS[r.slug] ? cat.VARIANTS[r.slug].map((v) => v.n) : p.colors, p.name).join(', ') || '—', stk(r.slug)]; // satılan renkler (varyant adlarından) gösterilir
                return <tr key={r.slug} data-m={r.slug}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>;
              })}
            </tbody>
          </table>
        </div>
        <p className="hint">* Batarya yalnız kabin bagajında taşınır, kayıtlı bagaja verilmez. İzin ve adet sınırı havayolunun kuralına bağlıdır; uçuştan önce havayolunuza sorun.</p>
      </section>
      <section className="wrap sec reveal" id="havuz">
        <h2>Havuz robotları</h2>
        <div className="scroll"><table className="cmp2"><thead><tr><th /><th><a href="/bluenexus-pro/">BN Pro</a></th><th><a href="/bluenexus/">BlueNexus</a></th></tr></thead><tbody>{twoCol(CMP.pool)}</tbody></table></div>
      </section>
      <section className="wrap sec reveal" id="kilif">
        <h2>Su geçirmez telefon kılıfları</h2>
        <div className="scroll"><table className="cmp2"><thead><tr><th /><th><a href="/h1-waterproof/">H1</a></th><th><a href="/h1-plus-waterproof/">H1+</a></th></tr></thead><tbody>{twoCol(CMP.cases)}</tbody></table></div>
      </section>
      <section className="wrap sec reveal" id="rehber">
        <h2>Hangi model size uygun?</h2>
        <div className="cmp-guide" dangerouslySetInnerHTML={{ __html: GUIDE_HTML }} />
        <p style={{ marginTop: 18 }}><a href="/hangi-scooter/" style={{ color: "var(--sea)", fontWeight: 700 }}>30 saniyelik model seçim testi</a></p>
      </section>
      <section className="wrap sec cta reveal">
        <p>Nerede kullanacağınızı yazın, model önerelim.</p>
        <div className="btns" style={{ justifyContent: 'center' }}><a className="btn btn-wa" href={waBilgi('SUBLUE modelleri', 'Bana uygun modeli öğrenmek istiyorum.')} {...ext}>WhatsApp&apos;tan Danışın</a></div>
      </section>
      <JsonLd data={konumLd([['Ana Sayfa', '/'], ['Karşılaştırma', '/karsilastirma/']])} />
    </Shell>
  );
}
