// Uji Actions (3/3): worker tajwid ASLI di Chromium — unduh model (Hugging Face), onnxruntime-web & Pyodide (jsDelivr),
// berkas aturan dari server lokal (seperti /ikuti-bacaan/tajwid/ di produksi); hasil dibandingkan dengan rujukan CPython.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright';
const D = new URL('../', import.meta.url).pathname, H = D + 'uji/hasil/';
const py = JSON.parse(readFileSync(H + 'py.json', 'utf8'));
const PEKERJA = JSON.parse(readFileSync(D + '../dist/pekerja-teks.json', 'utf8'));
const berkas = { '/ikuti-bacaan/tajwid/imam.py': D + 'vendor/imam.py', '/ikuti-bacaan/tajwid/quran_transcript-0.7.2-py3-none-any.whl': D + 'vendor/quran_transcript-0.7.2-py3-none-any.whl', '/ikuti-bacaan/tajwid/pyvendor.tar.gz': D + 'vendor/pyvendor.tar.gz' };
const HF = 'https://huggingface.co/Hisnlabs/tajweed-v2/resolve/b3b0503d32b4d9a8a0447880b4564fd3e9d69c15/';
const nodeCek = {};
for (const f of ['config.json', 'onnx/model-int8.onnx']) { try { const r = await fetch(HF + f, { method: 'GET', redirect: 'manual' }); nodeCek[f] = { st: r.status, loc: r.headers.get('location')?.slice(0, 120), acao: r.headers.get('access-control-allow-origin') }; } catch (e) { nodeCek[f] = String(e); } }
const halaman = `<!doctype html><meta charset=utf-8><body><script type=module>
window.__cek = {};
for (const f of ['config.json', 'onnx/model-int8.onnx']) { try { const r = await fetch('${HF}' + f); window.__cek[f] = { st: r.status, url: r.url.slice(0, 120), len: r.headers.get('content-length') }; await r.body?.cancel(); } catch (e) { window.__cek[f] = String(e); } }
const kode = await (await fetch('/pekerja.js')).text();
const w = new Worker(URL.createObjectURL(new Blob([kode], { type: 'text/javascript' })), { type: 'module' });
const log = []; let ok, gagal; const siap = new Promise((a, b) => { ok = a; gagal = b; }); const tunggu = new Map();
w.onmessage = (e) => { const m = e.data; if (m.t === 'progres') log.push(m.tahap + ' ' + m.persen); else if (m.t === 'siap') ok(); else if (m.t === 'galat') gagal(new Error(m.pesan)); else if (m.t === 'hasil' || m.t === 'gagal') tunggu.get(m.id)(m); };
w.onerror = (e) => gagal(new Error('worker: ' + e.message));
const t0 = performance.now(); w.postMessage({ t: 'muat', asal: location.origin });
try { await siap; } catch (e) { window.__hasil = { galat: String(e), log }; throw e; }
const muatMs = performance.now() - t0; w.postMessage({ t: 'sesi' });
const out = [];
for (const a of ${JSON.stringify(py.ayat.map((a) => ({ s: a.s, a: a.a })))}) {
  const pcm = new Float32Array(await (await fetch('/pcm/' + a.s + '_' + a.a)).arrayBuffer());
  const id = out.length + 1, t1 = performance.now();
  const m = await new Promise((r) => { tunggu.set(id, r); w.postMessage({ t: 'analisis', id, surah: a.s, ayah: a.a, pcm }, [pcm.buffer]); });
  out.push({ ayat: a.s + ':' + a.a, ms: Math.round(performance.now() - t1), m });
}
// kedua kali: dari cache (model di Cache API)
window.__hasil = { muatMs: Math.round(muatMs), log: log.filter((x, i) => i % 5 === 0 || / 100$/.test(x)), out };
</script>`;
const srv = createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(halaman); }
  if (u.pathname === '/pekerja.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(PEKERJA); }
  if (u.pathname.startsWith('/pcm/')) { r.writeHead(200, { 'content-type': 'application/octet-stream' }); return r.end(readFileSync(H + u.pathname.slice(5) + '.pcm.f32')); }
  const f = berkas[u.pathname]; if (f && existsSync(f)) { r.writeHead(200, { 'content-type': 'application/octet-stream' }); return r.end(readFileSync(f)); }
  r.writeHead(404); r.end();
}).listen(8765);
const b = await chromium.launch(); const pg = await b.newPage(); const konsol = [];
pg.on('console', (m) => konsol.push(m.text().slice(0, 300))); pg.on('pageerror', (e) => konsol.push('ERR ' + String(e).slice(0, 300)));
await pg.goto('http://localhost:8765/');
let h = null; for (let i = 0; i < 600 && !h; i++) { await pg.waitForTimeout(1000); h = await pg.evaluate(() => window.__hasil || null); }
const lap = { hasil: h, konsol: konsol.slice(-30), nodeCek, halamanCek: await pg.evaluate(() => window.__cek) };
if (h?.out) lap.banding = h.out.map((x, i) => { const a = py.ayat[i]; const notesPy = a.catatan.map((w) => w.notes.join(' | ')); const k = x.m.hasil?.kata || [];
  return { ayat: x.ayat, ms: x.ms, sama: JSON.stringify(notesPy) === JSON.stringify(k.map((w) => w.notes.map((n) => n.msg.ar).join(' | '))), galat: x.m.pesan || null, catatan: k.filter((w) => w.notes.length).map((w) => [w.word, w.notes.map((n) => n.msg.ar)]) }; });
writeFileSync(H + 'peramban.json', JSON.stringify(lap, null, 1));
console.log(JSON.stringify(lap.banding || lap).slice(0, 3000));
await b.close(); srv.close();
