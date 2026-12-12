// Bersama untuk Absensi Musyrif/ah & Monitoring Kinerja (12 Des 2026).
import { apiOf, esc } from '../../shared/ui';

export const API_BASE: string = (window as any).KINERJA_API || 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/kinerja/';
export const api = apiOf(API_BASE);

const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const hariIniWIB = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
export const bulanLabel = (b: string) => `${BLN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`;
export const tanggalLabel = (t: string, panjang = true) => {
  const d = new Date(t + 'T00:00:00Z');
  return `${panjang ? HARI[d.getUTCDay()] + ', ' : ''}${d.getUTCDate()} ${BLN[d.getUTCMonth()]}${panjang ? ' ' + d.getUTCFullYear() : ''}`;
};
export const hariSingkat = (t: string) => HARI[new Date(t + 'T00:00:00Z').getUTCDay()].slice(0, 3);
export function geserBulan(b: string, n: number) {
  const d = new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
export const jam = (j: string | null) => (j ? j.replace(':', '.') : '–');
export const angka = (n: number | null | undefined, d = 1) => (n == null ? '–' : (Math.round(n * 10 ** d) / 10 ** d).toString().replace('.', ','));
export const persen = (n: number | null | undefined) => (n == null ? '–' : angka(n, n >= 99.95 || n === Math.round(n) ? 0 : 1) + '%');
/** Kelas warna nilai persen: baik ≥85, cukup ≥70, kurang <70. */
export const nada = (n: number | null | undefined) => (n == null ? 'x' : n >= 85 ? 'baik' : n >= 70 ? 'cukup' : 'kurang');

export function pemilihBulan(bulan: string, maks = hariIniWIB().slice(0, 7)) {
  return `<div class="kj-bulan" role="group" aria-label="Pilih bulan">
    <button type="button" class="ns-icon" data-bulan="-1" aria-label="Bulan sebelumnya"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg></button>
    <b>${esc(bulanLabel(bulan))}</b>
    <button type="button" class="ns-icon" data-bulan="1" aria-label="Bulan berikutnya"${bulan >= maks ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div>`;
}
/** Bilah persen kecil dengan angka. */
export const bilah = (n: number | null | undefined, label = '') => `<span class="kj-bar ${nada(n)}" title="${esc(label)}"><span style="width:${Math.max(0, Math.min(100, n ?? 0))}%"></span></span><b class="kj-bar-n">${persen(n)}</b>`;
export const STATUS_HKM: Record<string, string> = { H: 'Hijau · sesuai target', K: 'Kuning · perlu koreksi', M: 'Merah · butuh keputusan' };
export const hkm = (s: string) => (s ? `<span class="kj-hkm ${esc(s)}" title="${esc(STATUS_HKM[s] || '')}">${esc(s)}</span>` : '<span class="kj-hkm">–</span>');

/** Bagian laporan kinerja bulanan Kasi (Formulir Laporan Kinerja Bulanan, Direktorat Pendidikan — Bidang Kepesantrenan). */
export const BAGIAN_LAPORAN = [
  { k: 'prioritas', judul: 'A. Prioritas dan keselarasan strategis', ket: 'Maksimal 3 prioritas.', maks: 3, kol: [['prioritas', 'Prioritas'], ['kaitan', 'Kaitan visi-misi / SKL'], ['indikator', 'Indikator keberhasilan']] },
  { k: 'evaluasi', judul: 'B. Evaluasi capaian bulan ini', ket: 'Status: H = Hijau (sesuai target), K = Kuning (perlu koreksi), M = Merah (terancam / butuh keputusan).', maks: 15, kol: [['program', 'Program / indikator'], ['target', 'Target'], ['realisasi', 'Realisasi'], ['status', 'Status'], ['bukti', 'Bukti / catatan']] },
  { k: 'masalah', judul: 'C. Masalah / sharing lintas bidang', ket: '', maks: 10, kol: [['masalah', 'Masalah / fakta'], ['dampak', 'Dampak / akar masalah'], ['bidang', 'Bidang terkait'], ['usulan', 'Usulan / keputusan']] },
  { k: 'rencana', judul: 'D. Rencana dan komitmen bulan depan', ket: '', maks: 10, kol: [['target', 'Target / tindakan'], ['pic', 'PIC'], ['tenggat', 'Tenggat'], ['ukuran', 'Ukuran selesai']] },
  { k: 'dukungan', judul: 'E. Dukungan / keputusan pimpinan', ket: 'Prioritas: Tinggi / Sedang / Rendah.', maks: 8, kol: [['keputusan', 'Keputusan / dukungan yang diminta'], ['pihak', 'Pihak diperlukan'], ['prioritas', 'Prioritas']] },
] as const;

/** Tampilan baca laporan Kasi (dipakai Monitoring & ringkasan setelah dikirim). */
export function laporanBaca(d: any) {
  if (!d) return '<p class="ns-muted">Belum ada isi.</p>';
  const tabel = (b: (typeof BAGIAN_LAPORAN)[number]) => {
    const rows = (d[b.k] || []) as any[];
    return `<section class="kj-lap-sec"><h3>${esc(b.judul)}</h3>${rows.length ? `<div class="ns-table-wrap"><table class="ns-table kj-lap-tab"><thead><tr>${b.kol.map(([, l]) => `<th>${esc(l)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${b.kol.map(([k]) => `<td>${k === 'status' ? hkm(r[k]) : esc(r[k] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="ns-muted">Tidak diisi.</p>'}</section>`;
  };
  return `${d.fokus ? `<p class="kj-lap-fokus"><b>Fokus peran:</b> ${esc(d.fokus)}</p>` : ''}${BAGIAN_LAPORAN.map(tabel).join('')}
    ${d.ringkasan ? `<section class="kj-lap-sec"><h3>Ringkasan lisan</h3><p class="kj-pre">${esc(d.ringkasan)}</p></section>` : ''}`;
}
export const STATUS_LAP: Record<string, string> = { draf: 'Draf', dikirim: 'Dikirim, menunggu tinjauan', ditinjau: 'Sudah ditinjau' };

/** Pemberitahuan masa penyesuaian (sebelum absensi resmi berlaku semester depan). */
export const ketPenyesuaian = (berlaku: string) => `<div class="kj-uji" role="note"><b>Masa penyesuaian</b><span>Absensi di aplikasi mulai diberlakukan dan dihitung resmi pada semester depan (mulai ${esc(tanggalLabel(berlaku))}). Isian semester ini hanya untuk penyesuaian dan tidak masuk rekap resmi.</span></div>`;
