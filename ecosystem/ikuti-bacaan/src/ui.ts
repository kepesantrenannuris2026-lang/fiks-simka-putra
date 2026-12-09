// Ikuti Bacaan (beta) — panel di lembar pemilih Setor (Tahsin/Ziyadah/Murajaah) Mutabaah.
// Modul ini HANYA dikirim server kepada akun yang diizinkan; akun lain tidak pernah memuatnya.
// Mendeteksi ayat yang dibaca untuk mengusulkan rentang. Opsional (9 Des 2026): analisis tajwid perkiraan otomatis
// (HisnLabs tajweed-v2 + imam.py) — catatan per kata & saran nilai; makhraj tidak dinilai; keputusan tetap pada musyrif.
// Tidak ada penulisan ke server selama mendengar: usulan masuk ke pemilih (bisa diedit) dan baru tersimpan setelah
// musyrif menekan Simpan di pemilih, lalu Simpan setoran seperti biasa.
import { Pelacak, Segmen, idx } from './pelacak';
// @ts-ignore teks CSS disisipkan saat build
import GAYA from './gaya.css';

type Ctx = {
  SURAT: [string, number][];
  halaman: (surah: number, ayah: number) => number | null;
  mode: () => string | null; // 't' | 'z' | 'm' | null (lembar tertutup)
  terapkan: (segs: Segmen[]) => void;
  segsKini: () => Segmen[];
  ambil: (jalur: string) => Promise<Response>; // POST ke fungsi beta dengan token sesi
  nilai?: (h: string) => void; // pilih nilai A/B+/B/C di pemilih (shell 7 Des 2026+)
};
type Mesin = typeof import('./mesin');

const CONSTRAINTS: MediaStreamConstraints = { audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
let ctx: Ctx | null = null, el: HTMLElement | null = null;
let mesinJanji: Promise<Mesin> | null = null;
let sesi: { stop: () => Promise<void> } | null = null, siapMic: { release(): void } | null = null;
let p = new Pelacak();
let st: { fase: 'diam' | 'muat' | 'dengar' | 'usulan' | 'galat' | 'uji'; pesan?: string; progres?: string; level?: number; uji?: any; usulan?: Segmen[] } = { fase: 'diam' };
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function ambilMesin(): Promise<Mesin> {
  return (mesinJanji ??= (async () => {
    const r = await ctx!.ambil('mesin');
    if (!r.ok) throw new Error(r.status === 403 ? 'Fitur beta tidak aktif untuk akun ini.' : 'Mesin gagal dimuat.');
    const url = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
    try { return await import(/* @vite-ignore */ url); } finally { URL.revokeObjectURL(url); }
  })().catch((e) => { mesinJanji = null; throw e; }));
}
const teksProgres = (q: { tahap: string; persen: number; dariCache: boolean }) =>
  q.tahap === 'warmup' ? 'Menyiapkan model…' : `${q.tahap === 'model' ? 'Model' : 'Referensi'} ${q.dariCache ? '(dari cache) ' : ''}${q.persen}%`;

function nama(n: number) { return ctx?.SURAT[n - 1]?.[0] || `Surat ${n}`; }
const labelSeg = (g: Segmen) => `${nama(g.n)} ${g.a === 1 && g.b === ctx!.SURAT[g.n - 1][1] ? '(penuh)' : g.a === g.b ? g.a : `${g.a}–${g.b}`}`;

// ---- Teks Utsmani per ayat (Tanzil, lewat yazinsai/tilawa) — dimuat sekali saat fitur dipakai, disimpan di Cache API ----
let teks: string[] | null = null, teksJanji: Promise<void> | null = null;
function muatTeks() {
  return (teksJanji ??= (async () => {
    const url = '/ikuti-bacaan/quran-uthmani.json?v=1';
    let r: Response | undefined;
    try { const c = await caches.open('nuris-ikuti-v1'); r = await c.match(url); if (!r) { r = await fetch(url); if (r.ok) await c.put(url, r.clone()); } } catch { r = await fetch(url); }
    if (!r || !r.ok) throw new Error('teks');
    teks = (await r.json()).ayat; render();
  })().catch(() => { teksJanji = null; }));
}
// Kata ke-n versi mesin → indeks kata tampilan (tiga ayat menulis بَعْدَمَا sebagai satu kata). Sumber: tilawa web/quran-words.ts (MIT).
const GABUNG: Record<string, number> = { '2:181': 3, '8:6': 4, '13:37': 8 };
const idxTampil = (s: number, a: number, w: number) => { const m = GABUNG[`${s}:${a}`]; return m !== undefined && w > m ? w - 2 : w - 1; };

// ---- Kesalahan hafalan dari pemeriksa Tilawa 2.x: hanya yang `confirmed` (koreksi sendiri tidak dihitung, bawaan Tilawa) ----
type Cek = { id: string; state: string; errorClass: string; location: { surah: number; ayah: number; word: number }; due?: boolean };
const cek = new Map<string, Cek>();
/** Potongan memakai standar ujian Mutabaah: jali −1 (kata keliru/tambahan), lupa −3 (kata atau bagian terlewat). */
const KELAS: Record<string, { label: string; potong: number; jenis: string }> = {
  wrong_word: { label: 'kata keliru', potong: 1, jenis: 'jali' },
  added_word: { label: 'kata tambahan', potong: 1, jenis: 'jali' },
  omitted_word: { label: 'kata terlewat', potong: 3, jenis: 'lupa' },
  skipped_passage: { label: 'bagian terlewati', potong: 3, jenis: 'lupa' },
};
const kesalahanTampil = () => [...cek.values()].filter((c) => KELAS[c.errorClass] && (c.state === 'confirmed' || (c.state === 'suspected' && c.due)));

// ---- Analisis tajwid (perkiraan otomatis, opsional) ----
// Diaktifkan sekali per perangkat (unduhan ± 50 MB: model 23 MB + mesin aturan Pyodide). Audio dipotong per ayat di
// jeda bacaan, dianalisis di Web Worker; tidak diunggah/disimpan. Catatan hanya bahan pertimbangan musyrif.
const KUNCI_TAJWID = 'nik-tajwid';
const tajwidAktif = () => { try { return localStorage.getItem(KUNCI_TAJWID) === '1'; } catch { return false; } };
type HasilTajwid = { surah: number; ayah: number; dari: number; sampai: number; jumlah_kata: number; kata: { word: string; index: number; ok: boolean; notes: { rule: string; severity: 'jali' | 'khafi'; msg: { ar: string; en: string } }[] }[] };
const tj: { status: 'mati' | 'muat' | 'siap' | 'galat'; progres?: string; pesan?: string; antre: number; selesai: number; lewat: string[]; hasil: HasilTajwid[]; gagal: number; rek?: any; penanda?: any } = { status: 'mati', antre: 0, selesai: 0, lewat: [], hasil: [], gagal: 0 };
const TAHAP: Record<string, string> = { runtime: 'Runtime', konfigurasi: 'Konfigurasi', model: 'Model tajwid', aturan: 'Mesin aturan tajwid', siap: 'Siap' };
const RULE_ID: Record<string, string> = {
  NormalMaddRule: 'mad thabi\'i', MonfaselMaddRule: 'mad munfashil', MottaselMaddRule: 'mad muttashil', MottaselMaddPauseRule: 'mad muttashil (waqaf)', LazemMaddRule: 'mad lazim',
  AaredMaddRule: "mad 'aridh", LeenMaddRule: 'mad lin', qalqalah: 'qalqalah', ikhfa: "ikhfa'", iqlab: 'iqlab', ghunnah: 'ghunnah', idgham_ghunnah: 'idgham bighunnah', idgham: 'idgham',
  shadda: 'tasydid', letter: 'huruf', vowel: 'harakat', dropped: 'huruf/bunyi hilang', added: 'bunyi tambahan', word: 'kata terlewat', madd_added: 'mad berlebih',
};
const labelRule = (r: string) => RULE_ID[r] || RULE_ID[r.split(':')[0]] || r;
function kataAyat(sr: number, ay: number) { const t = teks?.[idx(sr, ay)]; return t ? t.split(' ').filter((w) => !/^[ۖ-ۜ۩]{1,2}$/.test(w)).length : 0; }
/** Potongan per kata: lahn jali −1, lahn khafi −0,5 (satu potongan per kata, yang terberat) — standar ujian Mutabaah. */
function potongTajwid() {
  let p = 0; const kata: { h: HasilTajwid; k: HasilTajwid['kata'][0]; sev: 'jali' | 'khafi' }[] = [];
  for (const h of tj.hasil) for (const k of h.kata) { if (!k.notes.length) continue; const sev = k.notes.some((n) => n.severity === 'jali') ? 'jali' : 'khafi'; p += sev === 'jali' ? 1 : 0.5; kata.push({ h, k, sev }); }
  return { p, kata };
}
function saranNilai() {
  const hf = kesalahanTampil().filter((c) => c.state === 'confirmed');
  const pHaf = hf.reduce((t, c) => t + KELAS[c.errorClass].potong, 0);
  const t = potongTajwid();
  const nilai = Math.max(0, Math.round((100 - pHaf - t.p) * 10) / 10);
  const huruf = nilai >= 90 ? 'A' : nilai >= 80 ? 'B+' : nilai >= 70 ? 'B' : 'C';
  return { nilai, huruf, pHaf, nHaf: hf.length, pTaj: t.p, kataTaj: t.kata };
}
async function tajwidSiapkan() {
  if (tj.status === 'siap' || tj.status === 'muat') return;
  tj.status = 'muat'; tj.progres = 'Menyiapkan…'; render();
  try {
    const m = await ambilMesin();
    await m.tajwidMuat((q: any) => { tj.progres = `${TAHAP[q.tahap] || q.tahap} ${q.persen}%`; render(); });
    tj.status = 'siap'; tj.pesan = '';
  } catch (e: any) { tj.status = 'galat'; tj.pesan = String(e?.message || e); }
  render();
}
function tajwidReset() { tj.antre = 0; tj.selesai = 0; tj.lewat = []; tj.hasil = []; tj.gagal = 0; tj.rek = null; tj.penanda = null; }
function tajwidKirim(m: Mesin, ps: any[], ay: any) {
  if (!ps.length) { tj.lewat.push(`${nama(ay.surah)} ${ay.ayah}`); return; }
  for (const q of ps) {
    if (q.pcm.length < 16000 * 0.6) continue;
    tj.antre++;
    void m.tajwidAnalisis({ surah: q.surah, ayah: q.ayah, pcm: q.pcm, dari: q.dari, sampai: q.sampai })
      .then((h: HasilTajwid) => { tj.hasil.push(h); }, () => { tj.gagal++; })
      .finally(() => { tj.selesai++; render(); });
  }
  render();
}
function teksAyat(sr: number, ay: number, kata: number) {
  const t = teks?.[idx(sr, ay)]; if (!t) return '';
  const salah = new Set(kesalahanTampil().filter((c) => c.location.surah === sr && c.location.ayah === ay).map((c) => idxTampil(sr, ay, c.location.word)));
  const kini = idxTampil(sr, ay, kata);
  return `<p class="nik-arab" lang="ar" dir="rtl">${t.split(' ').reduce((acc: string[], w) => { if (/^[\u06D6-\u06DC\u06E9]{1,2}$/.test(w) && acc.length) acc[acc.length - 1] += ' ' + w; else acc.push(w); return acc; }, []).map((w, i) => `<span class="${i === kini ? 'kini' : ''}${salah.has(i) ? ' salah' : ''}">${esc(w)}</span>`).join(' ')}</p>`;
}

function render() {
  if (!el || !ctx) return;
  const k = p.keadaan;
  let isi = '';
  if (st.fase === 'diam' || st.fase === 'galat') {
    isi = `<div class="nik-baris"><button type="button" class="nik-mulai" data-nik="mulai">${MIC} Ikuti Bacaan</button><button type="button" class="nik-uji" data-nik="uji">Uji HP ini</button></div>
      ${st.fase === 'galat' ? `<p class="nik-galat" role="alert">${esc(st.pesan)} Isi manual di bawah tetap bisa dipakai seperti biasa.</p>` : ''}
      ${tajwidBaris()}
      <p class="nik-ket">Beta · mendeteksi ayat yang dibaca${tajwidAktif() ? ' dan memperkirakan kesalahan tajwid (bukan makhraj)' : ''}. Audio diproses di HP ini dan tidak dikirim atau disimpan.</p>`;
  } else if (st.fase === 'muat') {
    isi = `<div class="nik-baris"><span class="nik-putar" aria-hidden="true"></span><b>${esc(st.progres || 'Memuat…')}</b><button type="button" class="nik-henti" data-nik="henti">Batal</button></div>
      <p class="nik-ket">Pemakaian pertama mengunduh model ± 60 MB (sebaiknya Wi-Fi); berikutnya dari cache HP.</p>`;
  } else if (st.fase === 'dengar') {
    const lv = Math.max(0, Math.min(100, ((st.level ?? -90) + 70) * 2));
    const h = k.stabil ? ctx.halaman(k.stabil.surah, k.stabil.ayah) : null;
    const kartu = k.stabil
      ? `<div class="nik-kartu${k.status === 'ragu' ? ' ragu' : ''}"><p class="nik-pos"><span class="nik-rec" aria-hidden="true"></span><b>${esc(nama(k.stabil.surah))} · ayat ${k.stabil.ayah}</b> · ${k.dibaca} ayat terbaca${h ? ` · hal. ${h}` : ''}</p>${teksAyat(k.stabil.surah, k.stabil.ayah, k.stabil.kata)}${k.status === 'ragu' ? '<small class="nik-ragu">Belum yakin — ditahan di ayat terakhir yang stabil</small>' : ''}</div>`
      : `<div class="nik-kartu"><p class="nik-pos"><span class="nik-rec" aria-hidden="true"></span><b class="nik-cari">Sedang mencari ayat…</b></p></div>`;
    const ks = kesalahanTampil().length;
    isi = `<div class="nik-baris"><button type="button" class="nik-henti nik-henti-besar" data-nik="henti">■ Berhenti</button><span class="nik-level" aria-hidden="true"><i style="width:${lv}%"></i></span></div>
      <div aria-live="polite">${kartu}</div>
      ${tajwidAktif() ? `<p class="nik-ket nik-tj-st">${tajwidStatus()}</p>` : ''}
      <p class="nik-ket">${ks ? `${ks} kemungkinan kesalahan hafalan ditandai merah · ` : ''}tidak ada yang disimpan sebelum Anda menekan Simpan.</p>`;
  } else if (st.fase === 'usulan') {
    const u = st.usulan || [];
    const sl = kesalahanTampil();
    const daftar = sl.slice(0, 12).map((c) => `<li>${esc(nama(c.location.surah))} ${c.location.ayah} · kata ke-${c.location.word}: ${KELAS[c.errorClass].label} <i>−${KELAS[c.errorClass].potong}</i></li>`).join('');
    const tjOn = tajwidAktif() && tj.status !== 'galat' && (tj.antre > 0 || tj.lewat.length > 0);
    const tjJalan = tjOn && tj.selesai < tj.antre;
    const sn = tjOn && !tjJalan ? saranNilai() : null;
    const blokTaj = !tjOn ? (tajwidAktif() && tj.status === 'galat' ? `<p class="nik-galat">Analisis tajwid gagal: ${esc(tj.pesan)}</p>` : '')
      : tjJalan ? `<div class="nik-saran"><p><span class="nik-putar" aria-hidden="true"></span> <b>Menganalisis tajwid…</b> <span>${tj.selesai}/${tj.antre} potongan</span></p></div>`
      : tajwidBlok(sn!);
    isi = u.length ? `<p class="nik-judul">Usulan dari bacaan (periksa dulu):</p><ul class="nik-usulan">${u.map((g) => `<li>${esc(labelSeg(g))}</li>`).join('')}</ul>
      ${sl.length ? `<div class="nik-saran"><p><b>Kemungkinan kesalahan hafalan</b> <span>(perlu dicek musyrif)</span></p><ul class="nik-salah">${daftar}${sl.length > 12 ? `<li>+${sl.length - 12} lainnya</li>` : ''}</ul></div>` : ''}
      ${blokTaj}
      <div class="nik-baris">${sn ? `<button type="button" class="nik-mulai" data-nik="pakai-nilai">Pakai usulan + nilai ${sn.huruf}</button><button type="button" class="nik-uji" data-nik="pakai">Usulan saja</button>` : `<button type="button" class="nik-mulai" data-nik="pakai">Pakai usulan</button>`}<button type="button" class="nik-uji" data-nik="buang">Buang</button></div>
      <p class="nik-ket">Mengisi pemilih di bawah${ctx.segsKini().length ? ' (menggantikan pilihan yang ada)' : ''}. Ubah bila perlu, lalu tekan Simpan.</p>`
      : `<p class="nik-galat">Tidak ada ayat yang terdeteksi dengan yakin. Isi manual seperti biasa.</p><div class="nik-baris"><button type="button" class="nik-mulai" data-nik="mulai">${MIC} Coba lagi</button></div>`;
  } else if (st.fase === 'uji') {
    const u = st.uji;
    isi = !u ? `<div class="nik-baris"><span class="nik-putar" aria-hidden="true"></span><b>${esc(st.progres || 'Menguji HP ini…')}</b></div>`
      : `<p class="nik-judul ${u.siap ? 'ok' : 'warn'}">${u.siap ? 'Perangkat siap diuji' : 'Disarankan pakai mode manual'}</p>
        <p class="nik-ket">Sampel ${(u.durasiMs / 1000).toFixed(1)} dtk diproses dalam ${(u.prosesMs / 1000).toFixed(1)} dtk (${Math.round(u.rasio * 100)}% dari durasi; batas siap ≤ 50%). Muat model ${(u.muatMs / 1000).toFixed(1)} dtk. Ini hanya uji kecepatan, bukan jaminan ketepatan.</p>
        <div class="nik-baris"><button type="button" class="nik-uji" data-nik="tutup-uji">Tutup</button></div>`;
  }
  el.innerHTML = isi;
}
function tajwidBaris() {
  if (!tajwidAktif()) return `<div class="nik-baris"><button type="button" class="nik-uji" data-nik="tj-on">Aktifkan analisis tajwid</button></div><p class="nik-ket">Perkiraan otomatis kesalahan tajwid per kata (mad, ghunnah, ikhfa', idgham, qalqalah, harakat/huruf) + saran nilai. Unduhan pertama ± 60 MB (sebaiknya Wi-Fi); makhraj tidak dinilai.</p>`;
  const st2 = tj.status === 'muat' ? `<span class="nik-putar" aria-hidden="true"></span> ${esc(tj.progres || 'Memuat…')}` : tj.status === 'siap' ? 'siap' : tj.status === 'galat' ? `<span class="nik-merah">gagal: ${esc(tj.pesan)}</span>` : 'dimuat saat mulai mendengar';
  return `<p class="nik-ket nik-tj-st"><b>Analisis tajwid aktif</b> · ${st2} · <button type="button" class="nik-link" data-nik="tj-off">Matikan</button></p>`;
}
function tajwidStatus() {
  if (tj.status === 'muat') return `<span class="nik-putar" aria-hidden="true"></span> Analisis tajwid: ${esc(tj.progres || 'memuat…')}`;
  if (tj.status === 'galat') return `<span class="nik-merah">Analisis tajwid gagal: ${esc(tj.pesan)}</span>`;
  const salah = potongTajwid().kata.length;
  return `Analisis tajwid: ${tj.selesai}/${tj.antre} potongan selesai${tj.selesai < tj.antre ? ' …' : ''}${salah ? ` · ${salah} kata bercatatan` : ''}`;
}
function tajwidBlok(sn: ReturnType<typeof saranNilai>) {
  const daftar = sn.kataTaj.slice(0, 15).map((x) => `<li class="${x.sev}"><span lang="ar" dir="rtl">${esc(x.k.word)}</span> <small>${esc(nama(x.h.surah))} ${x.h.ayah}</small><br>${x.k.notes.map((n) => `<span class="nik-tj-n"><b>${esc(labelRule(n.rule))}</b> <span lang="ar" dir="rtl">${esc(n.msg.ar)}</span> <i>${n.severity === 'jali' ? 'jali' : 'khafi'}</i></span>`).join('')}</li>`).join('');
  const ay = new Set(tj.hasil.map((h) => `${h.surah}:${h.ayah}`)).size;
  return `<div class="nik-saran nik-tj"><p><b>Saran nilai: ${sn.huruf}</b> <span>(${sn.nilai}${sn.pHaf || sn.pTaj ? ` = 100${sn.pHaf ? ` − ${sn.pHaf} hafalan` : ''}${sn.pTaj ? ` − ${sn.pTaj} tajwid` : ''}` : ''})</span></p>
    <p class="nik-ket"><b>Perkiraan otomatis — keputusan tetap pada musyrif.</b> ${ay} ayat dianalisis${tj.lewat.length ? ` · ${tj.lewat.length} ayat tidak dapat dianalisis` : ''}${tj.gagal ? ` · ${tj.gagal} potongan gagal` : ''}.</p>
    ${sn.kataTaj.length ? `<details class="nik-tj-d"${sn.kataTaj.length <= 3 ? ' open' : ''}><summary>Catatan tajwid (${sn.kataTaj.length} kata) · ketuk untuk buka/tutup</summary><ul class="nik-tj-l">${daftar}${sn.kataTaj.length > 15 ? `<li>+${sn.kataTaj.length - 15} kata lainnya</li>` : ''}</ul></details>` : '<p class="nik-ket">Tidak ada catatan tajwid dari mesin.</p>'}
    <p class="nik-ket">Potongan: kesalahan hafalan yang dipastikan (kata keliru/tambahan −1, terlewat −3); tajwid per kata lahn jali −1, lahn khafi −0,5. A ≥ 90 · B+ ≥ 80 · B ≥ 70 · C &lt; 70. Mesin dapat keliru (± 4–9% kata benar tetap diberi catatan; suara anak/santriwati belum teruji); makhraj, tarqiq ra' & taghlizh lam tidak dinilai.</p></div>`;
}
const MIC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

// Mikrofon disiapkan SINKRON di dalam ketukan (Safari iPhone hanya mengizinkan audio yang dimulai dari gestur).
function siapkanMic() {
  const md = navigator.mediaDevices;
  if (!window.isSecureContext) throw new Error('Halaman harus dibuka lewat HTTPS.');
  if (!md?.getUserMedia || typeof AudioWorkletNode === 'undefined' || typeof WebAssembly === 'undefined') throw new Error('Browser ini belum mendukung fitur ini.');
  const context = new AudioContext(); void context.resume().catch(() => {});
  const stream = md.getUserMedia(CONSTRAINTS); stream.catch(() => {});
  let lepas = false;
  return { context, stream, release() { if (lepas) return; lepas = true; void stream.then((s) => s.getTracks().forEach((t) => t.stop()), () => {}); void context.close().catch(() => {}); } };
}
function pesanGalat(e: any) {
  const n = e?.name || '', r = e?.reason || '';
  if (r === 'denied' || n === 'NotAllowedError' || n === 'SecurityError') return 'Izin mikrofon ditolak.';
  if (r === 'unavailable' || n === 'NotFoundError') return 'Mikrofon tidak ditemukan.';
  if (r === 'insecure-context') return 'Mikrofon butuh HTTPS.';
  if (n === 'TilawaLoadError' || n === 'ModelIntegrityError' || n === 'ModelBudgetError' || /fetch|network|load/i.test(String(e?.message))) return 'Model gagal dimuat (cek koneksi).';
  return e?.message ? String(e.message) : 'Fitur tidak dapat dijalankan di perangkat ini.';
}

async function mulai() {
  if (sesi || st.fase === 'muat') return;
  let siap: ReturnType<typeof siapkanMic>;
  try { siap = siapkanMic(); } catch (e) { st = { fase: 'galat', pesan: pesanGalat(e) }; return render(); }
  siapMic = siap; p = new Pelacak(); cek.clear(); void muatTeks();
  st = { fase: 'muat', progres: 'Meminta izin mikrofon…' }; render();
  try {
    await siap.stream; // izin ditolak → galat di sini, sebelum mengunduh model
    if (st.fase !== 'muat') { siap.release(); return; }
    st.progres = 'Memuat mesin…'; render();
    const m = await ambilMesin();
    if (st.fase !== 'muat') { siap.release(); return; }
    tajwidReset();
    if (tajwidAktif()) {
      void tajwidSiapkan().then(() => { if (tj.status === 'siap') m.tajwidSesi(); });
      tj.rek = new m.Perekam();
      tj.penanda = new m.PenandaAyat(tj.rek, kataAyat, (ps: any[], ay: any) => tajwidKirim(m, ps, ay));
    }
    const s = await m.dengar(siap, (e: any) => { tj.penanda?.posisi(e); if (e?.type === 'checker') { cek.set(e.id, e); render(); } else if (p.feed(e)) render(); }, (db: number) => { st.level = db; const b = el?.querySelector<HTMLElement>('.nik-level i'); if (b) b.style.width = `${Math.max(0, Math.min(100, (db + 70) * 2))}%`; },
      (q) => { st.progres = teksProgres(q); render(); }, tj.rek ? (pcm: Float32Array, ms: number) => tj.rek.push(pcm, ms) : undefined);
    siapMic = null;
    if (st.fase !== 'muat') { await s.stop(); return; }
    sesi = s; st = { fase: 'dengar' }; render();
  } catch (e) { siap.release(); siapMic = null; sesi = null; st = { fase: 'galat', pesan: pesanGalat(e) }; render(); }
}
/** Hentikan mikrofon (tombol Berhenti, lembar ditutup, santri diganti, halaman disembunyikan). */
async function henti(tampilkanUsulan = true) {
  siapMic?.release(); siapMic = null;
  const s = sesi; sesi = null;
  if (st.fase === 'muat') st = { fase: 'diam' };
  if (s) {
    await s.stop().catch(() => {});
    if (tampilkanUsulan) { tj.penanda?.akhiri(); st = { fase: 'usulan', usulan: p.usulan() }; }
    tj.penanda = null; tj.rek = null; // audio dibuang
  }
  render();
}
async function uji() {
  st = { fase: 'uji', progres: 'Memuat mesin…' }; render();
  try {
    const [m, r] = await Promise.all([ambilMesin(), ctx!.ambil('sampel')]);
    if (!r.ok) throw new Error('Sampel uji tidak tersedia.');
    const hasil = await m.ujiHP(await r.arrayBuffer(), (q) => { st.progres = teksProgres(q); render(); });
    if (st.fase === 'uji') { st.uji = hasil; render(); }
  } catch (e) { st = { fase: 'galat', pesan: pesanGalat(e) }; render(); }
}

function klik(e: Event) {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-nik]'); if (!b || !el?.contains(b)) return;
  const a = b.dataset.nik;
  if (a === 'mulai') void mulai();
  else if (a === 'henti') void henti();
  else if (a === 'uji') void uji();
  else if (a === 'tutup-uji' || a === 'buang') { st = { fase: 'diam' }; render(); }
  else if (a === 'pakai' || a === 'pakai-nilai') {
    const u = st.usulan || [];
    if (u.length) { ctx!.terapkan(u.map((g) => ({ ...g }))); if (a === 'pakai-nilai') ctx!.nilai?.(saranNilai().huruf); }
    st = { fase: 'diam' }; render();
  }
  else if (a === 'tj-on') { try { localStorage.setItem(KUNCI_TAJWID, '1'); } catch {} void tajwidSiapkan(); }
  else if (a === 'tj-off') { try { localStorage.removeItem(KUNCI_TAJWID); } catch {} render(); }
}
const sembunyi = () => { if (document.visibilityState === 'hidden' && sesi) void henti(); };

/** Dipanggil shell setiap lembar pemilih dibuka (per santri & per jenis setoran). */
export function pasang(root: HTMLElement, c: Ctx) {
  void henti(false); ctx = c;
  if (!document.getElementById('nik-gaya')) { const g = document.createElement('style'); g.id = 'nik-gaya'; g.textContent = GAYA; document.head.append(g); }
  const head = root.querySelector('.nsp-head'); if (!head) return;
  el = document.createElement('div'); el.className = 'nik'; el.setAttribute('aria-label', 'Ikuti Bacaan (beta)');
  head.after(el); el.addEventListener('click', klik);
  document.addEventListener('visibilitychange', sembunyi);
  st = { fase: 'diam' }; render();
}
/** Dipanggil shell saat lembar ditutup: mikrofon dimatikan, usulan dibuang. */
export function lepas() {
  void henti(false);
  document.removeEventListener('visibilitychange', sembunyi);
  el?.remove(); el = null; ctx = null; st = { fase: 'diam' };
}
export const _uji = { Pelacak, idx };
