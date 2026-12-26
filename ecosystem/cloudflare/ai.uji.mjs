import w from './worker.mjs';
let gagal = 0; const cek = (ok, m) => { console.log((ok ? 'LULUS ' : 'GAGAL ') + m); if (!ok) gagal++; };
let cekSesi = 0, aiPanggil = [];
globalThis.fetch = async (u, o) => { cekSesi++; const t = o.headers.authorization; return new Response(JSON.stringify(t === 'Bearer sah' ? { ok: true, publicKey: 'x' } : { ok: false }), { status: t === 'Bearer sah' ? 200 : 401 }); };
let aiMode = 'ok';
const env = { ASSETS: { fetch: async () => new Response('aset') }, AI: { run: async (m, i) => { aiPanggil.push({ m, i }); if (aiMode === 'habis') throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); if (aiMode === 'rusak') throw new Error('boom'); return { response: 'Berikut catatannya:\n"Ananda **rajin** beribadah."' }; } } };
const req = (body, tok = 'sah', extra = {}) => new Request('https://kepesantrenan-nuris.kepesantrenannuris.workers.dev/ai/bantu', { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...extra }, body: JSON.stringify(body) });
const j = async (r) => [r.status, await r.json()];
let [s, b] = await j(await w.fetch(req({ jenis: 'catatan-rapor', teks: '', konteks: { putri: true, kelas: '8', bidang: [{ judul: 'Ibadah', kesan: 'baik' }], hadis: { hafal: 10, target: 15 } } }), env));
cek(s === 200 && b.saran === 'Ananda rajin beribadah.', 'saran dirapikan (tanpa "Berikut", kutip, tebal)');
const p = aiPanggil[0];
cek(p.m === '@cf/aisingapore/gemma-sea-lion-v4-27b-it' && /putri, kelas 8/.test(p.i.messages[1].content) && /10 dari target 15/.test(p.i.messages[1].content), 'model & konteks santri masuk ke prompt');
cek(!/nama/i.test(JSON.stringify(p.i.messages[1].content).replace(/menyebut nama/, '')), 'prompt tidak membawa nama santri');
[s] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, 'palsu'), env)); cek(s === 401, 'token tidak sah ditolak (401)');
[s] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, ''), env)); cek(s === 401, 'tanpa token ditolak');
[s] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, 'sah', { origin: 'https://jahat.example' }), env)); cek(s === 403, 'asal situs lain ditolak');
const n0 = cekSesi; await w.fetch(req({ jenis: 'catatan-rapor' }), env); cek(cekSesi === n0, 'sesi sah disimpan sementara (tidak cek ulang tiap permintaan)');
[s, b] = await j(await w.fetch(req({ jenis: 'apa' }), env)); cek(s === 400, 'jenis tidak dikenal ditolak');
[s, b] = await j(await w.fetch(req({ jenis: 'rapikan-pelanggaran', teks: 'x' }), env)); cek(s === 400 && /Tulis dulu/.test(b.error.message), 'catatan pelanggaran terlalu pendek ditolak');
// batas per pengguna (cadangan tanpa binding: 6/menit). Sudah ada beberapa permintaan sah di atas.
let kena = false; for (let i = 0; i < 8; i++) { const r = await w.fetch(req({ jenis: 'catatan-rapor' }), env); if (r.status === 429) kena = true; }
cek(kena, 'pembatas per pengguna bekerja (429 setelah terlalu sering)');
// binding pembatas dipakai bila ada
const env2 = { ...env, AI_BATAS: { limit: async ({ key }) => ({ success: key.length === 64 && false }) } };
globalThis.fetch = async () => new Response('{"ok":true}', { status: 200 });
[s] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, 'lain1'), env2)); cek(s === 429, 'binding pembatas Cloudflare dipakai dengan kunci hash token');
aiMode = 'habis'; [s, b] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, 'lain2'), env)); cek(s === 429 && /Jatah AI gratis hari ini sudah habis/.test(b.error.message), 'jatah harian habis → pesan ramah');
aiMode = 'rusak'; [s, b] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, 'lain3'), env)); cek(s === 502 && /tulis manual/.test(b.error.message), 'AI gagal → pesan ramah');
[s] = await j(await w.fetch(req({ jenis: 'catatan-rapor' }, 'lain4'), { ...env, AI: undefined })); cek(s === 503, 'tanpa binding AI → 503 jelas');
// Ringkasan tugas isian (pengingat musyrif): hanya judul & angka, tanpa nama santri.
aiMode = 'ok'; aiPanggil = [];
globalThis.fetch = async () => new Response('{"ok":true}', { status: 200 });
[s, b] = await j(await w.fetch(req({ jenis: 'ringkas-tugas', konteks: { putri: true, tugas: [{ judul: 'Rekap setoran pekanan', jumlah: 16, satuan: 'isian santri', rincian: 'Pekan 4 Jan–10 Jan: 16 santri belum ada catatan.' }, { judul: 'Tanda juz hafalan', jumlah: 1, satuan: 'santri' }] } }, 'tugas1'), env));
cek(s === 200 && aiPanggil.length === 1 && /Ustadzah/.test(aiPanggil[0].i.messages[1].content) && /16 isian santri/.test(aiPanggil[0].i.messages[1].content) && aiPanggil[0].i.temperature === 0.3, 'ringkas-tugas: angka tugas & sapaan masuk ke prompt');
[s] = await j(await w.fetch(req({ jenis: 'ringkas-tugas', konteks: { tugas: [] } }, 'tugas2'), env)); cek(s === 400, 'ringkas-tugas tanpa tugas ditolak (tidak memanggil AI)');
const g = await w.fetch(new Request('https://x.dev/ai/bantu'), env); cek(g.status === 405, 'GET /ai/bantu ditolak');
const a = await w.fetch(new Request('https://x.dev/rapor-pesantren/kamar'), env); cek(await a.text() === 'aset', 'rute SPA lama tetap jalan');
const po = await w.fetch(new Request('https://x.dev/lain', { method: 'POST' }), env); cek(po.status === 405, 'POST ke alamat lain tetap 405');
console.log(gagal ? `\n${gagal} gagal` : '\nSemua uji server lulus'); process.exit(gagal ? 1 : 0);
