import { BAGIAN, itemsFor, predikatAngka, makna, jenjang, Santri, INDIKATOR_AKHLAK } from './kurikulum';
import { hurufAkhlakJumlah } from '../../shared/skala';
import { CAP, TTD_KABID, KABID, namaKabid, tanpaSebutan } from '../../shared/pengesahan';

export type Ctx = { ta: string; sem: number; kamar: any; settings: any; logo: string; paper: 'A4' | 'F4' };
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const tanggalID = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return isNaN(+d) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

/** Tanggal TTD rapor per jenjang (14 Des 2026): SMP 18 Des 2026, SMA/MA 19 Des 2026 (Semester Ganjil 2026/2027).
 *  Dapat diubah di Pengaturan (umum.tanggal_smp / umum.tanggal_sma); semester lain memakai "Tanggal rapor" umum. */
export const TANGGAL_JENJANG: Record<string, { smp: string; sma: string }> = { '2026/2027-1': { smp: '2026-12-18', sma: '2026-12-19' } };
export function tanggalRapor(s: Santri, u: any, ta: string, sem: number) {
  const smp = jenjang(s) === 'SMP', bawaan = TANGGAL_JENJANG[`${ta}-${sem}`];
  return (smp ? u?.tanggal_smp : u?.tanggal_sma) || (bawaan ? (smp ? bawaan.smp : bawaan.sma) : '') || u?.tanggal || '';
}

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
/** Judul Arab rapor (15 Des 2026) — istilah akademik umum di dunia Arab; dipilih di Pengaturan (umum.judul_ar). */
export const JUDUL_AR = ['كشف التقديرات', 'السّجلّ الأكاديمي'];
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

/** Catatan wali kamar otomatis (14 Des 2026), dipakai bila catatan belum diisi (isian wali kamar tidak pernah diganti):
 *  1 kalimat kekuatan (rerata bidang tertinggi) + 1 kalimat yang perlu ditingkatkan (bidang < 80, hafalan hadis < target). */
export const angkaNilai = (v: any) => (typeof v === 'number' ? v : ({ A: 95, 'B+': 85, B: 75, C: 65 } as Record<string, number>)[String(v)] ?? null);
export function catatanOtomatis(s: Santri, data: any, auto: any, settings: any, sem: number) {
  const kur = settings?.kurikulum || {}, bidang: { judul: string; rata: number }[] = [];
  for (const b of BAGIAN) {
    if (b.key === 'hadis') continue;
    const n = itemsFor(b.key, s, kur).map((it) => angkaNilai(nilaiButir(b.key, it.k, data, auto).v)).filter((x): x is number => x != null);
    if (n.length) bidang.push({ judul: b.judul, rata: n.reduce((a, x) => a + x, 0) / n.length });
  }
  if (!bidang.length) return '';
  const atas = [...bidang].sort((a, b) => b.rata - a.rata)[0];
  const kurang = bidang.filter((x) => x.rata < 80).sort((a, b) => a.rata - b.rata).slice(0, 2).map((x) => x.judul.toLowerCase());
  const target = targetHadis(s.tingkat, sem, settings), hafal = jumlahHadis(data, auto);
  if (target && hafal < target) kurang.push(`hafalan hadis (${hafal}/${target})`);
  const satu = atas.rata >= 80 ? `Alhamdulillah, ananda menunjukkan capaian ${atas.rata >= 90 ? 'sangat baik' : 'baik'}, terutama dalam ${atas.judul.toLowerCase()}.` : 'Ananda sudah berusaha mengikuti program pesantren dengan baik.';
  const dua = kurang.length ? `Perlu ditingkatkan lagi pada ${kurang.length > 1 ? kurang.slice(0, -1).join(', ') + ' dan ' + kurang[kurang.length - 1] : kurang[0]}.` : 'Pertahankan dan terus istiqamah.';
  return `${satu} ${dua}`;
}

/** Ringkasan tanpa nama & tanpa angka untuk bantuan AI catatan wali kamar (26 Des 2026). */
export function ringkasanAI(s: Santri, data: any, auto: any, settings: any, sem: number) {
  const kur = settings?.kurikulum || {}, bidang: { judul: string; kesan: string }[] = [];
  for (const b of BAGIAN) {
    if (b.key === 'hadis') continue;
    const n = itemsFor(b.key, s, kur).map((it) => angkaNilai(nilaiButir(b.key, it.k, data, auto).v)).filter((x): x is number => x != null);
    if (!n.length) continue;
    const r = n.reduce((a, x) => a + x, 0) / n.length;
    bidang.push({ judul: b.judul, kesan: r >= 90 ? 'sangat baik' : r >= 80 ? 'baik' : r >= 70 ? 'cukup' : 'perlu ditingkatkan' });
  }
  return { putri: /akhwat|putri/i.test(s.unit || ''), kelas: String(s.tingkat || ''), bidang, hadis: { hafal: jumlahHadis(data, auto), target: targetHadis(s.tingkat, sem, settings) || 0 } };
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
    const isi = typeof v === 'number' ? `<bdi class="rp-angka" lang="ar">${esc(text)}</bdi>` : esc(text), ket = keterangan(b, v, s, c.settings, { data, auto, sem: c.sem });
    return `<td class="rp-nilai${a ? ' rp-auto' : ''}"${editable ? ` data-edit="${b}.${k}" tabindex="0" role="button" aria-label="Ubah nilai"` : ''}>${isi || (editable ? '<span class="rp-kosong">isi</span>' : '')}</td><td class="rp-ket${/[\u0600-\u06FF]/.test(ket) && !/[A-Za-z]/.test(ket) ? ' rp-ket-ar' : ''}">${ketHTML(ket)}</td>`;
  };
  let rows = '';
  for (const b of BAGIAN) {
    if (b.key === 'hadis') {
      rows += `<tr class="rp-bag"><td class="rp-no">${b.kode}</td><td>${esc(b.judul)}</td><td class="rp-ar" dir="rtl" lang="ar">${b.ar}</td>${cell('hadis', 'nilai')}</tr>`;
      continue;
    }
    const items = itemsFor(b.key, s, kur);
    if (!items.length && b.key === 'pidato') continue; // tidak ada penilaian pidato untuk santri ini
    // Satu nilai pidato: langsung di baris bagian seperti Hadis (15 Des 2026). Dua penilaian (MA Putri) tetap per butir.
    if (b.key === 'pidato' && items.length === 1) {
      rows += `<tr class="rp-bag"><td class="rp-no">${b.kode}</td><td>${esc(b.judul)}</td><td class="rp-ar" dir="rtl" lang="ar">${b.ar}</td>${cell(b.key, items[0].k)}</tr>`;
      continue;
    }
    rows += `<tr class="rp-bag"><td class="rp-no">${b.kode}</td><td>${esc(b.judul)}</td><td class="rp-ar" dir="rtl" lang="ar">${b.ar}</td><td></td><td></td></tr>`;
    items.forEach((it, i) => {
      rows += `<tr><td></td><td class="rp-item">${i + 1}. ${esc(it.id)}</td><td class="rp-ar" dir="rtl" lang="ar">${esc(it.ar)}</td>${cell(b.key, it.k)}</tr>`;
    });
    if (!items.length) rows += `<tr><td></td><td class="rp-item rp-kosong" colspan="4">Belum ada materi untuk kelas ini</td></tr>`;
  }
  const catatanIsi = data?.catatan || '', catatanAuto = catatanIsi ? '' : catatanOtomatis(s, data, auto, c.settings, c.sem), catatan = catatanIsi || catatanAuto;
  const tgl = tanggalID(tanggalRapor(s, u, c.ta, c.sem)) || '…………………';
  return `<article class="rp-page rp-${c.paper}" data-santri="${esc(s.id)}">
  <header class="rp-head"><img src="${c.logo}" alt="" class="rp-logo"><div><h1>${esc(u.judul || 'RAPOR SANTRI')}</h1><h2>${esc(u.sub || '')}</h2><p class="rp-ar rp-arhead" dir="rtl" lang="ar">${esc(JUDUL_AR.includes(u.judul_ar) ? u.judul_ar : JUDUL_AR[0])}</p></div></header>
  <table class="rp-id"><tr><td>Nama Peserta Didik</td><td>: <b>${esc(s.nama)}</b></td><td>Tahun Pelajaran</td><td>: ${esc(c.ta)}</td></tr>
  <tr><td>Sekolah</td><td>: ${esc(sekolah)}</td><td>Semester</td><td>: ${c.sem === 1 ? 'Ganjil' : 'Genap'}</td></tr>
  <tr><td>Kamar Asrama</td><td>: ${esc(c.kamar?.nama || '-')}</td><td>Kelas</td><td>: ${esc(kamar.split(' / ')[0])}</td></tr></table>
  <table class="rp-tab"><thead><tr><th class="rp-no">No</th><th colspan="2">Kurikulum Pesantren <span class="rp-ar" lang="ar">المنهج</span></th><th class="rp-th-c">Nilai</th><th class="rp-th-c">Keterangan</th></tr></thead><tbody>${rows}</tbody></table>
  <!-- RLM (U+200F) di sekitar kurung: Safari/iOS tidak membalik ")" yang menempel pada angka Arab. -->
  <p class="rp-skala rp-ar" dir="rtl" lang="ar"><b>التَّقْدِيرُ:</b> ${[['A', '90', '100'], ['B+', '80', '89'], ['B', '70', '79'], ['C', '', '70']].map(([h, a, z]) => `${TAQDIR[h].ar} \u200F(${a ? `مِنْ ${angkaArab(a)} إِلَى ${angkaArab(z)}` : `أَقَلُّ مِنْ ${angkaArab(z)}`}\u200F)\u200F`).join('، ')}.</p>
  <section class="rp-catatan"${editable ? ' data-edit="catatan" tabindex="0" role="button" aria-label="Ubah catatan"' : ''}><b>Catatan Wali Kamar</b><p${catatanAuto && editable ? ' class="rp-auto"' : ''}>${esc(catatan) || (editable ? '<span class="rp-kosong">Tulis catatan…</span>' : '&nbsp;')}</p></section>
  <footer class="rp-ttd"><div><p>&nbsp;</p><p>Orang Tua/Wali</p><p class="rp-nama">……………………………</p></div>
  <div><p>${esc(u.tempat || '')}, ${esc(tgl)}</p><p>Wali Kamar</p><p class="rp-nama"${editable ? ' data-edit="wali_nama" tabindex="0" role="button" aria-label="Ubah nama wali kamar di rapor"' : ''}>${esc(tanpaSebutan(s.wali_nama || c.kamar?.wali_nama || '') || '……………………………')}</p></div>
  <div class="rp-kabid"><p>Mengetahui,</p><p>${esc(u.kabid_jabatan || KABID.jabatan)}</p><div class="rp-sah"><img class="rp-cap" src="${CAP}" alt=""><img class="rp-ttdimg" src="${TTD_KABID}" alt=""></div><p class="rp-nama rp-nama-sah">${esc(namaKabid(u.kabid_nama || KABID.nama))}</p></div></footer>
</article>`;
}

/** Font Arab Amiri untuk layar & cetak (PDF menanam font sendiri lewat shared/pdf). Lisensi OFL: /fonts/OFL-Amiri.txt. */
// unicode-range: Amiri hanya untuk huruf Arab. Tanda kurung dari Amiri tampil tidak berpasangan di teks RTL
// (kurung tutup tidak dibalik), jadi kurung, angka Latin & tanda baca biasa memakai font cadangan (14 Des 2026).
export const AMIRI_RANGE = 'U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F';
export const FONT_CSS = `@font-face{font-family:NurisAmiri;src:url(/fonts/nuris-amiri-400.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:${AMIRI_RANGE}}
@font-face{font-family:NurisAmiri;src:url(/fonts/nuris-amiri-700.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:${AMIRI_RANGE}}`;

// Satu sumber gaya untuk layar, cetak, dan PDF (dipakai juga di dalam foreignObject).
export const RAPOR_CSS = `
.rp-page{box-sizing:border-box;width:210mm;height:297mm;padding:7mm 9mm 7mm;background:#fff;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:NurisJakarta,"Plus Jakarta Sans",system-ui,sans-serif;font-size:var(--rp-fs,10pt);line-height:1.3;display:flex;flex-direction:column;overflow:hidden}
.rp-page.rp-F4{height:330mm}
/* Safari iPhone membesarkan paragraf panjang (text autosizing) pada pratinjau yang diperkecil → ukuran tetap seperti di kertas. */
.rp-page,.rp-page *{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.rp-page *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.rp-ar{font-family:"NurisAmiri","Amiri","Noto Naskh Arabic","Geeza Pro","Segoe UI","Arial",sans-serif;font-size:1.22em;line-height:1.2;text-align:right;direction:rtl}
.rp-head{display:flex;align-items:center;gap:12px;border-bottom:2.5px solid #0d4a28;padding-bottom:.6em;margin-bottom:.8em}
.rp-logo{width:54px;height:54px;object-fit:contain}
.rp-head h1{margin:0;font-size:1.55em;letter-spacing:.02em;color:#082e1a}
.rp-head h2{margin:2px 0 0;font-size:1.05em;font-weight:600;color:#0d4a28}
.rp-arhead{margin:1px 0 0;text-align:left;direction:rtl;font-size:1.05em;color:#0d4a28}
.rp-id{width:100%;border-collapse:collapse;margin-bottom:.8em;font-size:.95em}
.rp-id td{padding:1px 4px;vertical-align:top;color:#000}.rp-id td:nth-child(1),.rp-id td:nth-child(3){white-space:nowrap;width:1%;font-weight:600}
.rp-tab{width:100%;border-collapse:collapse;font-size:.95em}
.rp-tab th{background:#bcdcc7;color:#000;font-weight:800;padding:.4em .55em;text-align:left;border:1px solid #5f8a6f}
.rp-tab th.rp-th-c,.rp-tab th.rp-no{text-align:center}
.rp-tab th .rp-ar{color:#000;margin-inline-start:6px}
.rp-tab td{border:1px solid #8fae9a;padding:.18em .55em;vertical-align:middle;color:#000;background:#fbfdfb}
.rp-tab tbody tr:not(.rp-bag):nth-child(even) td{background:#eef6f0}
.rp-tab .rp-no{width:28px;text-align:center}
.rp-tab .rp-bag td{background:#d6eadd;font-weight:800;color:#000}
/* Nilai & keterangan di baris bagian (Hadis Arbain) tampil sama seperti baris nilai lainnya (15 Des 2026). */
.rp-tab .rp-bag td.rp-nilai{font-weight:400}.rp-tab .rp-bag td.rp-ket{font-weight:500}
.rp-item{padding-left:1em!important}
.rp-tab td.rp-ar{width:33%}
.rp-nilai{width:62px;text-align:center;font-weight:400}
.rp-nilai .rp-angka{font-family:"NurisAmiri","Amiri","Noto Naskh Arabic","Geeza Pro",serif;font-size:1.25em;line-height:1;font-weight:400}
.rp-ket{width:118px;font-size:.88em;color:#000;font-weight:500;text-align:center}
.rp-ket.rp-ket-ar{text-align:center;direction:rtl}
.rp-tab .rp-ar,.rp-ket .rp-ar{line-height:1.35}
.rp-catatan{margin-top:.7em;border:1px solid #8fae9a;border-radius:6px;padding:.45em .7em;min-height:3.6em;font-size:.95em}
.rp-catatan p{margin:2px 0 0;white-space:pre-wrap}
.rp-ttd{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;grid-template-areas:"ortu wali" "kabid kabid";gap:2px 20px;font-size:.95em;text-align:center;padding-top:.8em}
.rp-ttd>div:nth-child(1){grid-area:ortu}.rp-ttd>div:nth-child(2){grid-area:wali}.rp-kabid{grid-area:kabid;margin-top:.4em}
.rp-ttd p{margin:0}.rp-nama{margin-top:3.6em!important;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.rp-kabid .rp-nama{margin-top:3.2em!important}
.rp-kosong{color:#9aa9a0;font-weight:400;font-style:italic}
.rp-skala{margin:.35em 0 0;font-size:.8em;color:#000}
.rp-skala.rp-ar{font-size:.9em;line-height:1.45;text-align:right;direction:rtl}
/* Cap dan tanda tangan ukuran lazim rapor (cap ±32 mm, tanda tangan ±28 mm); boleh menimpa teks jabatan dan nama seperti tinta asli. */
.rp-sah{position:relative;height:18mm;width:64mm;margin:0 auto}
.rp-cap{position:absolute;left:4mm;top:-7mm;width:32mm;height:32mm;object-fit:contain;opacity:.9;mix-blend-mode:multiply;z-index:1}
.rp-ttdimg{position:absolute;left:24mm;top:-8mm;width:28mm;height:31.5mm;object-fit:contain;mix-blend-mode:multiply;z-index:2}
.rp-kabid .rp-nama-sah{margin-top:.2em!important}
`;

export const pageSize = (paper: 'A4' | 'F4') => (paper === 'F4' ? { w: 210, h: 330 } : { w: 210, h: 297 });

// Isi memenuhi satu halaman (14 Des 2026): ukuran huruf dicari setinggi mungkin (7,6–13pt) yang masih muat,
// sehingga A4 maupun F4 terisi penuh tanpa ruang kosong besar; isi yang panjang tetap dikecilkan agar satu halaman.
const muat = (el: HTMLElement) => {
  if (el.scrollHeight > el.clientHeight + 1) return false;
  const t = el.querySelector('.rp-ttd') as HTMLElement | null, k = el.querySelector('.rp-catatan') as HTMLElement | null;
  // Blok TTD didorong ke bawah (margin-top:auto): harus tetap ada jarak ±6 mm antara catatan dan TTD.
  // offsetTop: ukuran asli (tidak terpengaruh skala pratinjau).
  return !t || !k || t.offsetTop - (k.offsetTop + k.offsetHeight) >= el.clientHeight * 0.02;
};
export function fitPage(el: HTMLElement) {
  const set = (fs: number) => el.style.setProperty('--rp-fs', fs + 'pt');
  let lo = 7.6, hi = 13;
  set(lo); if (!muat(el)) return;
  for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; set(mid); if (muat(el)) lo = mid; else hi = mid; }
  set(Math.floor(lo * 10) / 10);
}
