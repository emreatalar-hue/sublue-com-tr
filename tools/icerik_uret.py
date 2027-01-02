# -*- coding: utf-8 -*-
"""content/urunler.json (sublue.com.tr) üretir.
Kaynaklar: tools/metinler.py (özgün metinler), tools/izmir_urunler.json (teknik veri, görsel, varyant, video),
tools/eski_urunler.json (eski sublue.com.tr verisi: drone/aksesuar görselleri ve teknik tablo).
Çalıştırma: python3 tools/icerik_uret.py  (test için: --cikti /tmp/urunler.json)
content/urunler.json elle düzenlenmez; tests/icerik-uretec.test.js üretecin çıktısıyla bayt bayt karşılaştırır."""
import argparse, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from metinler import P

D = os.path.dirname(__file__)
ap = argparse.ArgumentParser()
ap.add_argument('--cikti', default=os.path.join(D, '..', 'content', 'urunler.json'))
ARG = ap.parse_args()
IZ = {p['slug']: p for p in json.load(open(os.path.join(D, 'izmir_urunler.json')))['products']}
IZM = json.load(open(os.path.join(D, 'izmir_urunler.json')))
ESKI = {p['slug']: p for p in json.load(open(os.path.join(D, 'eski_urunler.json')))}
EK = json.load(open(os.path.join(D, 'ek_veri.json')))  # drone/aksesuar videoları, ek görseller, vurgular

CATS = [
    {"key": "amiral", "name": "Amiral Gemisi", "desc": "Pompa-jet itkili, yat ve tekne için en güçlü scooter'lar", "page": "su-alti-scooter"},
    {"key": "performans", "name": "Dalış ve Performans", "desc": "Tüplü dalış ve su altı fotoğrafçılığı için", "page": "su-alti-scooter"},
    {"key": "aile", "name": "Aile ve Tatil", "desc": "14 yaş ve üzeri için hafif, kolay scooter'lar", "page": "su-alti-scooter"},
    {"key": "cocuk", "name": "Başlangıç ve Havuz", "desc": "İlk su altı scooter'ı için güvenli seçim", "page": "su-alti-scooter"},
    {"key": "goruntuleme", "name": "Su Altı Görüntüleme", "desc": "Telefonunuzu su altı kamerasına dönüştürün", "page": "goruntuleme"},
    {"key": "havuz", "name": "Havuz Robotları", "desc": "Kablosuz akıllı havuz temizleme robotları", "page": "havuz-temizleme"},
    {"key": "drone", "name": "Su Altı Drone (ROV)", "desc": "Profesyonel su altı gözlem ve inceleme", "page": "arama-kurtarma-dronelari"},
    {"key": "aksesuar", "name": "Aksesuarlar", "desc": "Orijinal SUBLUE aksesuarları", "page": "aksesuarlar"},
]

out = []
for t in P:
    s = t['src']
    if s:
        z = dict(IZ[s])
        p = {k: z.get(k) for k in ('card', 'imgs', 'hero', 'highlights', 'colors', 'specs', 'modes', 'box', 'videos', 'instagram', 'igTag', 'variants', 'buy', 'storeHandle')}
    else:
        e = ESKI[t['slug']]
        x = EK.get(t['slug'], {})
        # imgs_only: SUBLUE resmi mağazasındaki yüksek çözünürlüklü görseller eskilerin yerine geçer
        imgs = x['imgs_only'] if 'imgs_only' in x else x.get('imgs_once', []) + [e['hero']] + ([] if 'imgs_only' in x else e.get('gallery', []) + [sec['img'] for sec in e.get('sections', []) if sec.get('img') and not sec['img'].endswith('.gif')])
        seen = set(); imgs = [i for i in imgs if not (i in seen or seen.add(i))]
        specs = [[a['k'], a['v']] for a in e['specs']]
        if t['slug'] == 'fast-charge-b':
            specs = [[a, 'Navbow' if a == 'Uyumluluk' else b] for a, b in specs]
        if 'specs' in x:  # eski sitedeki teknik tablo resmi kaynakla uyuşmuyorsa yerine geçer (ör. hızlı şarj cihazları)
            specs = x['specs']
        if 'specs_drop' in x:  # resmi kaynakta bulunmayan satırlar çıkarılır (ör. Mini H "Depolama")
            specs = [s for s in specs if s[0] not in set(x['specs_drop'])]
        p = {'card': x.get('card', e['card']), 'imgs': imgs, 'hero': x.get('hero', e['hero']), 'highlights': x.get('highlights') or [[b, ''] for b in e['badges']],
             'colors': [], 'specs': specs, 'modes': None, 'box': x.get('box'), 'videos': x.get('videos', []), 'instagram': x.get('instagram', []),
             'igTag': x.get('igTag', 'sublue'), 'variants': x.get('variants'), 'buy': [], 'storeHandle': None, 'uses': e.get('uses')}
        if t.get('quote'): p['quote'] = True
    p.update({k: t[k] for k in ('slug', 'cat', 'name', 'h1', 'title', 'tagline', 'summary', 'intro', 'features')})
    for k in ('uses', 'steps'):  # kullanım alanları ve kullanım adımları metinler.py'de; yoksa eski sitedeki liste kalır
        if k in t:
            p.pop(k, None)
            p[k] = t[k]
    p['search'] = t['search']
    p['faq'] = [{'q': q, 'a': a} for q, a in t['faq']]
    assert len(p['faq']) == 5, t['slug']
    if t['slug'] in EK and 'videos_add' in EK[t['slug']]:
        have = {v[0] for v in p['videos'] or []}
        p['videos'] = (p['videos'] or []) + [v for v in EK[t['slug']]['videos_add'] if v[0] not in have]
    x = EK.get(t['slug'], {})
    if 'videos_remove' in x:  # ör. Navbow+: Türkçe videolar aslında Navbow'a ait (Navbow+ Türkiye'de satılmadı)
        p['videos'] = [v for v in p['videos'] or [] if v[0] not in set(x['videos_remove'])]
    if p.get('videos'):  # kutu açılışı videoları listenin sonunda (mağazada kapalı kutu açılmaz; bunlar kanal/müşteri videoları)
        kutu = lambda v: bool(re.search(r'kutu a[çc]|unbox|from box', v[1], re.I))
        p['videos'] = [v for v in p['videos'] if not kutu(v)] + [v for v in p['videos'] if kutu(v)]
    if x.get('not_sold'):  # Türkiye'de satılmayan ürün: bilgi sayfası (satın alma, garanti, yorum, Instagram yok; menü/kategori/sitemap dışı)
        p['notSold'] = True
        p['altSlug'] = x.get('not_sold_alt')
        p['instagram'] = []
    if 'imgs_add' in x:  # sitenin kendi ürettiği görseller (public/img/yerel; ör. Navbow + yedek batarya paketi)
        p['imgs'] = p['imgs'] + [u for u in x['imgs_add'] if u not in p['imgs']]
    if 'imgs_drop' in x:  # kaynağında yalnızca küçük boyutu olan (≤800 px) görseller galeride bulanık görünür
        p['imgs'] = [u for u in p['imgs'] if u not in set(x['imgs_drop'])]
    if 'imgs_first' in x or 'imgs_last' in x:  # sıra: gerçek ürün fotoğrafları önde, yapay zekâ/yaşam görselleri sonda
        ilk, son = x.get('imgs_first', []), x.get('imgs_last', [])
        p['imgs'] = [u for u in ilk if u in p['imgs']] + [u for u in p['imgs'] if u not in ilk and u not in son] + [u for u in son if u in p['imgs']]
    if 'swatch_fix' in x and p.get('variants'):  # renk çipi fotoğraftaki renkle aynı olsun
        p['variants'] = [{**v, 'swatch': x['swatch_fix'].get(v['name'], v.get('swatch'))} for v in p['variants']]
    if 'card_set' in x:
        p['card'] = x['card_set']
    if 'hero_set' in x:
        p['hero'] = x['hero_set']
    if 'color_imgs' in x:  # renk seçilince galeride o rengin fotoğrafı açılır; anahtar renk adında geçen kelime
        p['colorImgs'] = x['color_imgs']
        renk = list(dict.fromkeys(u for _, u in x['color_imgs']))
        diger = [u for u in p['imgs'] if u not in renk]
        # galeri en fazla 16 görsel; renk fotoğrafları kırpılmaz, kendi yerlerinde (yoksa sonda) kalır
        fazla = max(0, len(diger) + len(renk) - 16)
        atil = set(diger[len(diger) - fazla:]) if fazla else set()
        p['imgs'] = [u for u in p['imgs'] if u not in atil] + [u for u in renk if u not in p['imgs']]
    out.append({k: v for k, v in p.items() if v is not None})

doc = {'_aciklama': 'tools/icerik_uret.py ile üretilir; metinler tools/metinler.py içindedir.', 'priceDate': IZM.get('priceDate'),
       'categories': CATS, 'products': out, 'instagramGeneral': IZM.get('instagramGeneral', [])}
json.dump(doc, open(ARG.cikti, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'ürün yazıldı')
