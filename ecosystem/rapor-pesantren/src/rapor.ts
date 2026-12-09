import { BAGIAN, itemsFor, predikatAngka, makna, jenjang, Santri, INDIKATOR_AKHLAK } from './kurikulum';
import { hurufAkhlakJumlah } from '../../shared/skala';
import { CAP, TTD_KABID, KABID } from '../../shared/pengesahan';

export type Ctx = { ta: string; sem: number; kamar: any; settings: any; logo: string; paper: 'A4' | 'F4' };
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const tanggalID = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return isNaN(+d) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Nilai efektif sebuah butir: isian musyrif > saran otomatis (Yaumiyyah / Ujian Praktik / Hadis).
export function nilaiButir(bagian: string, k: string, data: any, auto: any): { v: string | number | null; auto: boolean } {
  const isi = data?.[bagian]?.[k];
  if (isi !== undefined && isi !== null && isi !== '') return { v: isi, auto: false };
  if (bagian === 'ibadah' && auto?.yaumiyyah?.skor?.[k] != null) return { v: predikatAngka(auto.yaumiyyah.skor[k]), auto: true };
  if (bagian === 'praktik' && auto?.praktik?.nilai?.[k] != null) return { v: Number(auto.praktik.nilai[k]), auto: true };
  if (bagian === 'akhlak') { const j = jumlahAkhlak(data, k); if (j.jumlah != null) return { v: hurufAkhlakJumlah(j.jumlah), auto: true }; }
  if (bagian === 'hadis' && k === 'nilai' && auto?.hadis?.rata != null) return { v: Math.round(Number(auto.hadis.rata)), auto: true };
  if (bagian === 'hadis' && k === 'jumlah' && auto?.hadis?.hafal != null) return { v: auto.hadis.hafal, auto: true };
  return { v: null, auto: false };
}

// Jumlah skor indikator (1–4) satu aspek akhlak. Panduan revisi: keempat indikator WAJIB diberi skor;
// bila belum lengkap, jumlah = null (predikat belum dapat ditetapkan).
export function jumlahAkhlak(data: any, aspek: string): { jumlah: number | null; terisi: number; total: number } {
  const ind = INDIKATOR_AKHLAK[aspek] || [];
  const n = ind.map((_, i) => data?.akhlak_skor?.[`${aspek}_${i + 1}`]).filter((v) => typeof v === 'number' && v >= 1 && v <= 4) as number[];
  return { jumlah: n.length === ind.length && ind.length ? n.reduce((a, b) => a + b, 0) : null, terisi: n.length, total: ind.length };
}

/** Angka Arab-Hindi (٠١٢٣٤٥٦٧٨٩) untuk nilai di rapor; koma desimal → ٫. */
export const angkaArab = (x: any) => String(x).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]).replace(/,(?=[٠-٩])/g, '٫');
/** Taqdir (predikat) berbahasa Arab — skala sama: 90–100 · 80–89 · 70–79 · < 70. */
export const TAQDIR: Record<string, { ar: string; lat: string; id: string }> = {
  A: { ar: 'مُمْتَاز', lat: 'Mumtaz', id: 'Sangat baik / Istimewa' },
  'B+': { ar: 'جَيِّدٌ جِدًّا', lat: 'Jayyid Jiddan', id: 'Baik sekali' },
  B: { ar: 'جَيِّدٌ', lat: 'Jayyid', id: 'Baik' },
  C: { ar: 'مَقْبُولٌ', lat: 'Maqbul', id: 'Cukup / perlu pembinaan' },
};
/** Jumlah hadis dalam bahasa Arab dengan bentuk ma'dud yang sesuai: ١ حديث, ٢ حديثان, 3–10 أحاديث, 11–99 حديثًا, 100+ حديث. */
export function hadisAr(n: number | string) {
  const x = Math.round(Number(n)); const a = angkaArab(x); const r = x % 100;
  if (x === 1) return `${a} حَدِيثٌ`;
  if (x === 2) return `${a} حَدِيثَانِ`;
  if (x >= 3 && x <= 10) return `${a} أَحَادِيثَ`;
  if (r >= 11 && r <= 99) return `${a} حَدِيثًا`;
  return `${a} حَدِيثٍ`;
}
const taqdirTeks = (h: string) => (TAQDIR[h] ? TAQDIR[h].ar : '');
/** Target hafalan Hadis Arbain kumulatif per kelas & semester, per jenjang:
 *  SMP (ketetapan 9 Des 2026, total 25): 7 → 5/10, 8 → 15/20, 9 → 25/25 · SMA/MA (8 Des 2026): 10 → 10/20, 11 → 30/42, 12 → 42.
 *  Dapat diubah di Pengaturan (umum.hadis_target_smt["7-1"], …). */
export const HADIS_TARGET_SMT: Record<string, number> = {
  '7-1': 5, '7-2': 10, '8-1': 15, '8-2': 20, '9-1': 25, '9-2': 25,
  '10-1': 10, '10-2': 20, '11-1': 30, '11-2': 42, '12-1': 42, '12-2': 42,
};
export function targetHadis(tingkat: any, sem: number, settings: any) {
  const k = `${String(tingkat ?? '').trim()}-${sem === 2 ? 2 : 1}`;
  const v = Number(settings?.umum?.hadis_target_smt?.[k]);
  return Number.isFinite(v) && v > 0 ? Math.min(42, v) : HADIS_TARGET_SMT[k] || 0;
}
/** Jumlah hadis hafal (setoran Mutabaah; isian lama "jumlah" hanya cadangan). */
export const jumlahHadis = (data: any, auto: any) => (auto?.hadis?.hafal != null ? Number(auto.hadis.hafal) : Number(data?.hadis?.jumlah) || 0);
export function keterangan(bagian: string, v: any, s: Santri, settings: any, extra?: { data?: any; auto?: any; sem?: number }) {
  if (bagian === 'hadis') {
    // Keterangan hadis: jumlah hadis yang disetorkan / target semester ini (Arab), mis. ١٥/٢٠ حديثًا.
    const target = targetHadis(s.tingkat, extra?.sem || 1, settings);
    const j = jumlahHadis(extra?.data, extra?.auto);
    return target ? `${angkaArab(j)}/${hadisAr(target)}` : hadisAr(j);
  }
  if (v == null || v === '') return '';
  const kkm = Number(settings?.umum?.kkm) || 75;
  // Nilai angka & predikat huruf: keterangan memakai taqdir Arab (Mumtaz · Jayyid Jiddan · Jayyid · Maqbul).
  void kkm; void makna;
  if (typeof v === 'number') return taqdirTeks(predikatAngka(v));
  return taqdirTeks(String(v)) || makna[String(v)] || '';
}

export function kelengkapan(s: Santri, data: any, auto: any, kur: any) {
  let isi = 0, total = 0;
  for (const b of BAGIAN) {
    const items = b.key === 'hadis' ? [{ k: 'nilai' }] : itemsFor(b.key, s, kur);
    for (const it of items) { total++; if (nilaiButir(b.key, it.k, data, auto).v != null) isi++; }
  }
  return { isi, total, pct: total ? Math.round((isi / total) * 100) : 0 };
}

/** Keterangan: bagian Arab ditandai lang/dir agar huruf tersambung & arah benar. */
const ketHTML = (s: string) => !/[A-Za-z]/.test(s) && /[\u0600-\u06FF]/.test(s) ? `<bdi class="rp-ar" lang="ar" dir="rtl">${esc(s)}</bdi>` : esc(s).replace(/([\u0600-\u06FF][\u0600-\u06FF\u064B-\u0652\s]*[\u0600-\u06FF\u064B-\u0652])/g, '<bdi class="rp-ar" lang="ar" dir="rtl">$1</bdi>').replace(/\(target ([٠-٩]+)\)/g, '(target <bdi dir="ltr">$1</bdi>)');
const fmt = (v: any) => (v == null || v === '' ? '' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',')) : String(v));

export function raporHTML(s: Santri, data: any, auto: any, c: Ctx, editable = false) {
  const u = c.settings?.umum || {};
  const kur = c.settings?.kurikulum || {};
  const sekolah = u.sekolah?.[jenjang(s)] || '';
  const kamar = `${s.tingkat}${c.kamar?.nama ? ' / ' + c.kamar.nama : ''}`;
  const cell = (b: string, k: string) => {
    const { v, auto: a } = nilaiButir(b, k, data, auto);
    const text = typeof v === 'number' ? angkaArab(fmt(v)) : fmt(v);
    const isi = esc(text);
    return `<td class="rp-nilai${a ? ' rp-auto' : ''}"${editable ? ` data-edit="${b}.${k}" tabindex="0" role="button" aria-label="Ubah nilai"` : ''}>${isi || (editable ? '<span class="rp-kosong">isi</span>' : '')}</td><td class="rp-ket">${ketHTML(keterangan(b, v, s, c.settings, { data, auto, sem: c.sem }))}</td>`;
  };
  let rows = '';
  for (const b of BAGIAN) {
    if (b.key === 'hadis') {
      rows += `<tr class="rp-bag"><td class="rp-no">${b.kode}</td><td>${esc(b.judul)}</td><td class="rp-ar" dir="rtl" lang="ar">${b.ar}</td>${cell('hadis', 'nilai')}</tr>`;
      continue;
    }
    const items = itemsFor(b.key, s, kur);
    if (!items.length && b.key === 'pidato') continue; // tidak ada penilaian pidato untuk santri ini
    rows += `<tr class="rp-bag"><td class="rp-no">${b.kode}</td><td>${esc(b.judul)}</td><td class="rp-ar" dir="rtl" lang="ar">${b.ar}</td><td></td><td></td></tr>`;
    items.forEach((it, i) => {
      rows += `<tr><td></td><td class="rp-item">${i + 1}. ${esc(it.id)}</td><td class="rp-ar" dir="rtl" lang="ar">${esc(it.ar)}</td>${cell(b.key, it.k)}</tr>`;
    });
    if (!items.length) rows += `<tr><td></td><td class="rp-item rp-kosong" colspan="4">Belum ada materi untuk kelas ini</td></tr>`;
  }
  const catatan = data?.catatan || '';
  const tgl = tanggalID(u.tanggal) || '…………………';
  return `<article class="rp-page rp-${c.paper}" data-santri="${esc(s.id)}">
  <header class="rp-head"><img src="${c.logo}" alt="" class="rp-logo"><div><h1>${esc(u.judul || 'RAPOR SANTRI')}</h1><h2>${esc(u.sub || '')}</h2><p class="rp-ar rp-arhead" dir="rtl" lang="ar">كشف نتائج الطالب في المعهد</p></div></header>
  <table class="rp-id"><tr><td>Nama Peserta Didik</td><td>: <b>${esc(s.nama)}</b></td><td>Tahun Pelajaran</td><td>: ${esc(c.ta)}</td></tr>
  <tr><td>Sekolah</td><td>: ${esc(sekolah)}</td><td>Semester</td><td>: ${c.sem === 1 ? 'Ganjil' : 'Genap'}</td></tr>
  <tr><td>Kamar Asrama</td><td>: ${esc(c.kamar?.nama || '-')}</td><td>Kelas</td><td>: ${esc(kamar.split(' / ')[0])}</td></tr></table>
  <table class="rp-tab"><thead><tr><th class="rp-no">No</th><th colspan="2">Kurikulum Pesantren <span class="rp-ar" lang="ar">المنهج</span></th><th>Nilai</th><th>Keterangan</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="rp-skala"><b>Taqdir:</b> <bdi class="rp-ar rp-taqdir" dir="rtl" lang="ar">التقدير: ${[['A', '90', '100'], ['B+', '80', '89'], ['B', '70', '79'], ['C', '', '70']].map(([h, a, z]) => `${TAQDIR[h].ar} (${a ? `${angkaArab(a)}–${angkaArab(z)}` : `أقل من ${angkaArab(z)}`})`).join('، ')}</bdi>. KKM <bdi dir="ltr">${angkaArab(esc(u.kkm || 75))}</bdi>.</p>
  <section class="rp-catatan"${editable ? ' data-edit="catatan" tabindex="0" role="button" aria-label="Ubah catatan"' : ''}><b>Catatan Wali Kamar</b><p>${esc(catatan) || (editable ? '<span class="rp-kosong">Tulis catatan…</span>' : '&nbsp;')}</p></section>
  <footer class="rp-ttd"><div><p>&nbsp;</p><p>Orang Tua/Wali</p><p class="rp-nama">……………………………</p></div>
  <div><p>${esc(u.tempat || '')}, ${esc(tgl)}</p><p>Wali Kamar</p><p class="rp-nama">${esc(s.wali_nama || c.kamar?.wali_nama || '……………………………')}</p></div>
  <div class="rp-kabid"><p>Mengetahui,</p><p>${esc(u.kabid_jabatan || KABID.jabatan)}</p><div class="rp-sah"><img class="rp-cap" src="${CAP}" alt=""><img class="rp-ttdimg" src="${TTD_KABID}" alt=""></div><p class="rp-nama rp-nama-sah">${esc(u.kabid_nama || KABID.nama)}</p></div></footer>
</article>`;
}

// Satu sumber gaya untuk layar, cetak, dan PDF (dipakai juga di dalam foreignObject).
export const RAPOR_CSS = `
.rp-page{box-sizing:border-box;width:210mm;height:297mm;padding:12mm 15mm 11mm;background:#fff;color:#14231a;font-family:NurisJakarta,"Plus Jakarta Sans",system-ui,sans-serif;font-size:var(--rp-fs,10pt);line-height:1.3;display:flex;flex-direction:column;overflow:hidden}
.rp-page.rp-F4{height:330mm}
.rp-page *{box-sizing:border-box}
.rp-ar{font-family:"Amiri","Noto Naskh Arabic","Geeza Pro","Segoe UI","Arial",sans-serif;font-size:1.22em;line-height:1.2;text-align:right;direction:rtl}
.rp-head{display:flex;align-items:center;gap:12px;border-bottom:2.5px solid #0d4a28;padding-bottom:.6em;margin-bottom:.8em}
.rp-logo{width:54px;height:54px;object-fit:contain}
.rp-head h1{margin:0;font-size:1.55em;letter-spacing:.02em;color:#082e1a}
.rp-head h2{margin:2px 0 0;font-size:1.05em;font-weight:600;color:#0d4a28}
.rp-arhead{margin:1px 0 0;text-align:left;direction:rtl;font-size:1.05em;color:#0d4a28}
.rp-id{width:100%;border-collapse:collapse;margin-bottom:.8em;font-size:.95em}
.rp-id td{padding:1px 4px;vertical-align:top}.rp-id td:nth-child(1),.rp-id td:nth-child(3){white-space:nowrap;color:#3c4d43;width:1%}
.rp-tab{width:100%;border-collapse:collapse;font-size:.95em}
.rp-tab th{background:#0d4a28;color:#fff;font-weight:700;padding:.4em .55em;text-align:left;border:1px solid #0d4a28}
.rp-tab th .rp-ar{color:#fff;margin-inline-start:6px}
.rp-tab td{border:1px solid #c9d6cd;padding:.26em .55em;vertical-align:middle}
.rp-tab .rp-no{width:28px;text-align:center}
.rp-bag td{background:#e6f1e9;font-weight:700;color:#082e1a}
.rp-item{padding-left:1em!important}
.rp-tab td.rp-ar{width:33%}
.rp-nilai{width:62px;text-align:center;font-weight:700}
.rp-ket{width:118px;font-size:.88em;color:#3c4d43;font-weight:500}
.rp-catatan{margin-top:.7em;border:1px solid #c9d6cd;border-radius:6px;padding:.45em .7em;min-height:3.6em;font-size:.95em}
.rp-catatan p{margin:2px 0 0;white-space:pre-wrap}
.rp-ttd{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;grid-template-areas:"ortu wali" "kabid kabid";gap:2px 20px;font-size:.95em;text-align:center;padding-top:.8em}
.rp-ttd>div:nth-child(1){grid-area:ortu}.rp-ttd>div:nth-child(2){grid-area:wali}.rp-kabid{grid-area:kabid;margin-top:.4em}
.rp-ttd p{margin:0}.rp-nama{margin-top:3.6em!important;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.rp-kabid .rp-nama{margin-top:3.2em!important}
.rp-kosong{color:#9aa9a0;font-weight:400;font-style:italic}
.rp-skala{margin:.35em 0 0;font-size:.8em;color:#3c4d43}
/* Cap & tanda tangan ukuran lazim rapor (cap ±32 mm, tanda tangan ±28 mm); boleh menimpa teks jabatan & nama seperti tinta asli. */
.rp-sah{position:relative;height:18mm;width:64mm;margin:0 auto}
.rp-cap{position:absolute;left:4mm;top:-7mm;width:32mm;height:32mm;object-fit:contain;opacity:.9;mix-blend-mode:multiply;z-index:1}
.rp-ttdimg{position:absolute;left:24mm;top:-8mm;width:28mm;height:31.5mm;object-fit:contain;mix-blend-mode:multiply;z-index:2}
.rp-kabid .rp-nama-sah{margin-top:.2em!important}
`;

export const pageSize = (paper: 'A4' | 'F4') => (paper === 'F4' ? { w: 210, h: 330 } : { w: 210, h: 297 });

// Muatkan isi ke satu halaman: kecilkan huruf bertahap (10pt → 7,6pt) bila isi melebihi tinggi kertas.
export function fitPage(el: HTMLElement) {
  let fs = 10; el.style.setProperty('--rp-fs', fs + 'pt');
  while (el.scrollHeight > el.clientHeight + 1 && fs > 7.6) { fs = Math.round((fs - 0.2) * 10) / 10; el.style.setProperty('--rp-fs', fs + 'pt'); }
}
