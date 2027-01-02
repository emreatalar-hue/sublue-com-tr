// content/urunler.json tools/icerik_uret.py ile üretilir (kaynaklar: tools/metinler.py, tools/ek_veri.json,
// tools/izmir_urunler.json, tools/eski_urunler.json). Dosya elle değiştirilirse üreteç bir sonraki çalıştırmada
// o metni siler; bu test üreteci geçici bir çıktıya çalıştırıp yayındaki dosyayla bayt bayt karşılaştırır.
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './yardimci.mjs';

const python = spawnSync('python3', ['--version']);
const pythonYok = python.error || python.status !== 0;

test('content/urunler.json üreteç çıktısıyla aynı', { skip: pythonYok && 'python3 bulunamadı' }, () => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'urunler-'));
  const cikti = path.join(dizin, 'urunler.json');
  try {
    const r = spawnSync('python3', ['-B', path.join(ROOT, 'tools', 'icerik_uret.py'), '--cikti', cikti], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `tools/icerik_uret.py çalışmadı:\n${r.stderr}`);
    const beklenen = fs.readFileSync(cikti);
    const mevcut = fs.readFileSync(path.join(ROOT, 'content', 'urunler.json'));
    if (!beklenen.equals(mevcut)) {
      const a = JSON.parse(mevcut), b = JSON.parse(beklenen);
      const B = new Map(b.products.map((p) => [p.slug, p]));
      const fark = [];
      for (const k of Object.keys({ ...a, ...b })) if (k !== 'products' && JSON.stringify(a[k]) !== JSON.stringify(b[k])) fark.push(k);
      for (const p of a.products) {
        const q = B.get(p.slug) || {};
        for (const k of Object.keys({ ...p, ...q })) if (JSON.stringify(p[k]) !== JSON.stringify(q[k])) fark.push(`${p.slug}.${k}`);
      }
      assert.fail('content/urunler.json elle değiştirilmiş; metni tools/ altındaki kaynaklara taşıyıp `python3 tools/icerik_uret.py` çalıştırın.'
        + (fark.length ? `\nFarklı alanlar: ${fark.slice(0, 30).join(', ')}` : ''));
    }
  } finally {
    fs.rmSync(dizin, { recursive: true, force: true });
  }
});
