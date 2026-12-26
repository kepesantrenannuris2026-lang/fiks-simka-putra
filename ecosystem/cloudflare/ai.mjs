// Bantuan AI untuk pengisian (26 Des 2026) — Workers AI bawaan Cloudflare (binding env.AI), tanpa layanan AI pihak ketiga.
// AI hanya MENYARANKAN teks; pengguna yang menekan "Pakai" lalu menyimpan sendiri. Tidak ada data yang disimpan di sini.
// Hanya akun yang sedang masuk (token sesi Mutabaah/ekosistem) yang dapat memakai; diperiksa ke fungsi rapor-pesantren.
export const MODEL = '@cf/aisingapore/gemma-sea-lion-v4-27b-it';
const CEK_SESI = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/info-push-kunci';
const sec = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...sec } });
const gagal = (message, status = 400) => json({ ok: false, error: { message } }, status);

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

const bersih = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
const PERAN = 'Anda adalah asisten penulisan untuk para musyrif dan musyrifah (wali kamar) di Pondok Pesantren Nurul Islam (Nuris). Tulis dalam bahasa Indonesia yang baku, santun, hangat, dan sesuai adab pesantren. Jangan pernah mengarang fakta yang tidak ada di data. Keluarkan HANYA teks hasilnya: tanpa judul, tanpa kata pengantar seperti "Berikut", tanpa tanda kutip, tanpa poin-poin.';

export function pesan(jenis, teks, k) {
  if (jenis === 'catatan-rapor') {
    const bidang = (Array.isArray(k.bidang) ? k.bidang : []).slice(0, 8).map((b) => `- ${bersih(b.judul, 40)}: ${bersih(b.kesan, 20)}`).join('\n');
    const hadis = k.hadis && k.hadis.target ? `- Hafalan Hadis Arbain: ${Number(k.hadis.hafal) || 0} dari target ${Number(k.hadis.target)} hadis` : '';
    const data = [`Santri ${k.putri ? 'putri' : 'putra'}${k.kelas ? ', kelas ' + bersih(k.kelas, 10) : ''}.`, 'Gambaran nilai rapor semester ini:', bidang || '- (nilai belum banyak terisi)', hadis].filter(Boolean).join('\n');
    const poin = teks ? `\n\nPoin atau draf dari wali kamar (WAJIB dimasukkan semuanya, dengan bahasa yang lebih rapi dan santun):\n${teks}` : '';
    return [
      { role: 'system', content: PERAN },
      { role: 'user', content: `Tuliskan catatan wali kamar untuk rapor pesantren seorang santri.\n\n${data}${poin}\n\nKetentuan:\n- 2 sampai 4 kalimat, paling banyak 70 kata.\n- Sebut santri dengan "Ananda"; jangan menyebut nama, angka nilai, atau huruf nilai.\n- Awali dengan apresiasi yang tulus atas kekuatannya, lalu sampaikan hal yang perlu ditingkatkan dengan lembut dan jelas, tutup dengan doa atau motivasi singkat.\n- Jangan menambah kejadian atau sifat yang tidak disebut di atas.` },
    ];
  }
  if (jenis === 'rapikan-pelanggaran') {
    return [
      { role: 'system', content: PERAN },
      { role: 'user', content: `Rapikan catatan kejadian pelanggaran santri berikut menjadi kalimat yang jelas, runtut, dan objektif untuk arsip kesantrian.\n\nCatatan asli:\n${teks}\n\nKetentuan:\n- Pertahankan SEMUA fakta yang ada (waktu, tempat, saksi, barang bukti, kesepakatan pembinaan) dan jangan menambah fakta baru.\n- Tulis datar dan objektif, tanpa menghakimi atau menasihati.\n- Jangan menambahkan nama orang yang tidak ada di catatan asli.\n- Paling banyak sepanjang catatan asli ditambah satu kalimat.` },
    ];
  }
  if (jenis === 'catatan-tahfidz') {
    let data = ''; try { data = JSON.stringify(k).slice(0, 4000); } catch { data = '{}'; }
    const draf = teks ? `\n\nCatatan yang sudah ada (pakai sebagai bahan; poin dari musyrif/ah wajib dipertahankan):\n${teks}` : '';
    return [
      { role: 'system', content: PERAN },
      { role: 'user', content: `Susun catatan pembinaan untuk rapor Al-Qur'an (tahfidz) seorang santri berdasarkan data rapor berikut (format JSON).\nSatuan: hafalan_awal, total, dan target_semester dalam JUZ; ziyadah dalam HALAMAN (1 juz = 20 halaman).\n\nDATA: ${data}${draf}\n\nKetentuan:\n- 2 sampai 4 kalimat, paling banyak 600 karakter.\n- Sebut capaian ziyadah (dalam halaman) dan targetnya bila ada di data, kekuatan santri, hal yang perlu ditingkatkan, lalu motivasi singkat.\n- Sebut santri dengan "Ananda"; tanpa salam dan tanpa nama.\n- Gunakan HANYA data di atas; jangan menambah fakta, nama, atau angka.` },
    ];
  }
  if (jenis === 'riwayat-tahfidz') {
    return [
      { role: 'system', content: PERAN },
      { role: 'user', content: `Ringkas catatan setoran ziyadah berikut menjadi satu baris rentang hafalan baku, urut sesuai urutan hafalan, gabungkan rentang yang bersambung menurut urutan surah dalam mushaf (mis. An-Naba' 78, An-Nazi'at 79, 'Abasa 80, At-Takwir 81, Al-Infithar 82, Al-Muthaffifin 83, dst.; surah yang nomornya berurutan dan dihafal penuh adalah satu rentang), dengan format seperti "An-Naba' – An-Nas; Al-Mulk – Al-Haqqah 8". Jawab hanya baris rentangnya (paling banyak 160 karakter), tanpa penjelasan.\n\nCATATAN:\n${teks}` },
    ];
  }
  if (jenis === 'ringkas-tugas') {
    // Hanya angka dan judul tugas (tanpa nama santri); daftar aslinya tetap tampil apa adanya di aplikasi.
    const L = (Array.isArray(k.tugas) ? k.tugas : []).slice(0, 8).map((t) => `- ${bersih(t.judul, 40)}: ${Math.max(0, Math.round(Number(t.jumlah) || 0))} ${bersih(t.satuan, 20)}${t.rincian ? ' (' + bersih(t.rincian, 140) + ')' : ''}`).join('\n');
    if (!L) return null;
    return [
      { role: 'system', content: PERAN },
      { role: 'user', content: `Seorang ${k.putri ? 'musyrifah' : 'musyrif'} membuka aplikasi. Berikut tugas isian yang belum selesai, sudah urut dari yang paling mendesak:\n${L}\n\nTulis pesan pengingat singkat untuknya.\nKetentuan:\n- 1 sampai 2 kalimat, paling banyak 45 kata.\n- Sapa dengan "${k.putri ? 'Ustadzah' : 'Ustadz'}", tanpa nama.\n- Sebut tugas pertama sebagai yang didahulukan; tugas lain cukup disinggung singkat.\n- Pakai HANYA angka yang ada di daftar; jangan menambah tugas, tanggal, atau angka lain.\n- Nada hangat dan menyemangati, tidak menegur.` },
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

export async function bantuAI(request, env, url) {
  if (request.method !== 'POST') return gagal('Gunakan POST.', 405);
  const o = request.headers.get('origin');
  if (o && o !== url.origin) return gagal('Asal permintaan tidak diizinkan.', 403);
  if (!env.AI) return gagal('Bantuan AI belum aktif di server ini.', 503);
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length > 512) return gagal('Silakan masuk terlebih dahulu.', 401);
  if (Number(request.headers.get('content-length')) > 12000) return gagal('Permintaan terlalu besar.', 413);
  const h = await hash(token);
  try { if (!(await sesiSah(token, h, env))) return gagal('Sesi berakhir. Silakan masuk kembali.', 401); }
  catch { return gagal('Server sedang sibuk. Coba lagi sebentar lagi.', 503); }
  if (!(await bolehLagi(h, env))) return gagal('Terlalu sering. Tunggu sekitar satu menit, lalu coba lagi.', 429);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return gagal('Isi permintaan tidak terbaca.');
  const jenis = String(body.jenis || ''), teks = bersih(body.teks, 1500), konteks = body.konteks && typeof body.konteks === 'object' ? body.konteks : {};
  if (jenis === 'rapikan-pelanggaran' && teks.length < 8) return gagal('Tulis dulu catatannya, lalu ketuk Rapikan.');
  if (jenis === 'riwayat-tahfidz' && teks.length < 3) return gagal('Belum ada catatan surat ziyadah semester ini.');
  const messages = pesan(jenis, teks, konteks);
  if (!messages) return gagal('Jenis bantuan tidak dikenal.');
  try {
    const r = await env.AI.run(MODEL, { messages, max_tokens: 320, temperature: jenis === 'riwayat-tahfidz' ? 0.1 : jenis === 'ringkas-tugas' ? 0.3 : 0.5 });
    const out = r?.response ?? r?.choices?.[0]?.message?.content ?? r?.result?.response ?? '';
    const saran = rapikanKeluaran(out, { 'catatan-rapor': 800, 'catatan-tahfidz': 1000, 'riwayat-tahfidz': 220, 'ringkas-tugas': 360 }[jenis] || 2000);
    if (!saran) return gagal('AI belum memberi saran. Coba lagi.', 502);
    return json({ ok: true, saran });
  } catch (e) {
    const m = String(e?.message || e);
    if (/4006|neuron|allocation|quota|daily|capacity|rate/i.test(m)) return gagal('Jatah AI gratis hari ini sudah habis. Silakan tulis manual dulu; bantuan AI tersedia lagi besok.', 429);
    console.error('ai', m.slice(0, 200));
    return gagal('AI sedang tidak dapat dihubungi. Silakan tulis manual atau coba lagi nanti.', 502);
  }
}
