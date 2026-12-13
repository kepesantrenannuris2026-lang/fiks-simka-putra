// Wali Santri · Kepesantrenan Nuris (9 Des 2026): halaman orang tua — melihat capaian anaknya sendiri, HANYA-BACA.
// Akun di skema `wali` (terpisah dari akun musyrif). /wali/ = orang tua; /wali/?kelola = pimpinan (akun & penerbitan rapor).
import { raporHTML as raporPesantrenHTML, RAPOR_CSS as CSS_RP, FONT_CSS as FONT_RP, fitPage as fitRP, pageSize, targetHadis } from '../../rapor-pesantren/src/rapor';
import { raporHTML as raporTahfidzHTML, RAPOR_CSS as CSS_RT, SIZE as SIZE_RT, fitPage as fitRT } from '../../mutabaah-rapor/src/rapor';
import { unduhPdf } from '../../shared/pdf';

const RP = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/';
const MUT = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/api';
const KUNCI = 'wali_token';
const app = document.getElementById('app')!;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const tok = () => { try { return localStorage.getItem(KUNCI) || ''; } catch { return ''; } };
const kelola = new URLSearchParams(location.search).has('kelola');
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const blnLabel = (ym: string) => `${BULAN[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`;
const unitLabel = (u: string) => String(u || '').replace(/ Ikhwan$/, ' Putra').replace(/ Akhwat$/, ' Putri');

class Galat extends Error { constructor(m: string, public status = 0) { super(m); } }
async function rp(path: string, body: any = {}, token = tok()) {
  let r: Response;
  try { r = await fetch(RP + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }); }
  catch { throw new Galat('Tidak dapat terhubung. Periksa koneksi internet.'); }
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw new Galat(j?.error?.message || 'Permintaan gagal.', r.status);
  return j;
}
async function mut(fn: string, ...args: any[]) {
  let r: Response;
  try { r = await fetch(MUT, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(), 'x-region': 'ap-southeast-1' }, body: JSON.stringify({ fn, args }) }); }
  catch { throw new Galat('Tidak dapat terhubung. Periksa koneksi internet.'); }
  const j = await r.json().catch(() => null);
  if (!j?.ok) throw new Galat(j?.error || 'Gagal memuat.', /Sesi berakhir/.test(j?.error || '') ? 401 : r.status);
  return j.data;
}
function toast(m: string, err = false) {
  const t = document.createElement('div'); t.className = 'ws-toast' + (err ? ' err' : ''); t.textContent = m; t.setAttribute('role', 'status');
  document.body.append(t); setTimeout(() => t.remove(), 3800);
}
const now = new Date(Date.now() + 7 * 3600e3);
const y0 = now.getUTCFullYear() - (now.getUTCMonth() < 6 ? 1 : 0);
const SEM_KINI = { ta: `${y0}/${y0 + 1}`, sem: now.getUTCMonth() >= 6 ? 1 : 2 };
function daftarSemester() { const out: { ta: string; sem: number }[] = []; let { ta, sem } = SEM_KINI; for (let i = 0; i < 4; i++) { out.push({ ta, sem }); if (sem === 2) sem = 1; else { const y = Number(ta.slice(0, 4)) - 1; ta = `${y}/${y + 1}`; sem = 2; } } return out; }
let logo = '';
fetch('/nuris-mark.svg').then((r) => r.blob()).then((b) => new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(b); })).then((u) => (logo = u)).catch(() => {});
document.head.insertAdjacentHTML('beforeend', `<style>${FONT_RP}${CSS_RP}${CSS_RT}</style>`);
const MARK = '<img src="/nuris-mark.svg" alt="" class="ws-mark">';

/* ================= Orang tua ================= */
const st: any = { per: SEM_KINI, data: null, haf: null, err: '', memuat: false };
function halMasuk(pesan = '') {
  app.innerHTML = `<main class="ws-login"><section class="ws-login-card">${MARK}<h1>Wali Santri</h1><p class="ws-sub">Kepesantrenan Pesantren Nurul Islam Tengaran</p>
    <form id="ws-masuk" autocomplete="on"><label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="contoh: ahmad.fauzan" required></label>
    <label>Sandi<span class="ws-pw"><input name="sandi" type="password" autocomplete="current-password" required><button type="button" data-ws="lihat" aria-label="Tampilkan sandi">Lihat</button></span></label>
    ${pesan ? `<p class="ws-err" role="alert">${esc(pesan)}</p>` : ''}<button class="ws-btn pri" type="submit">Masuk</button></form>
    <p class="ws-ket">Username adalah nama santri dengan huruf kecil dan titik, seperti <b>ahmad.fauzan</b>. Lupa username atau sandi? Hubungi musyrif/ah atau bagian kepesantrenan.</p>
    <p class="ws-ket">Halaman ini hanya untuk melihat capaian anak; tidak ada data yang dapat diubah.</p></section></main>`;
  $<HTMLInputElement>('[name=username]')?.focus();
}
async function muat() {
  st.memuat = true; render();
  try {
    const [d, h] = await Promise.all([rp('wali-data', st.per), mut('waliHafalan', st.per.ta, st.per.sem).catch((e: Galat) => { if (e.status === 401) throw e; return { galat: e.message }; })]);
    st.data = d; st.haf = h; st.err = '';
  } catch (e: any) {
    if (e.status === 401) { try { localStorage.removeItem(KUNCI); } catch {} return halMasuk('Sesi berakhir. Silakan masuk kembali.'); }
    st.err = e.message;
  }
  st.memuat = false; render();
}
const kartu = (judul: string, isi: string, sub = '', id = '') => `<section class="ws-card"${id ? ` id="${id}"` : ''}><header><h2>${judul}</h2>${sub ? `<span>${sub}</span>` : ''}</header>${isi}</section>`;
const angka = (label: string, v: string, ket = '') => `<div class="ws-angka"><span>${esc(label)}</span><b>${esc(v || '–')}</b>${ket ? `<small>${esc(ket)}</small>` : ''}</div>`;
const PRED_KELAS = (p: string) => (p === 'A' ? 'a' : p === 'B+' ? 'bp' : p === 'B' ? 'b' : p === 'C' ? 'c' : 'x');
function blokHafalan() {
  const h = st.haf;
  if (!h) return kartu('Hafalan Al-Qur\'an', '<p class="ws-muted">Memuat…</p>');
  if (h.galat) return kartu('Hafalan Al-Qur\'an', `<p class="ws-err">${esc(h.galat)}</p>`);
  const r = h.rekap || {};
  const cap = r.capaian ? `<span class="ws-cap ${r.capaian === 'Tercapai' ? 'ok' : ''}">${esc(r.capaian)}</span>` : '';
  const juz = (n: any) => (n === '' || n == null ? '–' : `${String(n).replace('.', ',')} juz`);
  const bln = (h.bulanan || []).length ? `<div class="ws-tabel"><table><thead><tr><th>Bulan</th><th>Pertemuan</th><th>Ziyadah</th><th>Murajaah</th><th>S/I/A</th></tr></thead><tbody>${h.bulanan.map((b: any) => `<tr><td>${blnLabel(b.ym)}</td><td>${b.hadir ?? 0}</td><td>${esc(b.ziyadah || '–')}</td><td>${esc(b.murajaah || '–')}</td><td>${b.sakit || 0}/${b.izin || 0}/${b.alfa || 0}</td></tr>`).join('')}</tbody></table></div>` : '<p class="ws-muted">Belum ada setoran tercatat pada semester ini.</p>';
  const riw = (h.riwayat || []).map((x: any) => `<li><b>${esc(x.judul)}</b> · ${esc(x.isi)}</li>`).join('');
  return kartu('Hafalan Al-Qur\'an', `<div class="ws-grid">
      ${angka('Total hafalan', juz(r.total))}${angka('Ziyadah semester ini', r.ziyadah ? `${String(r.ziyadah).replace('.', ',')} hlm` : '0 hlm', r.target_semester && r.target_semester !== '0' ? `target ${r.target_semester} juz` : '')}
      ${angka('Murajaah', r.murajaah ? `${r.murajaah} hlm` : '–')}${angka('Hafalan awal semester', juz(r.hafalan_awal))}</div>
      ${cap ? `<p class="ws-cap-baris">Target semester: ${cap}</p>` : ''}
      <p class="ws-muted">Musyrif/ah: ${esc(h.santri?.musyrif || '–')}${h.jalur ? ` · Program ${esc(h.jalur)}` : ''} · Ketidakhadiran semester ini: sakit ${h.absen?.sakit || 0}, izin ${h.absen?.izin || 0}, alpa ${h.absen?.alpa || 0}</p>
      ${riw ? `<ul class="ws-list">${riw}</ul>` : ''}
      <h3>Per bulan</h3>${bln}`, `Semester ${st.per.sem} · ${esc(st.per.ta)}`, 'hafalan');
}
function blokHadis() {
  const d = st.data, n = d.hadis.hafal.length;
  const t = targetHadis(d.santri.tingkat, st.per.sem, { umum: { hadis_target_smt: d.hadis.target_smt } });
  const p = t ? Math.min(100, Math.round((n / t) * 100)) : 0;
  return kartu('Hadis Arbain', `<p class="ws-besar"><b>${n}</b> hadis hafal${t ? ` <span>dari target ${t} hadis semester ini</span>` : ''}</p>
    ${t ? `<span class="ws-meter${p >= 100 ? ' penuh' : ''}" aria-label="${p}% dari target"><i style="width:${p}%"></i></span>` : ''}
    ${n ? `<div class="ws-chips">${d.hadis.hafal.map((h: any) => `<span title="Hadis ke-${h.nomor}">${h.nomor}</span>`).join('')}</div>` : '<p class="ws-muted">Belum ada hadis yang disetorkan hafal.</p>'}`, '', 'hadis');
}
function blokIbadah() {
  const ib = st.data.ibadah;
  if (!ib.bulan_terisi) return kartu('Ibadah Yaumiyyah', '<p class="ws-muted">Belum ada rekap ibadah bulanan pada semester ini.</p>', '', 'ibadah');
  // hanya bulan yang sudah ada isiannya (tabel tetap ringkas di HP)
  const idx = ib.bulan.map((_: string, i: number) => i).filter((i: number) => ib.baris.some((b: any) => b.bulan[i] != null));
  const head = idx.map((i: number) => `<th>${blnLabel(ib.bulan[i])}</th>`).join('');
  const pr = (v: number | null) => { if (v == null) return '<td class="ws-x">–</td>'; const p = v >= 90 ? 'A' : v >= 80 ? 'B+' : v >= 70 ? 'B' : 'C'; return `<td><span class="ws-p ${PRED_KELAS(p)}">${p}</span></td>`; };
  return kartu('Ibadah Yaumiyyah', `<p class="ws-besar">Predikat semester: <span class="ws-p ${PRED_KELAS(ib.predikat)}">${esc(ib.predikat)}</span> <span>${ib.bulan_terisi} bulan terisi</span></p>
    <div class="ws-tabel"><table><thead><tr><th>Ibadah</th>${head}<th>Smt</th></tr></thead><tbody>${ib.baris.map((b: any) => `<tr><td><b>${esc(b.nama)}</b><small>${esc(b.target)}</small></td>${idx.map((i: number) => pr(b.bulan[i])).join('')}${pr(b.skor)}</tr>`).join('')}</tbody></table></div>
    <p class="ws-muted">A ≥ 90 · B+ ≥ 80 · B ≥ 70 · C &lt; 70 dari target. Diisi musyrif/ah setiap bulan.</p>`, '', 'ibadah');
}
function blokDisiplin() {
  const p = st.data.pelanggaran || [];
  if (!p.length) return kartu('Kedisiplinan', '<p class="ws-ok">Tidak ada catatan pelanggaran pada semester ini. Alhamdulillah.</p>', '', 'disiplin');
  const poin = p.reduce((a: number, b: any) => a + (b.poin || 0), 0);
  const tgl = (t: string) => new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  return kartu('Kedisiplinan', `<p class="ws-besar"><b>${p.length}</b> catatan pelanggaran <span>· ${poin} poin semester ini</span></p>
    <ul class="ws-pel">${p.map((x: any) => `<li class="${/berat/i.test(x.kategori) ? 'berat' : /sedang/i.test(x.kategori) ? 'sedang' : 'ringan'}"><b>${esc(x.jenis)}</b><small>${tgl(x.tanggal)}${x.kategori ? ` · ${esc(x.kategori)}` : ''} · ${x.poin} poin${x.status ? ` · ${esc(/selesai/i.test(x.status) && !/belum/i.test(x.status) ? 'pembinaan selesai' : 'dalam pembinaan')}` : ''}</small></li>`).join('')}</ul>
    <p class="ws-muted">Untuk keterangan lebih lanjut, silakan menghubungi musyrif/ah atau bagian kepesantrenan.</p>`, '', 'disiplin');
}
function blokRapor() {
  const t = st.data.terbit, ada = t.tahfidz || t.pesantren;
  return kartu('Rapor', ada ? `<div class="ws-baris">${t.tahfidz ? '<button class="ws-btn" data-ws="rapor-t">Rapor Al-Qur\'an</button>' : ''}${t.pesantren && st.data.rapor_pesantren ? '<button class="ws-btn" data-ws="rapor-p">Rapor Pesantren</button>' : ''}</div><p class="ws-muted">Rapor dapat dilihat dan diunduh sebagai PDF.</p>`
    : '<p class="ws-muted">Rapor semester ini belum diterbitkan. Rapor akan muncul di sini setelah dibagikan pesantren.</p>', `Semester ${st.per.sem} · ${esc(st.per.ta)}`, 'rapor');
}
function render() {
  if (!tok()) return halMasuk();
  const d = st.data;
  const pilih = daftarSemester().map((p) => `<option value="${p.ta}|${p.sem}" ${p.ta === st.per.ta && p.sem === st.per.sem ? 'selected' : ''}>Semester ${p.sem === 1 ? 'Ganjil' : 'Genap'} ${p.ta}</option>`).join('');
  const kepala = `<header class="ws-top">${MARK}<div><b>Wali Santri</b><small>Kepesantrenan Nuris</small></div><span style="flex:1"></span><button class="ws-ikon" data-ws="menu" aria-label="Menu akun" aria-expanded="false">⋯</button></header>`;
  if (!d) { app.innerHTML = kepala + `<main class="ws-main">${st.err ? `<section class="ws-card"><p class="ws-err">${esc(st.err)}</p><button class="ws-btn" data-ws="ulang">Coba lagi</button></section>` : '<div class="ws-loading" aria-busy="true"><span></span><span></span><span></span></div>'}</main>`; return; }
  const s = d.santri;
  app.innerHTML = kepala + `<main class="ws-main">
    <section class="ws-hero"><p>${esc(unitLabel(s.unit))} · Kelas ${esc(s.tingkat)}${s.kamar ? ` · Kamar ${esc(s.kamar)}` : ''}</p><h1>${esc(s.nama)}</h1>
      <label class="ws-sel"><span class="ws-sr">Semester</span><select data-ws="periode">${pilih}</select></label>
      ${st.memuat ? '<p class="ws-memuat">Memuat…</p>' : ''}</section>
    ${d.akun.sandi_bawaan ? '<p class="ws-info">Akun ini masih memakai sandi bawaan. Sebaiknya <button class="ws-link" data-ws="sandi">ganti sandi</button> agar data anak tetap terjaga.</p>' : ''}
    <nav class="ws-nav" aria-label="Bagian"><a href="#hafalan">Hafalan</a><a href="#hadis">Hadis</a><a href="#ibadah">Ibadah</a><a href="#disiplin">Kedisiplinan</a><a href="#rapor">Rapor</a></nav>
    ${blokHafalan()}${blokHadis()}${blokIbadah()}${blokDisiplin()}${blokRapor()}
    <footer class="ws-foot"><p>Data diperbarui oleh musyrif/ah pesantren. Halaman ini hanya untuk melihat.</p><p>Masuk sebagai <b>${esc(d.akun.username)}</b> · <button class="ws-link" data-ws="sandi">Ganti sandi</button> · <button class="ws-link" data-ws="keluar">Keluar</button></p></footer></main>`;
}
function dialog(html: string, label: string) {
  $('#ws-dlg')?.remove();
  const m = document.createElement('div'); m.id = 'ws-dlg'; m.className = 'ws-dlg'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', label);
  m.innerHTML = `<div class="ws-dlg-box">${html}</div>`; document.body.append(m);
  m.addEventListener('click', (e) => { if (e.target === m || (e.target as HTMLElement).closest('[data-ws=tutup]')) m.remove(); });
  m.addEventListener('keydown', (e) => { if (e.key === 'Escape') m.remove(); });
  (m.querySelector('input,button') as HTMLElement)?.focus();
  return m;
}
function dlgSandi() {
  const m = dialog(`<header><h2>Ganti sandi</h2><button class="ws-ikon" data-ws="tutup" aria-label="Tutup">×</button></header>
    <form id="ws-sandi"><label>Sandi sekarang<input name="lama" type="password" autocomplete="current-password" required></label>
    <label>Sandi baru (minimal 6 karakter)<input name="baru" type="password" autocomplete="new-password" minlength="6" required></label>
    <label>Ulangi sandi baru<input name="ulang" type="password" autocomplete="new-password" minlength="6" required></label>
    <p class="ws-err" hidden></p><button class="ws-btn pri" type="submit">Simpan sandi</button></form>
    <p class="ws-ket">Setelah diganti, perangkat lain yang memakai akun ini akan keluar otomatis.</p>`, 'Ganti sandi');
  m.querySelector('form')!.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target as HTMLFormElement); const err = m.querySelector<HTMLElement>('.ws-err')!;
    if (f.get('baru') !== f.get('ulang')) { err.hidden = false; err.textContent = 'Sandi baru dan ulangannya tidak sama.'; return; }
    const b = m.querySelector<HTMLButtonElement>('button[type=submit]')!; b.disabled = true; b.textContent = 'Menyimpan…';
    try { await rp('wali-sandi', { lama: f.get('lama'), baru: f.get('baru') }); m.remove(); toast('Sandi berhasil diganti.'); if (st.data) { st.data.akun.sandi_bawaan = false; render(); } }
    catch (x: any) { err.hidden = false; err.textContent = x.message; b.disabled = false; b.textContent = 'Simpan sandi'; }
  });
}
async function dlgRapor(jenis: 't' | 'p') {
  const m = dialog(`<header><h2>${jenis === 't' ? 'Rapor Al-Qur\'an' : 'Rapor Pesantren'}</h2><span style="flex:1"></span><button class="ws-btn" data-ws="pdf" disabled>Unduh PDF</button><button class="ws-ikon" data-ws="tutup" aria-label="Tutup">×</button></header><div class="ws-rapor"><div class="ws-loading" aria-busy="true"><span></span><span></span><span></span></div></div>`, 'Rapor');
  m.querySelector('.ws-dlg-box')!.classList.add('lebar');
  const box = m.querySelector<HTMLElement>('.ws-rapor')!;
  try {
    let html = '', size: any, sel = '', fit: (el: HTMLElement) => void;
    if (jenis === 't') { const r = await mut('waliRaporTahfidz', st.per.ta, st.per.sem); html = raporTahfidzHTML(r, logo, false); size = SIZE_RT; sel = '.rt-page'; fit = fitRT; }
    else { const x = st.data.rapor_pesantren, s = { ...st.data.santri, data: x.data }; html = raporPesantrenHTML(s, x.data, x.auto, { ta: st.per.ta, sem: st.per.sem, kamar: x.kamar, settings: x.settings, logo, paper: 'A4' }, false); size = pageSize('A4'); sel = '.rp-page'; fit = fitRP; }
    box.innerHTML = `<div class="ws-rapor-skala">${html}</div>`;
    const pg = box.querySelector<HTMLElement>(sel); if (pg) { await Promise.all(['400 12pt NurisAmiri', '700 12pt NurisAmiri'].map((f) => document.fonts?.load(f, 'ممتاز').catch(() => []))); await document.fonts?.ready; fit(pg); skala(box); }
    const css = jenis === 't' ? CSS_RT : CSS_RP;
    const tb = m.querySelector<HTMLButtonElement>('[data-ws=pdf]')!; tb.disabled = false;
    tb.onclick = async () => { tb.disabled = true; tb.textContent = 'Menyusun…'; try { await unduhPdf([pg!], size, css, `Rapor ${jenis === 't' ? 'Al-Quran' : 'Pesantren'} ${st.data.santri.nama} ${st.per.ta.replace('/', '-')} S${st.per.sem}`); } catch (e: any) { toast(e.message || 'Gagal menyusun PDF.', true); } tb.disabled = false; tb.textContent = 'Unduh PDF'; };
  } catch (e: any) { box.innerHTML = `<p class="ws-err">${esc(e.message)}</p>`; }
}
function skala(box: HTMLElement) {
  const w = box.querySelector<HTMLElement>('.ws-rapor-skala')!, pg = w.firstElementChild as HTMLElement; if (!pg) return;
  const lebar = pg.offsetWidth, ruang = box.clientWidth - 8, k = Math.min(1, ruang / lebar);
  w.style.transform = `scale(${k})`; w.style.transformOrigin = 'top left'; w.style.width = lebar + 'px'; box.style.height = pg.offsetHeight * k + 16 + 'px';
}

/* ================= Pimpinan: /wali/kelola ================= */
const adm: any = { akun: [], terbit: { tahfidz: [], pesantren: [] }, cari: '', err: '', per: SEM_KINI, memuat: true };
async function admMuat() {
  adm.memuat = true; admRender();
  try { const r = await rp('wali-admin-daftar', {}, localStorage.getItem('mut_token') || ''); adm.akun = r.akun; adm.terbit = r.terbit || { tahfidz: [], pesantren: [] }; adm.err = ''; }
  catch (e: any) { adm.err = e.status === 401 ? 'Sesi Mutabaah berakhir. Masuk dulu ke Mutabaah dengan akun pimpinan, lalu buka halaman ini lagi.' : e.message; }
  adm.memuat = false; admRender();
}
function admRender() {
  const kunci = `${adm.per.ta}-${adm.per.sem}`;
  const on = (j: string) => (adm.terbit[j] || []).includes(kunci);
  const q = adm.cari.trim().toLowerCase();
  const list = adm.akun.filter((a: any) => !q || a.nama.toLowerCase().includes(q) || a.username.includes(q) || String(a.halaqah || '').toLowerCase().includes(q) || String(a.musyrif || '').toLowerCase().includes(q));
  const ganti = adm.akun.filter((a: any) => !a.sandi_bawaan).length, pernah = adm.akun.filter((a: any) => a.masuk_terakhir).length;
  const pilih = daftarSemester().map((p) => `<option value="${p.ta}|${p.sem}" ${p.ta === adm.per.ta && p.sem === adm.per.sem ? 'selected' : ''}>Semester ${p.sem === 1 ? 'Ganjil' : 'Genap'} ${p.ta}</option>`).join('');
  app.innerHTML = `<header class="ws-top">${MARK}<div><b>Kelola Akun Wali Santri</b><small>Khusus pimpinan</small></div><span style="flex:1"></span><a class="ws-btn" href="/wali/">Halaman orang tua</a></header>
  <main class="ws-main lebar">${adm.err ? `<section class="ws-card"><p class="ws-err">${esc(adm.err)}</p></section>` : adm.memuat ? '<div class="ws-loading" aria-busy="true"><span></span><span></span><span></span></div>' : `
    <section class="ws-card"><header><h2>Terbitkan rapor untuk orang tua</h2></header>
      <label class="ws-sel"><span class="ws-sr">Semester</span><select data-adm="periode">${pilih}</select></label>
      <div class="ws-saklar"><label><input type="checkbox" data-adm="terbit" data-jenis="tahfidz" ${on('tahfidz') ? 'checked' : ''}> Rapor Al-Qur'an</label>
      <label><input type="checkbox" data-adm="terbit" data-jenis="pesantren" ${on('pesantren') ? 'checked' : ''}> Rapor Pesantren</label></div>
      <p class="ws-muted">Rapor hanya terlihat oleh orang tua setelah dicentang. Capaian hafalan, hadis, ibadah, dan kedisiplinan selalu terlihat.</p></section>
    <section class="ws-card"><header><h2>Akun orang tua</h2><span>${adm.akun.length} akun · ${pernah} pernah masuk · ${ganti} sudah ganti sandi</span></header>
      <div class="ws-baris"><input class="ws-cari" type="search" placeholder="Cari nama, username, halaqah, musyrif…" value="${esc(adm.cari)}" data-adm="cari" aria-label="Cari akun">
      <button class="ws-btn" data-adm="csv">Unduh daftar (CSV)</button><button class="ws-btn" data-adm="sinkron">Buat akun santri baru</button></div>
      <p class="ws-muted">Username = nama santri (huruf kecil, dipisah titik). Sandi bawaan semua akun: <b>nuris123</b>. "Reset" mengembalikan sandi ke bawaan dan mengeluarkan akun dari semua perangkat.</p>
      <div class="ws-tabel"><table><thead><tr><th>Santri</th><th>Username</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.slice(0, 300).map((a: any) => `<tr><td><b>${esc(a.nama)}</b><small>${esc(unitLabel(a.unit))} ${esc(a.tingkat)} · ${esc(a.musyrif || '')}</small></td><td><code>${esc(a.username)}</code></td>
        <td>${a.sandi_bawaan ? '<span class="ws-tag">sandi bawaan</span>' : '<span class="ws-tag ok">sandi diganti</span>'}<small>${a.masuk_terakhir ? 'masuk ' + new Date(a.masuk_terakhir).toLocaleDateString('id-ID') + ` (${a.jumlah_masuk}×)` : 'belum pernah masuk'}</small></td>
        <td>${a.sandi_bawaan && !a.masuk_terakhir ? '' : `<button class="ws-btn kecil" data-adm="reset" data-u="${esc(a.username)}">Reset</button>`}</td></tr>`).join('')}
      ${list.length > 300 ? `<tr><td colspan="4" class="ws-muted">${list.length - 300} akun lagi — persempit pencarian.</td></tr>` : ''}</tbody></table></div></section>`}</main>`;
}
async function admKlik(t: HTMLElement) {
  const a = t.dataset.adm, mt = localStorage.getItem('mut_token') || '';
  if (a === 'reset') {
    const u = t.dataset.u!; if (!confirm(`Kembalikan sandi ${u} ke bawaan (nuris123)? Akun akan keluar dari semua perangkat.`)) return;
    try { await rp('wali-admin-reset', { username: u }, mt); toast(`Sandi ${u} dikembalikan ke bawaan.`); await admMuat(); } catch (e: any) { toast(e.message, true); }
  }
  if (a === 'sinkron') { try { const r = await rp('wali-admin-sinkron', {}, mt); toast(`${r.hasil.dibuat} akun baru dibuat, ${r.hasil.nonaktif} dinonaktifkan (santri keluar).`); await admMuat(); } catch (e: any) { toast(e.message, true); } }
  if (a === 'csv') {
    const rows = [['Nama santri', 'Unit', 'Kelas', 'Musyrif/ah', 'Username', 'Sandi awal'], ...adm.akun.map((x: any) => [x.nama, unitLabel(x.unit), x.tingkat, x.musyrif || '', x.username, x.sandi_bawaan ? 'nuris123' : '(sudah diganti)'])];
    const csv = '﻿' + rows.map((r) => r.map((c: any) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const l = document.createElement('a'); l.href = url; l.download = 'akun-wali-santri.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

/* ================= Peristiwa ================= */
document.addEventListener('submit', async (e) => {
  const f = e.target as HTMLFormElement; if (f.id !== 'ws-masuk') return;
  e.preventDefault(); const d = new FormData(f), b = f.querySelector<HTMLButtonElement>('button[type=submit]')!; b.disabled = true; b.textContent = 'Memeriksa…';
  try { const r = await rp('wali-masuk', { username: String(d.get('username') || '').trim(), sandi: d.get('sandi') }, ''); localStorage.setItem(KUNCI, r.token); st.data = null; st.haf = null; void muat(); }
  catch (x: any) { halMasuk(x.message); }
});
document.addEventListener('click', async (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('[data-ws],[data-adm]'); if (!t) return;
  if (t.dataset.adm) { if (t.tagName !== 'INPUT') void admKlik(t); return; }
  const a = t.dataset.ws;
  if (a === 'lihat') { const i = t.previousElementSibling as HTMLInputElement; i.type = i.type === 'password' ? 'text' : 'password'; t.textContent = i.type === 'password' ? 'Lihat' : 'Sembunyi'; }
  if (a === 'ulang') void muat();
  if (a === 'sandi') dlgSandi();
  if (a === 'keluar') { if (!confirm('Keluar dari akun ini?')) return; try { await rp('wali-keluar'); } catch {} try { localStorage.removeItem(KUNCI); } catch {} st.data = null; halMasuk(); }
  if (a === 'menu') { const m = dialog(`<header><h2>Akun</h2><button class="ws-ikon" data-ws="tutup" aria-label="Tutup">×</button></header><div class="ws-menu"><button class="ws-btn" data-ws="sandi">Ganti sandi</button><button class="ws-btn" data-ws="keluar">Keluar</button></div>`, 'Menu akun'); m.addEventListener('click', (ev) => { if ((ev.target as HTMLElement).closest('[data-ws=sandi],[data-ws=keluar]')) m.remove(); }); }
  if (a === 'rapor-t' || a === 'rapor-p') void dlgRapor(a === 'rapor-t' ? 't' : 'p');
});
document.addEventListener('change', async (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.ws === 'periode') { const [ta, sem] = t.value.split('|'); st.per = { ta, sem: Number(sem) }; st.haf = null; void muat(); }
  if (t.dataset.adm === 'periode') { const [ta, sem] = t.value.split('|'); adm.per = { ta, sem: Number(sem) }; admRender(); }
  if (t.dataset.adm === 'terbit') {
    const jenis = t.dataset.jenis!, terbit = t.checked;
    if (!confirm(`${terbit ? 'Terbitkan' : 'Tarik'} ${jenis === 'tahfidz' ? "Rapor Al-Qur'an" : 'Rapor Pesantren'} semester ${adm.per.sem} ${adm.per.ta} ${terbit ? 'untuk' : 'dari'} semua orang tua?`)) { t.checked = !terbit; return; }
    try { const r = await rp('wali-admin-terbit', { ta: adm.per.ta, sem: adm.per.sem, jenis, terbit }, localStorage.getItem('mut_token') || ''); adm.terbit = r.terbit; toast(terbit ? 'Rapor diterbitkan untuk orang tua.' : 'Rapor ditarik dari halaman orang tua.'); }
    catch (x: any) { t.checked = !terbit; toast(x.message, true); }
  }
});
document.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.adm === 'cari') { adm.cari = t.value; const pos = t.selectionStart; admRender(); const n = $<HTMLInputElement>('[data-adm=cari]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } } });
window.addEventListener('resize', () => { const b = $<HTMLElement>('.ws-rapor'); if (b) skala(b); });

if (kelola) void admMuat(); else if (tok()) void muat(); else halMasuk();
