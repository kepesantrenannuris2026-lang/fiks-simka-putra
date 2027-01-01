// Bantuan AI untuk pengisian (26 Des 2026) — Workers AI bawaan Cloudflare (binding env.AI), tanpa layanan AI pihak ketiga.
// 1 Jan 2027: AI dilepas dari semua rapor; tersisa "Rapikan dengan AI" di SIMKA. Asisten Beranda ada di asisten.mjs (POST /ai/tanya).
// AI hanya MENYARANKAN teks; pengguna yang menekan "Pakai" lalu menyimpan sendiri. Tidak ada data yang disimpan di sini.
// Hanya akun yang sedang masuk (token sesi Mutabaah/ekosistem) yang dapat memakai; diperiksa ke fungsi rapor-pesantren.
export const MODEL = '@cf/aisingapore/gemma-sea-lion-v4-27b-it';
const CEK_SESI = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/info-push-kunci';
const sec = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
export const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...sec } });
export const gagal = (message, status = 400) => json({ ok: false, error: { message } }, status);

const sesi = new Map(); // hash token → { ok, sampai }  (per isolat, 10 menit)
const lokal = new Map(); // cadangan batas per pengguna bila binding pembatas tidak ada
async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function sesiSah(token, h, env) {
  const c = sesi.get(h);
  if (c && c.sampai > Date.now()) return c.ok;
  const r = await fetch(env.CEK_SESI_URL || CEK_SESI, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: '{}' });
  const ok = r.ok && (await r.json().catch(() => ({}))).ok === true;
  if (r.ok || r.status === 401) { if (sesi.size > 500) sesi.clear(); sesi.set(h, { ok, sampai: Date.now() + (ok ? 600000 : 60000) }); }
  else throw Object.assign(new Error('cek sesi'), { sementara: true });
  return ok;
}
async function bolehLagi(h, env) {
  if (env.AI_BATAS?.limit) return (await env.AI_BATAS.limit({ key: h })).success;
  const now = Date.now(), t = (lokal.get(h) || []).filter((x) => now - x < 60000);
  if (t.length >= 6) return false;
  t.push(now); lokal.set(h, t); return true;
}

export const bersih = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
const PERAN = 'Anda adalah asisten penulisan untuk para musyrif dan musyrifah (wali kamar) di Pondok Pesantren Nurul Islam (Nuris). Tulis dalam bahasa Indonesia yang baku, santun, hangat, dan sesuai adab pesantren. Jangan pernah mengarang fakta yang tidak ada di data. Keluarkan HANYA teks hasilnya: tanpa judul, tanpa kata pengantar seperti "Berikut", tanpa tanda kutip, tanpa poin-poin.';

export function pesan(jenis, teks) {
  if (jenis === 'rapikan-pelanggaran') {
    return [
      { role: 'system', content: PERAN },
      { role: 'user', content: `Rapikan catatan kejadian pelanggaran santri berikut menjadi kalimat yang jelas, runtut, dan objektif untuk arsip kesantrian.\n\nCatatan asli:\n${teks}\n\nKetentuan:\n- Pertahankan SEMUA fakta yang ada (waktu, tempat, saksi, barang bukti, kesepakatan pembinaan) dan jangan menambah fakta baru.\n- Tulis datar dan objektif, tanpa menghakimi atau menasihati.\n- Jangan menambahkan nama orang yang tidak ada di catatan asli.\n- Paling banyak sepanjang catatan asli ditambah satu kalimat.` },
    ];
  }
  return null;
}
export function rapikanKeluaran(s, n) {
  let t = String(s || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  t = t.replace(/^(berikut|tentu|baik)[^\n]*:\s*/i, '').replace(/^["“”'*\s]+|["“”'*\s]+$/g, '').replace(/\*\*/g, '').replace(/\n{3,}/g, '\n\n');
  if (t.length > n) { const cut = t.slice(0, n); const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.')); t = end > n * 0.5 ? cut.slice(0, end + 1) : cut; }
  return t.trim();
}

/** Pemeriksaan bersama semua rute AI: asal, sesi, ukuran, batas per menit. Mengembalikan { tolak: Response } atau { body }. */
export async function gerbangAI(request, env, url) {
  const tolak = (m, s) => ({ tolak: gagal(m, s) });
  if (request.method !== 'POST') return tolak('Gunakan POST.', 405);
  const o = request.headers.get('origin');
  if (o && o !== url.origin) return tolak('Asal permintaan tidak diizinkan.', 403);
  if (!env.AI) return tolak('Bantuan AI belum aktif di server ini.', 503);
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length > 512) return tolak('Silakan masuk terlebih dahulu.', 401);
  if (Number(request.headers.get('content-length')) > 12000) return tolak('Permintaan terlalu besar.', 413);
  const h = await hash(token);
  try { if (!(await sesiSah(token, h, env))) return tolak('Sesi berakhir. Silakan masuk kembali.', 401); }
  catch { return tolak('Server sedang sibuk. Coba lagi sebentar lagi.', 503); }
  if (!(await bolehLagi(h, env))) return tolak('Terlalu sering. Tunggu sekitar satu menit, lalu coba lagi.', 429);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return tolak('Isi permintaan tidak terbaca.', 400);
  return { body };
}

export async function bantuAI(request, env, url) {
  const g = await gerbangAI(request, env, url); if (g.tolak) return g.tolak;
  const body = g.body, jenis = String(body.jenis || ''), teks = bersih(body.teks, 1500);
  if (jenis === 'rapikan-pelanggaran' && teks.length < 8) return gagal('Tulis dulu catatannya, lalu ketuk Rapikan.');
  const messages = pesan(jenis, teks);
  if (!messages) return gagal('Jenis bantuan tidak dikenal.');
  try {
    const r = await env.AI.run(MODEL, { messages, max_tokens: 320, temperature: 0.5 });
    const out = r?.response ?? r?.choices?.[0]?.message?.content ?? r?.result?.response ?? '';
    const saran = rapikanKeluaran(out, 2000);
    if (!saran) return gagal('AI belum memberi saran. Coba lagi.', 502);
    return json({ ok: true, saran });
  } catch (e) {
    const m = String(e?.message || e);
    if (/4006|neuron|allocation|quota|daily|capacity|rate/i.test(m)) return gagal('Jatah AI gratis hari ini sudah habis. Silakan tulis manual dulu; bantuan AI tersedia lagi besok.', 429);
    console.error('ai', m.slice(0, 200));
    return gagal('AI sedang tidak dapat dihubungi. Silakan tulis manual atau coba lagi nanti.', 502);
  }
}
