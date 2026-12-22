import fs from 'node:fs';
const sites = { sualti: 'https://www.sualtiscooter.com/', zentra: 'https://www.zentra.com.tr/', pesinkaca: 'https://pesinkaca.com/', teknoloji: 'https://www.batiteknoloji.com/', atalar: 'https://magaza.atalarmakina.com/', marine: 'https://batimarine.com/' };
fs.mkdirSync('out', { recursive: true });
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' };
const rapor = {};
for (const [k, u] of Object.entries(sites)) {
  try {
    const html = await (await fetch(u, { headers: UA })).text();
    fs.writeFileSync(`out/${k}.html`, html);
    const c = new Set();
    for (const m of html.matchAll(/<img[^>]+>/gi)) { const t = m[0]; if (/logo/i.test(t)) { const s = (t.match(/\s(?:data-src|src)=["']([^"']+)/i) || [])[1]; if (s) c.add(s); } }
    for (const m of html.matchAll(/<link[^>]+rel=["'](?:apple-touch-icon|icon)[^>]*>/gi)) { const s = (m[0].match(/href=["']([^"']+)/i) || [])[1]; if (s) c.add(s); }
    const og = (html.match(/property=["']og:image["'][^>]*content=["']([^"']+)/i) || [])[1]; if (og) c.add(og);
    const svgs = [...html.matchAll(/<svg[^>]*class=["'][^"']*logo[^"']*["'][\s\S]*?<\/svg>/gi)].map((m) => m[0]);
    svgs.slice(0, 2).forEach((s, i) => fs.writeFileSync(`out/${k}-inline${i}.svg`, s));
    rapor[k] = [];
    let i = 0;
    for (const s of c) {
      const abs = new URL(s.replace(/&amp;/g, '&'), u).href;
      try { const r = await fetch(abs, { headers: UA }); const b = Buffer.from(await r.arrayBuffer()); const ext = (abs.split('?')[0].match(/\.(svg|png|jpe?g|webp|gif|ico)$/i) || [, 'bin'])[1]; const f = `${k}-${i++}.${ext}`; fs.writeFileSync('out/' + f, b); rapor[k].push({ abs, f, status: r.status, type: r.headers.get('content-type'), bytes: b.length }); } catch (e) { rapor[k].push({ abs, err: String(e) }); }
    }
  } catch (e) { rapor[k] = { err: String(e) }; }
}
fs.writeFileSync('out/rapor.json', JSON.stringify(rapor, null, 1));
console.log(JSON.stringify(rapor, null, 1));
