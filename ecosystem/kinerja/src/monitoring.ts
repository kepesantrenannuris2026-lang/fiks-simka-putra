// Monitoring Kinerja (12 Des 2026) — khusus akun monitoring (bawaan: `pimpinan`).
// Memantau kinerja Kasi, Koordinator Unit, dan Musyrif/ah dari data yang sudah ada di ekosistem:
// absensi (aplikasi Absensi), setoran pekanan (Mutabaah Tahfidz), isian bulanan (Mutabaah Yaumiyyah), pelanggaran (SIMKA),
// penilaian akhlak (Rapor Pesantren), dan Laporan Kinerja Bulanan Kasi. Pimpinan memberi tinjauan dan catatan tindak lanjut.
import { shell, $, esc, icon, I, toast, needLogin, loading, empty, sessionEnded, unitLabel, download, csvOf, token, NavItem } from '../../shared/ui';
import { api, ketPenyesuaian, hariIniWIB, bulanLabel, tanggalLabel, hariSingkat, geserBulan, jam, angka, persen, nada, pemilihBulan, bilah, hkm, laporanBaca, STATUS_LAP, STATUS_HKM } from './common';

const APP = 'Monitoring Kinerja';
const app = document.getElementById('app')!;
const I2 = { target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', unit: '<path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', note: '<path d="M5 3h14v14l-4 4H5z"/><path d="M15 21v-4h4M8 8h8M8 12h6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z"/>' };
const NAV: NavItem[] = [
  { id: 'ringkas', label: 'Ringkasan', icon: I.home },
  { id: 'kasi', label: 'Kasi', icon: I2.target, group: 'Kinerja' }, { id: 'unit', label: 'Koordinator unit', icon: I2.unit, group: 'Kinerja' }, { id: 'musyrif', label: 'Musyrif/ah', icon: I2.person, group: 'Kinerja' },
  { id: 'pengingat', label: 'Pengingat WA', icon: I2.wa, group: 'Data' }, { id: 'absensi', label: 'Absensi', icon: I2.clock, group: 'Data' }, { id: 'catatan', label: 'Catatan', icon: I2.note, group: 'Data' }, { id: 'pengaturan', label: 'Pengaturan', icon: I.gear, group: 'Data' },
];
const BOTTOM = ['ringkas', 'kasi', 'unit', 'musyrif'].map((id) => NAV.find((n) => n.id === id)!);
const JUDUL: Record<string, string> = { pengingat: 'Pengingat WhatsApp', ringkas: 'Ringkasan kinerja', kasi: 'Kinerja Kasi', unit: 'Koordinator unit', musyrif: 'Musyrif/ah', absensi: 'Absensi musyrif/ah', catatan: 'Catatan tindak lanjut', pengaturan: 'Pengaturan', detail: 'Rincian musyrif/ah' };
const st: any = { view: location.hash.slice(1) || 'ringkas', user: null, bulan: hariIniWIB().slice(0, 7), data: null, loading: true, err: '', cari: '', unitF: '', urut: 'skor', detail: null, detailU: '', kasiLap: {}, catatan: null, catF: 'terbuka', set: null, absTgl: hariIniWIB(), absHarian: null, koreksi: null, busy: false };

const pilihBulan = () => pemilihBulan(st.bulan);
function render() {
  if (!token()) { app.innerHTML = needLogin(APP); return; }
  if (st.err && !st.data) { app.innerHTML = shell({ app: APP, title: APP, nav: [], active: '' }, empty(st.err.includes('pimpinan') ? 'Monitoring khusus akun pimpinan.' : 'Monitoring belum dapat dimuat.', st.err, '<a class="ns-btn primary" href="/" target="_top">Kembali ke portal</a>')); return; }
  const v = st.view;
  let body = '';
  if (!st.data || st.loading) body = pilihBulan() + loading();
  else body = v === 'kasi' ? viewKasi() : v === 'unit' ? viewUnit() : v === 'musyrif' ? viewMusyrif() : v === 'detail' ? viewDetail() : v === 'pengingat' ? viewPengingat() : v === 'absensi' ? viewAbsensi() : v === 'catatan' ? viewCatatan() : v === 'pengaturan' ? viewPengaturan() : viewRingkas();
  app.innerHTML = shell({ app: APP, title: JUDUL[v] || APP, nav: NAV, bottom: BOTTOM, active: v === 'detail' ? 'musyrif' : v, back: v === 'detail', user: st.user && { nama: st.user.nama, peran: 'Pimpinan · monitoring' } }, body + (st.wa && st.data ? dialogWa() : ''));
}
async function muat() {
  st.loading = true; render();
  try { const d = await api('mon-ringkas', { bulan: st.bulan }); st.data = d; st.err = ''; }
  catch (e: any) { st.err = e.message; if (e.status === 401) sessionEnded(); }
  st.loading = false; render();
}

/* ================= Ringkasan ================= */
const nilai = (n: number | null | undefined) => `<b class="kj-nilai ${nada(n)}">${persen(n)}</b>`;
function viewRingkas() {
  const d = st.data, ms = d.musyrif as any[];
  const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : null; };
  const tot = (f: (u: any) => number) => (d.units as any[]).reduce((t, u) => t + f(u), 0);
  const setH = ms.reduce((t, m) => t + m.setoran.harap, 0), setT = ms.reduce((t, m) => t + m.setoran.terisi, 0);
  const yS = ms.reduce((t, m) => t + m.yaumiyyah.santri, 0), yT = ms.reduce((t, m) => t + m.yaumiyyah.terisi, 0);
  const kasus = tot((u) => u.simka.kasus), selesai = tot((u) => u.simka.selesai);
  const perhatian = ms.filter((m) => m.skor != null).sort((a, b) => a.skor - b.skor).slice(0, 6);
  const belumAbsen = ms.filter((m) => m.absensi.belum > 0).sort((a, b) => b.absensi.belum - a.absensi.belum).slice(0, 6);
  return `${pilihBulan()}${d.resmi ? '' : ketPenyesuaian(d.berlaku)}<section class="ns-hero kj-hero"><p class="ns-eyebrow">${esc(bulanLabel(d.bulan))}${d.resmi ? ` · ${d.hari} hari absensi berjalan` : ''} · ${d.pekan} pekan setoran</p><h2>Kinerja kepesantrenan bulan ini</h2>
    <div class="ns-kpi"><div><strong>${persen(avg(ms.map((m) => m.skor)))}</strong><span>Skor rata-rata musyrif/ah</span></div><div><strong>${persen(avg(ms.map((m) => m.absensi.persen)))}</strong><span>Poin kegiatan harian${d.resmi ? '' : ' · penyesuaian'}</span></div>
      <div><strong>${persen(setH ? (setT / setH) * 100 : null)}</strong><span>Setoran pekanan terisi</span></div><div><strong>${persen(yS ? (yT / yS) * 100 : null)}</strong><span>Isian Yaumiyyah</span></div>
      <div><strong>${kasus}</strong><span>Kasus SIMKA · ${persen(kasus ? (selesai / kasus) * 100 : null)} selesai</span></div><div><strong class="acc">${d.catatan_terbuka}</strong><span>Catatan terbuka</span></div></div></section>
    <h2 class="ns-section-title">Kasi</h2><div class="kj-grid3">${(d.kasi as any[]).map((k) => kartuKasi(k, true)).join('')}</div>
    <h2 class="ns-section-title">Koordinator unit</h2><div class="kj-grid3">${(d.units as any[]).map(kartuUnit).join('')}</div>
    <div class="kj-grid2"><section class="ns-card"><h3 class="kj-h">Perlu perhatian <small>skor terendah</small></h3>${daftarOrang(perhatian, (m) => nilai(m.skor))}</section>
      <section class="ns-card"><h3 class="kj-h">Absensi belum lengkap <small>hari belum diisi</small></h3>${!d.resmi ? `<p class="ns-muted">Dihitung mulai ${esc(tanggalLabel(d.berlaku))}.</p>` : belumAbsen.length ? daftarOrang(belumAbsen, (m) => `<span class="ns-pill b">${m.absensi.belum} hari</span>`) : '<p class="ns-muted">Semua musyrif/ah sudah mengisi.</p>'}</section></div>
    <p class="ns-muted kj-ket">Skor musyrif/ah = rata-rata dari poin kegiatan harian (absensi; dihitung mulai semester depan), setoran pekanan halaqah yang terisi, dan isian Yaumiyyah santri kamar, sejauh datanya tersedia.</p>`;
}
const daftarOrang = (xs: any[], kanan: (m: any) => string) => `<ul class="kj-orang">${xs.map((m) => `<li><a href="#detail" data-detail="${esc(m.username)}" class="kj-orang-n"><b>${esc(m.nama)}</b><small>${esc(unitLabel(m.unit || ''))}</small></a>${kanan(m)}</li>`).join('')}</ul>`;
function kartuKasi(k: any, ringkas = false) {
  const lap = k.laporan;
  return `<section class="ns-card kj-kasi"><header><div><b>${esc(k.nama)}</b><small>${esc(k.nama_orang)}</small></div><span class="kj-status ${esc(lap?.status || 'baru')}">${esc(lap ? STATUS_LAP[lap.status] : 'Belum ada laporan')}</span></header>
    <ul class="kj-ind">${(k.indikator as any[]).map((i) => `<li><span>${esc(i.label)}${i.ket ? `<small>${esc(i.ket)}</small>` : ''}</span><b class="${i.satuan === '%' ? 'kj-nilai ' + nada(i.nilai) : ''}">${i.nilai == null ? '–' : i.satuan === '%' ? persen(i.nilai) : esc(angka(i.nilai, 0)) + ' ' + esc(i.satuan)}</b></li>`).join('')}</ul>
    ${lap?.tinjauan?.nilai ? `<p class="kj-mini">Tinjauan: ${hkm(lap.tinjauan.nilai)} ${esc(STATUS_HKM[lap.tinjauan.nilai] || '')}</p>` : ''}
    <div class="kj-aksi-kecil">${ringkas ? `<a class="ns-btn sm" href="#kasi" data-nav="kasi" data-kasi="${esc(k.bidang)}">Buka laporan</a>` : ''}${k.username ? `<button class="ns-btn sm kj-wa-btn" data-wa="kasi:${esc(k.bidang)}">${icon(I2.wa, 16)}Pengingat WA</button>` : ''}</div></section>`;
}
function kartuUnit(u: any) {
  return `<section class="ns-card kj-unitk"><header><div><b>${esc(unitLabel(u.unit))}</b><small>${u.koordinator.length ? esc(u.koordinator.map((k: any) => k.nama).join(', ')) : 'Koordinator belum diatur'}</small></div>${nilai(u.skor)}</header>
    <dl class="kj-dl"><div><dt>Musyrif/ah · santri</dt><dd>${u.musyrif} · ${u.santri}</dd></div><div><dt>Poin kegiatan${st.data.resmi ? '' : ' <small>(penyesuaian)</small>'}</dt><dd>${bilah(u.absensi.persen)}</dd></div>
      <div><dt>Setoran pekanan</dt><dd>${bilah(u.setoran.persen)}</dd></div><div><dt>Isian Yaumiyyah</dt><dd>${bilah(u.yaumiyyah.persen)}</dd></div>
      <div><dt>Kasus SIMKA</dt><dd>${u.simka.kasus} kasus · ${persen(u.simka.persen)} selesai</dd></div>${st.data.resmi ? `<div><dt>Absensi belum diisi</dt><dd>${u.absensi.belum} hari-orang</dd></div>` : ''}</dl>
    <div class="kj-aksi-kecil"><a class="ns-btn sm" href="#musyrif" data-nav="musyrif" data-unit="${esc(u.unit)}">Lihat musyrif/ah</a>${u.koordinator.length ? `<button class="ns-btn sm kj-wa-btn" data-wa="unit:${esc(u.unit)}">${icon(I2.wa, 16)}Pengingat WA</button>` : ''}</div></section>`;
}

/* ================= Kasi ================= */
async function muatLapKasi(bidang: string) {
  st.kasiLap[bidang] = { loading: true }; render();
  try { st.kasiLap[bidang] = await api('kasi-get', { bidang, periode: st.bulan }); } catch (e: any) { st.kasiLap[bidang] = { err: e.message }; }
  render();
}
function viewKasi() {
  return pilihBulan() + (st.data.kasi as any[]).map((k) => {
    const L = st.kasiLap[k.bidang];
    if (!L) setTimeout(() => muatLapKasi(k.bidang));
    const lap = L?.laporan;
    const isi = !L || L.loading ? loading() : L.err ? `<p class="ns-err">${esc(L.err)}</p>` : !lap ? empty('Kasi belum membuat laporan bulan ini.', `${k.nama_orang} mengisi laporan dari aplikasi Absensi, menu Laporan Kasi.`)
      : `<details class="kj-lap"${lap.status === 'dikirim' ? ' open' : ''}><summary>Laporan ${esc(bulanLabel(st.bulan))} · ${esc(STATUS_LAP[lap.status])} · diperbarui ${esc(new Date(lap.diubah_pada).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }))}</summary>${laporanBaca(lap.data)}</details>
        <form class="kj-tinjau-f" data-tinjau="${esc(k.bidang)}"><h3 class="kj-h">Tinjauan pimpinan</h3>
          <div class="kj-chips" role="radiogroup" aria-label="Penilaian">${['H', 'K', 'M'].map((s) => `<label class="kj-chip${lap.tinjauan?.nilai === s ? ' on' : ''}"><input type="radio" name="nilai" value="${s}"${lap.tinjauan?.nilai === s ? ' checked' : ''}>${hkm(s)} ${esc(STATUS_HKM[s])}</label>`).join('')}</div>
          <label class="ns-field">Catatan untuk Kasi<textarea name="catatan" rows="3" maxlength="1500">${esc(lap.tinjauan?.catatan || '')}</textarea></label>
          <div class="kj-aksi">${lap.status === 'ditinjau' ? `<button type="button" class="ns-btn" data-act="kasi-buka" data-bidang="${esc(k.bidang)}">Buka kembali untuk diperbaiki</button>` : ''}<button type="submit" name="aksi" value="simpan" class="ns-btn">Simpan catatan</button><button type="submit" name="aksi" value="selesai" class="ns-btn primary">Tandai sudah ditinjau</button></div></form>`;
    return `<section class="kj-kasi-blok" id="kasi-${esc(k.bidang)}">${kartuKasi(k)}<section class="ns-card">${isi}</section></section>`;
  }).join('');
}

/* ================= Unit ================= */
function viewUnit() {
  // Hanya kartu koordinator per unit; rincian musyrif/ah dibuka lewat "Lihat musyrif/ah".
  return pilihBulan() + `<div class="kj-grid3">${(st.data.units as any[]).map(kartuUnit).join('')}</div>`;
}
const barisMusyrif = (m: any) => `<tr data-detail="${esc(m.username)}" tabindex="0" role="button" aria-label="Rincian ${esc(m.nama)}"><td><b>${esc(m.nama)}</b><small>${esc([unitLabel(m.unit || ''), m.koordinator ? 'Koordinator' : '', ...(m.kasi || [])].filter(Boolean).join(' · '))}</small></td>
  <td>${nilai(m.skor)}</td><td class="kj-td-bar" data-l="Poin kegiatan">${bilah(m.absensi.persen)}<small>${m.absensi.isi} hari isi${m.absensi.belum ? ` · ${m.absensi.belum} belum` : ''}${m.absensi.tidak ? ` · ${m.absensi.tidak} tidak masuk` : ''}</small></td>
  <td class="kj-td-bar" data-l="Setoran">${bilah(m.setoran.persen)}<small>${m.setoran.santri} santri · ${m.setoran.ziyadah} baris ziyadah</small></td>
  <td class="kj-td-bar" data-l="Yaumiyyah">${bilah(m.yaumiyyah.persen)}<small>${m.yaumiyyah.terisi}/${m.yaumiyyah.santri} santri kamar</small></td><td data-l="SIMKA">${m.simka.catat} dicatat<small>${m.simka.selesai} selesai</small></td></tr>`;

/* ================= Musyrif ================= */
function viewMusyrif() {
  let ms = [...(st.data.musyrif as any[])];
  if (st.unitF) ms = ms.filter((m) => m.unit === st.unitF);
  if (st.cari) { const w = st.cari.toLowerCase(); ms = ms.filter((m) => m.nama.toLowerCase().includes(w)); }
  const key: Record<string, (m: any) => number> = { skor: (m) => m.skor ?? -1, absensi: (m) => m.absensi.persen ?? -1, setoran: (m) => m.setoran.persen ?? -1, yaum: (m) => m.yaumiyyah.persen ?? -1, belum: (m) => -m.absensi.belum };
  ms.sort((a, b) => key[st.urut](a) - key[st.urut](b));
  return `${pilihBulan()}<div class="ns-filters"><label class="ns-field">Cari nama<input type="search" data-act="cari" value="${esc(st.cari)}" placeholder="Ketik nama"></label>
    <label class="ns-field">Unit<select data-act="unitF"><option value="">Semua unit</option>${(st.data.units as any[]).map((u) => `<option value="${esc(u.unit)}"${st.unitF === u.unit ? ' selected' : ''}>${esc(unitLabel(u.unit))}</option>`).join('')}</select></label>
    <label class="ns-field">Urutkan (terendah dulu)<select data-act="urut">${[['skor', 'Skor'], ['absensi', 'Poin kegiatan'], ['setoran', 'Setoran'], ['yaum', 'Yaumiyyah'], ['belum', 'Absensi belum diisi']].map(([k, l]) => `<option value="${k}"${st.urut === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="kj-bar-atas"><span class="ns-muted">${ms.length} musyrif/ah</span><button class="ns-btn sm" data-act="csv-musyrif">${icon(I.down)}Unduh CSV</button></div>
    <div class="ns-table-wrap"><table class="ns-table kj-tab-m"><thead><tr><th>Musyrif/ah</th><th>Skor</th><th>Poin kegiatan</th><th>Setoran</th><th>Yaumiyyah</th><th>SIMKA</th></tr></thead><tbody>${ms.map(barisMusyrif).join('')}</tbody></table></div>`;
}
async function muatDetail(u: string) {
  st.detailU = u; st.detail = { loading: true }; st.view = 'detail'; render(); scrollTo({ top: 0 });
  try { st.detail = await api('mon-musyrif', { bulan: st.bulan, username: u }); } catch (e: any) { st.detail = { err: e.message }; }
  render();
}
function kalender(bulan: string, absensi: any[]) {
  const by = new Map(absensi.map((e) => [e.tanggal, e]));
  const n = new Date(Date.UTC(+bulan.slice(0, 4), +bulan.slice(5, 7), 0)).getUTCDate();
  const awal = new Date(Date.UTC(+bulan.slice(0, 4), +bulan.slice(5, 7) - 1, 1)).getUTCDay();
  const w = new Date(Date.now() + 7 * 3600e3); const hari = w.toISOString().slice(11, 16) >= '14:30' ? w.toISOString().slice(0, 10) : new Date(w.getTime() - 864e5).toISOString().slice(0, 10); // hari tugas berjalan (belum selesai)
  let sel = Array.from({ length: awal }, () => '<span class="kj-kal-k"></span>').join('');
  for (let d = 1; d <= n; d++) {
    const t = `${bulan}-${String(d).padStart(2, '0')}`, e = by.get(t);
    const cls = e ? (e.hadir ? nada((e.poin / e.poin_maks) * 100) : 'tm') : t >= hari || t < (st.data?.berlaku || '') ? 'nanti' : 'kosong';
    sel += `<span class="kj-kal-h ${cls}" title="${esc(tanggalLabel(t))}: ${e ? (e.hadir ? `${e.poin}/${e.poin_maks} poin` : 'Tidak masuk · ' + e.alasan) : t >= hari || t < (st.data?.berlaku || '') ? '' : 'belum mengisi'}"><b>${d}</b>${e ? `<small>${e.hadir ? e.poin : 'TM'}</small>` : ''}</span>`;
  }
  return `<div class="kj-kal" role="img" aria-label="Kalender absensi ${esc(bulanLabel(bulan))}">${['Ahd', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((h) => `<span class="kj-kal-hd">${h}</span>`).join('')}${sel}</div>
    <p class="kj-leg"><span class="baik"></span>≥85% poin <span class="cukup"></span>70–84% <span class="kurang"></span>&lt;70% <span class="tm"></span>Tidak masuk <span class="kosong"></span>Belum mengisi</p>`;
}
function viewDetail() {
  const D = st.detail;
  if (!D || D.loading) return loading();
  if (D.err) return empty('Rincian belum dapat dimuat.', D.err);
  const m = D.ringkas;
  const keg = D.pengaturan.kegiatan as any[];
  const hadir = (D.absensi as any[]).filter((e) => e.hadir);
  const perKeg = keg.map((k) => ({ ...k, n: hadir.filter((e) => e.kegiatan[k.k]).length }));
  return `<p class="kj-balik"><a href="#musyrif" data-nav="musyrif">${icon(I.back, 16)}Semua musyrif/ah</a></p>
    <div class="kj-aksi-kecil kj-wa-atas"><button class="ns-btn sm kj-wa-btn" data-wa="musyrif:${esc(m.username)}">${icon(I2.wa, 16)}Pengingat WA</button></div>
    <section class="ns-hero kj-hero"><p class="ns-eyebrow">${esc(unitLabel(m.unit || ''))}${m.koordinator ? ' · Koordinator unit' : ''}${m.kasi.length ? ' · ' + esc(m.kasi.join(', ')) : ''}</p><h2>${esc(m.nama)}</h2>
      <div class="ns-kpi"><div><strong>${persen(m.skor)}</strong><span>Skor ${esc(bulanLabel(st.bulan))}</span></div><div><strong>${persen(m.absensi.persen)}</strong><span>Poin kegiatan · ${m.absensi.isi} hari isi</span></div>
      <div><strong>${persen(m.setoran.persen)}</strong><span>Setoran ${m.setoran.santri} santri</span></div><div><strong>${persen(m.yaumiyyah.persen)}</strong><span>Yaumiyyah ${m.yaumiyyah.terisi}/${m.yaumiyyah.santri}</span></div><div><strong>${m.simka.catat}</strong><span>Pelanggaran dicatat</span></div><div><strong>${m.absensi.lembur}</strong><span>Jam lembur</span></div></div></section>
    ${pilihBulan()}${st.data.resmi ? '' : ketPenyesuaian(st.data.berlaku)}
    <div class="kj-grid2"><section class="ns-card"><h3 class="kj-h">Kalender absensi</h3>${kalender(st.bulan, D.absensi)}</section>
      <section class="ns-card"><h3 class="kj-h">Pelaksanaan kegiatan harian <small>${hadir.length} hari masuk</small></h3><ul class="kj-ind">${perKeg.map((k) => `<li><span>${esc(k.l)}</span>${bilah(hadir.length ? (k.n / hadir.length) * 100 : null)}</li>`).join('')}</ul></section></div>
    <div class="kj-grid2"><section class="ns-card"><h3 class="kj-h">Tren poin kegiatan <small>6 bulan</small></h3>${(D.tren as any[]).length ? `<ul class="kj-ind">${(D.tren as any[]).map((t) => `<li><span>${esc(bulanLabel(t.bulan))}<small>${t.isi} hari isi</small></span>${bilah(t.persen)}</li>`).join('')}</ul>` : '<p class="ns-muted">Belum ada data.</p>'}</section>
      <section class="ns-card"><h3 class="kj-h">Catatan tindak lanjut</h3>${formCatatan(m.username)}${daftarCatatan(D.catatan)}</section></div>
    <section class="ns-card"><h3 class="kj-h">Absensi ${esc(bulanLabel(st.bulan))} <small>pimpinan dapat mengoreksi</small></h3>
      <div class="kj-aksi-kecil"><button class="ns-btn sm" data-act="koreksi" data-u="${esc(m.username)}" data-t="">+ Isi/koreksi tanggal lain</button></div>
      ${(D.absensi as any[]).length ? `<div class="ns-table-wrap"><table class="ns-table"><thead><tr><th>Tanggal</th><th>Kehadiran</th><th>Poin</th><th>Lembur</th><th></th></tr></thead><tbody>${(D.absensi as any[]).map((e) => `<tr><td>${esc(tanggalLabel(e.tanggal))}</td><td>${e.hadir ? `Masuk ${jam(e.mulai)}–${jam(e.selesai)}` : 'Tidak masuk · ' + esc(e.alasan)}${e.catatan ? `<small>${esc(e.catatan)}</small>` : ''}</td><td>${e.hadir ? `${e.poin}/${e.poin_maks}` : '–'}</td><td>${e.lembur_jam || '–'}</td><td><button class="ns-btn sm ghost" data-act="koreksi" data-u="${esc(m.username)}" data-t="${esc(e.tanggal)}">Koreksi</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="ns-muted">Belum ada absensi.</p>'}</section>
    ${st.koreksi ? dialogKoreksi() : ''}`;
}

/* ================= Absensi ================= */
async function muatAbsHarian() {
  st.absHarian = { loading: true }; render();
  try { st.absHarian = await api('absen-harian', { tanggal: st.absTgl }); } catch (e: any) { st.absHarian = { err: e.message }; }
  render();
}
function viewAbsensi() {
  const h = st.absHarian; if (!h) setTimeout(muatAbsHarian);
  const ms = st.data.musyrif as any[];
  const harian = !h || h.loading ? loading() : h.err ? `<p class="ns-err">${esc(h.err)}</p>` : (() => {
    const d = h.daftar as any[]; const isi = d.filter((x) => x.entri);
    return `<p class="kj-mini"><b>${isi.length}</b> dari ${d.length} sudah mengisi · ${isi.filter((x) => x.entri.hadir).length} masuk · ${isi.filter((x) => !x.entri.hadir).length} tidak masuk</p>
      <ul class="kj-orang kj-orang-2">${d.map((x) => `<li><a href="#detail" data-detail="${esc(x.username)}" class="kj-orang-n"><b>${esc(x.nama)}</b><small>${esc(unitLabel(x.unit || ''))}</small></a>${x.entri ? (x.entri.hadir ? `<span class="kj-skor ${nada((x.entri.poin / x.entri.poin_maks) * 100)}">${x.entri.poin}<small>/${x.entri.poin_maks}</small></span>` : `<span class="ns-pill b">${esc(x.entri.alasan)}</span>`) : `<button class="ns-btn sm ghost" data-act="koreksi" data-u="${esc(x.username)}" data-t="${esc(st.absTgl)}">Isi</button>`}</li>`).join('')}</ul>`;
  })();
  return `${pilihBulan()}${st.data.resmi ? '' : ketPenyesuaian(st.data.berlaku)}<section class="ns-card"><div class="kj-bar-atas"><h3 class="kj-h">Isian per hari tugas</h3><label class="ns-field kj-inline">Tanggal<input type="date" data-act="abs-tgl" value="${esc(st.absTgl)}" max="${hariIniWIB()}"></label></div>${harian}</section>
    <section class="ns-card"><div class="kj-bar-atas"><h3 class="kj-h">Rekap ${esc(bulanLabel(st.bulan))}</h3><button class="ns-btn sm" data-act="csv-absen">${icon(I.down)}Unduh CSV untuk SDM</button></div>
    <div class="ns-table-wrap"><table class="ns-table"><thead><tr><th>Musyrif/ah</th><th>Terisi</th><th>Masuk</th><th>Tidak masuk</th><th>Poin kegiatan</th><th>Lembur</th></tr></thead><tbody>
    ${ms.map((m) => `<tr data-detail="${esc(m.username)}" tabindex="0" role="button"><td><b>${esc(m.nama)}</b><small>${esc(unitLabel(m.unit || ''))}</small></td><td>${m.absensi.isi}${m.absensi.belum ? `<small>${m.absensi.belum} belum</small>` : ''}</td><td>${m.absensi.hadir}</td><td>${m.absensi.tidak}${m.absensi.tidak ? `<small>${esc(Object.entries(m.absensi.alasan || {}).map(([k, n]) => `${k} ${n}`).join(', '))}</small>` : ''}</td><td class="kj-td-bar">${bilah(m.absensi.persen)}</td><td>${m.absensi.lembur || '–'}</td></tr>`).join('')}</tbody></table></div></section>
    ${st.koreksi ? dialogKoreksi() : ''}`;
}
function dialogKoreksi() {
  const k = st.koreksi, keg = k.keg as any[], non = k.non as any[], e = k.e || {};
  const nama = (st.data.musyrif as any[]).find((m) => m.username === k.u)?.nama || k.u;
  return `<div class="ns-modal" role="dialog" aria-modal="true" aria-labelledby="kj-kor-j"><form class="ns-modal-box kj-kor" id="kj-koreksi"><header><div><b id="kj-kor-j">Isi / koreksi absensi</b><small>${esc(nama)}</small></div><button type="button" class="ns-icon" data-act="tutup-koreksi" aria-label="Tutup">${icon(I.x)}</button></header>
    <div class="ns-modal-body"><p class="ns-muted kj-ket" id="kj-kor-ket">Tanggal = hari tugas (mulai 14.30 tanggal itu sampai 14.30 esok harinya).</p><label class="ns-field">Hari tugas<input type="date" name="tanggal" aria-describedby="kj-kor-ket" value="${esc(k.t || hariIniWIB())}" max="${hariIniWIB()}" required></label>
      <label class="ns-field">Kehadiran<select name="hadir"><option value="1"${e.hadir !== false ? ' selected' : ''}>Masuk kerja</option><option value="0"${e.hadir === false ? ' selected' : ''}>Tidak masuk kerja</option></select></label>
      <label class="ns-field">Alasan (bila tidak masuk)<input name="alasan" value="${esc(e.alasan || '')}" maxlength="200" placeholder="Libur, Sakit, Izin, Cuti, …"></label>
      <div class="kj-2"><label class="ns-field">Mulai<input type="time" name="mulai" value="${esc(e.mulai || '14:30')}"></label><label class="ns-field">Selesai<input type="time" name="selesai" value="${esc(e.selesai || '07:30')}"></label></div>
      <fieldset class="kj-fs"><legend>Kegiatan harian</legend>${keg.map((x) => `<label class="kj-cek-l"><input type="checkbox" name="k_${esc(x.k)}"${e.kegiatan?.[x.k] ? ' checked' : ''}> ${esc(x.l)} <small>${x.p} poin</small></label>`).join('')}</fieldset>
      <fieldset class="kj-fs"><legend>Kegiatan nonharian</legend>${non.map((x) => `<label class="kj-cek-l"><input type="checkbox" name="n_${esc(x.k)}"${e.nonharian?.[x.k] ? ' checked' : ''}> ${esc(x.l)}</label>`).join('')}</fieldset>
      <label class="ns-field">Catatan koreksi<input name="catatan" value="${esc(e.catatan || '')}" maxlength="500"></label></div>
    <footer>${k.e ? `<button type="button" class="ns-btn ghost" data-act="hapus-absen">Hapus</button>` : ''}<button type="button" class="ns-btn" data-act="tutup-koreksi">Batal</button><button type="submit" class="ns-btn primary">Simpan</button></footer></form></div>`;
}
async function bukaKoreksi(u: string, t: string) {
  let e: any = null;
  const kegNon = st.detail?.pengaturan || st.set?.pengaturan;
  let keg = kegNon?.kegiatan, non = kegNon?.nonharian;
  if (!keg) { try { const r = await api('absen-rekap', { bulan: st.bulan }); keg = r.pengaturan.kegiatan; non = r.pengaturan.nonharian; } catch (x: any) { return toast(x.message, 'err'); } }
  if (t) { try { const r = await api('absen-riwayat', { bulan: t.slice(0, 7), username: u }); e = (r.entri as any[]).find((x) => x.tanggal === t) || null; } catch { /* abaikan */ } }
  st.koreksi = { u, t, e, keg, non: non || [] }; render();
  $<HTMLInputElement>('#kj-koreksi [name=tanggal]')?.focus();
}
async function simpanKoreksi(f: HTMLFormElement) {
  const k = st.koreksi, v = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value;
  const ck = (n: string) => !!(f.elements.namedItem(n) as HTMLInputElement | null)?.checked;
  const hadir = v('hadir') === '1';
  const body = { username: k.u, tanggal: v('tanggal'), hadir, alasan: v('alasan'), mulai: v('mulai'), selesai: v('selesai'), catatan: v('catatan'),
    kegiatan: Object.fromEntries((k.keg as any[]).map((x) => [x.k, ck('k_' + x.k)])), nonharian: Object.fromEntries((k.non as any[]).map((x) => [x.k, ck('n_' + x.k)])) };
  try { await api('absen-simpan', body); toast('Absensi tersimpan.'); st.koreksi = null; await segarkan(); }
  catch (e: any) { toast(e.message, 'err'); }
}
async function segarkan() {
  const v = st.view, u = st.detailU;
  st.absHarian = null; await muat();
  if (v === 'detail' && u) await muatDetail(u); else { st.view = v; render(); }
}

/* ================= Pengingat WhatsApp ================= */
// Seperti pesan otomatis Monitoring Mutabaah Tahfidz: pesan disusun dari data yang belum tuntas, lalu dibuka di WhatsApp
// (wa.me) ke nomor dari direktori musyrif/ah. Pimpinan dapat menyunting pesan dan nomor sebelum mengirim.
const AWAL = () => location.origin + '/';
const salamNama = (nama: string) => `Assalamu'alaikum warahmatullahi wabarakatuh, ${nama}.`;
const PENUTUP = 'Jazakumullahu khairan.\n\n— Pimpinan Kepesantrenan';
const nomorWa = (n: string) => String(n || '').replace(/\D/g, '').replace(/^0/, '62');
let catTerbuka: any[] | null = null;
async function muatCatTerbuka() { try { catTerbuka = (await api('catatan-list', { status: 'terbuka' })).catatan; } catch { catTerbuka = []; } }
const catUntuk = (sasaran: string) => (catTerbuka || []).filter((c) => c.sasaran === sasaran);
const daftarNama = (xs: any[], f: (m: any) => string, maks = 10) => xs.slice(0, maks).map((m) => `   - ${m.nama.replace(/^Ust(h)?\.?\s*/i, '')}${f(m)}`).join('\n') + (xs.length > maks ? `\n   - dan ${xs.length - maks} lainnya` : '');

/** Butir pekerjaan yang belum tuntas untuk Kasi / Koordinator / Musyrif (dipakai pesan & daftar pengingat). */
function tugasKasi(k: any) {
  const out: string[] = []; const lap = k.laporan;
  if (!lap) out.push(`Laporan Kinerja Bulanan ${bulanLabel(st.bulan)} belum dibuat. Mohon diisi melalui aplikasi Absensi, menu Laporan Kasi.`);
  else if (lap.status === 'draf') out.push(`Laporan Kinerja Bulanan ${bulanLabel(st.bulan)} masih berupa draf dan belum dikirim ke pimpinan.`);
  for (const i of k.indikator as any[]) if (i.satuan === '%' && i.nilai != null && i.nilai < 70 && (st.data.resmi || !/poin kegiatan/i.test(i.label))) out.push(`${i.label} baru ${persen(i.nilai)}${i.ket ? ` (${i.ket})` : ''}.`);
  if (lap?.tinjauan?.catatan && lap.status !== 'ditinjau') out.push(`Tindak lanjuti catatan pimpinan pada laporan: "${lap.tinjauan.catatan.slice(0, 200)}".`);
  for (const c of catUntuk('kasi:' + k.bidang)) out.push(`Catatan pimpinan: ${c.isi.slice(0, 200)}`);
  return out;
}
function tugasUnit(u: any) {
  const ms = (st.data.musyrif as any[]).filter((m) => m.unit === u.unit), out: string[] = [];
  const setoran = ms.filter((m) => m.setoran.persen != null && m.setoran.persen < 100).sort((a, b) => a.setoran.persen - b.setoran.persen);
  if (setoran.length) out.push(`Setoran pekanan Mutabaah Tahfidz belum lengkap (unit ${persen(u.setoran.persen)}):\n${daftarNama(setoran, (m) => ` (${persen(m.setoran.persen)})`)}`);
  const yaum = ms.filter((m) => m.yaumiyyah.santri && (m.yaumiyyah.persen ?? 0) < 100).sort((a, b) => (a.yaumiyyah.persen ?? 0) - (b.yaumiyyah.persen ?? 0));
  if (yaum.length) out.push(`Isian Mutabaah Yaumiyyah ${bulanLabel(st.bulan)} belum lengkap (unit ${persen(u.yaumiyyah.persen)}):\n${daftarNama(yaum, (m) => ` (${m.yaumiyyah.terisi}/${m.yaumiyyah.santri} santri)`)}`);
  if (u.simka.kasus - u.simka.selesai > 0) out.push(`${u.simka.kasus - u.simka.selesai} kasus SIMKA bulan ini belum selesai ditindaklanjuti.`);
  if (st.data.resmi) { const ab = ms.filter((m) => m.absensi.belum > 0).sort((a, b) => b.absensi.belum - a.absensi.belum); if (ab.length) out.push(`Absensi musyrif/ah belum diisi:\n${daftarNama(ab, (m) => ` (${m.absensi.belum} hari)`)}`); }
  for (const c of catUntuk('unit:' + u.unit)) out.push(`Catatan pimpinan: ${c.isi.slice(0, 200)}`);
  return out;
}
function tugasMusyrif(m: any) {
  const out: string[] = [];
  if (m.setoran.persen != null && m.setoran.persen < 100) out.push(`Setoran pekanan halaqah baru ${persen(m.setoran.persen)} terisi (${m.setoran.santri} santri).`);
  if (m.yaumiyyah.santri && (m.yaumiyyah.persen ?? 0) < 100) out.push(`Isian Mutabaah Yaumiyyah santri kamar ${m.yaumiyyah.terisi}/${m.yaumiyyah.santri}.`);
  if (st.data.resmi && m.absensi.belum) out.push(`Absensi kerja belum diisi ${m.absensi.belum} hari.`);
  for (const c of catUntuk(m.username)) out.push(`Catatan pimpinan: ${c.isi.slice(0, 200)}`);
  return out;
}
const bernomor = (xs: string[]) => xs.map((x, i) => `${i + 1}. ${x}`).join('\n\n');
function pesan(kind: string, id: string) {
  const periode = bulanLabel(st.bulan);
  if (kind === 'kasi') {
    const k = (st.data.kasi as any[]).find((x) => x.bidang === id); const t = tugasKasi(k);
    return { ke: [{ username: k.username, nama: k.nama_orang, wa: k.wa }], judul: k.nama,
      teks: `${salamNama(k.nama_orang)}\n\n${t.length ? `Afwan, mengingatkan tugas ${k.nama} untuk periode ${periode} yang perlu segera ditindaklanjuti:\n\n${bernomor(t)}` : `Jazakumullahu khairan, tugas ${k.nama} periode ${periode} sudah berjalan baik. Mohon terus dikawal.`}\n\nAplikasi Kepesantrenan: ${AWAL()}\n\n${PENUTUP}` };
  }
  if (kind === 'unit') {
    const u = (st.data.units as any[]).find((x) => x.unit === id); const t = tugasUnit(u);
    return { ke: u.koordinator, judul: 'Koordinator ' + unitLabel(u.unit),
      teks: `${salamNama(u.koordinator.map((k: any) => k.nama).join(' dan '))}\n\n${t.length ? `Afwan, mengingatkan pekerjaan Koordinator ${unitLabel(u.unit)} periode ${periode} yang belum tuntas:\n\n${bernomor(t)}\n\nMohon dikawal dan ditindaklanjuti bersama musyrif/ah unit.` : `Jazakumullahu khairan, kinerja unit ${unitLabel(u.unit)} periode ${periode} sudah baik. Mohon terus dikawal.`}\n\nPantau melalui aplikasi Kepesantrenan: ${AWAL()}\n\n${PENUTUP}` };
  }
  const m = (st.data.musyrif as any[]).find((x) => x.username === id); const t = tugasMusyrif(m);
  return { ke: [{ username: m.username, nama: m.nama, wa: m.wa }], judul: m.nama,
    teks: `${salamNama(m.nama)}\n\n${t.length ? `Afwan, mengingatkan hal yang perlu dilengkapi periode ${periode}:\n\n${bernomor(t)}` : `Jazakumullahu khairan atas kinerja periode ${periode}.`}\n\nAplikasi Kepesantrenan: ${AWAL()}\n\n${PENUTUP}` };
}
async function bukaWa(ref: string) {
  const [kind, id] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
  if (!catTerbuka) await muatCatTerbuka();
  st.wa = { ref, ...pesan(kind, id) }; render();
  $<HTMLTextAreaElement>('#kj-wa-teks')?.focus();
}
function dialogWa() {
  const w = st.wa;
  return `<div class="ns-modal" role="dialog" aria-modal="true" aria-labelledby="kj-wa-j"><div class="ns-modal-box kj-kor"><header><div><b id="kj-wa-j">Pengingat WhatsApp</b><small>${esc(w.judul)} · ${esc(bulanLabel(st.bulan))}</small></div><button type="button" class="ns-icon" data-act="tutup-wa" aria-label="Tutup">${icon(I.x)}</button></header>
    <div class="ns-modal-body">${(w.ke as any[]).map((k, i) => `<div class="kj-wa-ke"><label class="ns-field">Kepada: ${esc(k.nama)}<input inputmode="tel" data-wa-nomor="${i}" value="${esc(k.wa || '')}" placeholder="Nomor WhatsApp, mis. 0812…"></label>
        <div class="kj-wa-aks"><button class="ns-btn primary kj-wa-kirim" data-act="kirim-wa" data-i="${i}">${icon(I2.wa, 18)}Kirim ke ${esc(k.nama.replace(/^Ust(h)?\.?\s*/i, '').split(',')[0])}</button><button class="ns-btn sm ghost" data-act="simpan-nomor" data-i="${i}">Simpan nomor</button></div>${k.wa ? '' : '<small class="kj-wa-kosong">Nomor belum ada di direktori. Isi lalu simpan agar dipakai seterusnya.</small>'}</div>`).join('')}
      <label class="ns-field">Isi pesan (dapat disunting)<textarea id="kj-wa-teks" rows="14">${esc(w.teks)}</textarea></label></div>
    <footer><button class="ns-btn" data-act="salin-wa">Salin pesan</button><button class="ns-btn" data-act="tutup-wa">Tutup</button></footer></div></div>`;
}
function viewPengingat() {
  if (!catTerbuka) { setTimeout(async () => { await muatCatTerbuka(); render(); }); return pilihBulan() + loading(); }
  const baris = (ref: string, nama: string, siapa: string, wa: string, t: string[]) => `<li><div class="kj-orang-n"><b>${esc(nama)}</b><small>${esc(siapa)}${wa ? '' : ' · <span class="kj-wa-kosong">nomor belum ada</span>'}</small>${t.length ? `<small class="kj-wa-ring"><b>${t.length} hal:</b> ${esc(t.map((x) => { const y = x.split('\n')[0].replace(/:$/, ''); return y.length > 60 ? y.slice(0, 57) + '…' : y; }).join(' · '))}</small>` : '<small class="kj-wa-ok">Tidak ada tunggakan</small>'}</div><button class="ns-btn sm${t.length ? ' primary' : ''} kj-wa-btn" data-wa="${esc(ref)}">${icon(I2.wa, 16)}${t.length ? 'Kirim' : 'Apresiasi'}</button></li>`;
  return `${pilihBulan()}<p class="ns-muted kj-ket">Pesan disusun otomatis dari data ${esc(bulanLabel(st.bulan))}: laporan Kasi, setoran pekanan, isian Yaumiyyah, kasus SIMKA${st.data.resmi ? ', absensi' : ''}, dan catatan pimpinan yang masih terbuka. Ketuk Kirim untuk membuka WhatsApp dengan pesan siap kirim; pesan masih dapat disunting.</p>
    <section class="ns-card"><h3 class="kj-h">Kasi</h3><ul class="kj-orang">${(st.data.kasi as any[]).filter((k) => k.username).map((k) => baris('kasi:' + k.bidang, k.nama_orang, k.nama, k.wa, tugasKasi(k))).join('')}</ul></section>
    <section class="ns-card"><h3 class="kj-h">Koordinator unit</h3><ul class="kj-orang">${(st.data.units as any[]).filter((u) => u.koordinator.length).map((u) => baris('unit:' + u.unit, u.koordinator.map((k: any) => k.nama).join(', '), 'Koordinator ' + unitLabel(u.unit), u.koordinator.every((k: any) => k.wa) ? 'ada' : '', tugasUnit(u))).join('')}</ul></section>`;
}

/* ================= Catatan ================= */
function formCatatan(sasaran: string) {
  return `<form class="kj-cat-f" data-catatan="${esc(sasaran)}"><label class="ns-field">Catatan baru<textarea name="isi" rows="2" maxlength="1500" placeholder="Temuan, arahan, atau tindak lanjut" required></textarea></label><div class="kj-aksi"><button class="ns-btn sm primary" type="submit">Tambah catatan</button></div></form>`;
}
function namaSasaran(s: string) {
  if (s.startsWith('unit:')) return 'Unit ' + unitLabel(s.slice(5));
  if (s.startsWith('kasi:')) return (st.data?.kasi as any[] || []).find((k) => k.bidang === s.slice(5))?.nama || s;
  return (st.data?.musyrif as any[] || []).find((m) => m.username === s)?.nama || s;
}
function daftarCatatan(xs: any[]) {
  if (!xs?.length) return '<p class="ns-muted">Belum ada catatan.</p>';
  return `<ul class="kj-cat">${xs.map((c) => `<li class="${esc(c.status)}"><div><b>${esc(namaSasaran(c.sasaran))}</b><small>${esc(bulanLabel(c.periode))} · ${esc(c.dibuat_oleh)} · ${esc(new Date(c.dibuat_pada).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }))}</small><p class="kj-pre">${esc(c.isi)}</p>${c.tindak_lanjut ? `<p class="kj-pre kj-tl"><b>Tindak lanjut:</b> ${esc(c.tindak_lanjut)}</p>` : ''}</div>
    <div class="kj-cat-aksi"><button class="ns-btn sm${c.status === 'selesai' ? '' : ' primary'}" data-act="cat-status" data-id="${esc(c.id)}">${c.status === 'selesai' ? 'Buka lagi' : 'Selesai'}</button><button class="ns-btn sm ghost" data-act="cat-tl" data-id="${esc(c.id)}">Tindak lanjut</button><button class="ns-icon" data-act="cat-hapus" data-id="${esc(c.id)}" aria-label="Hapus catatan">${icon(I.x, 16)}</button></div></li>`).join('')}</ul>`;
}
async function muatCatatan() {
  st.catatan = { loading: true }; render();
  try { st.catatan = await api('catatan-list', { status: st.catF }); } catch (e: any) { st.catatan = { err: e.message }; }
  render();
}
function viewCatatan() {
  const c = st.catatan; if (!c) setTimeout(muatCatatan);
  const sasaran = [...(st.data.kasi as any[]).map((k) => [`kasi:${k.bidang}`, k.nama]), ...(st.data.units as any[]).map((u) => [`unit:${u.unit}`, 'Unit ' + unitLabel(u.unit)]), ...(st.data.musyrif as any[]).map((m) => [m.username, m.nama])];
  return `<section class="ns-card"><form class="kj-cat-f" data-catatan=""><div class="kj-2"><label class="ns-field">Untuk<select name="sasaran" required><option value="">Pilih Kasi, unit, atau musyrif/ah</option>${sasaran.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>
    <label class="ns-field">Periode<input type="month" name="periode" value="${esc(st.bulan)}"></label></div><label class="ns-field">Catatan<textarea name="isi" rows="2" maxlength="1500" required></textarea></label><div class="kj-aksi"><button class="ns-btn primary" type="submit">Tambah catatan</button></div></form></section>
    <div class="ns-seg kj-seg" role="tablist">${[['terbuka', 'Terbuka'], ['selesai', 'Selesai'], ['', 'Semua']].map(([k, l]) => `<button role="tab" data-catf="${k}" aria-selected="${st.catF === k}">${l}</button>`).join('')}</div>
    <section class="ns-card">${!c || c.loading ? loading() : c.err ? `<p class="ns-err">${esc(c.err)}</p>` : daftarCatatan(c.catatan)}</section>`;
}

/* ================= Pengaturan ================= */
async function muatSet() {
  st.set = { loading: true }; render();
  try { const r = await api('pengaturan-get'); st.set = { ...r, pengaturan: r.pengaturan }; } catch (e: any) { st.set = { err: e.message }; }
  render();
}
function viewPengaturan() {
  const s = st.set; if (!s) setTimeout(muatSet);
  if (!s || s.loading) return loading();
  if (s.err) return empty('Pengaturan belum dapat dimuat.', s.err);
  const p = s.pengaturan, akun = s.akun as any[];
  const opsiAkun = (sel: string) => `<option value="">— belum ditetapkan —</option>${akun.map((a) => `<option value="${esc(a.username)}"${a.username === sel ? ' selected' : ''}>${esc(a.nama)} (${esc(a.username)})</option>`).join('')}`;
  return `<section class="ns-card"><h3 class="kj-h">Kasi</h3><p class="ns-muted kj-ket">Akun Kasi dapat mengisi Laporan Kinerja Bulanan bidangnya dari aplikasi Absensi.</p>
    <form data-set="kasi">${(p.kasi as any[]).map((k, i) => `<div class="kj-2"><label class="ns-field">Jabatan<input name="nama_${i}" value="${esc(k.nama)}" maxlength="80"><input type="hidden" name="bidang_${i}" value="${esc(k.bidang)}"></label><label class="ns-field">Akun<select name="username_${i}">${opsiAkun(k.username)}</select></label></div>`).join('')}
    <div class="kj-aksi"><button class="ns-btn primary" type="submit">Simpan Kasi</button></div></form></section>
    <section class="ns-card"><h3 class="kj-h">Hari tugas & pengingat</h3><form data-set="jendela"><div class="kj-2"><label class="ns-field">Pergantian hari tugas (mulai kerja)<input type="time" name="batas" value="${esc(p.jendela.batas || '14:30')}"></label><label class="ns-field">Pengingat isi absensi (selesai kerja)<input type="time" name="pengingat" value="${esc(p.jendela.pengingat || '07:30')}"></label></div>
      <label class="ns-field">Absensi resmi berlaku sejak<input type="date" name="berlaku" value="${esc(p.jendela.berlaku || '')}"></label><p class="ns-muted kj-ket">Sebelum tanggal ini absensi tetap dapat diisi sebagai penyesuaian, tetapi tidak dihitung dalam rekap resmi dan skor. Jam pengingat mengikuti jadwal server (07.30 WIB); hubungi pengelola bila ingin mengubahnya.</p><div class="kj-aksi"><button class="ns-btn primary" type="submit">Simpan</button></div></form></section>
    <section class="ns-card"><h3 class="kj-h">Kegiatan harian & poin</h3><p class="ns-muted kj-ket">Total poin maksimal: <b>${(p.kegiatan as any[]).reduce((t, k) => t + Number(k.p), 0)}</b>. Mengubah poin berlaku untuk isian berikutnya; isian lama tetap dengan poinnya.</p>
      <form data-set="kegiatan">${(p.kegiatan as any[]).map((k, i) => `<div class="kj-keg-row"><input type="hidden" name="k_${i}" value="${esc(k.k)}"><label class="ns-field kj-grow">Kegiatan<input name="l_${i}" value="${esc(k.l)}" maxlength="160"></label><label class="ns-field kj-poin-f">Poin<input type="number" name="p_${i}" value="${k.p}" min="0" max="10"></label></div>`).join('')}
      <div class="kj-aksi"><button class="ns-btn primary" type="submit">Simpan kegiatan</button></div></form></section>
    <section class="ns-card"><h3 class="kj-h">Akun monitoring</h3><p class="ns-muted kj-ket">Hanya akun ini yang dapat membuka aplikasi Monitoring Kinerja. Akun Anda tidak dapat dihapus dari daftar.</p>
      <form data-set="monitor"><label class="ns-field">Username (pisahkan dengan koma)<input name="monitor" value="${esc((p.monitor as string[]).join(', '))}"></label><div class="kj-aksi"><button class="ns-btn primary" type="submit">Simpan</button></div></form></section>`;
}
async function simpanSet(f: HTMLFormElement) {
  const key = f.dataset.set!, fd = new FormData(f); let value: any;
  if (key === 'kasi') value = (st.set.pengaturan.kasi as any[]).map((_k, i) => ({ bidang: fd.get('bidang_' + i), nama: fd.get('nama_' + i), username: fd.get('username_' + i) }));
  if (key === 'jendela') value = { batas: fd.get('batas'), pengingat: fd.get('pengingat'), berlaku: fd.get('berlaku') };
  if (key === 'kegiatan') value = (st.set.pengaturan.kegiatan as any[]).map((_k, i) => ({ k: fd.get('k_' + i), l: fd.get('l_' + i), p: Number(fd.get('p_' + i)) }));
  if (key === 'monitor') value = String(fd.get('monitor') || '').split(',').map((x) => x.trim()).filter(Boolean);
  try { const r = await api('pengaturan-simpan', { key, value }); st.set.pengaturan = r.pengaturan; toast('Pengaturan tersimpan.'); render(); } catch (e: any) { toast(e.message, 'err'); }
}

/* ================= CSV ================= */
function csvMusyrif() {
  const rows = [['Nama', 'Unit', 'Skor', 'Poin kegiatan %', 'Hari isi absensi', 'Belum isi', 'Tidak masuk', 'Lembur (jam)', 'Santri halaqah', 'Setoran terisi %', 'Ziyadah (baris)', 'Santri kamar', 'Yaumiyyah terisi %', 'Pelanggaran dicatat', 'Pelanggaran selesai'],
    ...(st.data.musyrif as any[]).map((m) => [m.nama, unitLabel(m.unit || ''), m.skor ?? '', m.absensi.persen ?? '', m.absensi.isi, m.absensi.belum, m.absensi.tidak, m.absensi.lembur, m.setoran.santri, m.setoran.persen ?? '', m.setoran.ziyadah, m.yaumiyyah.santri, m.yaumiyyah.persen ?? '', m.simka.catat, m.simka.selesai])];
  download(`Monitoring Kinerja Musyrif ${bulanLabel(st.bulan)}.csv`, csvOf(rows));
}
function csvAbsen() {
  const n = new Date(Date.UTC(+st.bulan.slice(0, 4), +st.bulan.slice(5, 7), 0)).getUTCDate();
  const hari = Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0'));
  const rows = [['Nama', 'Unit', 'Hari terisi', 'Belum mengisi', 'Masuk kerja', 'Tidak masuk', 'Alasan', 'Poin kegiatan %', 'Jam lembur', ...hari.map((h) => 'Tgl ' + h)],
    ...(st.data.musyrif as any[]).map((m) => [m.nama, unitLabel(m.unit || ''), m.absensi.isi, m.absensi.belum, m.absensi.hadir, m.absensi.tidak, Object.entries(m.absensi.alasan || {}).map(([k, x]) => `${k} ${x}`).join(', '), m.absensi.persen ?? '', m.absensi.lembur, ...hari.map((h) => (m.absensi.hari?.[h] === 'x' ? 'TM' : m.absensi.hari?.[h] ?? ''))])];
  download(`${st.data.resmi ? '' : 'PENYESUAIAN (bukan resmi) - '}Rekap Absensi Musyrif ${bulanLabel(st.bulan)}.csv`, csvOf(rows));
}

/* ================= Peristiwa ================= */
function pindah(v: string) { st.view = v; if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); render(); scrollTo({ top: 0 }); }
document.addEventListener('click', async (ev) => {
  const t = ev.target as HTMLElement;
  const det = t.closest<HTMLElement>('[data-detail]'); if (det) { ev.preventDefault(); history.replaceState(null, '', '#detail'); return void muatDetail(det.dataset.detail!); }
  const n = t.closest<HTMLElement>('[data-nav]'); if (n) { ev.preventDefault(); if (n.dataset.unit !== undefined) st.unitF = n.dataset.unit; const kasi = n.dataset.kasi; pindah(n.dataset.nav!); if (kasi) setTimeout(() => document.getElementById('kasi-' + kasi)?.scrollIntoView({ behavior: 'smooth' }), 50); return; }
  if (t.closest('[data-act=back]')) { pindah('musyrif'); return; }
  const b = t.closest<HTMLElement>('[data-bulan]'); if (b && !b.hasAttribute('disabled')) { st.bulan = geserBulan(st.bulan, +b.dataset.bulan!); st.kasiLap = {}; catTerbuka = null; st.absHarian = null; const v = st.view, u = st.detailU; await muat(); if (v === 'detail' && u) await muatDetail(u); return; }
  const waB = t.closest<HTMLElement>('[data-wa]'); if (waB) { ev.preventDefault(); return void bukaWa(waB.dataset.wa!); }
  const cf = t.closest<HTMLElement>('[data-catf]'); if (cf) { st.catF = cf.dataset.catf!; st.catatan = null; render(); return; }
  const a = t.closest<HTMLElement>('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'tutup-wa') { st.wa = null; render(); return; }
  if (act === 'salin-wa') { const tx = $<HTMLTextAreaElement>('#kj-wa-teks')!.value; try { await navigator.clipboard.writeText(tx); toast('Pesan disalin.'); } catch { $<HTMLTextAreaElement>('#kj-wa-teks')!.select(); document.execCommand('copy'); toast('Pesan disalin.'); } return; }
  if (act === 'kirim-wa' || act === 'simpan-nomor') {
    const i = +a.dataset.i!, k = st.wa.ke[i], n = nomorWa($<HTMLInputElement>(`[data-wa-nomor="${i}"]`)!.value);
    st.wa.teks = $<HTMLTextAreaElement>('#kj-wa-teks')!.value;
    if (act === 'simpan-nomor' || (n && n !== k.wa)) {
      try { await api('pengaturan-simpan', { key: 'wa', value: { username: k.username, nomor: n } }); k.wa = n; for (const x of [...(st.data.kasi || []), ...(st.data.musyrif || []), ...(st.data.units || []).flatMap((u: any) => u.koordinator)]) if (x.username === k.username) x.wa = n; if (act === 'simpan-nomor') { toast('Nomor disimpan.'); render(); return; } }
      catch (e: any) { toast(e.message, 'err'); return; }
    }
    if (!n) return toast('Isi nomor WhatsApp terlebih dahulu.', 'err');
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(st.wa.teks)}`, '_blank', 'noopener');
    return;
  }
  if (act === 'csv-musyrif') return csvMusyrif();
  if (act === 'csv-absen') return csvAbsen();
  if (act === 'koreksi') return void bukaKoreksi(a.dataset.u!, a.dataset.t || '');
  if (act === 'tutup-koreksi') { st.koreksi = null; render(); return; }
  if (act === 'hapus-absen') { const k = st.koreksi; if (!confirm('Hapus absensi tanggal ini?')) return; try { await api('absen-hapus', { username: k.u, tanggal: k.t }); toast('Absensi dihapus.'); st.koreksi = null; await segarkan(); } catch (e: any) { toast(e.message, 'err'); } return; }
  if (act === 'kasi-buka') { try { await api('kasi-buka', { bidang: a.dataset.bidang, periode: st.bulan }); toast('Laporan dibuka kembali untuk Kasi.'); delete st.kasiLap[a.dataset.bidang!]; await muat(); } catch (e: any) { toast(e.message, 'err'); } return; }
  if (act === 'cat-status' || act === 'cat-tl' || act === 'cat-hapus') {
    const id = a.dataset.id!; const semua = [...((st.catatan?.catatan as any[]) || []), ...((st.detail?.catatan as any[]) || [])]; const c = semua.find((x) => x.id === id); if (!c) return;
    try {
      if (act === 'cat-hapus') { if (!confirm('Hapus catatan ini?')) return; await api('catatan-hapus', { id }); }
      else if (act === 'cat-tl') { const tl = prompt('Tindak lanjut:', c.tindak_lanjut || ''); if (tl === null) return; await api('catatan-simpan', { ...c, tindak_lanjut: tl }); }
      else await api('catatan-simpan', { ...c, status: c.status === 'selesai' ? 'terbuka' : 'selesai' });
      toast('Catatan diperbarui.'); st.catatan = null; if (st.view === 'detail') await muatDetail(st.detailU); else render();
    } catch (e: any) { toast(e.message, 'err'); }
  }
});
document.addEventListener('keydown', (ev) => { const tr = (ev.target as HTMLElement).closest<HTMLElement>('tr[data-detail]'); if (tr && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); tr.click(); } if (ev.key === 'Escape' && st.koreksi) { st.koreksi = null; render(); } if (ev.key === 'Escape' && st.wa) { st.wa = null; render(); } });
document.addEventListener('input', (ev) => { const t = ev.target as HTMLInputElement; if (t.dataset.act === 'cari') { st.cari = t.value; const pos = t.selectionStart; render(); const el = $<HTMLInputElement>('[data-act=cari]'); el?.focus(); el?.setSelectionRange(pos, pos); } });
document.addEventListener('change', (ev) => {
  const t = ev.target as HTMLInputElement;
  if (t.dataset.act === 'unitF') { st.unitF = t.value; render(); }
  if (t.dataset.act === 'urut') { st.urut = t.value; render(); }
  if (t.dataset.act === 'abs-tgl') { st.absTgl = t.value || hariIniWIB(); st.absHarian = null; render(); }
  if (t.name === 'nilai') { t.closest('.kj-chips')?.querySelectorAll('.kj-chip').forEach((c) => c.classList.toggle('on', c.contains(t))); }
});
document.addEventListener('submit', async (ev) => {
  const f = ev.target as HTMLFormElement; ev.preventDefault();
  if (f.id === 'kj-koreksi') return void simpanKoreksi(f);
  if (f.dataset.set) return void simpanSet(f);
  if (f.dataset.tinjau !== undefined) {
    const fd = new FormData(f), selesai = (ev as SubmitEvent).submitter?.getAttribute('value') === 'selesai';
    try { const r = await api('kasi-tinjau', { bidang: f.dataset.tinjau, periode: st.bulan, nilai: fd.get('nilai') || '', catatan: fd.get('catatan') || '', selesai }); st.kasiLap[f.dataset.tinjau!].laporan = r.laporan; toast(selesai ? 'Laporan ditandai sudah ditinjau.' : 'Catatan tersimpan.'); await muat(); } catch (e: any) { toast(e.message, 'err'); }
    return;
  }
  if (f.dataset.catatan !== undefined) {
    const fd = new FormData(f); const sasaran = f.dataset.catatan || String(fd.get('sasaran') || '');
    if (!sasaran) return toast('Pilih sasaran catatan.', 'err');
    try { await api('catatan-simpan', { sasaran, periode: String(fd.get('periode') || st.bulan), isi: fd.get('isi') }); toast('Catatan ditambahkan.'); f.reset(); st.catatan = null; if (st.view === 'detail') await muatDetail(st.detailU); else { st.data.catatan_terbuka++; render(); } } catch (e: any) { toast(e.message, 'err'); }
  }
});
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== st.view && v !== 'detail') pindah(v); });

(async () => {
  try { const u = JSON.parse(localStorage.getItem('mut_user') || '{}'); st.user = { nama: u.nama || 'Pimpinan' }; } catch { st.user = { nama: 'Pimpinan' }; }
  if (st.view === 'detail') st.view = 'musyrif';
  await muat();
})();
