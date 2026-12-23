/**
 * Bağımlılıksız SMTP gönderici (SMTPS/465 veya STARTTLS/587, AUTH LOGIN).
 * Ayarlar: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO.
 * SMTP tanımlı değilse e-postalar data/giden-posta.log dosyasına yazılır (kaybolmaz).
 */
import net from 'node:net';
import tls from 'node:tls';
import fs from 'node:fs';
import path from 'node:path';

const b64 = (s) => Buffer.from(String(s), 'utf8').toString('base64');
const encSubject = (s) => '=?UTF-8?B?' + b64(s) + '?=';

function smtpSend(cfg, { from, to, subject, text }) {
  return new Promise((resolve, reject) => {
    const port = Number(cfg.port || 465);
    const implicitTls = port === 465 && !cfg.plain;
    let sock = implicitTls ? tls.connect({ host: cfg.host, port, servername: cfg.host }) : net.connect({ host: cfg.host, port });
    sock.setTimeout(20000, () => { sock.destroy(); reject(new Error('SMTP zaman aşımı')); });
    let buf = '';
    const queue = [];
    const read = () => new Promise((res) => queue.push(res));
    const onData = (d) => {
      buf += d.toString('utf8');
      for (;;) {   // bir yanıt: "250-..." satırları + "250 ..." son satırı
        const lines = buf.split(/\r?\n/);
        const idx = lines.findIndex((l) => /^\d{3} /.test(l));
        if (idx === -1 || idx === lines.length - 1) return; // son satır henüz tamamlanmadı
        buf = lines.slice(idx + 1).join('\r\n');
        const r = queue.shift();
        if (r) r({ code: parseInt(lines[idx].slice(0, 3), 10), text: lines.slice(0, idx + 1).join('\n') });
      }
    };
    sock.on('data', onData);
    sock.on('error', reject);
    const cmd = async (c, expect) => {
      if (c !== null) sock.write(c + '\r\n');
      const r = await read();
      if (!expect.includes(r.code)) throw new Error(`SMTP ${r.code}: ${r.text.slice(0, 200)}`);
      return r;
    };
    (async () => {
      await cmd(null, [220]);
      await cmd('EHLO sublue.com.tr', [250]);
      if (!implicitTls && !cfg.plain) {
        await cmd('STARTTLS', [220]);
        sock.removeListener('data', onData);
        sock = tls.connect({ socket: sock, servername: cfg.host });
        sock.on('data', onData); sock.on('error', reject);
        await new Promise((r) => sock.once('secureConnect', r));
        await cmd('EHLO sublue.com.tr', [250]);
      }
      if (cfg.user) {
        await cmd('AUTH LOGIN', [334]);
        await cmd(b64(cfg.user), [334]);
        await cmd(b64(cfg.pass || ''), [235]);
      }
      await cmd(`MAIL FROM:<${from.replace(/.*<|>.*/g, '')}>`, [250]);
      for (const t of to.split(',')) await cmd(`RCPT TO:<${t.trim()}>`, [250, 251]);
      await cmd('DATA', [354]);
      const body = text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
      const msg = [`From: ${from}`, `To: ${to}`, `Subject: ${encSubject(subject)}`, `Date: ${new Date().toUTCString()}`,
        'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit', '', body, '.'].join('\r\n');
      await cmd(msg, [250]);
      sock.write('QUIT\r\n'); sock.end();
      resolve(true);
    })().catch((e) => { sock.destroy(); reject(e); });
  });
}

function createMailer(env, dataDir) {
  const to = env.MAIL_TO || 'destek@batiteknoloji.com';
  const from = env.MAIL_FROM || 'SUBLUE Türkiye <noreply@sublue.com.tr>';
  const cfg = env.SMTP_HOST ? { host: env.SMTP_HOST, port: env.SMTP_PORT, user: env.SMTP_USER, pass: env.SMTP_PASS, plain: env.SMTP_PLAIN === '1' } : null;
  return {
    configured: !!cfg,
    async send(subject, text) {
      if (!cfg) {
        fs.mkdirSync(dataDir, { recursive: true });
        fs.appendFileSync(path.join(dataDir, 'giden-posta.log'), `--- ${new Date().toISOString()} | ${subject}\n${text}\n`);
        return false;
      }
      return smtpSend(cfg, { from, to, subject, text });
    },
  };
}

export { createMailer, smtpSend };
