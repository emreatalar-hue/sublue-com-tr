// next/server'ın middleware için kullanılan küçük bir alt kümesi
class NextURL extends URL { clone() { return new NextURL(this.href); } }
export class NextResponse extends Response {
  static redirect(url, status = 307) { return new Response(null, { status, headers: { Location: String(url) } }); }
  static rewrite(url) { return new Response(null, { headers: { 'x-middleware-rewrite': String(url) } }); }
  static next() { return new Response(null, { headers: { 'x-middleware-next': '1' } }); }
}
export function wrapRequest(req) { req.nextUrl = new NextURL(req.url); return req; }
