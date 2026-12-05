// Worker DEMO "nuris-demo" — situs tamu Kepesantrenan Nuris. Terpisah dari produksi.
// - Tampilan & aset diambil dari Worker produksi lewat service binding PROD (kode tampilan selalu sama dengan produksi).
// - Semua panggilan Supabase diarahkan ke proyek DEMO (okiorshxbcubroegilpe) yang hanya berisi santri fiktif,
//   diteruskan dengan Origin produksi agar CORS fungsi (yang hanya mengizinkan origin produksi) tetap lolos.
// - Database demo dikunci hanya-baca (trigger zz_demo_hanya_baca), jadi tamu tidak dapat mengubah isi.
const SB_PROD = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co';
const SB_DEMO = 'https://okiorshxbcubroegilpe.supabase.co';
const PROD = 'https://kepesantrenan-nuris.kepesantrenannuris.workers.dev';
const SPANDUK = `<div id="nuris-demo-spanduk" style="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#7a4d00;color:#fff;font:700 11.5px/1.3 system-ui,sans-serif;text-align:center;padding:3px 8px;pointer-events:none;opacity:.92">DEMO TAMU · santri fiktif · hanya untuk dilihat, perubahan tidak disimpan</div>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/__sb/')) return proxySupabase(request, url);
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
    const res = await env.PROD.fetch(new Request(PROD + url.pathname + url.search, request));
    const ct = res.headers.get('content-type') || '';
    if (res.status === 200 && /javascript|text\/html|json|manifest/.test(ct)) {
      let t = await res.text();
      if (/text\/html/.test(ct)) t = t.replace(/<body([^>]*)>/i, `<body$1>${SPANDUK}`);
      const h = new Headers(res.headers);
      h.set('Cache-Control', 'no-store'); h.delete('content-length'); h.delete('etag'); h.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(t.split(SB_PROD).join(url.origin + '/__sb'), { status: 200, headers: h });
    }
    return res;
  },
};
async function proxySupabase(request, url) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': url.origin, 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' } });
  const jalur = url.pathname.slice('/__sb'.length);
  if (!jalur.startsWith('/functions/v1/')) return new Response('{"ok":false,"error":"Tidak tersedia di demo."}', { status: 404, headers: { 'Content-Type': 'application/json' } });
  const h = new Headers(request.headers);
  h.set('Origin', PROD); h.set('Referer', PROD + '/'); h.delete('cookie'); h.delete('host'); h.delete('apikey');
  const r = await fetch(SB_DEMO + jalur + url.search, {
    method: request.method, headers: h, body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(), redirect: 'manual',
  });
  const out = new Headers(r.headers);
  out.delete('access-control-allow-origin'); out.set('Cache-Control', 'no-store');
  return new Response(r.body, { status: r.status, headers: out });
}
