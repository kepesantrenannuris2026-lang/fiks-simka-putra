import w from './worker.mjs';
let gagal = 0; const cek = (ok, m) => { console.log((ok ? 'LULUS ' : 'GAGAL ') + m); if (!ok) gagal++; };
let cekSesi = 0, aiPanggil = [];
globalThis.fetch = async (u, o) => { cekSesi++; const t = o.headers.authorization; return new Response(JSON.stringify(t === 'Bearer sah' ? { ok: true, publicKey: 'x' } : { ok: false }), { status: t === 'Bearer sah' ? 200 : 401 }); };
let aiMode = 'ok';
const env = { ASSETS: { fetch: async () => new Response('aset') }, AI: { run: async (m, i) => { aiPanggil.push({ m, i }); if (aiMode === 'habis') throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); if (aiMode === 'rusak') throw new Error('boom'); return { response: 'Berikut catatannya:\n"Ananda **rajin** beribadah."' }; } } };
const req = (body, tok = 'sah', extra = {}) => new Request('https://kepesantrenan-nuris.kepesantrenannuris.workers.dev/ai/bantu', { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...extra }, body: JSON.stringify(body) });
const j = async (r) => [r.status, await r.json()];
const CT = { jenis: 'rapikan-pelanggaran', teks: 'tadi malam keluar asrama tanpa izin' };
let [s, b] = await j(await w.fetch(req(CT), env));
cek(s === 200 && b.saran === 'Ananda rajin beribadah.', 'saran dirapikan (tanpa "Berikut", kutip, tebal)');
cek(aiPanggil[0].m === '@cf/aisingapore/gemma-sea-lion-v4-27b-it' && /keluar asrama tanpa izin/.test(aiPanggil[0].i.messages[1].content), 'model & catatan masuk ke prompt');
for (const x of ['catatan-rapor', 'catatan-tahfidz', 'riwayat-tahfidz', 'ringkas-tugas']) { const n = aiPanggil.length; [s] = await j(await w.fetch(req({ jenis: x, teks: 'contoh teks panjang' }, 'sah'), { ...env, AI_BATAS: { limit: async () => ({ success: true }) } })); cek(s === 400 && aiPanggil.length === n, 'AI rapor sudah dilepas: ' + x + ' ditolak'); }
[s] = await j(await w.fetch(req(CT, 'palsu'), env)); cek(s === 401, 'token tidak sah ditolak (401)');
[s] = await j(await w.fetch(req(CT, ''), env)); cek(s === 401, 'tanpa token ditolak');
[s] = await j(await w.fetch(req(CT, 'sah', { origin: 'https://jahat.example' }), env)); cek(s === 403, 'asal situs lain ditolak');
const n0 = cekSesi; await w.fetch(req(CT), env); cek(cekSesi === n0, 'sesi sah disimpan sementara (tidak cek ulang tiap permintaan)');
[s, b] = await j(await w.fetch(req({ jenis: 'apa' }), env)); cek(s === 400, 'jenis tidak dikenal ditolak');
[s, b] = await j(await w.fetch(req({ jenis: 'rapikan-pelanggaran', teks: 'x' }), env)); cek(s === 400 && /Tulis dulu/.test(b.error.message), 'catatan pelanggaran terlalu pendek ditolak');
// batas per pengguna (cadangan tanpa binding: 6/menit). Sudah ada beberapa permintaan sah di atas.
let kena = false; for (let i = 0; i < 8; i++) { const r = await w.fetch(req(CT), env); if (r.status === 429) kena = true; }
cek(kena, 'pembatas per pengguna bekerja (429 setelah terlalu sering)');
// binding pembatas dipakai bila ada
const env2 = { ...env, AI_BATAS: { limit: async ({ key }) => ({ success: key.length === 64 && false }) } };
globalThis.fetch = async () => new Response('{"ok":true}', { status: 200 });
[s] = await j(await w.fetch(req(CT, 'lain1'), env2)); cek(s === 429, 'binding pembatas Cloudflare dipakai dengan kunci hash token');
aiMode = 'habis'; [s, b] = await j(await w.fetch(req(CT, 'lain2'), env)); cek(s === 429 && /Jatah AI gratis hari ini sudah habis/.test(b.error.message), 'jatah harian habis → pesan ramah');
aiMode = 'rusak'; [s, b] = await j(await w.fetch(req(CT, 'lain3'), env)); cek(s === 502 && /tulis manual/.test(b.error.message), 'AI gagal → pesan ramah');
[s] = await j(await w.fetch(req(CT, 'lain4'), { ...env, AI: undefined })); cek(s === 503, 'tanpa binding AI → 503 jelas');
const g = await w.fetch(new Request('https://x.dev/ai/bantu'), env); cek(g.status === 405, 'GET /ai/bantu ditolak');
const a = await w.fetch(new Request('https://x.dev/rapor-pesantren/kamar'), env); cek(await a.text() === 'aset', 'rute SPA lama tetap jalan');
const po = await w.fetch(new Request('https://x.dev/lain', { method: 'POST' }), env); cek(po.status === 405, 'POST ke alamat lain tetap 405');
console.log(gagal ? `\n${gagal} gagal` : '\nSemua uji server lulus'); process.exit(gagal ? 1 : 0);
