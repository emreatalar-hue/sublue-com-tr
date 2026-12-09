// Search Console'da kayıtlı eski WordPress site haritası adresi → yeni site haritası
export function GET(req) {
  return Response.redirect(new URL('/sitemap.xml', req.url), 301);
}
