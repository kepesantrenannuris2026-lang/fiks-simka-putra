import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PembinaanFormData } from '../../lib/pembinaanHelper';
import { exportMutabaahPembinaanPDF, F4_MM } from '../../lib/exportPembinaanPdf';
import { campus, campusName } from '../../lib/ekosistem';
import { Printer, X, Download, FileCheck, Loader2 } from 'lucide-react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

interface FormPembinaanModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PembinaanFormData | null;
}

/** Lebar halaman F4 dalam piksel CSS (96 dpi): pratinjau digambar pada ukuran asli lalu diperkecil agar pas layar. */
const MM = 96 / 25.4;
const HAL_W = Math.round(F4_MM.w * MM);
const HAL_H = Math.round(F4_MM.h * MM);
const KOLOM_KODE = 11;

export const FormPembinaanModal: React.FC<FormPembinaanModalProps> = ({ isOpen, onClose, data }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState<string | null>(null);
  const [skala, setSkala] = useState(1);
  const wadah = useRef<HTMLDivElement>(null);

  // Skala pratinjau mengikuti lebar area (HP ±0,42; desktop 1). Halaman tetap berukuran F4 sehingga tata letak sama dengan cetakan.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const el = wadah.current;
    if (!el) return;
    const ukur = () => setSkala(Math.min(1, Math.max(0.2, (el.clientWidth - 16) / HAL_W)));
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, data]);

  useEffect(() => {
    if (!isOpen) return;
    const tombol = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', tombol);
    return () => window.removeEventListener('keydown', tombol);
  }, [isOpen, onClose]);

  if (!isOpen || !data) return null;

  const { header, santri, pelanggaran, pembinaan, mutabaahRows, officers } = data;
  const codes = pembinaan.itemsWithCode;
  const kosong = Math.max(0, KOLOM_KODE - codes.length);
  const base = (import.meta as any).env?.BASE_URL || '/';
  // Tinggi baris harian mengisi sisa halaman (selaras dengan PDF): 14 hari ±26 px, 3 hari maksimum 42 px.
  const tinggiBaris = Math.max(24, Math.min(64, Math.round(560 / Math.max(1, mutabaahRows.length))));

  const handlePrint = () => window.print();

  const handleDownloadPDF = async () => {
    setIsGenerating(true);
    setDownloadSuccessMessage(null);
    try {
      await exportMutabaahPembinaanPDF(data);
      setDownloadSuccessMessage("Dokumen Mutaba'ah Pembinaan (kertas F4) berhasil diunduh.");
      setTimeout(() => setDownloadSuccessMessage(null), 5000);
    } catch (err) {
      console.warn('[PDF] Vector export warning, falling back to canvas...', err);
      try {
        const pageElement = document.getElementById('printable-form-pembinaan-page-1');
        if (pageElement) {
          const canvas = await html2canvas(pageElement, { scale: 2.5, useCORS: true, allowTaint: true, backgroundColor: '#FFFFFF' });
          const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [F4_MM.w, F4_MM.h], compress: true });
          pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, F4_MM.w, F4_MM.h, undefined, 'FAST');
          const cleanName = santri.nama.replace(/[\\/:*?"<>|]/g, '').trim() || 'Santri';
          pdf.save(`Form Mutabaah Pembinaan - ${cleanName} (F4).pdf`);
          setDownloadSuccessMessage("Dokumen Mutaba'ah Pembinaan (kertas F4) berhasil diunduh.");
          setTimeout(() => setDownloadSuccessMessage(null), 5000);
        }
      } catch (fallbackErr) {
        console.error('[PDF] Download failed:', fallbackErr);
        alert('Gagal membuat PDF. Anda juga dapat menggunakan tombol "Cetak" untuk menyimpan sebagai PDF.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const sel = 'border border-slate-800';
  const ttd: { jabatan: string; nama: string; garis?: boolean }[] = [
    { jabatan: 'Santri', nama: santri.nama.toUpperCase() },
    { jabatan: 'Orang Tua / Wali', nama: '', garis: true },
    { jabatan: 'Musyrif / Musyrifah', nama: officers.musyrifNama },
    { jabatan: `Koordinator Unit ${officers.unitName}`, nama: officers.koordinatorNama || '' }
  ];

  return (
    <div role="dialog" aria-modal="true" aria-label="Dokumen Mutaba'ah Pembinaan Santri"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="form-pembinaan-kartu relative w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[96vh] my-auto">
        {/* Bilah atas */}
        <div className="flex flex-wrap items-center justify-between px-3 sm:px-6 py-3 bg-slate-800/90 border-b border-slate-700 gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">Mutaba'ah Pembinaan Santri</h3>
              <p className="text-xs text-slate-400 leading-snug truncate">{santri.nama} · {header.levelName} · kertas F4</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint} title="Cetak langsung (atur ukuran kertas F4 di dialog printer)"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold border border-slate-600 transition-colors cursor-pointer">
              <Printer className="w-4 h-4" /><span className="hidden sm:inline">Cetak</span>
            </button>
            <button onClick={handleDownloadPDF} disabled={isGenerating}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-900/40 transition-all disabled:opacity-50 cursor-pointer">
              {isGenerating ? (<><Loader2 className="w-4 h-4 animate-spin" /><span>Memproses…</span></>) : (<><Download className="w-4 h-4" /><span>Unduh PDF (F4)</span></>)}
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors cursor-pointer" aria-label="Tutup">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {downloadSuccessMessage && (
          <div role="status" className="bg-emerald-950/90 border-b border-emerald-800 px-4 py-2 flex items-center justify-between text-xs text-emerald-200 no-print">
            <div className="flex items-center gap-2"><FileCheck className="w-4 h-4 text-emerald-400" /><span className="font-semibold">{downloadSuccessMessage}</span></div>
            <button onClick={() => setDownloadSuccessMessage(null)} className="text-emerald-400 hover:text-white text-xs font-bold">Tutup</button>
          </div>
        )}

        {/* Pratinjau: halaman F4 asli diperkecil agar pas layar */}
        <div ref={wadah} className="overflow-y-auto p-2 sm:p-6 bg-[#070D18] flex flex-col items-center form-pembinaan-wadah">
          <div className="form-pembinaan-skala" style={{ width: HAL_W * skala, height: HAL_H * skala }}>
            <div id="printable-form-pembinaan-page-1"
              className="form-pembinaan-a4-page bg-white text-slate-900 shadow-2xl box-border"
              style={{ width: HAL_W, height: HAL_H, transform: `scale(${skala})`, transformOrigin: 'top left', padding: `${12 * MM}px ${15 * MM}px ${8 * MM}px`,
                fontFamily: "'Times New Roman', Times, serif", lineHeight: 1.25, display: 'flex', flexDirection: 'column', fontSize: 13 }}>
              {/* 1. Kop dengan lambang pesantren di kiri */}
              <div className="flex items-center gap-4 pb-2" style={{ borderBottom: '3px double #0f172a' }}>
                <img src={`${base}assets/logo-nuris-kotak.png`} alt="Lambang Pesantren Nurul Islam Tengaran" style={{ width: 80, height: 80 }} className="shrink-0 object-contain" />
                <div className="flex-1 text-center" style={{ paddingRight: 40 }}>
                  <h1 className="font-bold uppercase tracking-wide" style={{ fontSize: 23 }}>{header.title}</h1>
                  <h2 className="font-bold uppercase" style={{ fontSize: 17, color: '#047857' }}>{header.institution}</h2>
                  <p style={{ fontSize: 12, color: '#475569' }}>SIMKA.ID {campus} — Sistem Monitoring Karakter &amp; Akhlak Santri {campusName}</p>
                </div>
              </div>

              {/* 2. Level · Poin · Durasi */}
              <div className="grid grid-cols-3 text-center font-bold uppercase mt-3" style={{ fontSize: 12.5, background: '#f1f5f9', border: '1px solid #94a3b8' }}>
                <div className="py-1.5 px-2">Level: {header.levelName}</div>
                <div className="py-1.5 px-2" style={{ borderLeft: '1px solid #cbd5e1', borderRight: '1px solid #cbd5e1' }}>Poin: {header.rangePoin} ({pelanggaran.poin} Poin)</div>
                <div className="py-1.5 px-2">Durasi: {header.durasiText}</div>
              </div>

              {/* 3. Identitas 2 kolom (teks membungkus) */}
              <table className="w-full mt-3" style={{ border: '1px solid #cbd5e1', fontSize: 12.5, borderCollapse: 'collapse' }}>
                <tbody>
                  {[0, 1, 2, 3].map((i) => {
                    const kiri = [['Nama Santri', santri.nama.toUpperCase()], ['Kelas / Kamar', `${santri.kelas} (${santri.unit}) / ${santri.kamar || '-'}`], ['Total Akumulasi', `${santri.totalPoin} Poin`]][i];
                    const kanan = [['Jenis Pelanggaran', pelanggaran.jenis], ['Waktu Kejadian', pelanggaran.tanggalKejadian || pembinaan.tanggalMulai], ['Periode Pembinaan', pembinaan.periodeText], ['Musyrif/ah', officers.musyrifNama]][i];
                    return (
                      <tr key={i} className="align-top">
                        <td className="font-bold pl-1.5 py-0.5" style={{ width: 102 }}>{kiri?.[0] || ''}</td>
                        <td style={{ width: 10 }}>{kiri ? ':' : ''}</td>
                        <td className="py-0.5 pr-3" style={{ width: 220, fontWeight: i === 0 || i === 2 ? 700 : 400, color: i === 2 ? '#b91c1c' : undefined }}>{kiri?.[1] || ''}</td>
                        <td className="font-bold py-0.5" style={{ width: 118 }}>{kanan?.[0] || ''}</td>
                        <td style={{ width: 10 }}>{kanan ? ':' : ''}</td>
                        <td className="py-0.5 pr-1.5">{kanan?.[1] || ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <p className="italic mt-2.5 mb-1" style={{ fontSize: 11, color: '#475569' }}>
                * Beri tanda centang (✓) bila kegiatan pembinaan telah dilaksanakan. Kolom 'Paraf' wajib divalidasi oleh Musyrif/ah pendamping.
              </p>

              {/* 4. Keterangan butir pembinaan */}
              <table className="w-full" style={{ fontSize: 12, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#1e293b', color: '#fff' }}>
                    <th className={`${sel} px-2 py-1`} style={{ width: 50 }}>Kode</th>
                    <th className={`${sel} px-2 py-1 text-left`}>Uraian Butir Jenis Pembinaan</th>
                  </tr>
                </thead>
                <tbody>
                  {codes.map((o) => (
                    <tr key={o.code}>
                      <td className={`${sel} px-2 py-0.5 text-center font-bold`}>{o.code}</td>
                      <td className={`${sel} px-2 py-0.5`}>{o.uraian}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* 5. Mutaba'ah harian */}
              <table className="w-full mt-3" style={{ fontSize: 12, borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <colgroup>
                  <col style={{ width: 30 }} /><col style={{ width: 102 }} />
                  {Array.from({ length: codes.length + kosong }).map((_, i) => <col key={i} style={{ width: 24 }} />)}
                  <col style={{ width: 53 }} /><col />
                </colgroup>
                <thead>
                  <tr style={{ background: '#1e293b', color: '#fff' }}>
                    <th className={`${sel} py-1`}>No</th>
                    <th className={`${sel} py-1`}>Tanggal</th>
                    {codes.map((c) => <th key={c.code} className={`${sel} py-1`} style={{ fontSize: 10.5 }}>{c.code}</th>)}
                    {Array.from({ length: kosong }).map((_, i) => <th key={`k${i}`} className={sel} />)}
                    <th className={`${sel} py-1`}>Paraf</th>
                    <th className={`${sel} py-1`}>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {mutabaahRows.map((r) => (
                    <tr key={r.no} style={{ height: tinggiBaris }}>
                      <td className={`${sel} text-center font-bold`}>{r.no}</td>
                      <td className={`${sel} text-center`} style={{ color: '#94a3b8', fontSize: 10.5 }}>..... / ..... / 20.....</td>
                      {codes.map((c) => <td key={c.code} className={sel} />)}
                      {Array.from({ length: kosong }).map((_, i) => <td key={`k${i}`} className={sel} style={{ background: '#f8fafc' }} />)}
                      <td className={sel} /><td className={sel} />
                    </tr>
                  ))}
                  <tr className="font-bold" style={{ background: '#f1f5f9', height: 27 }}>
                    <td colSpan={2} className={`${sel} text-right px-1.5 whitespace-nowrap`} style={{ fontSize: 11 }}>Jumlah terlaksana:</td>
                    <td colSpan={codes.length + kosong + 2} className={`${sel} px-2`}>.......... hari&nbsp;&nbsp;&nbsp;(Target: {header.durasiHari} hari)</td>
                  </tr>
                </tbody>
              </table>

              {/* 6. Tanda tangan 4 kolom sejajar: jabatan satu garis, ruang tanda tangan sama, nama bergaris bawah sejajar */}
              <div className="mt-auto pt-5" style={{ fontSize: 13 }}>
                <div className="grid grid-cols-4 text-center">
                  <div /><div /><div />
                  <div><div>{officers.kotaTanggal}</div><div>Mengetahui,</div></div>
                  {ttd.map((t) => (
                    <div key={t.jabatan} className="flex flex-col items-center px-2">
                      <div className="font-bold leading-tight" style={{ minHeight: 18 }}>{t.jabatan}</div>
                      <div style={{ height: 72 }} aria-hidden="true" />
                      {t.garis || !t.nama.trim()
                        ? <div>( .................................... )</div>
                        : <div className="font-bold underline underline-offset-2 leading-tight" style={{ maxWidth: '100%', overflowWrap: 'anywhere' }}>{t.nama}</div>}
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-center mt-2" style={{ fontSize: 9.5, color: '#94a3b8', fontFamily: 'Helvetica, Arial, sans-serif' }}>
                Kertas F4 (215 × 330 mm) · Dicetak dari SIMKA.ID {campusName}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
