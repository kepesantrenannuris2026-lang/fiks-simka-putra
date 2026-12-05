// Ikuti Bacaan (beta) — panel di lembar pemilih Setor (Tahsin/Ziyadah/Murajaah) Mutabaah.
// Modul ini HANYA dikirim server kepada akun yang diizinkan; akun lain tidak pernah memuatnya.
// Hanya mendeteksi ayat yang dibaca untuk mengusulkan rentang; tidak menilai hafalan/tajwid/makhraj.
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

function render() {
  if (!el || !ctx) return;
  const k = p.keadaan;
  let isi = '';
  if (st.fase === 'diam' || st.fase === 'galat') {
    isi = `<div class="nik-baris"><button type="button" class="nik-mulai" data-nik="mulai">${MIC} Ikuti Bacaan</button><button type="button" class="nik-uji" data-nik="uji">Uji HP ini</button></div>
      ${st.fase === 'galat' ? `<p class="nik-galat" role="alert">${esc(st.pesan)} Isi manual di bawah tetap bisa dipakai seperti biasa.</p>` : ''}
      <p class="nik-ket">Beta · hanya mendeteksi ayat yang dibaca, bukan menilai. Audio diproses di HP ini dan tidak dikirim atau disimpan.</p>`;
  } else if (st.fase === 'muat') {
    isi = `<div class="nik-baris"><span class="nik-putar" aria-hidden="true"></span><b>${esc(st.progres || 'Memuat…')}</b><button type="button" class="nik-henti" data-nik="henti">Batal</button></div>
      <p class="nik-ket">Pemakaian pertama mengunduh model ± 60 MB (sebaiknya Wi-Fi); berikutnya dari cache HP.</p>`;
  } else if (st.fase === 'dengar') {
    const pos = k.stabil ? `<b class="nik-ayat">${esc(nama(k.stabil.surah))} · ayat ${k.stabil.ayah}</b>${(() => { const h = ctx!.halaman(k.stabil!.surah, k.stabil!.ayah); return h ? `<small>Mushaf Madinah hal. ${h}</small>` : ''; })()}` : '<b class="nik-cari">Sedang mencari ayat…</b>';
    const ragu = k.status === 'ragu' ? '<small class="nik-ragu">Belum yakin — ditahan di ayat terakhir yang stabil</small>' : '';
    const lv = Math.max(0, Math.min(100, ((st.level ?? -90) + 70) * 2));
    isi = `<div class="nik-dengar" aria-live="polite"><span class="nik-rec" aria-hidden="true"></span><div>${pos}${ragu}</div><button type="button" class="nik-henti" data-nik="henti">Berhenti</button></div>
      <span class="nik-level" aria-hidden="true"><i style="width:${lv}%"></i></span>
      <p class="nik-ket">${k.dibaca ? `${k.dibaca} ayat tercatat` : 'Belum ada ayat tercatat'} · tidak ada yang disimpan sebelum Anda menekan Simpan.</p>`;
  } else if (st.fase === 'usulan') {
    const u = st.usulan || [];
    isi = u.length ? `<p class="nik-judul">Usulan dari bacaan (periksa dulu):</p><ul class="nik-usulan">${u.map((g) => `<li>${esc(labelSeg(g))}</li>`).join('')}</ul>
      <div class="nik-baris"><button type="button" class="nik-mulai" data-nik="pakai">Pakai usulan</button><button type="button" class="nik-uji" data-nik="buang">Buang</button></div>
      <p class="nik-ket">“Pakai usulan” mengisi pemilih di bawah${ctx.segsKini().length ? ' (menggantikan pilihan yang ada)' : ''}. Ubah bila perlu, lalu tekan Simpan.</p>`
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
  siapMic = siap; p = new Pelacak();
  st = { fase: 'muat', progres: 'Meminta izin mikrofon…' }; render();
  try {
    await siap.stream; // izin ditolak → galat di sini, sebelum mengunduh model
    if (st.fase !== 'muat') { siap.release(); return; }
    st.progres = 'Memuat mesin…'; render();
    const m = await ambilMesin();
    if (st.fase !== 'muat') { siap.release(); return; }
    const s = await m.dengar(siap, (e: any) => { if (p.feed(e)) render(); }, (db: number) => { st.level = db; const b = el?.querySelector<HTMLElement>('.nik-level i'); if (b) b.style.width = `${Math.max(0, Math.min(100, (db + 70) * 2))}%`; },
      (q) => { st.progres = teksProgres(q); render(); });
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
  if (s) { await s.stop().catch(() => {}); if (tampilkanUsulan) st = { fase: 'usulan', usulan: p.usulan() }; }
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
  else if (a === 'pakai') { const u = st.usulan || []; if (u.length) ctx!.terapkan(u.map((g) => ({ ...g }))); st = { fase: 'diam' }; render(); }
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
