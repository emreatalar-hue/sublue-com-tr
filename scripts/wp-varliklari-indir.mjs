// Eski WordPress sitesindeki görsel/videoları (wp-content) public/wp-content altına indirir.
// Siteyi Next.js'e taşımadan ÖNCE, eski site hâlâ yayındayken bir kez çalıştırın:
//   npm run varliklar
// Eski site başka bir adreste duruyorsa:  KAYNAK=https://eski.sublue.com.tr npm run varliklar
import { mkdir, writeFile, access, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const KAYNAK = (process.env.KAYNAK || 'https://sublue.com.tr').replace(/\/$/, '');
const liste = JSON.parse(await readFile(new URL('./wp-varliklari.json', import.meta.url), 'utf8'));
const kok = new URL('../public', import.meta.url).pathname;
let ok = 0, atla = 0, hata = 0;

async function indir(yol) {
  const hedef = join(kok, decodeURIComponent(yol));
  try { await access(hedef); atla++; return; } catch {}
  const r = await fetch(KAYNAK + yol);
  if (!r.ok) { hata++; console.error('HATA', r.status, yol); return; }
  await mkdir(dirname(hedef), { recursive: true });
  await writeFile(hedef, Buffer.from(await r.arrayBuffer()));
  ok++; console.log('✓', yol);
}

const kuyruk = [...liste];
await Promise.all(Array.from({ length: 6 }, async () => { while (kuyruk.length) await indir(kuyruk.shift()); }));
console.log(`\nİndirilen: ${ok}, zaten vardı: ${atla}, hata: ${hata} (toplam ${liste.length})`);
if (hata) process.exit(1);
