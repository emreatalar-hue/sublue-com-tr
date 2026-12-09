// Python ile birebir aynı çıktı veren küçük yardımcılar (html.escape, urllib.quote, json.dumps, sayı biçimleri)

/** HTML kaçışı: & < > " ' */
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}

/** URL bileşeni kodlama ("/" korunur, harf-rakam ve _.-~ dışındaki her şey %XX) */
function quote(s) {
  return encodeURIComponent(String(s))
    .replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%2F/g, '/');
}

/** JSON: ", " ve ": " ayırıcılarıyla, Türkçe karakterler kaçırılmadan */
function pyjson(v) {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return '[' + v.map(pyjson).join(', ') + ']';
  if (typeof v === 'object') return '{' + Object.keys(v).map((k) => JSON.stringify(k) + ': ' + pyjson(v[k])).join(', ') + '}';
  if (typeof v === 'number' && !Number.isInteger(v)) return String(v);
  return JSON.stringify(v);
}

/** 194523 → "194.523,00 TL" */
function tl(x) {
  const [i, d] = Number(x).toFixed(2).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d + ' TL';
}

/** 12345 → "12,345" (Python "{:,}") */
function thousands(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Python str(float): 2 → "2.0", 2.5 → "2.5" */
function pyNum(x, isFloat) {
  return isFloat && Number.isInteger(x) ? x.toFixed(1) : String(x);
}

/** Python round(): yarıda çifte yuvarlama */
function pyRound(x) {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** Python str.split() kelime sayısı */
function wordCount(html) {
  return html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
}

export { esc, quote, pyjson, tl, thousands, pyNum, pyRound, wordCount };
