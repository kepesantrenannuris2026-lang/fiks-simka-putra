// Worker PRATINJAU "nuris-pratinjau-ikuti-bacaan" — terpisah dari produksi, dapat dihapus kapan saja.
// - Semua halaman & aset diambil dari Worker produksi lewat service binding PROD (produksi tidak diubah).
// - /nuris-shell.js diganti versi cabang beta/ikuti-bacaan (commit SHA tetap).
// - Panggilan Supabase diarahkan lewat /__sb/ di origin ini dan diteruskan dengan Origin produksi (CORS API hanya
//   mengizinkan origin produksi). Data yang dipakai adalah DATA ASLI; spanduk merah mengingatkan hal itu.
const SB = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co';
const PROD = 'https://kepesantrenan-nuris.kepesantrenannuris.workers.dev';
const SHA = '__SHA__';
const SHELL = `https://raw.githubusercontent.com/kepesantrenannuris2026-lang/fiks-simka-putra/${SHA}/deploy/nuris-shell.js`;
const SPANDUK = `<div id="nuris-pratinjau" style="position:fixed;left:0;right:0;top:0;z-index:2147483647;background:#b42318;color:#fff;font:700 12px/1.3 system-ui,sans-serif;text-align:center;padding:4px 8px;pointer-events:none">PRATINJAU Ikuti Bacaan (beta) · data asli produksi — jangan uji simpan sembarangan</div>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/__sb/')) return proxySupabase(request, url);
    if (url.pathname === '/nuris-shell.js') {
      const r = await fetch(SHELL, { cf: { cacheTtl: 60 } });
      if (!r.ok) return new Response('/* shell pratinjau gagal dimuat */', { status: 502, headers: { 'Content-Type': 'text/javascript' } });
      return ganti(await r.text(), url, 'text/javascript; charset=utf-8', 200);
    }
    const prodUrl = PROD + url.pathname + url.search;
    const res = await env.PROD.fetch(new Request(prodUrl, request));
    const ct = res.headers.get('content-type') || '';
    if (res.status === 200 && /javascript|text\/html|json|manifest/.test(ct)) {
      let t = await res.text();
      if (/text\/html/.test(ct)) t = t.replace(/<body([^>]*)>/i, `<body$1>${SPANDUK}`);
      return ganti(t, url, ct, res.status, res.headers);
    }
    return res;
  },
};
function ganti(t, url, ct, status, headers) {
  const h = new Headers(headers || {});
  h.set('Content-Type', ct); h.set('Cache-Control', 'no-store'); h.delete('content-length'); h.delete('etag');
  h.set('X-Robots-Tag', 'noindex');
  return new Response(t.split(SB).join(url.origin + '/__sb'), { status, headers: h });
}
async function proxySupabase(request, url) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': url.origin, 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' } });
  const h = new Headers(request.headers);
  h.set('Origin', PROD); h.set('Referer', PROD + '/'); h.delete('cookie'); h.delete('host');
  const r = await fetch(SB + url.pathname.slice('/__sb'.length) + url.search, {
    method: request.method, headers: h, body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(), redirect: 'manual',
  });
  const out = new Headers(r.headers);
  out.delete('access-control-allow-origin'); out.set('Cache-Control', 'no-store');
  return new Response(r.body, { status: r.status, headers: out });
}
