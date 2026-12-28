import './globals.css';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Script from 'next/script';
import { GA_ID, SITE } from '@/lib/site';
import AsistanSlot from '@/components/asistan/AsistanSlot';

export const metadata = {
  metadataBase: new URL(SITE),
  icons: { icon: [{ url: '/assets/favicon.svg?v=2', type: 'image/svg+xml' }], apple: '/assets/icon-192.png?v=2' },
  manifest: '/manifest.webmanifest',
  // Google Search Console doğrulaması (isteğe bağlı; DNS ile doğrulandıysa gerekmez)
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION.trim() } } : {}),
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b1622' };

// Analytics yalnızca çerez onayından sonra yüklenir (app.js); varsayılan onay durumu "reddedildi"
const HEAD_JS = `window.SCFG={ga:${JSON.stringify(GA_ID)},api:"/api/",pre:"/"};window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});`;

// app.js adresine içerik özeti eklenir: yayından sonra tarayıcılar eski dosyayı önbellekten kullanmaz
let APP_V = '';
try { APP_V = crypto.createHash('sha1').update(fs.readFileSync(path.join(process.cwd(), 'public', 'assets', 'app.js'))).digest('hex').slice(0, 8); } catch (e) { console.error('UYARI: app.js okunamadı:', e.message); }
if (!APP_V && process.env.NEXT_PHASE === 'phase-production-build') throw new Error('public/assets/app.js okunamadı');

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_JS }} />
      </head>
      <body>
        {children}
        {/* Yapay zekâ asistanı: açık olup olmadığı çalışma anında sorulur; kapalıyken hiçbir şey çizilmez (components/asistan) */}
        <AsistanSlot />
        {/* Etkileşimler (menü, renk seçimi, canlı fiyat, form, çerez, arama…): sayfa hidrasyonundan sonra çalışır */}
        <Script src={`/assets/app.js${APP_V ? '?v=' + APP_V : ''}`} strategy="afterInteractive" />
      </body>
    </html>
  );
}
