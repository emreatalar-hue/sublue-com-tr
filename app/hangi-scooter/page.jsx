// "Hangi scooter bana uygun?" testi: 5 soru, puanlama tarayıcıda (inline), sonuç ürün kartı + fiyat/stok
import { tl } from '@/lib/util';
import { wa, img } from '@/lib/site';
import { liveCatalog } from '@/lib/sunucu';
import { meta } from '@/lib/meta';
import { Shell, InlineScript, JsonLd, js, ext } from '@/components/parcalar';

export const revalidate = 600;
export const metadata = meta('', '/hangi-scooter/', 'Hangi Su Altı Scooter Bana Uygun? 30 Saniyelik Test | Sublue Türkiye',
  "5 soruyu yanıtlayın, kullanım yerinize, deneyiminize ve bütçenize en uygun SUBLUE su altı scooter'ını önerelim.");

// [soru, anahtar, [[değer, etiket, {ürün: puan}]]]
const Q = [
  ['Scooter\'ı en çok nerede kullanacaksınız?', 'yer', [
    ['havuz', 'Havuz ve sakin koylar', { hagul: 3, 'sublue-mix': 3, 'whiteshark-mixpro': 2 }],
    ['snorkel', 'Denizde şnorkel', { 'whiteshark-mixpro': 3, navbow: 2, 'sublue-mix': 2, vapor: 1 }],
    ['dalis', 'Tüplü dalış / serbest dalış', { 'navbow-plus': 3, navbow: 3, vapor: 1 }],
    ['tekne', 'Tekne, yat, açık deniz', { 'vapor-pro': 3, vapor: 3, 'navbow-plus': 1 }]]],
  ['Kim kullanacak?', 'kim', [
    ['cocuk', 'Çocuklar (yetişkin gözetiminde)', { hagul: 3, 'sublue-mix': 2 }],
    ['aile', 'Tüm aile, sırayla', { 'whiteshark-mixpro': 3, 'sublue-mix': 2, vapor: 1 }],
    ['yetiskin', 'Yetişkin, ilk kez deneyecek', { 'whiteshark-mixpro': 2, navbow: 2, hagul: 1 }],
    ['deneyimli', 'Deneyimli yüzücü / dalgıç', { 'navbow-plus': 2, 'vapor-pro': 2, vapor: 2, navbow: 1 }]]],
  ['Sizin için en önemlisi?', 'oncelik', [
    ['hiz', 'Hız ve güç', { 'vapor-pro': 3, vapor: 2 }],
    ['hafif', 'Hafiflik, kolay taşıma', { 'sublue-mix': 2, 'whiteshark-mixpro': 2, hagul: 2, navbow: 1 }],
    ['sure', 'Uzun kullanım süresi', { 'vapor-pro': 3, 'whiteshark-mixpro': 2, navbow: 2, 'navbow-plus': 2 }],
    ['veri', 'Pusula, derinlik, ekran', { 'navbow-plus': 3, vapor: 1, 'vapor-pro': 1 }]]],
  ['Uçakla seyahatte yanınıza alacak mısınız?', 'ucak', [
    ['evet', 'Evet, sık sık', { 'whiteshark-mixpro': 3, 'sublue-mix': 2, navbow: 2, 'navbow-plus': 2, hagul: 1, vapor: -5, 'vapor-pro': -5 }],
    ['hayir', 'Hayır, araç ya da tekneyle taşıyacağım', { vapor: 1, 'vapor-pro': 1 }]]],
  ['Bütçeniz hangi aralıkta?', 'butce', [
    ['giris', 'Giriş seviyesi', { hagul: 3, 'sublue-mix': 3 }],
    ['orta', 'Orta segment', { 'whiteshark-mixpro': 3, navbow: 2 }],
    ['ust', 'Üst segment', { 'navbow-plus': 2, vapor: 3 }],
    ['pro', 'En iyisi olsun', { 'vapor-pro': 4, vapor: 1 }]]],
];
const WHY = {
  'vapor-pro': 'Serinin en güçlüsü: 12 km/sa, 249 N, iki bataryayla 120 dakika. Tekne ve açık deniz için.',
  vapor: 'Pompa-jet gücü, 10 km/sa hız ve 4,3 inç ekran. Akıntılı koylarda bile güçlü.',
  'navbow-plus': 'Pusula, derinlik ve sıcaklık sensörlü dalış scooter\'ı. Hafif, sessiz, uçakla taşınabilir.',
  navbow: 'Sessiz motorlu, hafif dalış ve fotoğraf scooter\'ı. 60 dakikaya kadar kullanım.',
  'whiteshark-mixpro': 'Ailenin ortak oyuncağı: iki hız, 60 dakika, telefon tutucu. Tatil bagajına sığar.',
  'sublue-mix': 'Tek tuşla çalışan hafif ve renkli başlangıç modeli. Havuz ve koylar için ideal.',
  hagul: 'Çift tetikli güvenli kontrol; bırakınca durur. İlk scooter ve havuz keyfi için.',
};

export default function Test() {
  const cat = liveCatalog();
  const D = {};
  for (const s of Object.keys(WHY)) {
    const p = cat.PM[s]; if (!p) continue;
    const vs = cat.VARIANTS[s] || [];
    const ps = vs.filter((v) => v.s).map((v) => v.p).filter(Boolean);
    D[s] = { n: p.name, u: `/${s}/`, i: img(p.card, 480), w: WHY[s], f: ps.length ? tl(Math.min(...ps)) : '', s: cat.isIn(p) };
  }
  const QS = Q.map(([q, k, os]) => [q, k, os.map(([v, l, sc]) => [v, l, sc])]);
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
    { '@type': 'Question', name: 'Yeni başlayanlar için hangi su altı scooter uygun?', acceptedAnswer: { '@type': 'Answer', text: 'Havuz ve sakin sularda Hagul EZ veya WhiteShark Mix, ailece kullanımda WhiteShark MixPro en kolay alışılan modellerdir.' } },
    { '@type': 'Question', name: 'En güçlü SUBLUE su altı scooter hangisi?', acceptedAnswer: { '@type': 'Answer', text: 'VAPOR Pro: 12 km/sa hız, 249 N itki ve kutudan çıkan iki bataryayla 120 dakikaya kadar kullanım.' } },
    { '@type': 'Question', name: 'Uçakla taşınabilen su altı scooter hangisi?', acceptedAnswer: { '@type': 'Answer', text: '160 Wh altı bataryalı modeller (Navbow, Navbow+, MixPro, Mix) havayolu onayıyla kabin bagajında taşınabilir. VAPOR serisi uçakla taşınamaz.' } }] };
  return (
    <Shell cat={cat} waMsg="Merhaba, bana uygun su altı scooter modelini öğrenmek istiyorum.">
      <nav className="wrap crumbs" aria-label="Konum"><a href="/">Ana Sayfa</a> › Hangi Scooter Bana Uygun?</nav>
      <section className="wrap sec narrow quiz" id="quiz">
        <h1>Hangi su altı scooter bana uygun?</h1>
        <p className="lead">5 kısa soru, 30 saniye. Kullanım yerinize, deneyiminize ve bütçenize göre en uygun SUBLUE modelini önerelim.</p>
        <div className="qz-bar" aria-hidden="true"><i /></div>
        {QS.map(([q, k, os], i) => (
          <fieldset key={k} className="qz-step" data-i={i} hidden={i > 0}>
            <legend><span>Soru {i + 1} / {QS.length}</span>{q}</legend>
            <div className="qz-opts">{os.map(([v, l]) => <button key={v} type="button" className="qz-o" data-k={k} data-v={v}>{l}</button>)}</div>
            {i > 0 && <button type="button" className="qz-back">← Geri</button>}
          </fieldset>
        ))}
        <div className="qz-res" hidden>
          <h2>Size önerimiz</h2>
          <div className="qz-cards" />
          <p className="qz-alt" />
          <div className="btns"><button type="button" className="btn btn-alt qz-again">Testi yeniden çöz</button>
            <a className="btn btn-wa qz-wa" href={wa('Merhaba, testte bana önerilen model hakkında bilgi almak istiyorum.')} {...ext}>WhatsApp&apos;tan Danışın</a>
            <a className="btn btn-alt" href="/karsilastirma/">Modelleri Karşılaştır</a></div>
          <p className="muted"><small>Öneriler kullanım amacına göre genel bir yönlendirmedir. Karar vermeden önce mağazamıza uğrayabilir ya da WhatsApp'tan danışabilirsiniz. Tüm ürünler orijinal, açılmamış kapalı kutusunda teslim edilir.</small></p>
        </div>
      </section>
      <InlineScript code={`window.QZ=${js({ q: QS, d: D })};(function(){var Z=window.QZ,r=document.getElementById('quiz');if(!r)return;var st=r.querySelectorAll('.qz-step'),bar=r.querySelector('.qz-bar i'),res=r.querySelector('.qz-res'),A=[];
function show(i){st.forEach(function(s,j){s.hidden=j!==i});res.hidden=i<st.length;bar.style.width=(Math.min(i,st.length)/st.length*100)+'%';}
function done(){var sc={};A.forEach(function(a,i){var o=Z.q[i][2].find(function(x){return x[0]===a});o&&Object.keys(o[2]).forEach(function(k){sc[k]=(sc[k]||0)+o[2][k]})});
var top=Object.keys(Z.d).sort(function(a,b){return (sc[b]||0)-(sc[a]||0)}).slice(0,2);var h='';top.forEach(function(s,i){var d=Z.d[s];h+='<a class="qz-c'+(i?'':' best')+'" href='+JSON.stringify(d.u)+'><img src='+JSON.stringify(d.i)+' alt="" loading="lazy"><div><small>'+(i?'Alternatif':'En uygun model')+'</small><b>'+d.n+'</b><p>'+d.w+'</p>'+(d.f?'<span class="qz-p">'+d.f+(d.s?' · Stokta':'')+'</span>':'')+'<span class="more">İncele →</span></div></a>'});
r.querySelector('.qz-cards').innerHTML=h;var wa=r.querySelector('.qz-wa');wa.href=wa.href.split('?')[0]+'?text='+encodeURIComponent('Merhaba, testte bana '+Z.d[top[0]].n+' önerildi. Bilgi almak istiyorum.');show(st.length);
if(window.gtag)gtag('event','quiz_complete',{item_id:top[0]});}
r.addEventListener('click',function(e){var o=e.target.closest('.qz-o');if(o){var i=+o.closest('.qz-step').dataset.i;A[i]=o.dataset.v;A.length=i+1;i+1<st.length?show(i+1):done();return}
var b=e.target.closest('.qz-back');if(b){show(+b.closest('.qz-step').dataset.i-1);return}if(e.target.closest('.qz-again')){A=[];show(0)}});show(0);})();`} />
      <JsonLd data={faq} />
    </Shell>
  );
}
