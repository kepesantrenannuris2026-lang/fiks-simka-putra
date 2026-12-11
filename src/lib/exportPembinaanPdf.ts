import { campus, campusName } from './ekosistem';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PembinaanFormData } from './pembinaanHelper';
import { getAdaptiveWrappedText, fitSingleLineFontSize } from './pdfAdaptiveHelpers';

/**
 * PDF vektor MUTABA'AH PEMBINAAN SANTRI — kertas F4 (215 × 330 mm), satu halaman (revisi 12 Des 2026):
 * - Kop: lambang pesantren di kiri, judul & lembaga di tengah, garis ganda.
 * - Identitas 2 kolom yang membungkus (tidak terpotong), tabel butir pembinaan & tabel mutaba'ah harian
 *   yang tinggi barisnya mengisi sisa halaman.
 * - Tanda tangan 4 kolom sejajar: jabatan pada satu garis, ruang tanda tangan sama tinggi, nama bergaris bawah sejajar.
 * - Keterangan kertas F4 di kaki halaman & nama berkas.
 */
export const F4_MM = { w: 215, h: 330 } as const;
const LOGO_PATH = 'assets/logo-nuris-kotak.png';

let logoCache: Promise<string | null> | null = null;
/** Lambang pesantren (PNG) sebagai data URL; null bila gagal dimuat (PDF tetap dibuat tanpa logo). */
export function muatLogoPesantren(): Promise<string | null> {
  if (!logoCache) {
    const base = (import.meta as any).env?.BASE_URL || '/';
    logoCache = fetch(base + LOGO_PATH)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('logo'))))
      .then((b) => new Promise<string>((ok, gagal) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = gagal; fr.readAsDataURL(b); }))
      .catch(() => { logoCache = null; return null; });
  }
  return logoCache;
}

/** Font standar PDF (WinAnsi) di jsPDF merusak tanda kutip/pisah tipografis (mis. "21–50" → "21â€“50"): ganti dengan ASCII. */
function bersihkanTeks(v: any): any {
  if (typeof v === 'string') return v.replace(/[\u2013\u2014\u2212]/g, '-').replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, '...').replace(/[\u00A0\u202F]/g, ' ');
  if (Array.isArray(v)) return v.map(bersihkanTeks);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bersihkanTeks(x)]));
  return v;
}

export async function exportMutabaahPembinaanPDF(data: PembinaanFormData): Promise<void> {
  const logo = await muatLogoPesantren();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [F4_MM.w, F4_MM.h], compress: true });

  const data2 = bersihkanTeks(data) as PembinaanFormData;
  const { header, santri, pelanggaran, pembinaan, mutabaahRows, officers } = data2;
  const codes = pembinaan.itemsWithCode;
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const mx = 15;
  const cw = W - mx * 2; // 185 mm
  const tinta: [number, number, number] = [15, 23, 42];
  let y = 12;

  // ── 1. KOP ───────────────────────────────────────────────
  const logoSize = 21;
  if (logo) { try { doc.addImage(logo, 'PNG', mx, y - 1, logoSize, logoSize, undefined, 'FAST'); } catch { /* tanpa logo */ } }
  const tengah = W / 2 + (logo ? logoSize / 4 : 0);
  doc.setTextColor(...tinta);
  doc.setFont('times', 'bold');
  doc.setFontSize(fitSingleLineFontSize(doc, header.title, cw - logoSize * 2 - 6, 17, 13, 'times', 'bold'));
  doc.text(header.title, tengah, y + 5, { align: 'center' });
  doc.setFontSize(12.5);
  doc.setTextColor(4, 120, 87);
  doc.text(header.institution.toUpperCase(), tengah, y + 11, { align: 'center' });
  doc.setFont('times', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`SIMKA.ID ${campus} — Sistem Monitoring Karakter & Akhlak Santri ${campusName}`, tengah, y + 16, { align: 'center' });
  y += logoSize + 1.5;
  doc.setDrawColor(...tinta);
  doc.setLineWidth(0.7); doc.line(mx, y, W - mx, y);
  doc.setLineWidth(0.2); doc.line(mx, y + 0.9, W - mx, y + 0.9);
  y += 4;

  // ── 2. LEVEL · POIN · DURASI (tiga bagian sama lebar) ────
  const barH = 7.5;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.2);
  doc.rect(mx, y, cw, barH, 'FD');
  const seg = cw / 3;
  const isiBar = [
    `LEVEL: ${header.levelName}`,
    `POIN: ${header.rangePoin} (${pelanggaran.poin} Poin)`,
    `DURASI: ${header.durasiText}`
  ];
  doc.setFont('times', 'bold');
  const fsBar = Math.min(...isiBar.map((t) => fitSingleLineFontSize(doc, t, seg - 4, 9.5, 7, 'times', 'bold')));
  doc.setFontSize(fsBar);
  doc.setTextColor(...tinta);
  isiBar.forEach((t, i) => doc.text(t, mx + seg * i + seg / 2, y + barH / 2 + fsBar * 0.12, { align: 'center' }));
  doc.setDrawColor(203, 213, 225);
  doc.line(mx + seg, y + 1.2, mx + seg, y + barH - 1.2);
  doc.line(mx + seg * 2, y + 1.2, mx + seg * 2, y + barH - 1.2);
  y += barH + 3;

  // ── 3. IDENTITAS (2 kolom, teks membungkus) ──────────────
  const kiri: [string, string][] = [
    ['Nama Santri', santri.nama.toUpperCase()],
    ['Kelas / Kamar', `${santri.kelas} (${santri.unit}) / ${santri.kamar || '-'}`],
    ['Total Akumulasi', `${santri.totalPoin} Poin`]
  ];
  const kanan: [string, string][] = [
    ['Jenis Pelanggaran', pelanggaran.jenis],
    ['Waktu Kejadian', pelanggaran.tanggalKejadian || pembinaan.tanggalMulai],
    ['Periode Pembinaan', pembinaan.periodeText],
    ['Musyrif/ah', officers.musyrifNama]
  ];
  const nBaris = Math.max(kiri.length, kanan.length);
  const body = Array.from({ length: nBaris }, (_, i) => [
    kiri[i]?.[0] || '', kiri[i] ? ':' : '', kiri[i]?.[1] || '',
    kanan[i]?.[0] || '', kanan[i] ? ':' : '', kanan[i]?.[1] || ''
  ]);
  autoTable(doc, {
    startY: y,
    margin: { left: mx, right: mx },
    theme: 'plain',
    body,
    styles: { font: 'times', fontSize: 9.5, cellPadding: { top: 0.9, bottom: 0.9, left: 1, right: 1 }, textColor: tinta, overflow: 'linebreak', valign: 'top' },
    columnStyles: {
      0: { cellWidth: 27, fontStyle: 'bold' }, 1: { cellWidth: 3 }, 2: { cellWidth: 58 },
      3: { cellWidth: 31, fontStyle: 'bold' }, 4: { cellWidth: 3 }, 5: { cellWidth: 'auto' }
    },
    tableLineColor: [203, 213, 225],
    tableLineWidth: 0.25,
    didParseCell: (c) => {
      if (c.section !== 'body') return;
      if (c.column.index === 2 && c.row.index === 0) c.cell.styles.fontStyle = 'bold';
      if (c.column.index === 2 && c.row.index === 2) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.textColor = [185, 28, 28]; }
    }
  });
  y = (doc as any).lastAutoTable.finalY + 2.6;

  doc.setFont('times', 'italic');
  doc.setFontSize(8.3);
  doc.setTextColor(71, 85, 105);
  // Font standar PDF (WinAnsi) tidak memuat "✓" (dulu tercetak rusak) → huruf v.
  doc.text("* Beri tanda centang (v) bila kegiatan pembinaan telah dilaksanakan. Kolom 'Paraf' wajib divalidasi oleh Musyrif/ah pendamping.", mx, y);
  y += 2.2;

  // ── 4. KETERANGAN BUTIR PEMBINAAN ───────────────────────
  autoTable(doc, {
    startY: y,
    margin: { left: mx, right: mx },
    theme: 'grid',
    head: [['Kode', 'Uraian Butir Jenis Pembinaan']],
    body: codes.map((o) => [o.code, o.uraian]),
    styles: { font: 'times', fontSize: 8.8, cellPadding: { top: 0.9, bottom: 0.9, left: 1.6, right: 1.6 }, textColor: tinta, lineColor: [30, 41, 59], lineWidth: 0.15, overflow: 'linebreak' },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 13, halign: 'center', fontStyle: 'bold' }, 1: { cellWidth: 'auto' } }
  });
  y = (doc as any).lastAutoTable.finalY + 3;

  // ── 5. TABEL MUTABA'AH HARIAN (tinggi baris mengisi sisa halaman) ──
  const ttdH = 46; // blok tanda tangan + kaki halaman
  const kolomKode = Math.max(codes.length, 11);
  const kodeHead = [...codes.map((o) => o.code), ...Array.from({ length: kolomKode - codes.length }, () => '')];
  const head = [['No', 'Tanggal', ...kodeHead, 'Paraf', 'Keterangan']];
  const rows = mutabaahRows.map((r) => [String(r.no), '..... / ..... / 20.....', ...kodeHead.map(() => ''), '', '']);
  const sisa = H - 10 - ttdH - y - 7 /* kepala */ - 7 /* ringkasan */;
  const tinggiBaris = Math.max(6.2, Math.min(18, sisa / Math.max(1, rows.length)));
  const ringkasan = ['Jumlah hari terlaksana:', '', `.......... hari   (Target: ${header.durasiHari} hari)`, ...Array.from({ length: kolomKode + 1 }, () => '')];
  const colStyles: Record<number, any> = {
    0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' },
    1: { cellWidth: 27, halign: 'center', textColor: [148, 163, 184], fontSize: 7.8 }
  };
  for (let i = 0; i < kolomKode; i++) colStyles[2 + i] = { cellWidth: 6.4, halign: 'center', fillColor: i >= codes.length ? [248, 250, 252] : undefined };
  colStyles[2 + kolomKode] = { cellWidth: 14, halign: 'center' };
  colStyles[3 + kolomKode] = { cellWidth: 'auto' };
  autoTable(doc, {
    startY: y,
    margin: { left: mx, right: mx },
    theme: 'grid',
    head,
    body: [...rows, ringkasan],
    styles: { font: 'times', fontSize: 8.8, cellPadding: 0.8, minCellHeight: tinggiBaris, valign: 'middle', textColor: tinta, lineColor: [30, 41, 59], lineWidth: 0.15 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', minCellHeight: 7 },
    columnStyles: colStyles,
    didParseCell: (c) => {
      if (c.section !== 'body' || c.row.index !== rows.length) return;
      c.cell.styles.minCellHeight = 7;
      c.cell.styles.fillColor = [241, 245, 249];
      c.cell.styles.fontStyle = 'bold';
      c.cell.styles.textColor = tinta;
      c.cell.styles.fontSize = 8.8;
      if (c.column.index === 0) { c.cell.colSpan = 2; c.cell.styles.halign = 'right'; }
      if (c.column.index === 2) { c.cell.colSpan = kolomKode + 2; c.cell.styles.halign = 'left'; }
    }
  });
  y = (doc as any).lastAutoTable.finalY;

  // ── 6. TANDA TANGAN 4 KOLOM SEJAJAR ─────────────────────
  const kol = cw / 4;
  const pusat = [0, 1, 2, 3].map((i) => mx + kol * i + kol / 2);
  const lebarNama = kol - 6;
  let ty = Math.min(y + 8, H - 10 - ttdH + 10);
  doc.setTextColor(...tinta);
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.text(officers.kotaTanggal, pusat[3], ty, { align: 'center' });
  ty += 4.6;
  doc.text('Mengetahui,', pusat[3], ty, { align: 'center' });
  ty += 4.6;
  doc.setFont('times', 'bold');
  const jabatan = ['Santri', 'Orang Tua / Wali', 'Musyrif / Musyrifah', `Koordinator Unit ${officers.unitName}`];
  jabatan.forEach((t, i) => {
    doc.setFontSize(fitSingleLineFontSize(doc, t, lebarNama, 9.8, 8, 'times', 'bold'));
    doc.text(t, pusat[i], ty, { align: 'center' });
  });
  const yNama = ty + 21; // ruang tanda tangan ±19 mm, sama untuk semua kolom
  const nama = [santri.nama.toUpperCase(), '', officers.musyrifNama, officers.koordinatorNama || ''];
  const opsiNama = { initialFontSize: 9.8, minFontSize: 8, fontName: 'times', fontStyle: 'bold', maxLines: 2, lineHeightFactor: 1.2 };
  // Satu ukuran huruf untuk semua nama agar baris nama sejajar dan seimbang.
  const fsNama = Math.min(...nama.filter((t, i) => i !== 1 && t.trim()).map((t) => getAdaptiveWrappedText(doc, t, lebarNama, opsiNama).fontSize), 9.8);
  nama.forEach((t, i) => {
    if (i === 1 || !t.trim()) {
      doc.setFont('times', 'normal'); doc.setFontSize(9.8);
      doc.text('( .................................... )', pusat[i], yNama, { align: 'center' });
      return;
    }
    const a = getAdaptiveWrappedText(doc, t, lebarNama, { ...opsiNama, initialFontSize: fsNama });
    doc.setFont('times', 'bold'); doc.setFontSize(a.fontSize);
    a.lines.forEach((l, k) => {
      const yl = yNama + k * a.lineHeightMm;
      doc.text(l, pusat[i], yl, { align: 'center' });
      if (k === a.lines.length - 1) {
        const w = Math.min(lebarNama, Math.max(...a.lines.map((x) => doc.getTextWidth(x))));
        doc.setLineWidth(0.25); doc.setDrawColor(...tinta);
        doc.line(pusat[i] - w / 2, yl + 0.9, pusat[i] + w / 2, yl + 0.9);
      }
    });
  });

  // ── 7. KAKI HALAMAN: keterangan kertas F4 ────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(`Kertas F4 (215 x 330 mm) - Dicetak dari SIMKA.ID ${campusName}`, W / 2, H - 6, { align: 'center' });

  const bersih = santri.nama.replace(/[\\/:*?"<>|]/g, '').trim() || 'Santri';
  doc.save(`Form Mutabaah Pembinaan - ${bersih} - Tingkat ${header.levelNumber} (F4).pdf`);
}
