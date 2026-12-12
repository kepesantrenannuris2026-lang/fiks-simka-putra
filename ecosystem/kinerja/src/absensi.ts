// Absensi Musyrif/ah (12 Des 2026) — pengganti Google Form "ABSEN MUSYRIF/AH".
// Satu isian = satu hari tugas (14.30 sampai 14.30 hari berikutnya). Boleh dicicil sejak mulai kerja; dapat diubah sampai hari tugas berakhir.
// Pengingat melengkapi absensi pukul 07.30 (akhir jam kerja). Sebelum tanggal berlaku (semester depan): masa penyesuaian, tidak masuk rekap resmi.
// Koordinator unit: rekap & isian harian musyrif/ah unitnya. Kasi: Laporan Kinerja Bulanan bidangnya.
import { shell, $, esc, icon, I, toast, needLogin, loading, empty, sessionEnded, unitLabel, download, csvOf, token, NavItem } from '../../shared/ui';
import { api, ketPenyesuaian, hariIniWIB, bulanLabel, tanggalLabel, hariSingkat, geserBulan, jam, angka, persen, nada, pemilihBulan, bilah, BAGIAN_LAPORAN, laporanBaca, STATUS_LAP } from './common';

const APP = 'Absensi Musyrif/ah';
const app = document.getElementById('app')!;
const I2 = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  report: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6M9 9h2"/>', team: I.users, day: I.calendar,
};
const ALASAN = ['Libur', 'Sakit', 'Izin', 'Cuti'];
const st: any = { view: (location.hash.slice(1) || 'isi'), data: null, loading: true, err: '', form: null, edit: false, busy: false, bulan: hariIniWIB().slice(0, 7), riwayat: null, rekap: null, harian: null, tglHarian: hariIniWIB(), lihat: '', kasi: null, kasiBidang: '', kasiPeriode: hariIniWIB().slice(0, 7), kasiDraft: null, kasiDirty: false };

const user = () => st.data?.user;
const bolehRekap = () => !!(user()?.koordinator?.length || user()?.monitor || user()?.admin);
const kasiSaya = () => (user()?.kasi || []) as string[];
function nav(): NavItem[] {
  const n: NavItem[] = [{ id: 'isi', label: 'Absen hari ini', icon: I2.clock }, { id: 'riwayat', label: 'Riwayat saya', icon: I2.history }];
  if (bolehRekap()) n.push({ id: 'harian', label: 'Isian harian', icon: I2.day, group: 'Unit' }, { id: 'rekap', label: 'Rekap bulanan', icon: I.chart, group: 'Unit' });
  if (kasiSaya().length) n.push({ id: 'laporan', label: 'Laporan Kasi', icon: I2.report, group: 'Kasi' });
  return n;
}
const peran = () => { const u = user(); if (!u) return ''; const p = []; if (u.monitor || u.admin) p.push('Pimpinan'); if (u.koordinator?.length) p.push('Koordinator ' + u.koordinator.map(unitLabel).join(', ')); if (u.kasi?.length) p.push((st.data.pengaturan.kasi || []).filter((k: any) => u.kasi.includes(k.bidang)).map((k: any) => k.nama).join(', ')); return p.join(' · ') || 'Musyrif/ah'; };
const JUDUL: Record<string, string> = { isi: 'Absen hari ini', riwayat: 'Riwayat absensi', harian: 'Isian harian', rekap: 'Rekap absensi', laporan: 'Laporan kinerja Kasi' };

function render() {
  if (!token()) { app.innerHTML = needLogin(APP); return; }
  if (st.loading && !st.data) { app.innerHTML = shell({ app: APP, title: 'Memuat…', nav: [], active: '' }, loading()); return; }
  if (!st.data) { app.innerHTML = shell({ app: APP, title: APP, nav: [], active: '' }, empty('Aplikasi belum dapat dimuat.', st.err, '<button class="ns-btn primary" data-act="muat">Coba lagi</button>')); return; }
  const v = nav().some((n) => n.id === st.view) ? st.view : 'isi';
  st.view = v;
  const body = v === 'isi' ? viewIsi() : v === 'riwayat' ? viewRiwayat() : v === 'harian' ? viewHarian() : v === 'rekap' ? viewRekap() : viewLaporan();
  app.innerHTML = shell({ app: APP, title: JUDUL[v], nav: nav(), active: v, user: { nama: user().nama, peran: peran() } }, body);
}

/* ================= Absen hari ini ================= */
function formBaru(e: any) {
  return e ? { hadir: e.hadir, alasan: e.alasan || '', mulai: e.mulai || '', selesai: e.selesai || '', kegiatan: { ...(e.kegiatan || {}) }, nonharian: { ...(e.nonharian || {}) }, izinBuka: !!e.izin, izin: { dari: '', sampai: '', ket: '', ...(e.izin || {}) }, lemburBuka: !!e.lembur, lembur: { dari: '', sampai: '', kegiatan: [...(e.lembur?.kegiatan || [])], lain: '' , ...(e.lembur ? { dari: e.lembur.dari, sampai: e.lembur.sampai } : {}) }, catatan: e.catatan || '', yakin: false }
    : { hadir: null, alasan: '', mulai: '14:30', selesai: '07:30', kegiatan: {}, nonharian: {}, izinBuka: false, izin: { dari: '', sampai: '', ket: '' }, lemburBuka: false, lembur: { dari: '', sampai: '', kegiatan: [], lain: '' }, catatan: '', yakin: false };
}
const jendela = () => st.data.pengaturan.jendela as { batas: string; pengingat: string; berlaku: string };
const jamWIB = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 16);
/** Hari tugas menurut jam perangkat (untuk mendeteksi pergantian hari tugas saat aplikasi terbuka). */
const tugasPerangkat = () => { const w = new Date(Date.now() + 7 * 3600e3); const b = jendela().batas || '14:30'; return w.toISOString().slice(11, 16) >= b ? w.toISOString().slice(0, 10) : new Date(w.getTime() - 864e5).toISOString().slice(0, 10); };
const besok = (t: string) => new Date(Date.parse(t + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const tglPendek = (t: string) => new Date(t + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });

const poinForm = () => (st.data.pengaturan.kegiatan as any[]).reduce((t, k) => t + (st.form.kegiatan[k.k] ? Number(k.p) : 0), 0);
const poinMaks = () => (st.data.pengaturan.kegiatan as any[]).reduce((t, k) => t + Number(k.p), 0);

function ringkasEntri(e: any, judul = 'Absensi hari ini sudah tersimpan') {
  const keg = st.data.pengaturan.kegiatan as any[], non = st.data.pengaturan.nonharian as any[];
  return `<section class="ns-card kj-ringkas"><header class="kj-ring-head"><span class="kj-ok">${icon(I.check, 20)}</span><div><b>${esc(judul)}</b><small>Hari tugas ${esc(tanggalLabel(e.tanggal))} · disimpan ${esc(new Date(e.diubah_pada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }))} WIB</small></div></header>
    ${e.hadir ? `<div class="kj-ring-grid"><div><span>Kehadiran</span><b>Masuk kerja</b></div><div><span>Jam kerja</span><b>${jam(e.mulai)}–${jam(e.selesai)}</b></div><div><span>Poin kegiatan</span><b>${e.poin} / ${e.poin_maks}</b></div><div><span>Lembur</span><b>${e.lembur_jam ? e.lembur_jam + ' jam' : '–'}</b></div></div>
      <ul class="kj-cek">${keg.map((k) => `<li class="${e.kegiatan[k.k] ? 'ya' : 'tidak'}">${icon(e.kegiatan[k.k] ? I.check : I.x, 14)}<span>${esc(k.l)}</span><small>${k.p} poin</small></li>`).join('')}</ul>
      ${non.some((k) => e.nonharian[k.k]) ? `<p class="kj-mini"><b>Kegiatan nonharian:</b> ${non.filter((k) => e.nonharian[k.k]).map((k) => esc(k.l)).join(', ')}</p>` : ''}
      ${e.izin ? `<p class="kj-mini"><b>Izin:</b> ${jam(e.izin.dari)}–${jam(e.izin.sampai)} · ${esc(e.izin.ket)}</p>` : ''}
      ${e.lembur ? `<p class="kj-mini"><b>Lembur:</b> ${jam(e.lembur.dari)}–${jam(e.lembur.sampai)} (${e.lembur_jam} jam) · ${esc(e.lembur.kegiatan.join(', '))}</p>` : ''}`
      : `<div class="kj-ring-grid"><div><span>Kehadiran</span><b>Tidak masuk kerja</b></div><div><span>Alasan</span><b>${esc(e.alasan)}</b></div></div>`}
    ${e.catatan ? `<p class="kj-mini"><b>Catatan:</b> ${esc(e.catatan)}</p>` : ''}</section>`;
}

function viewIsi() {
  const d = st.data, e = d.entri, w = jendela(), batas = jam(w.batas || '14:30'), t = d.tanggal_tugas;
  const akhirKerja = jamWIB() >= (w.pengingat || '07:30') && jamWIB() < (w.batas || '14:30');
  const sapa = `<section class="ns-hero kj-hero"><p class="ns-eyebrow">Hari tugas ${esc(tglPendek(t))} ${batas} – ${esc(tglPendek(besok(t)))} ${batas} WIB</p>
    <h2>${e ? 'Absensi hari tugas ini sudah tersimpan.' : 'Isi absensi hari tugas ini.'}</h2>
    <p>Isian dapat dicicil sejak mulai kerja pukul ${batas} dan dilengkapi kapan saja sampai pukul ${batas} keesokan harinya. Setelah itu hari tugas berganti dan isian tidak dapat diubah lagi (tidak bisa dirapel).</p></section>`
    + (d.penyesuaian ? ketPenyesuaian(d.berlaku) : '')
    + (akhirKerja && !e && jamWIB() >= '14:00' ? `<div class="kj-ingat kj-darurat" role="alert">${icon(I2.clock, 20)}<span><b>Batas akhir absensi!</b> Anda belum mengisi absensi hari tugas ini. Pengisian ditutup pukul ${batas} WIB dan tidak dapat diisi susulan. Segera isi sekarang.</span></div>`
      : akhirKerja ? `<div class="kj-ingat" role="status">${icon(I2.clock, 20)}<span><b>Jam kerja telah selesai.</b> ${e ? 'Pastikan absensi sudah lengkap' : 'Silakan isi absensi'} sebelum pukul ${batas} WIB.</span></div>` : '')
    + (e ? `<p class="kj-simpan-info">${icon(I.check, 16)} Terakhir disimpan ${esc(new Date(e.diubah_pada).toLocaleString('id-ID', { weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }))} WIB${e.hadir ? ` · ${e.poin}/${e.poin_maks} poin` : ''}</p>` : '');
  st.form ??= formBaru(e);
  const f = st.form, keg = d.pengaturan.kegiatan as any[], non = d.pengaturan.nonharian as any[], lem = d.pengaturan.lembur as string[];
  const tog = (grp: string, k: string, on: boolean, label: string, extra = '') => `<label class="kj-tog${on ? ' on' : ''}"><input type="checkbox" data-grp="${grp}" data-k="${esc(k)}"${on ? ' checked' : ''}><span class="kj-tog-box" aria-hidden="true">${icon(I.check, 14)}</span><span class="kj-tog-l">${esc(label)}</span>${extra}</label>`;
  return `${sapa}<form id="kj-absen" class="kj-form" novalidate>
    <section class="ns-card"><h3 class="kj-h">Kehadiran</h3>
      <div class="kj-pilih2" role="radiogroup" aria-label="Kehadiran">
        <button type="button" role="radio" aria-checked="${f.hadir === true}" data-hadir="1" class="${f.hadir === true ? 'on' : ''}">${icon(I.check)}<span><b>Masuk kerja</b><small>Termasuk terlambat atau pulang lebih awal</small></span></button>
        <button type="button" role="radio" aria-checked="${f.hadir === false}" data-hadir="0" class="${f.hadir === false ? 'on' : ''}">${icon(I.x)}<span><b>Tidak masuk kerja</b><small>Libur, sakit, izin, atau cuti</small></span></button></div></section>
    ${f.hadir === false ? `<section class="ns-card"><h3 class="kj-h">Alasan tidak masuk</h3><div class="kj-chips">${ALASAN.map((a) => `<button type="button" class="kj-chip${f.alasan === a ? ' on' : ''}" data-alasan="${a}" aria-pressed="${f.alasan === a}">${a}</button>`).join('')}</div>
      <label class="ns-field">Alasan lain / keterangan<input name="alasan" maxlength="200" value="${esc(ALASAN.includes(f.alasan) ? '' : f.alasan)}" placeholder="Tulis bila bukan salah satu di atas"></label></section>` : ''}
    ${f.hadir === true ? `<section class="ns-card"><h3 class="kj-h">Waktu kerja</h3><div class="kj-2"><label class="ns-field">Mulai kerja<input type="time" name="mulai" value="${esc(f.mulai)}" required></label><label class="ns-field">Selesai kerja<input type="time" name="selesai" value="${esc(f.selesai)}" required></label></div></section>
    <section class="ns-card"><div class="kj-h-row"><h3 class="kj-h">Kegiatan harian</h3><span class="kj-poin" aria-live="polite"><b>${poinForm()}</b> / ${poinMaks()} poin</span></div>
      <p class="ns-muted kj-ket">Centang kegiatan yang Anda laksanakan. Yang tidak dicentang tercatat "Tidak".</p>
      <div class="kj-togs">${keg.map((k) => tog('kegiatan', k.k, !!f.kegiatan[k.k], k.l, `<small class="kj-tog-p">${k.p} poin</small>`)).join('')}</div>
      <div class="kj-aksi-kecil"><button type="button" class="ns-btn sm ghost" data-act="semua">Centang semua</button><button type="button" class="ns-btn sm ghost" data-act="kosong">Kosongkan</button></div></section>
    <section class="ns-card"><h3 class="kj-h">Kegiatan nonharian <small>(periodik / tentatif)</small></h3><div class="kj-togs">${non.map((k) => tog('nonharian', k.k, !!f.nonharian[k.k], k.l)).join('')}</div></section>
    <section class="ns-card"><button type="button" class="kj-buka" data-act="izin" aria-expanded="${f.izinBuka}">${icon(I2.clock)}<span><b>Perizinan di waktu kerja</b><small>Isi bila meninggalkan tugas di jam kerja</small></span><span class="kj-caret" aria-hidden="true">${f.izinBuka ? '−' : '+'}</span></button>
      ${f.izinBuka ? `<div class="kj-2"><label class="ns-field">Dari jam<input type="time" name="izin_dari" value="${esc(f.izin.dari)}"></label><label class="ns-field">Sampai jam<input type="time" name="izin_sampai" value="${esc(f.izin.sampai)}"></label></div><label class="ns-field">Keterangan izin<input name="izin_ket" maxlength="200" value="${esc(f.izin.ket)}" placeholder="Singkat, misalnya: mengantar santri ke klinik"></label>` : ''}</section>
    <section class="ns-card"><button type="button" class="kj-buka" data-act="lembur" aria-expanded="${f.lemburBuka}">${icon(I2.clock)}<span><b>Lembur kerja</b><small>Dihitung per jam penuh; kegiatan di jam kerja (muhadatsah, muhadharah, dll.) bukan lembur</small></span><span class="kj-caret" aria-hidden="true">${f.lemburBuka ? '−' : '+'}</span></button>
      ${f.lemburBuka ? `<div class="kj-2"><label class="ns-field">Dari jam<input type="time" name="lembur_dari" value="${esc(f.lembur.dari)}"></label><label class="ns-field">Sampai jam<input type="time" name="lembur_sampai" value="${esc(f.lembur.sampai)}"></label></div>
        <div class="kj-togs">${lem.map((x) => tog('lembur', x, f.lembur.kegiatan.includes(x), x)).join('')}</div>
        <label class="ns-field">Kegiatan lembur lainnya<input name="lembur_lain" maxlength="120" value="${esc(f.lembur.lain || f.lembur.kegiatan.filter((x: string) => !lem.includes(x)).join(', '))}" placeholder="Opsional"></label>
        <p class="ns-muted kj-ket" id="kj-lembur-jam">${lemburLabel()}</p>` : ''}</section>` : ''}
    ${f.hadir !== null ? `<section class="ns-card"><label class="ns-field">Catatan (opsional)<textarea name="catatan" rows="2" maxlength="500" placeholder="Hal yang perlu diketahui koordinator">${esc(f.catatan)}</textarea></label>
      <div class="kj-aksi"><button type="submit" class="ns-btn primary"${st.busy ? ' disabled' : ''}>${st.busy ? 'Menyimpan…' : e ? 'Simpan perubahan' : 'Simpan absensi'}</button></div>
      <p class="ns-muted kj-ket">Boleh disimpan sebagian dulu, lalu dilengkapi sampai pukul ${batas} WIB.</p></section>` : ''}
  </form>`;
}
function lemburLabel() {
  const l = st.form?.lembur; if (!l?.dari || !l?.sampai) return 'Durasi lembur dihitung setelah jam diisi.';
  const m = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5); let d = m(l.sampai) - m(l.dari); if (d < 0) d += 1440;
  return `Terhitung <b>${Math.floor(d / 60)} jam</b> lembur${d % 60 ? ` (sisa ${d % 60} menit tidak dihitung)` : ''}.`;
}
function bacaForm() {
  const f = st.form, el = $<HTMLFormElement>('#kj-absen'); if (!el) return;
  const v = (n: string) => (el.elements.namedItem(n) as HTMLInputElement | null)?.value ?? '';
  if (f.hadir === false) { const lain = v('alasan').trim(); if (lain) f.alasan = lain; }
  if (f.hadir === true) {
    f.mulai = v('mulai'); f.selesai = v('selesai');
    if (f.izinBuka) f.izin = { dari: v('izin_dari'), sampai: v('izin_sampai'), ket: v('izin_ket') };
    if (f.lemburBuka) { f.lembur.dari = v('lembur_dari'); f.lembur.sampai = v('lembur_sampai'); f.lembur.lain = v('lembur_lain'); }
  }
  f.catatan = v('catatan');
}
async function simpan() {
  bacaForm(); const f = st.form;
  if (f.hadir === null) return toast('Pilih kehadiran terlebih dahulu.', 'err');
  if (f.hadir === false && !f.alasan.trim()) return toast('Pilih atau tulis alasan tidak masuk.', 'err');
  if (f.hadir === true && (!f.mulai || !f.selesai)) return toast('Isi waktu mulai dan selesai kerja.', 'err');
  const lem = st.data.pengaturan.lembur as string[];
  const lemburKeg = f.lemburBuka ? [...f.lembur.kegiatan.filter((x: string) => lem.includes(x)), ...String(f.lembur.lain || '').split(',').map((x) => x.trim()).filter(Boolean)] : [];
  const body: any = { tanggal: st.data.tanggal_tugas, hadir: f.hadir, alasan: f.alasan, mulai: f.mulai, selesai: f.selesai, kegiatan: Object.fromEntries((st.data.pengaturan.kegiatan as any[]).map((k) => [k.k, !!f.kegiatan[k.k]])), nonharian: Object.fromEntries((st.data.pengaturan.nonharian as any[]).map((k) => [k.k, !!f.nonharian[k.k]])), catatan: f.catatan,
    izin: f.hadir && f.izinBuka && (f.izin.dari || f.izin.sampai || f.izin.ket) ? f.izin : null,
    lembur: f.hadir && f.lemburBuka && (f.lembur.dari || f.lembur.sampai || lemburKeg.length) ? { dari: f.lembur.dari, sampai: f.lembur.sampai, kegiatan: lemburKeg } : null };
  st.busy = true; render();
  try { const r = await api('absen-simpan', body); st.data.entri = r.entri; st.form = formBaru(r.entri); st.riwayat = null; toast(`Tersimpan. Masih bisa dilengkapi sampai pukul ${jam(jendela().batas || '14:30')} WIB.`); scrollTo({ top: 0 }); }
  catch (e: any) { if (e.status === 401) { sessionEnded(); } toast(e.message, 'err'); if (e.status === 409) { st.form = null; void muat(); } }
  st.busy = false; render();
}

/* ================= Riwayat ================= */
async function muatRiwayat() {
  st.riwayat = { loading: true }; render();
  try { st.riwayat = await api('absen-riwayat', { bulan: st.bulan, ...(st.lihat ? { username: st.lihat } : {}) }); } catch (e: any) { st.riwayat = { err: e.message }; }
  render();
}
function viewRiwayat() {
  const r = st.riwayat;
  if (!r || r.loading) { if (!r) setTimeout(muatRiwayat); return pemilihBulan(st.bulan) + loading(); }
  if (r.err) return pemilihBulan(st.bulan) + empty('Riwayat belum dapat dimuat.', r.err);
  const entri = r.entri as any[];
  const hadir = entri.filter((e) => e.hadir), poin = hadir.reduce((t, e) => t + e.poin, 0), maks = hadir.reduce((t, e) => t + e.poin_maks, 0), lembur = entri.reduce((t, e) => t + e.lembur_jam, 0);
  const lain = st.lihat && st.lihat !== user().username;
  const uji = st.bulan < String(st.data.berlaku || '').slice(0, 7) ? ketPenyesuaian(st.data.berlaku) : '';
  return `${uji}${lain ? `<p class="kj-balik"><a href="#rekap" data-nav="rekap" data-lihat="">${icon(I.back, 16)}Kembali ke rekap</a></p><h2 class="kj-nama">${esc(r.nama)}</h2>` : ''}${pemilihBulan(st.bulan)}
    <div class="ns-stats"><div class="ns-stat"><strong>${entri.length}<small>/${r.hari_berjalan}</small></strong><span>Hari terisi</span></div><div class="ns-stat"><strong>${hadir.length}</strong><span>Masuk kerja</span></div>
      <div class="ns-stat"><strong>${entri.length - hadir.length}</strong><span>Tidak masuk</span></div><div class="ns-stat acc"><strong>${persen(maks ? (poin / maks) * 100 : null)}</strong><span>Poin kegiatan</span></div><div class="ns-stat"><strong>${lembur}</strong><span>Jam lembur</span></div></div>
    ${entri.length ? `<div class="kj-hari-list">${entri.map((e) => `<details class="kj-hari"><summary><span class="kj-tgl"><b>${Number(e.tanggal.slice(8))}</b><small>${hariSingkat(e.tanggal)}</small></span>
      <span class="kj-hari-isi">${e.hadir ? `<b>Masuk kerja</b><small>${jam(e.mulai)}–${jam(e.selesai)}${e.lembur_jam ? ` · lembur ${e.lembur_jam} jam` : ''}${e.izin ? ' · izin' : ''}</small>` : `<b>Tidak masuk</b><small>${esc(e.alasan)}</small>`}</span>
      ${e.hadir ? `<span class="kj-skor ${nada((e.poin / e.poin_maks) * 100)}">${e.poin}<small>/${e.poin_maks}</small></span>` : '<span class="kj-skor x">–</span>'}</summary>${ringkasEntri(e, 'Rincian absensi')}${e.diubah_oleh && e.diubah_oleh !== e.username ? `<p class="ns-muted kj-mini">Dikoreksi oleh ${esc(e.diubah_oleh)}.</p>` : ''}</details>`).join('')}</div>`
      : empty('Belum ada absensi pada bulan ini.')}`;
}

/* ================= Isian harian (koordinator/pimpinan) ================= */
async function muatHarian() {
  st.harian = { loading: true }; render();
  try { st.harian = await api('absen-harian', { tanggal: st.tglHarian }); } catch (e: any) { st.harian = { err: e.message }; }
  render();
}
function viewHarian() {
  const h = st.harian;
  const pilih = `<div class="kj-filter"><label class="ns-field">Tanggal<input type="date" data-act="tgl-harian" value="${esc(st.tglHarian)}" max="${hariIniWIB()}"></label></div>`;
  if (!h || h.loading) { if (!h) setTimeout(muatHarian); return pilih + loading(); }
  if (h.err) return pilih + empty('Belum dapat dimuat.', h.err);
  const d = h.daftar as any[]; const isi = d.filter((x) => x.entri);
  const perUnit = new Map<string, any[]>(); for (const x of d) { const u = x.unit || 'Tanpa unit'; (perUnit.get(u) ?? perUnit.set(u, []).get(u)!).push(x); }
  return `${pilih}<div class="ns-stats"><div class="ns-stat"><strong>${isi.length}<small>/${d.length}</small></strong><span>Sudah mengisi</span></div><div class="ns-stat"><strong>${isi.filter((x) => x.entri.hadir).length}</strong><span>Masuk kerja</span></div><div class="ns-stat"><strong>${isi.filter((x) => !x.entri.hadir).length}</strong><span>Tidak masuk</span></div><div class="ns-stat acc"><strong>${d.length - isi.length}</strong><span>Belum mengisi</span></div></div>
    ${[...perUnit].map(([u, xs]) => `<section class="ns-card kj-unit-card"><h3 class="kj-h">${esc(unitLabel(u))} <small>${xs.filter((x) => x.entri).length}/${xs.length} mengisi</small></h3>
      <ul class="kj-orang">${xs.map((x) => `<li><span class="kj-orang-n"><b>${esc(x.nama)}</b></span>${x.entri ? (x.entri.hadir ? `<span class="kj-skor ${nada((x.entri.poin / x.entri.poin_maks) * 100)}">${x.entri.poin}<small>/${x.entri.poin_maks}</small></span>` : `<span class="ns-pill b">${esc(x.entri.alasan)}</span>`) : '<span class="ns-pill kj-belum">Belum mengisi</span>'}</li>`).join('')}</ul></section>`).join('')}`;
}

/* ================= Rekap bulanan ================= */
async function muatRekap() {
  st.rekap = { loading: true }; render();
  try { st.rekap = await api('absen-rekap', { bulan: st.bulan }); } catch (e: any) { st.rekap = { err: e.message }; }
  render();
}
function viewRekap() {
  const r = st.rekap;
  if (!r || r.loading) { if (!r) setTimeout(muatRekap); return pemilihBulan(st.bulan) + loading(); }
  if (r.err) return pemilihBulan(st.bulan) + empty('Rekap belum dapat dimuat.', r.err);
  const rows = r.rekap as any[];
  return `${r.resmi === false ? ketPenyesuaian(r.berlaku) : ''}<div class="kj-bar-atas">${pemilihBulan(st.bulan)}<button class="ns-btn sm" data-act="csv">${icon(I.down)}Unduh CSV</button></div>
    <div class="ns-table-wrap"><table class="ns-table kj-rekap"><thead><tr><th>Musyrif/ah</th><th>Terisi</th><th>Masuk</th><th>Tidak masuk</th><th>Poin kegiatan</th><th>Lembur</th></tr></thead>
    <tbody>${rows.map((x) => `<tr data-lihat="${esc(x.username)}" tabindex="0" role="button" aria-label="Lihat riwayat ${esc(x.nama)}"><td><b>${esc(x.nama)}</b><small>${esc(unitLabel(x.unit || ''))}</small></td>
      <td>${x.isi}<small>${x.belum ? `${x.belum} hari belum` : 'lengkap'}</small></td><td>${x.hadir}</td><td>${x.tidak}${x.tidak ? `<small>${esc(Object.entries(x.alasan || {}).map(([k, n]) => `${k} ${n}`).join(', '))}</small>` : ''}</td>
      <td class="kj-td-bar">${bilah(x.persen)}</td><td>${x.lembur ? x.lembur + ' jam' : '–'}</td></tr>`).join('')}</tbody></table></div>
    <p class="ns-muted kj-ket">Ketuk nama untuk melihat rincian harian. Poin kegiatan = jumlah poin kegiatan harian ÷ poin maksimal pada hari masuk kerja.</p>`;
}
function unduhCsv() {
  const r = st.rekap; if (!r?.rekap) return;
  const hari = Array.from({ length: new Date(Date.UTC(+st.bulan.slice(0, 4), +st.bulan.slice(5, 7), 0)).getUTCDate() }, (_, i) => String(i + 1).padStart(2, '0'));
  const rows = [['Nama', 'Unit', 'Hari terisi', 'Belum mengisi', 'Masuk kerja', 'Tidak masuk', 'Alasan tidak masuk', 'Poin', 'Poin maksimal', 'Persen poin', 'Jam lembur', 'Izin', ...hari.map((h) => `Tgl ${h}`)],
    ...(r.rekap as any[]).map((x) => [x.nama, unitLabel(x.unit || ''), x.isi, x.belum, x.hadir, x.tidak, Object.entries(x.alasan || {}).map(([k, n]) => `${k} ${n}`).join(', '), x.poin, x.maks, x.persen ?? '', x.lembur, x.izin, ...hari.map((h) => (x.hari?.[h] === 'x' ? 'TM' : x.hari?.[h] ?? ''))])];
  download(`${r.resmi === false ? 'PENYESUAIAN (bukan resmi) - ' : ''}Rekap Absensi Musyrif ${bulanLabel(st.bulan)}.csv`, csvOf(rows));
}

/* ================= Laporan Kasi ================= */
async function muatKasi() {
  st.kasi = { loading: true }; render();
  try {
    const r = await api('kasi-get', { bidang: st.kasiBidang || kasiSaya()[0], periode: st.kasiPeriode });
    st.kasi = r; st.kasiBidang = r.info.bidang;
    const dasar = r.laporan?.data || (r.sebelumnya ? { fokus: r.sebelumnya.fokus, prioritas: r.sebelumnya.prioritas } : {});
    st.kasiDraft = JSON.parse(JSON.stringify(dasar)); st.kasiDirty = false;
  } catch (e: any) { st.kasi = { err: e.message }; }
  render();
}
function viewLaporan() {
  const k = st.kasi;
  const atas = `<div class="kj-bar-atas">${pemilihBulan(st.kasiPeriode).replace(/data-bulan=/g, 'data-kbulan=')}${kasiSaya().length > 1 ? `<div class="ns-seg">${kasiSaya().map((b) => `<button type="button" data-kbidang="${esc(b)}" aria-selected="${b === st.kasiBidang}">${esc(b)}</button>`).join('')}</div>` : ''}</div>`;
  if (!k || k.loading) { if (!k) setTimeout(muatKasi); return atas + loading(); }
  if (k.err) return atas + empty('Laporan belum dapat dimuat.', k.err);
  const lap = k.laporan, d = st.kasiDraft || {}, terkunci = lap?.status === 'ditinjau';
  const status = `<section class="ns-card kj-lap-status"><div><span class="ns-eyebrow kj-dark">Formulir Laporan Kinerja Bulanan</span><h2>${esc(k.info.nama)}</h2><p class="ns-muted">Periode ${esc(bulanLabel(st.kasiPeriode))} · Penanggung jawab ${esc(user().nama)}</p></div>
    <span class="kj-status ${esc(lap?.status || 'baru')}">${esc(lap ? STATUS_LAP[lap.status] : 'Belum dibuat')}</span></section>
    ${lap?.tinjauan?.catatan || lap?.tinjauan?.nilai ? `<section class="ns-card kj-tinjau"><h3 class="kj-h">Tinjauan pimpinan ${lap.tinjauan.nilai ? `<span class="kj-hkm ${esc(lap.tinjauan.nilai)}">${esc(lap.tinjauan.nilai)}</span>` : ''}</h3><p class="kj-pre">${esc(lap.tinjauan.catatan || '')}</p><small class="ns-muted">${esc(lap.tinjauan.oleh || '')} · ${esc(new Date(lap.tinjauan.pada).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }))}</small></section>` : ''}`;
  if (terkunci) return atas + status + `<section class="ns-card">${laporanBaca(lap.data)}</section>`;
  const sel = (b: any, i: number, c: string, v: string) => c === 'status'
    ? `<select data-lk="${b.k}" data-i="${i}" data-c="status" aria-label="Status"><option value=""${!v ? ' selected' : ''}>–</option>${['H', 'K', 'M'].map((s) => `<option${v === s ? ' selected' : ''}>${s}</option>`).join('')}</select>`
    : `<textarea rows="2" data-lk="${b.k}" data-i="${i}" data-c="${c}" maxlength="600">${esc(v || '')}</textarea>`;
  const bagian = BAGIAN_LAPORAN.map((b) => {
    const rows: any[] = (d[b.k] ||= []);
    return `<section class="ns-card kj-lap-edit"><h3 class="kj-h">${esc(b.judul)}</h3>${b.ket ? `<p class="ns-muted kj-ket">${esc(b.ket)}</p>` : ''}
      ${rows.map((r, i) => `<div class="kj-lap-row"><div class="kj-lap-row-head"><b>${i + 1}</b><button type="button" class="ns-icon" data-act="hapus-baris" data-lk="${b.k}" data-i="${i}" aria-label="Hapus baris ${i + 1}">${icon(I.x, 16)}</button></div>
        <div class="kj-lap-grid">${b.kol.map(([c, l]) => `<label class="ns-field${c === 'status' ? ' kj-status-f' : ''}">${esc(l)}${sel(b, i, c, r[c])}</label>`).join('')}</div></div>`).join('')}
      ${rows.length < b.maks ? `<button type="button" class="ns-btn sm" data-act="tambah-baris" data-lk="${b.k}">+ Tambah baris</button>` : ''}</section>`;
  }).join('');
  return atas + status + `<section class="ns-card"><label class="ns-field">Fokus peran<textarea rows="2" data-lf="fokus" maxlength="800" placeholder="Ringkas fokus bidang bulan ini">${esc(d.fokus || '')}</textarea></label></section>${bagian}
    <section class="ns-card"><label class="ns-field">Ringkasan lisan (maks. 5 menit): capaian terpenting · deviasi utama · komitmen bulan depan · keputusan yang dibutuhkan<textarea rows="4" data-lf="ringkasan" maxlength="1500">${esc(d.ringkasan || '')}</textarea></label>
    <div class="kj-aksi"><button class="ns-btn" data-act="kasi-draf"${st.busy ? ' disabled' : ''}>Simpan draf</button><button class="ns-btn primary" data-act="kasi-kirim"${st.busy ? ' disabled' : ''}>Kirim ke pimpinan</button></div>
    <p class="ns-muted kj-ket">Laporan yang sudah dikirim masih dapat diperbaiki sampai ditinjau pimpinan.</p></section>`;
}
async function simpanKasi(kirim: boolean) {
  st.busy = true; render();
  try { const r = await api('kasi-simpan', { bidang: st.kasiBidang, periode: st.kasiPeriode, data: st.kasiDraft, kirim }); st.kasi.laporan = r.laporan; st.kasiDraft = JSON.parse(JSON.stringify(r.laporan.data)); st.kasiDirty = false; toast(kirim ? 'Laporan dikirim ke pimpinan.' : 'Draf tersimpan.'); }
  catch (e: any) { toast(e.message, 'err'); }
  st.busy = false; render();
}

/* ================= Peristiwa ================= */
function pindah(v: string) {
  if (st.view === 'laporan' && st.kasiDirty && v !== 'laporan' && !confirm('Perubahan laporan belum disimpan. Tinggalkan halaman?')) return;
  st.view = v; if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); render(); scrollTo({ top: 0 });
}
document.addEventListener('click', (ev) => {
  const t = ev.target as HTMLElement;
  const n = t.closest<HTMLElement>('[data-nav]'); if (n) { ev.preventDefault(); if (n.dataset.lihat !== undefined) { st.lihat = n.dataset.lihat; st.riwayat = null; } pindah(n.dataset.nav!); return; }
  const lihat = t.closest<HTMLElement>('tr[data-lihat]'); if (lihat) { st.lihat = lihat.dataset.lihat!; st.riwayat = null; pindah('riwayat'); return; }
  const b = t.closest<HTMLElement>('[data-bulan]'); if (b && !b.hasAttribute('disabled')) { st.bulan = geserBulan(st.bulan, +b.dataset.bulan!); st.riwayat = null; st.rekap = null; render(); return; }
  const kb = t.closest<HTMLElement>('[data-kbulan]'); if (kb && !kb.hasAttribute('disabled')) { if (st.kasiDirty && !confirm('Perubahan belum disimpan. Pindah bulan?')) return; st.kasiPeriode = geserBulan(st.kasiPeriode, +kb.dataset.kbulan!); st.kasi = null; render(); return; }
  const kbid = t.closest<HTMLElement>('[data-kbidang]'); if (kbid) { st.kasiBidang = kbid.dataset.kbidang!; st.kasi = null; render(); return; }
  const h = t.closest<HTMLElement>('[data-hadir]'); if (h) { bacaForm(); st.form.hadir = h.dataset.hadir === '1'; render(); return; }
  const al = t.closest<HTMLElement>('[data-alasan]'); if (al) { bacaForm(); st.form.alasan = al.dataset.alasan!; render(); return; }
  const a = t.closest<HTMLElement>('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'muat') return void muat();
  if (act === 'ubah') { st.edit = true; st.form = formBaru(st.data.entri); render(); return; }
  if (act === 'batal') { st.edit = false; st.form = null; render(); return; }
  if (act === 'semua' || act === 'kosong') { bacaForm(); for (const k of st.data.pengaturan.kegiatan) st.form.kegiatan[k.k] = act === 'semua'; render(); return; }
  if (act === 'izin' || act === 'lembur') { bacaForm(); st.form[act + 'Buka'] = !st.form[act + 'Buka']; render(); return; }
  if (act === 'csv') return unduhCsv();
  if (act === 'tambah-baris') { (st.kasiDraft[a.dataset.lk!] ||= []).push({}); st.kasiDirty = true; render(); return; }
  if (act === 'hapus-baris') { st.kasiDraft[a.dataset.lk!].splice(+a.dataset.i!, 1); st.kasiDirty = true; render(); return; }
  if (act === 'kasi-draf') return void simpanKasi(false);
  if (act === 'kasi-kirim') { if (confirm('Kirim laporan ke pimpinan?')) void simpanKasi(true); return; }
});
document.addEventListener('keydown', (ev) => { const tr = (ev.target as HTMLElement).closest<HTMLElement>('tr[data-lihat]'); if (tr && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tr.click(); } });
document.addEventListener('change', (ev) => {
  const t = ev.target as HTMLInputElement;
  if (t.dataset.grp && st.form) {
    bacaForm();
    if (t.dataset.grp === 'lembur') { const l = st.form.lembur.kegiatan as string[]; const i = l.indexOf(t.dataset.k!); if (t.checked && i < 0) l.push(t.dataset.k!); if (!t.checked && i >= 0) l.splice(i, 1); }
    else st.form[t.dataset.grp][t.dataset.k!] = t.checked;
    render(); return;
  }
  if (t.dataset.act === 'tgl-harian') { st.tglHarian = t.value || hariIniWIB(); st.harian = null; render(); return; }
});
document.addEventListener('input', (ev) => {
  const t = ev.target as HTMLInputElement;
  if (t.name === 'lembur_dari' || t.name === 'lembur_sampai') { bacaForm(); const p = $('#kj-lembur-jam'); if (p) p.innerHTML = lemburLabel(); }
  if (t.dataset.lk) { st.kasiDraft[t.dataset.lk][+t.dataset.i!][t.dataset.c!] = t.value; st.kasiDirty = true; }
  if (t.dataset.lf) { st.kasiDraft[t.dataset.lf] = t.value; st.kasiDirty = true; }
});
document.addEventListener('submit', (ev) => { if ((ev.target as HTMLElement).id === 'kj-absen') { ev.preventDefault(); void simpan(); } });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== st.view) pindah(v); });
addEventListener('beforeunload', (ev) => { if (st.kasiDirty) { ev.preventDefault(); ev.returnValue = ''; } });

async function muat() {
  st.loading = true; render();
  try { st.data = await api('saya'); st.err = ''; }
  catch (e: any) { st.err = e.message; if (e.status === 401) { sessionEnded(); st.data = null; app.innerHTML = needLogin(APP); st.loading = false; return; } }
  st.loading = false; render();
}
void muat();
// Jendela waktu berganti saat aplikasi terbuka: perbarui tampilan tiap menit (tanpa mengganggu isian yang sedang diketik).
setInterval(() => { if (!st.data) return; if (tugasPerangkat() !== st.data.tanggal_tugas && !st.busy) { st.form = null; void muat(); } else if (st.view === 'isi' && !st.form) render(); }, 60000);
