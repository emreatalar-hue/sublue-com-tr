// SVG ikonlar (sunucu bileşenleri)
import { SITECFG } from '@/lib/site';

export function Logo() {
  return (
    <svg className="slogo" viewBox="0 0 189 28" role="img" aria-label="SUBLUE">
      <path transform="translate(2.3 4.2)" fill="currentColor" d={SITECFG.logoPath} />
    </svg>
  );
}

const p = (d, size = 20) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path fill="currentColor" d={d} /></svg>
);

export const IgIcon = () => p('M12 7.3A4.7 4.7 0 1 0 16.7 12 4.7 4.7 0 0 0 12 7.3Zm0 7.7a3 3 0 1 1 3-3 3 3 0 0 1-3 3Zm6-7.9a1.1 1.1 0 1 1-1.1-1.1A1.1 1.1 0 0 1 18 7.1ZM21.4 8.2a5.4 5.4 0 0 0-1.5-3.9A5.4 5.4 0 0 0 16 2.8C14.5 2.7 9.5 2.7 8 2.8a5.4 5.4 0 0 0-3.9 1.5A5.4 5.4 0 0 0 2.6 8.2c-.1 1.5-.1 6.5 0 8a5.4 5.4 0 0 0 1.5 3.9A5.4 5.4 0 0 0 8 21.6c1.5.1 6.5.1 8 0a5.4 5.4 0 0 0 3.9-1.5 5.4 5.4 0 0 0 1.5-3.9c.1-1.5.1-6.5 0-8Zm-2 9.6a3.1 3.1 0 0 1-1.7 1.7c-1.2.5-4 .4-5.7.4s-4.5.1-5.7-.4a3.1 3.1 0 0 1-1.7-1.7c-.5-1.2-.4-4-.4-5.7s-.1-4.5.4-5.7a3.1 3.1 0 0 1 1.7-1.7c1.2-.5 4-.4 5.7-.4s4.5-.1 5.7.4a3.1 3.1 0 0 1 1.7 1.7c.5 1.2.4 4 .4 5.7s.1 4.5-.4 5.7Z', 22);
export const Truck = () => p('M3 5h11v3h3.6L21 11.5V17h-1.6a2.5 2.5 0 0 1-4.8 0H9.4a2.5 2.5 0 0 1-4.8 0H3Zm11 5v4.2a2.5 2.5 0 0 1 .6-.2h4.4v-1.7L16.8 10ZM7 15.5a1 1 0 1 0 1 1 1 1 0 0 0-1-1Zm10 0a1 1 0 1 0 1 1 1 1 0 0 0-1-1Z');
export const Pin = () => p('M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5Z');
export const Shield = () => p('M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5Zm-1 14-4-4 1.4-1.4 2.6 2.6 5.6-5.6L18 9Z');
export const Chat = () => p('M12 2a10 10 0 0 0-8.7 14.9L2 22l5.3-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z', 26);

const ICONS = {
  speed: 'M12 4a10 10 0 0 0-10 10h2a8 8 0 0 1 16 0h2A10 10 0 0 0 12 4Zm4.2 4.4-5 5.1a1.8 1.8 0 1 0 2.5 2.5l5-5.1Z',
  time: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8Zm1-13h-2v6l5 3 1-1.6-4-2.4Z',
  depth: 'M11 2h2v14.2l3.6-3.6 1.4 1.4-6 6-6-6 1.4-1.4 3.6 3.6ZM3 20h18v2H3Z',
  weight: 'M12 3a3 3 0 0 0-2.8 4H6.4a2 2 0 0 0-2 1.6L2.6 19a2 2 0 0 0 2 2.4h14.8a2 2 0 0 0 2-2.4l-1.8-10.4a2 2 0 0 0-2-1.6h-2.8A3 3 0 0 0 12 3Zm0 2a1 1 0 1 1-1 1 1 1 0 0 1 1-1Z',
  power: 'M13 2 4 14h7l-1 8 9-12h-7Z',
  bell: 'M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Zm7-6V11a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z',
  book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5a.5.5 0 0 0 0 1H20v3H6.5A2.5 2.5 0 0 1 4 19.5ZM8 6v2h8V6Z',
  battery: 'M16 4h-2V2h-4v2H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 16H8V6h8Zm-7-8h6v6H9Z',
  screen: 'M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1 2v9h16V6Z',
  app: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm0 3v13h10V5Zm4 14v1h2v-1Z',
  shield: 'M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5Zm-1 14-4-4 1.4-1.4 2.6 2.6 5.6-5.6L18 9Z',
  camera: 'M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3Zm3 5a5 5 0 1 1-5 5 5 5 0 0 1 5-5Zm0 2a3 3 0 1 0 3 3 3 3 0 0 0-3-3Z',
  plane: 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5Z',
  water: 'M12 2s-7 7.6-7 12.5A7 7 0 0 0 19 14.5C19 9.6 12 2 12 2Zm0 18a5 5 0 0 1-5-5h2a3 3 0 0 0 3 3Z',
  clean: 'M19 3 9.5 12.5l2 2L21 5Zm-10 11-6 6h4l3.5-3.5Zm-5-6 1.5-3L9 3.5 5.5 2 4 5 1 6.5 4 8Z',
  map: 'M15 4 9 2 3 4v18l6-2 6 2 6-2V2Zm-1 15.6-4-1.3V4.4l4 1.3Z',
  box: 'M21 7 12 2 3 7v10l9 5 9-5Zm-9 2.7L6.5 7 12 4.3 17.5 7ZM5 8.7l6 3.3v7.5l-6-3.3Zm8 10.8V12l6-3.3v7.5Z',
  star: 'M12 2l3 6.9 7.5.6-5.7 5 1.7 7.4L12 18l-6.5 3.9 1.7-7.4-5.7-5 7.5-.6Z',
  temp: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0ZM12 20a2 2 0 0 1-1-3.7V12h2v4.3A2 2 0 0 1 12 20Z',
  child: 'M12 2a3 3 0 1 1-3 3 3 3 0 0 1 3-3Zm-5 7h10l-1 1.5-2 1V22h-2v-5h-0v5h-2V11.5l-2-1Z',
  check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4Z',
};

/** Genel ikon: <Ic n="speed" size={28} /> */
export function Ic({ n, size = 24 }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path fill="currentColor" d={ICONS[n] || ICONS.star} />
    </svg>
  );
}

const ICON_RULES = [[['boyut', 'ölçü'], 'box'], [['aksesuar', 'parça', 'dahil', 'kutu'], 'box'], [['bağlantı', 'montaj', 'arayüz'], 'camera'], [['gürültü'], 'water'],
  [['hız', 'km/s', 'm/s', 'turbo'], 'speed'], [['dk', 'süre', 'saat', 'dakika', 'runtime'], 'time'], [['derin'], 'depth'], [['kg', 'ağırlık', 'hafif', 'gövde'], 'weight'],
  [['itki', 'motor', 'güç', ' w', '100w', 'watt'], 'power'], [['batarya', 'wh', 'mah', 'şarj'], 'battery'], [['ekran', 'oled', 'olcd', 'led'], 'screen'], [['uygulama', 'app', 'ota', 'bluetooth', 'wifi'], 'app'],
  [['güven', 'alarm', 'koru', 'kilit'], 'shield'], [['kamera', 'fotoğraf', 'video', '4k', 'görüntü', 'çekim'], 'camera'], [['uçuş', 'havayolu', 'seyahat'], 'plane'],
  [['temiz', 'filtre', 'fırça', 'emiş'], 'clean'], [['harita', 'rota', 'navigasyon', 'sensör'], 'map'], [['sıcaklık'], 'temp'], [['su geçirmez', 'ipx', 'yüzer', 'su '], 'water'], [['çocuk', 'aile'], 'child']];
const lower = (s) => s.replace(/İ/g, 'i̇').toLowerCase();

/** Metne göre uygun ikonu seçer (hız → speed, batarya → battery …) */
export function pickIcon(t) {
  t = lower(t);
  for (const [keys, n] of ICON_RULES) if (keys.some((k) => t.includes(k))) return n;
  return 'star';
}
