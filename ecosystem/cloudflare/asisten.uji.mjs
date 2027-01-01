// Uji asisten Beranda: node ecosystem/cloudflare/asisten.uji.mjs  (AI tiruan; mutu jawaban asli diuji terpisah dengan uji-asisten.worker.mjs)
import fs from 'node:fs';
import w from './worker.mjs';
import { PANDUAN, AKSI } from './panduan.mjs';
import { cariTopik, uraiJawaban, pesanTanya, jawabPanduan, aksiSah, MODEL_TANYA, MODEL_CADANGAN } from './asisten.mjs';
let gagal = 0; const cek = (ok, m) => { console.log((ok ? 'LULUS ' : 'GAGAL ') + m); if (!ok) gagal++; };
// ---- panduan
cek(new Set(PANDUAN.map((p) => p.id)).size === PANDUAN.length && PANDUAN.every((p) => p.j && p.k && p.i.length > 60 && p.i.length < 620 && p.a.every((a) => AKSI[a])), `${PANDUAN.length} topik: id unik, isi wajar, tombol dikenal`);
const klien = fs.readFileSync(new URL('../../deploy/nuris-asisten.js', import.meta.url), 'utf8');
cek(Object.keys(AKSI).every((a) => ['belum', 'cari', 'tim'].includes(a) || new RegExp(`['{ ]${a}'?: '`).test(klien.slice(klien.indexOf('const TUJUAN'), klien.indexOf('const TUGAS')))), 'setiap tombol punya tujuan di aplikasi');
const S = JSON.parse(fs.readFileSync(new URL('./asisten.pertanyaan.json', import.meta.url), 'utf8'));
let satu = 0, tujuh = 0; for (const [q, t] of S) { const r = cariTopik(q, '', 'pimpinan').map((x) => x.p.id).findIndex((x) => t.split('|').includes(x)); if (r === 0) satu++; if (r >= 0) tujuh++; else console.log('  tidak ketemu:', q); }
cek(tujuh === S.length && satu >= S.length * 0.9, `pencarian topik: ${satu}/${S.length} teratas, ${tujuh}/${S.length} ikut dikirim ke AI`);
cek(!uraiJawaban('Hanya pimpinan.\nAKSI: kelola', cariTopik('tambah akun musyrif baru', '', 'musyrif'), 'musyrif').aksi.length && uraiJawaban('x\nAKSI: kelola', cariTopik('tambah akun musyrif baru', '', 'pimpinan'), 'pimpinan').aksi[0] === 'kelola', 'tombol khusus pimpinan tidak muncul untuk musyrif');
cek(uraiJawaban('Ikuti: 1. Buka Setor. 2. Pilih pekan pukul 14.30 WIB. 3. Simpan.', [], 'musyrif').jawab.split('\n').length === 4, 'langkah yang menyambung dipecah per baris');
cek(cariTopik('kalau salah?', 'cara isi setoran')[0]?.p.id.startsWith('setor'), 'pertanyaan lanjutan memakai konteks sebelumnya');
// ---- urai jawaban
const t = cariTopik('nama santri salah tulis').slice(0, 1);
const u = (x, p = 'musyrif') => uraiJawaban(x, t, p);
cek(JSON.stringify(u('1. Buka.\n\nAKSI: cari, santri')) === '{"jawab":"1. Buka.","aksi":["cari","santri"]}' && u('Isi.\nAKTSI: santri').jawab === 'Isi.' && u('Maaf.\nAKSI: -').aksi.length === 0 && u('x\nAKSI: hapus-semua, kelola, santri').aksi.join() === 'santri', 'baris AKSI diurai; tombol asing/tak berhak dibuang');
cek(u('<think>rahasia</think>Jawab **tebal**.\nAKSI: -').jawab === 'Jawab tebal.', 'jejak berpikir & huruf tebal dibuang');
cek(aksiSah(['monitoring', 'tim', 'setor'], 'musyrif').join() === 'setor' && aksiSah(['monitoring', 'tim'], 'pimpinan').length === 2, 'tombol mengikuti peran');
const ps = pesanTanya('cara isi setoran', [{ q: 'a', a: 'b' }], cariTopik('cara isi setoran'), 'musyrif');
cek(ps.length === 4 && ps[0].role === 'system' && ps[0].content.length < 6500 && !/kelola \(/.test(ps[0].content), `prompt ringkas (${ps[0].content.length} huruf)`);
// ---- rute /ai/tanya
let ai = [], mode = 'ok';
globalThis.fetch = async (_, o) => new Response(JSON.stringify({ ok: o.headers.authorization !== 'Bearer palsu' }), { status: o.headers.authorization === 'Bearer palsu' ? 401 : 200 });
const env = { ASSETS: {}, AI_BATAS: { limit: async () => ({ success: true }) }, AI: { run: async (m, o) => { ai.push({ m, o }); if (mode === 'habis') throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); if (mode === 'rusak' && m === MODEL_TANYA) throw new Error('boom'); return { choices: [{ message: { content: '1. Buka Mutabaah, menu Setor.\n\nAKSI: setor' } }] }; } } };
const minta = async (body, tok = 'sah', x = {}) => { const r = await w.fetch(new Request('https://x.dev/ai/tanya', { method: 'POST', headers: { 'content-type': 'application/json', ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...x }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; };
let [s, b] = await minta({ tanya: 'cara isi setoran', peran: 'musyrif' });
cek(s === 200 && b.jawab === '1. Buka Mutabaah, menu Setor.' && b.aksi[0].id === 'setor' && b.aksi[0].label === 'Buka Isi setoran' && b.sumber === 'ai', 'jawaban + tombol');
cek(ai[0].m === MODEL_TANYA && ai[0].o.chat_template_kwargs.enable_thinking === false && ai[0].o.max_tokens <= 420, 'model hemat, tanpa mode berpikir');
mode = 'rusak'; ai = []; [s, b] = await minta({ tanya: 'cara isi setoran' }); cek(b.sumber === 'ai' && ai.at(-1).m === MODEL_CADANGAN, 'model utama gagal → model cadangan');
mode = 'habis'; ai = []; [s, b] = await minta({ tanya: 'cara isi setoran' }); cek(s === 200 && b.sumber === 'panduan' && /Buka Mutabaah, menu Setor/.test(b.jawab) && b.aksi.length && ai.length === 1, 'jatah habis → jawaban langsung dari panduan');
[s, b] = await minta({ tanya: 'qwerty zxcv' }); cek(s === 200 && /belum menemukan/.test(b.jawab), 'tidak dikenal + AI mati → terus terang');
mode = 'ok';
[s] = await minta({ tanya: 'x' }); cek(s === 400, 'pertanyaan kosong ditolak');
[s] = await minta({ tanya: 'cara' }, 'palsu'); cek(s === 401, 'sesi tidak sah ditolak'); [s] = await minta({ tanya: 'cara' }, ''); cek(s === 401, 'tanpa sesi ditolak');
[s] = await minta({ tanya: 'cara' }, 'sah', { origin: 'https://jahat.example' }); cek(s === 403, 'asal situs lain ditolak');
ai = []; await minta({ tanya: 'a'.repeat(5000), riwayat: Array(20).fill({ q: 'q'.repeat(900), a: 'a'.repeat(3000) }), peran: 'admin' }); cek(ai[0].o.messages.length === 8 && JSON.stringify(ai[0].o.messages.slice(1)).length < 3300 && /musyrif\/musyrifah/.test(ai[0].o.messages[0].content), 'panjang pertanyaan & riwayat dibatasi; peran asing dianggap musyrif');
env.AI_BATAS.limit = async () => ({ success: false }); [s, b] = await minta({ tanya: 'cara' }); cek(s === 429 && /Terlalu sering/.test(b.error.message), 'pembatas per menit');
cek((await w.fetch(new Request('https://x.dev/ai/tanya'), env)).status === 405, 'GET ditolak');
cek(jawabPanduan(cariTopik('lupa password'), 'musyrif').aksi.join() === 'akun', 'jawaban tanpa AI tetap membawa tombol');
console.log(gagal ? `\n${gagal} gagal` : '\nSemua uji asisten lulus'); process.exit(gagal ? 1 : 0);
