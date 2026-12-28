// Gizlilik sayfasına (app/gizlilik) eklenen yapay zekâ asistanı bölümü. YALNIZ asistan açıkken; kapalıyken boş metin ve gizlilik.html
// metni HİÇ değişmez (withAsistan girdiyi aynen döndürür).
import fs from 'node:fs';
import path from 'node:path';
import { asistanEnabled } from './asistan-config.js';
import { PRIVACY_RULE } from './asistan-text.js';
import { storeFromEnv, retentionDays } from './asistan-kayit.js';
import { esc } from './util.js';

/** Asistan açıksa gizlilik metnine eklenen bölüm (content/yasal/gizlilik-asistan.html); kapalıyken boş. */
export function asistanSection(env = process.env) {
  if (!asistanEnabled(env)) return '';
  const kayit = storeFromEnv(env).enabled;
  const raw = fs.readFileSync(path.join(/*turbopackIgnore: true*/ process.env.CONTENT_DIR || path.join(process.cwd(), 'content'), 'yasal', 'gizlilik-asistan.html'), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '');
  return raw
    .replace(kayit ? /\[\[KAYITSIZ\]\][\s\S]*?\[\[\/KAYITSIZ\]\]/g : /\[\[KAYIT\]\][\s\S]*?\[\[\/KAYIT\]\]/g, '')
    .replace(/\[\[\/?KAYIT(SIZ)?\]\]/g, '')
    .replace(/\{\{kural\}\}/g, esc(PRIVACY_RULE))
    .replace(/\{\{gun\}\}/g, String(retentionDays(env)));
}


/** Asistan açıkken "Yurt dışına aktarım" paragrafına eklenen cümle (Anthropic PBC, ABD). */
export const YURTDISI = ' Yapay zekâ asistanını kullanırsanız yazışma metniniz, kişisel bilgi içeren kısımları otomatik gizlendikten sonra yanıt üretilmesi için hizmet sağlayıcımız Anthropic PBC\'nin ABD\'deki sunucularına iletilir; bu tasarımla kişisel verilerinizin yurt dışına aktarılmaması amaçlanmıştır (ayrıntılar: <a href="#asistan">Yapay zekâ asistanı</a>).';
const YURTDISI_SON = 'Stok bildirimi formu verileri bu hizmetlere aktarılmaz.';

/**
 * Gizlilik metnine asistan eklerini uygular: bölüm "Sorularınız için" öncesine, Anthropic cümlesi "Yurt dışına aktarım" paragrafının
 * sonuna. Asistan kapalıyken html AYNEN döner.
 */
export function withAsistan(html, env = process.env) {
  const sec = asistanSection(env);
  if (!sec) return html;
  let out = html.replace('<p>Sorularınız için:', sec + '<p>Sorularınız için:');
  const i = out.indexOf('<p><b>Yurt dışına aktarım:</b>');
  if (i >= 0) {
    const end = out.indexOf('</p>', i);
    const at = out.lastIndexOf(YURTDISI_SON, end);
    const pos = at > i ? at + YURTDISI_SON.length : end;
    out = out.slice(0, pos) + YURTDISI + out.slice(pos);
  }
  return out;
}
