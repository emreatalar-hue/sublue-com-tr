// Search Console'da kayıtlı eski WordPress site haritası adresi → yeni site haritası.
// Hedef sabit: req.url Docker'da (-H 0.0.0.0) ya da X-Forwarded-* başlıklarıyla iç adrese (https://0.0.0.0:3000) dönebiliyordu.
export function GET() {
  return Response.redirect('https://sublue.com.tr/sitemap.xml', 301);
}
