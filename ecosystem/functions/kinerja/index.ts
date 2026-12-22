// Kinerja Kepesantrenan Nuris (12 Des 2026): Absensi Musyrif/ah + Monitoring Kinerja (Kasi, Koordinator Unit, Musyrif/ah).
// Sesi & akun = Mutabaah (public.sesi/public.akun). Data di skema privat `kinerja`.
// Hak akses:
//  - Semua akun: absensi dirinya sendiri. Satu isian = satu hari tugas, pukul 14.30 sampai 14.30 hari berikutnya; dapat dicicil
//    dan diubah selama hari tugas itu belum berakhir (riwayat sendiri). Pengingat Web Push pukul 07.30 WIB (akhir jam kerja).
//  - Sebelum tanggal berlaku (semester depan) absensi tetap dapat diisi untuk penyesuaian, tetapi tidak masuk rekap resmi/skor.
//  - Koordinator unit: rekap absensi musyrif/ah unitnya (hanya-baca).
//  - Kasi (Pengaturan > Kasi): laporan kinerja bulanan bidangnya.
//  - Monitor (Pengaturan > monitor; bawaan akun `pimpinan`): seluruh Monitoring, koreksi absensi, tinjauan laporan Kasi, catatan, pengaturan.

const origins = ['https://kepesantrenan-nuris.kepesantrenannuris.workers.dev', 'https://kepesantrenannuris.netlify.app', 'http://localhost:4173', 'http://localhost:3400'];
import { q, akunSesi } from './db.ts';
import { kirimPush } from './webpush.ts';
import { muatDirektori, waNama } from './wa.ts';
const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return { 'Access-Control-Allow-Origin': origins.includes(o) ? o : origins[0], 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Max-Age': '600', Vary: 'Origin', 'Cache-Control': 'no-store' };
}
const reply = (req: Request, data: unknown, status = 200) => Response.json(data, { status, headers: cors(req) });

/* ---------------- Waktu (WIB) ---------------- */
const wib = () => new Date(Date.now() + 7 * 3600e3);
const hariIni = () => wib().toISOString().slice(0, 10);
const jamKini = () => wib().toISOString().slice(11, 16);
const BULAN_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const TGL_RE = /^\d{4}-\d{2}-\d{2}$/;
const JAM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function bulanOf(v: any) { const b = String(v || hariIni().slice(0, 7)); if (!BULAN_RE.test(b)) throw fail('Bulan tidak valid.'); return b; }
const hariDalam = (b: string) => new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7), 0)).getUTCDate();
/** Hari wajib isi yang sudah berjalan pada bulan itu, sejak absensi aplikasi berlaku (bulan lalu = penuh; bulan depan = 0). */
let BERLAKU = '2026-12-13';
/** Batas pergantian hari tugas (bawaan 14.30 WIB). */
let BATAS = '14:30';
/** Hari tugas berjalan: dimulai pukul BATAS; sebelum BATAS masih hari tugas kemarin. */
function tugasKini() {
  const w = wib(); if (w.toISOString().slice(11, 16) >= BATAS) return w.toISOString().slice(0, 10);
  return new Date(w.getTime() - 864e5).toISOString().slice(0, 10);
}
const geserTgl = (t: string, n: number) => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/** Hari tugas WAJIB isi yang sudah selesai pada bulan itu (hari tugas selesai = sudah lewat BATAS hari berikutnya), sejak tanggal berlaku. */
function hariBerjalan(b: string) {
  const t = geserTgl(tugasKini(), -1);
  if (b > t.slice(0, 7) || b < BERLAKU.slice(0, 7)) return 0;
  const akhir = b < t.slice(0, 7) ? hariDalam(b) : Number(t.slice(8, 10));
  const awal = b === BERLAKU.slice(0, 7) ? Number(BERLAKU.slice(8, 10)) : 1;
  return Math.max(0, akhir - awal + 1);
}
/** Pekan setoran yang sudah berjalan: pekan milik bulan tempat hari Seninnya berada (aturan Mutabaah). */
function pekanBerjalan(b: string) {
  const kini = hariIni();
  const akhir = b < kini.slice(0, 7) ? hariDalam(b) : b > kini.slice(0, 7) ? 0 : Number(kini.slice(8, 10));
  let n = 0;
  for (let d = 1; d <= akhir; d++) if (new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, d)).getUTCDay() === 1) n++;
  return n;
}
const menitOf = (j: string) => Number(j.slice(0, 2)) * 60 + Number(j.slice(3, 5));
/** Durasi lembur dalam jam bulat (kelebihan menit tidak dihitung). Melewati tengah malam diperbolehkan. */
function jamLembur(dari: string, sampai: string) { let m = menitOf(sampai) - menitOf(dari); if (m < 0) m += 1440; return Math.floor(m / 60); }

/* ---------------- Pengaturan ---------------- */
const KUNCI_SET = ['kegiatan', 'nonharian', 'lembur', 'jendela', 'kasi', 'monitor', 'wa'] as const;
let setCache: { at: number; v: Record<string, any> } | null = null;
async function pengaturan() {
  if (setCache && Date.now() - setCache.at < 30000) return setCache.v;
  const rows = (await q('SELECT key,value FROM kinerja.pengaturan')).rows;
  const v: Record<string, any> = Object.fromEntries(rows.map((r: any) => [r.key, r.value]));
  v.monitor ??= ['pimpinan']; v.kasi ??= []; v.kegiatan ??= []; v.nonharian ??= []; v.lembur ??= []; v.jendela ??= { batas: '14:30', pengingat: '07:30' };
  if (/^\d{4}-\d{2}-\d{2}$/.test(v.jendela.berlaku || '')) BERLAKU = v.jendela.berlaku;
  if (JAM_RE.test(v.jendela.batas || '')) BATAS = v.jendela.batas;
  setCache = { at: Date.now(), v };
  return v;
}
const KOOR_DEFAULT: Record<string, string[]> = { 'arif.haryadi': ['SMP Ikhwan'], 'muh.hisom': ['SMA Ikhwan'], muhlisin: ['MA Ikhwan'], 'lubna.nadiyatuz': ['SMP Akhwat'], 'hajar.nur': ['SMA Akhwat'], 'siti.muawanah': ['MA Akhwat'] };
async function koordinatorMap(): Promise<Record<string, string[]>> {
  const row = (await q(`SELECT value FROM rapor_pesantren.pengaturan WHERE key='koordinator'`)).rows[0];
  return row?.value || KOOR_DEFAULT;
}
export const UNITS = ['SMP Ikhwan', 'SMA Ikhwan', 'MA Ikhwan', 'SMP Akhwat', 'SMA Akhwat', 'MA Akhwat'];
const KAMAR_UNIT = `(k.unit||' '||CASE k.lingkungan WHEN 'PUTRA' THEN 'Ikhwan' ELSE 'Akhwat' END)`;

/* ---------------- Identitas ---------------- */
async function identity(req: Request) {
  const rows = await akunSesi(req);
  const a = rows[0];
  const set = await pengaturan();
  const admin = ['pimpinan', 'admin'].includes(String(a.role).toLowerCase());
  const monitor = (set.monitor as string[]).includes(a.username);
  const koordinator = (await koordinatorMap())[a.username] || [];
  const kasi = (set.kasi as any[]).filter((k) => k.username === a.username).map((k) => k.bidang);
  return { username: a.username as string, nama: a.nama as string, role: String(a.role).toLowerCase(), admin, monitor, koordinator, kasi, musyrif: String(a.musyrif_master || '') };
}
type Aktor = Awaited<ReturnType<typeof identity>>;

/** Daftar musyrif/ah aktif beserta unit utamanya (unit halaqah terbanyak; bila tidak ada, unit kamar ampuan). */
async function daftarMusyrif() {
  return (await q(`
    WITH hal AS (SELECT lower(trim(musyrif)) m, unit, count(*) n FROM public.santri WHERE aktif AND coalesce(musyrif,'')<>'' GROUP BY 1,2),
    hal1 AS (SELECT DISTINCT ON (m) m, unit, n FROM hal ORDER BY m, n DESC),
    kam AS (SELECT k.wali_username u, ${KAMAR_UNIT} unit, count(*) n FROM rapor_pesantren.kamar k WHERE k.aktif AND k.wali_username IS NOT NULL GROUP BY 1,2),
    kam1 AS (SELECT DISTINCT ON (u) u, unit FROM kam ORDER BY u, n DESC)
    SELECT a.username, a.nama, lower(a.role) AS role, coalesce(h.unit, k.unit) AS unit, coalesce(h.n,0)::int AS binaan
    FROM public.akun a LEFT JOIN hal1 h ON h.m=lower(trim(a.musyrif_master)) LEFT JOIN kam1 k ON k.u=a.username
    WHERE upper(a.aktif)<>'N' AND lower(a.role) NOT IN ('pimpinan','admin')
    ORDER BY array_position($1::text[], coalesce(h.unit,k.unit)), a.nama`, [UNITS])).rows as { username: string; nama: string; role: string; unit: string | null; binaan: number }[];
}

/* ---------------- Absensi ---------------- */
const BOOL_MAP = (input: any, keys: string[]) => {
  const out: Record<string, boolean> = {};
  if (input && typeof input === 'object' && !Array.isArray(input)) for (const k of keys) if (typeof input[k] === 'boolean') out[k] = input[k];
  return out;
};
function bersihJam(v: any, nama: string, wajib = false) {
  if (v == null || v === '') { if (wajib) throw fail(`Isi ${nama}.`); return null; }
  const s = String(v).slice(0, 5); if (!JAM_RE.test(s)) throw fail(`${nama} tidak valid.`); return s;
}
async function rapikanAbsensi(body: any) {
  const set = await pengaturan();
  const kKeg = (set.kegiatan as any[]).map((x) => x.k), kNon = (set.nonharian as any[]).map((x) => x.k);
  const hadir = body.hadir === true;
  if (body.hadir !== true && body.hadir !== false) throw fail('Pilih kehadiran: masuk kerja atau tidak masuk kerja.');
  const catatan = body.catatan ? String(body.catatan).trim().slice(0, 500) : null;
  if (!hadir) {
    const alasan = String(body.alasan || '').trim();
    if (!alasan) throw fail('Isi alasan tidak masuk kerja.');
    if (alasan.length > 200) throw fail('Alasan maksimal 200 karakter.');
    return { hadir, alasan, mulai: null, selesai: null, kegiatan: {}, nonharian: {}, imam: false, izin: null, lembur: null, poin: 0, poin_maks: (set.kegiatan as any[]).reduce((s, x) => s + Number(x.p || 0), 0), lembur_jam: 0, catatan };
  }
  const mulai = bersihJam(body.mulai, 'waktu mulai kerja', true), selesai = bersihJam(body.selesai, 'waktu selesai kerja', true);
  const kegiatan = BOOL_MAP(body.kegiatan, kKeg), nonharian = BOOL_MAP(body.nonharian, kNon);
  const poin = (set.kegiatan as any[]).reduce((s, x) => s + (kegiatan[x.k] ? Number(x.p || 0) : 0), 0);
  const poin_maks = (set.kegiatan as any[]).reduce((s, x) => s + Number(x.p || 0), 0);
  let izin = null;
  if (body.izin && (body.izin.dari || body.izin.sampai || body.izin.ket)) {
    const dari = bersihJam(body.izin.dari, 'jam mulai izin', true), sampai = bersihJam(body.izin.sampai, 'jam selesai izin', true);
    const ket = String(body.izin.ket || '').trim().slice(0, 200); if (!ket) throw fail('Isi keterangan izin.');
    izin = { dari, sampai, ket };
  }
  let lembur = null, lembur_jam = 0;
  if (body.lembur && (body.lembur.dari || body.lembur.sampai || (body.lembur.kegiatan || []).length)) {
    const dari = bersihJam(body.lembur.dari, 'jam mulai lembur', true)!, sampai = bersihJam(body.lembur.sampai, 'jam selesai lembur', true)!;
    const pilihan = set.lembur as string[];
    const kg = Array.isArray(body.lembur.kegiatan) ? body.lembur.kegiatan.map((x: any) => String(x).trim().slice(0, 120)).filter(Boolean).slice(0, 6) : [];
    if (!kg.length) throw fail('Pilih atau tulis kegiatan lembur.');
    for (const x of kg) if (!pilihan.includes(x) && x.length < 3) throw fail('Kegiatan lembur tidak valid.');
    lembur_jam = jamLembur(dari, sampai);
    lembur = { dari, sampai, kegiatan: kg };
  }
  return { hadir, alasan: null, mulai, selesai, kegiatan, nonharian, imam: !!nonharian['imam_fardhu'] || body.imam === true, izin, lembur, poin, poin_maks, lembur_jam, catatan };
}
async function bolehLihatAbsensi(a: Aktor, username: string) {
  if (username === a.username || a.monitor || a.admin) return true;
  if (!a.koordinator.length) return false;
  const m = (await daftarMusyrif()).find((x) => x.username === username);
  return !!m && !!m.unit && a.koordinator.includes(m.unit);
}
const kolomAbsensi = `username,to_char(tanggal,'YYYY-MM-DD') tanggal,hadir,alasan,to_char(mulai,'HH24:MI') mulai,to_char(selesai,'HH24:MI') selesai,kegiatan,nonharian,imam,izin,lembur,poin,poin_maks,lembur_jam,catatan,diubah_pada,diubah_oleh`;

async function rekapAbsensi(bulan: string, users: { username: string; nama: string; unit: string | null }[]) {
  const rows = (await q(`SELECT username,count(*)::int isi,count(*) FILTER (WHERE hadir)::int hadir,count(*) FILTER (WHERE NOT hadir)::int tidak,
      coalesce(sum(poin) FILTER (WHERE hadir),0)::int poin,coalesce(sum(poin_maks) FILTER (WHERE hadir),0)::int maks,coalesce(sum(lembur_jam),0)::int lembur,
      count(*) FILTER (WHERE izin IS NOT NULL)::int izin, count(*) FILTER (WHERE imam)::int imam, count(*) FILTER (WHERE tanggal >= $3::date AND tanggal < $4::date)::int isi_resmi,
      jsonb_object_agg(to_char(tanggal,'DD'), CASE WHEN hadir THEN poin::text ELSE 'x' END) hari,
      (SELECT jsonb_object_agg(al, n) FROM (SELECT coalesce(alasan,'-') al, count(*) n FROM kinerja.absensi b WHERE b.username=a.username AND to_char(b.tanggal,'YYYY-MM')=$1 AND NOT b.hadir GROUP BY 1) z) alasan
    FROM kinerja.absensi a WHERE to_char(tanggal,'YYYY-MM')=$1 AND username=ANY($2::text[]) GROUP BY username`, [bulan, users.map((u) => u.username), BERLAKU, tugasKini()])).rows;
  const by = new Map(rows.map((r: any) => [r.username, r]));
  const hb = hariBerjalan(bulan);
  return users.map((u) => {
    const r: any = by.get(u.username) || { isi: 0, isi_resmi: 0, hadir: 0, tidak: 0, poin: 0, maks: 0, lembur: 0, izin: 0, imam: 0, hari: {}, alasan: {} };
    return { ...u, ...r, hari_berjalan: hb, resmi: bulan >= BERLAKU.slice(0, 7), belum: Math.max(0, hb - r.isi_resmi), persen: r.maks ? Math.round((r.poin / r.maks) * 1000) / 10 : null };
  });
}

/* ---------------- Monitoring ---------------- */
async function ringkasan(bulan: string) {
  const set = await pengaturan();
  const musyrif = await daftarMusyrif();
  const koor = await koordinatorMap();
  const pekan = pekanBerjalan(bulan);
  const absensi = await rekapAbsensi(bulan, musyrif);
  const absBy = new Map(absensi.map((x) => [x.username, x]));
  // Mutabaah Tahfidz: setoran pekanan santri binaan halaqah (pekan terisi ÷ santri × pekan berjalan).
  const setoran = (await q(`
    WITH b AS (SELECT a.username, s.id FROM public.akun a JOIN public.santri s ON s.aktif AND lower(trim(s.musyrif))=lower(trim(a.musyrif_master)) WHERE lower(a.role) NOT IN ('pimpinan','admin'))
    SELECT b.username, count(DISTINCT b.id)::int santri,
      count(DISTINCT (st.santri_id, st.pekan))::int terisi,
      coalesce(sum(st.ziyadah_baris),0)::int ziyadah, coalesce(sum(st.hadir),0)::int hadir, coalesce(sum(st.alfa),0)::int alfa
    FROM b LEFT JOIN public.setoran st ON st.santri_id=b.id AND st.ym=$1 GROUP BY b.username`, [bulan])).rows;
  const setBy = new Map(setoran.map((r: any) => [r.username, r]));
  // Mutabaah Yaumiyyah (isian bulanan) untuk santri kamar yang diwalikan.
  const yaum = (await q(`
    WITH w AS (SELECT coalesce(g.wali_username,k.wali_username) u, g.santri_id FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif
      JOIN public.santri s ON s.id=g.santri_id AND s.aktif)
    SELECT w.u username, count(*)::int santri, count(y.santri_id)::int terisi FROM w LEFT JOIN yaumiyyah.bulanan y ON y.santri_id=w.santri_id AND y.bulan=$1
    WHERE w.u IS NOT NULL GROUP BY w.u`, [bulan])).rows;
  const yBy = new Map(yaum.map((r: any) => [r.username, r]));
  // SIMKA: pelanggaran yang dicatat (pencatat = id akun SIMKA) & penyelesaiannya.
  const simka = (await q(`
    WITH p AS (SELECT pencatat_id, status, santri_unit, lingkungan, poin FROM simka.pelanggaran WHERE to_char(tanggal_waktu AT TIME ZONE 'Asia/Jakarta','YYYY-MM')=$1
      UNION ALL SELECT pencatat_id, status, santri_unit, lingkungan, poin FROM simka_putri.pelanggaran WHERE to_char(tanggal_waktu AT TIME ZONE 'Asia/Jakarta','YYYY-MM')=$1)
    SELECT a.username, count(p.*)::int catat, count(p.*) FILTER (WHERE p.status ILIKE 'selesai')::int selesai
    FROM public.akun a JOIN p ON p.pencatat_id=(md5('akun:'||a.username))::uuid::text GROUP BY a.username`, [bulan])).rows;
  const sBy = new Map(simka.map((r: any) => [r.username, r]));
  // Hadis Arbain: setoran hadis yang dicatat bulan ini.
  const hadis = (await q(`SELECT diperbarui_oleh username, count(*)::int n FROM public.hadis_arbain WHERE status='hafal' AND to_char(diperbarui_pada AT TIME ZONE 'Asia/Jakarta','YYYY-MM')=$1 GROUP BY 1`, [bulan])).rows;
  const hBy = new Map(hadis.map((r: any) => [r.username, r.n]));

  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
  const rows = musyrif.map((m) => {
    const ab: any = absBy.get(m.username); const st: any = setBy.get(m.username); const y: any = yBy.get(m.username); const s: any = sBy.get(m.username);
    const harapSetoran = (st?.santri || 0) * pekan;
    const r = {
      username: m.username, nama: m.nama, unit: m.unit, koordinator: !!koor[m.username],
      kasi: (set.kasi as any[]).filter((k) => k.username === m.username).map((k) => k.nama),
      absensi: { resmi: ab.resmi, isi: ab.isi, hadir: ab.hadir, tidak: ab.tidak, belum: ab.belum, persen: ab.persen, lembur: ab.lembur, hari: ab.hari, alasan: ab.alasan },
      setoran: { santri: st?.santri || 0, terisi: Math.min(st?.terisi || 0, harapSetoran || st?.terisi || 0), harap: harapSetoran, persen: pct(st?.terisi || 0, harapSetoran), ziyadah: st?.ziyadah || 0 },
      yaumiyyah: { santri: y?.santri || 0, terisi: y?.terisi || 0, persen: pct(y?.terisi || 0, y?.santri || 0) },
      simka: { catat: s?.catat || 0, selesai: s?.selesai || 0 },
      hadis: hBy.get(m.username) || 0,
      skor: 0 as number | null,
    };
    // Skor kinerja (0–100): rata-rata komponen yang tersedia: absensi poin, setoran tahfidz, isian yaumiyyah.
    const komp = [r.absensi.resmi ? r.absensi.persen : null, r.setoran.persen, r.yaumiyyah.persen].filter((x): x is number => x != null);
    r.skor = komp.length ? Math.round((komp.reduce((t, x) => t + Math.min(100, x), 0) / komp.length) * 10) / 10 : null;
    return r;
  });

  // Ringkasan per unit (koordinator unit).
  const santriUnit = (await q(`SELECT unit, count(*)::int n FROM public.santri WHERE aktif GROUP BY unit`)).rows;
  const pelUnit = (await q(`
    WITH p AS (SELECT santri_unit, 'Ikhwan' l, status, poin FROM simka.pelanggaran WHERE to_char(tanggal_waktu AT TIME ZONE 'Asia/Jakarta','YYYY-MM')=$1
      UNION ALL SELECT santri_unit, 'Akhwat', status, poin FROM simka_putri.pelanggaran WHERE to_char(tanggal_waktu AT TIME ZONE 'Asia/Jakarta','YYYY-MM')=$1)
    SELECT santri_unit||' '||l unit, count(*)::int n, count(*) FILTER (WHERE status ILIKE 'selesai')::int selesai, coalesce(sum(poin),0)::int poin FROM p GROUP BY 1`, [bulan])).rows;
  const koorOf = (u: string) => Object.entries(koor).filter(([, us]) => us.includes(u)).map(([k]) => k);
  const namaOf = new Map((await q(`SELECT username,nama FROM public.akun`)).rows.map((r: any) => [r.username, r.nama]));
  await muatDirektori(q);
  const waOf = (u: string) => String((set.wa || {})[u] || '') || waNama(namaOf.get(u) || '');
  for (const r of rows as any[]) r.wa = waOf(r.username);
  const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? Math.round((v.reduce((t, x) => t + x, 0) / v.length) * 10) / 10 : null; };
  const units = UNITS.map((u) => {
    const ms = rows.filter((r) => r.unit === u);
    const sum = (f: (r: any) => number) => ms.reduce((t, r) => t + f(r), 0);
    const p: any = pelUnit.find((x: any) => x.unit === u) || { n: 0, selesai: 0, poin: 0 };
    return {
      unit: u, koordinator: koorOf(u).map((k) => ({ username: k, nama: namaOf.get(k) || k, wa: waOf(k) })), musyrif: ms.length,
      santri: (santriUnit.find((x: any) => x.unit === u) as any)?.n || 0,
      absensi: { persen: avg(ms.map((r) => r.absensi.persen)), isi: sum((r) => r.absensi.isi), belum: sum((r) => r.absensi.belum), tidak: sum((r) => r.absensi.tidak), lembur: sum((r) => r.absensi.lembur) },
      setoran: { persen: pct(sum((r) => r.setoran.terisi), sum((r) => r.setoran.harap)), ziyadah: sum((r) => r.setoran.ziyadah) },
      yaumiyyah: { persen: pct(sum((r) => r.yaumiyyah.terisi), sum((r) => r.yaumiyyah.santri)) },
      simka: { kasus: p.n, selesai: p.selesai, poin: p.poin, persen: pct(p.selesai, p.n) },
      skor: avg(ms.map((r) => r.skor)),
    };
  });

  // Indikator otomatis per bidang Kasi + status laporan bulanan.
  const lap = (await q(`SELECT bidang,status,tinjauan,diubah_pada,diubah_oleh FROM kinerja.laporan_kasi WHERE periode=$1`, [bulan])).rows;
  const verif = (await q(`SELECT count(*) FILTER (WHERE baris_terverifikasi IS NOT NULL)::int terverifikasi, count(*)::int total FROM public.hafalan h JOIN public.santri s ON s.id=h.santri_id AND s.aktif`)).rows[0];
  const ujianPraktik = (await q(`SELECT count(*)::int n FROM ujian_praktik.nilai WHERE to_char(diperbarui_pada AT TIME ZONE 'Asia/Jakarta','YYYY-MM')=$1`, [bulan])).rows[0].n;
  // Penilaian akhlak semester berjalan (Rapor Pesantren / Mutabaah Yaumiyyah): santri aktif yang sudah dinilai.
  const by0 = +bulan.slice(0, 4), bm = +bulan.slice(5, 7), taK = bm >= 7 ? `${by0}/${by0 + 1}` : `${by0 - 1}/${by0}`, semK = bm >= 7 ? 1 : 2;
  const akhlak = (await q(`SELECT count(*) FILTER (WHERE n.data ? 'akhlak' AND n.data->'akhlak' <> '{}'::jsonb)::int dinilai, (SELECT count(*)::int FROM public.santri WHERE aktif) total
    FROM rapor_pesantren.nilai n JOIN public.santri s ON s.id=n.santri_id AND s.aktif WHERE n.tahun_ajaran=$1 AND n.semester=$2`, [taK, semK])).rows[0];
  const pmb = (await q(`SELECT count(*) FILTER (WHERE status ILIKE 'selesai')::int selesai, count(*)::int total FROM (SELECT status FROM simka.pembinaan UNION ALL SELECT status FROM simka_putri.pembinaan) x`)).rows[0];
  const tot = (f: (u: any) => number) => units.reduce((t, u) => t + f(u), 0);
  const indikator: Record<string, any[]> = {
    quran: [
      { label: 'Setoran pekanan terisi', nilai: pct(rows.reduce((t, r) => t + r.setoran.terisi, 0), rows.reduce((t, r) => t + r.setoran.harap, 0)), satuan: '%', ket: `${pekan} pekan berjalan` },
      { label: 'Ziyadah bulan ini', nilai: tot((u) => u.setoran.ziyadah), satuan: 'baris' },
      { label: 'Hafalan terverifikasi', nilai: pct(verif.terverifikasi, verif.total), satuan: '%', ket: `${verif.terverifikasi} dari ${verif.total} santri` },
      { label: 'Setoran hadis Arbain', nilai: hadis.reduce((t: number, r: any) => t + r.n, 0), satuan: 'hadis' },
    ],
    ibadah: [
      { label: 'Isian Yaumiyyah bulan ini', nilai: pct(rows.reduce((t, r) => t + r.yaumiyyah.terisi, 0), rows.reduce((t, r) => t + r.yaumiyyah.santri, 0)), satuan: '%' },
      { label: 'Nilai ujian praktik dicatat', nilai: ujianPraktik, satuan: 'santri' },
      { label: 'Rata-rata poin kegiatan harian musyrif/ah', nilai: avg(rows.map((r) => r.absensi.persen)), satuan: '%', ket: 'Dari absensi (pendampingan salat, tahfiz, refleksi, dll.)' },
    ],
    karakter: [
      { label: 'Pelanggaran tercatat', nilai: tot((u) => u.simka.kasus), satuan: 'kasus' },
      { label: 'Kasus selesai ditindaklanjuti', nilai: pct(tot((u) => u.simka.selesai), tot((u) => u.simka.kasus)), satuan: '%' },
      { label: 'Pembinaan selesai (kumulatif)', nilai: pct(pmb.selesai, pmb.total), satuan: '%', ket: `${pmb.selesai} dari ${pmb.total}` },
      { label: 'Santri sudah dinilai akhlak', nilai: pct(akhlak.dinilai, akhlak.total), satuan: '%', ket: `${akhlak.dinilai} dari ${akhlak.total} · semester ${semK} ${taK}` },
    ],
  };
  const kasi = (set.kasi as any[]).map((k) => ({ ...k, nama_orang: namaOf.get(k.username) || k.username, wa: k.username ? waOf(k.username) : '', laporan: lap.find((l: any) => l.bidang === k.bidang) || null, indikator: indikator[k.bidang] || [] }));
  const catatanTerbuka = (await q(`SELECT count(*)::int n FROM kinerja.catatan WHERE status='terbuka'`)).rows[0].n;
  return { bulan, pekan, hari: hariBerjalan(bulan), berlaku: BERLAKU, resmi: bulan >= BERLAKU.slice(0, 7), musyrif: rows, units, kasi, catatan_terbuka: catatanTerbuka };
}

/* ---------------- Laporan Kasi ---------------- */
function bersihLaporan(d: any) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw fail('Isi laporan tidak valid.');
  const teks = (v: any, n = 600) => String(v ?? '').trim().slice(0, n);
  const baris = (arr: any, kol: string[], maks = 12) => (Array.isArray(arr) ? arr : []).slice(0, maks).map((r: any) => Object.fromEntries(kol.map((k) => [k, k === 'status' ? (['H', 'K', 'M'].includes(r?.[k]) ? r[k] : '') : teks(r?.[k])]))).filter((r: any) => Object.values(r).some(Boolean));
  return {
    fokus: teks(d.fokus, 800),
    prioritas: baris(d.prioritas, ['prioritas', 'kaitan', 'indikator'], 3),
    evaluasi: baris(d.evaluasi, ['program', 'target', 'realisasi', 'status', 'bukti'], 15),
    masalah: baris(d.masalah, ['masalah', 'dampak', 'bidang', 'usulan'], 10),
    rencana: baris(d.rencana, ['target', 'pic', 'tenggat', 'ukuran'], 10),
    dukungan: baris(d.dukungan, ['keputusan', 'pihak', 'prioritas'], 8),
    ringkasan: teks(d.ringkasan, 1500),
  };
}

/* ---------------- Pengingat 07.30 (pg_cron) ---------------- */
// Dipanggil pg_cron setiap pukul 07.30 WIB dengan kunci pemanggil privat. Web Push ke perangkat musyrif/ah yang mengaktifkan notifikasi:
// belum mengisi → ajakan mengisi; sudah mencicil → ajakan melengkapi sebelum hari tugas berakhir (14.30).
// Pukul 14.00 WIB (tahap 'akhir'): peringatan kedua yang lebih tegas untuk yang belum mengisi.
/** Pengingat rekap setoran (22 Des 2026): tiap Ahad malam & Rabu malam, untuk musyrif/ah yang masih punya pekan tanpa catatan.
 *  Satu catatan (kehadiran saja) sudah dianggap terisi; pekan yang seluruhnya libur dilewati; pekan lama tetap boleh diisi. */
const SETORAN_MULAI = '2027-01-04';
async function pengingatSetoran(uji = false, kini = hariIni()) {
  const lib = (await q(`SELECT value FROM public.meta WHERE key='libur_pesantren'`)).rows[0]?.value?.daftar || [];
  const awalSem = Number(kini.slice(5, 7)) >= 7 ? kini.slice(0, 4) + '-07-01' : kini.slice(0, 4) + '-01-01';
  let d = awalSem > SETORAN_MULAI ? awalSem : SETORAN_MULAI;
  while (new Date(d + 'T00:00:00Z').getUTCDay() !== 1) d = geserTgl(d, 1);
  const pekan: { ym: string; p: number; dari: string; sampai: string }[] = [];
  for (; geserTgl(d, 6) <= kini; d = geserTgl(d, 7)) {
    const hari = Array.from({ length: 7 }, (_, i) => geserTgl(d, i));
    if (hari.every((h) => lib.some((l: any) => h >= l.dari && h <= l.sampai))) continue;
    pekan.push({ ym: d.slice(0, 7), p: Math.ceil(Number(d.slice(8, 10)) / 7), dari: d, sampai: hari[6] });
  }
  if (!pekan.length) return { pekan: 0, musyrif: 0 };
  const rows = (await q(`WITH w AS (SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(ym text, p int, dari text, sampai text)),
      k AS (SELECT a.username, w.dari, w.sampai, count(*)::int n FROM public.akun a JOIN public.santri s ON s.aktif AND lower(trim(s.musyrif))=lower(trim(a.musyrif_master)) CROSS JOIN w
        WHERE upper(a.aktif)<>'N' AND lower(a.role) NOT IN ('pimpinan','admin') AND coalesce(a.musyrif_master,'')<>''
          AND NOT EXISTS (SELECT 1 FROM public.setoran t WHERE t.santri_id=s.id AND t.ym=w.ym AND t.pekan=w.p)
          AND NOT EXISTS (SELECT 1 FROM public.notif_abaikan b WHERE b.username=a.username AND b.kunci=w.ym||'|'||w.p||'|'||s.halaqah_key) GROUP BY 1,2,3)
    SELECT username, count(*)::int pekan, sum(n)::int isian, max(dari) dari, (array_agg(sampai ORDER BY dari DESC))[1] sampai, (array_agg(n ORDER BY dari DESC))[1] n FROM k GROUP BY 1`, [JSON.stringify(pekan)])).rows;
  if (uji) return { pekan: pekan.length, daftar: pekan, musyrif: rows.length, contoh: rows.slice(0, 5) };
  let terkirim = 0, gagal = 0;
  for (const r of rows) {
    const subs = (await q(`SELECT endpoint,p256dh,auth,username FROM portal.push_langganan WHERE username=$1`, [r.username])).rows;
    if (!subs.length) continue;
    const tg = (t: string) => `${Number(t.slice(8, 10))}/${Number(t.slice(5, 7))}`;
    const isi = r.pekan === 1 ? `Pekan ${tg(r.dari)}–${tg(r.sampai)}: ${r.n} santri belum ada catatan.` : `${r.pekan} pekan belum lengkap; terbaru ${tg(r.dari)}–${tg(r.sampai)} (${r.n} santri).`;
    const h: any = await kirimPush(q, subs, { title: 'Rekap setoran belum selesai', body: `${isi} Masih bisa diisi; cukup kehadiran bila tidak ada setoran.`, url: '/#setor', tag: 'setoran-' + kini });
    terkirim += h?.terkirim || 0; gagal += h?.gagal || 0;
  }
  await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES('sistem','pengingat-setoran',$1,$2)`, [kini, JSON.stringify({ musyrif: rows.length, terkirim, gagal })]);
  return { pekan: pekan.length, musyrif: rows.length, terkirim, gagal };
}
async function pengingat(req: Request, body: any) {
  const k = req.headers.get('x-cadangan-key') || '';
  const sah = k && (await q(`SELECT 1 FROM cadangan_sistem.pengaturan WHERE kunci='kunci_pemanggil' AND nilai=$1`, [k])).rows.length > 0;
  if (!sah) throw fail('Tidak diizinkan.', 403);
  if (body?.tahap === 'setoran') return await pengingatSetoran(body.uji === true, body.uji === true && TGL_RE.test(body.tanggal || '') ? body.tanggal : hariIni());
  await pengaturan(); setCache = null; await pengaturan();
  const t = tugasKini();
  const subs = (await q(`SELECT p.endpoint,p.p256dh,p.auth,p.username,(e.username IS NOT NULL) sudah FROM portal.push_langganan p
      JOIN public.akun a ON a.username=p.username AND upper(a.aktif)<>'N' AND lower(a.role) NOT IN ('pimpinan','admin')
      LEFT JOIN kinerja.absensi e ON e.username=p.username AND e.tanggal=$1`, [t])).rows;
  const batas = BATAS.replace(':', '.');
  const penyesuaian = t < BERLAKU ? ' (masa penyesuaian)' : '';
  const belum = subs.filter((s: any) => !s.sudah), cicil = subs.filter((s: any) => s.sudah);
  // Tahap akhir (14.00 WIB): peringatan tegas hanya untuk yang BELUM mengisi sama sekali, 30 menit sebelum hari tugas ditutup.
  if (body?.tahap === 'akhir') {
    const r = belum.length ? await kirimPush(q, belum, { title: '⚠️ Batas akhir absensi' + penyesuaian, body: `Anda BELUM mengisi absensi hari tugas ini. Pengisian ditutup pukul ${batas} WIB (30 menit lagi) dan tidak dapat diisi susulan. Segera isi sekarang.`, url: '/#absensi', tag: 'absensi-akhir-' + t, requireInteraction: true }) : { terkirim: 0, gagal: 0 };
    await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES('sistem','pengingat-akhir',$1,$2)`, [t, JSON.stringify({ belum: r })]);
    return { tanggal: t, tahap: 'akhir', belum: r };
  }
  const a = belum.length ? await kirimPush(q, belum, { title: 'Absensi musyrif/ah' + penyesuaian, body: `Jam kerja telah selesai. Silakan isi absensi hari ini sebelum pukul ${batas} WIB.`, url: '/#absensi', tag: 'absensi-' + t }) : { terkirim: 0, gagal: 0 };
  const b = cicil.length ? await kirimPush(q, cicil, { title: 'Lengkapi absensi' + penyesuaian, body: `Jam kerja telah selesai. Pastikan absensi hari ini sudah lengkap sebelum pukul ${batas} WIB.`, url: '/#absensi', tag: 'absensi-' + t }) : { terkirim: 0, gagal: 0 };
  await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES('sistem','pengingat',$1,$2)`, [t, JSON.stringify({ belum: a, cicil: b })]);
  return { tanggal: t, belum: a, cicil: b };
}

/* ---------------- Rute ---------------- */
async function handle(path: string, a: Aktor, body: any) {
  const set = await pengaturan();
  if (path === 'saya') {
    const t = tugasKini();
    const entri = (await q(`SELECT ${kolomAbsensi} FROM kinerja.absensi WHERE username=$1 AND tanggal=$2`, [a.username, t])).rows[0] || null;
    return { user: a, hari_ini: hariIni(), tanggal_tugas: t, jam: jamKini(), berlaku: BERLAKU, penyesuaian: t < BERLAKU,
      pengaturan: { kegiatan: set.kegiatan, nonharian: set.nonharian, lembur: set.lembur, jendela: { ...set.jendela, batas: BATAS, berlaku: BERLAKU }, kasi: set.kasi }, entri };
  }
  if (path === 'absen-simpan') {
    const t = tugasKini();
    const koreksi = (a.monitor || a.admin) && body.username && (body.username !== a.username || (body.tanggal && body.tanggal !== t));
    const username = koreksi ? String(body.username) : a.username;
    const tanggal = koreksi ? String(body.tanggal || '') : t;
    if (!TGL_RE.test(tanggal)) throw fail('Tanggal tidak valid.');
    if (!koreksi) {
      // Isian hanya untuk hari tugas berjalan (tidak dapat dirapel); bila hari tugas sudah berganti saat menyimpan, beri tahu.
      if (body.tanggal && body.tanggal !== t) throw fail(`Hari tugas itu sudah berakhir pukul ${BATAS.replace(':', '.')} WIB dan tidak dapat diubah lagi. Muat ulang untuk mengisi hari tugas sekarang; bila ada kekeliruan, hubungi koordinator atau pimpinan.`, 409);
    } else {
      if (tanggal > t) throw fail('Tidak dapat mengisi absensi untuk tanggal mendatang.');
      if (!(await q(`SELECT 1 FROM public.akun WHERE username=$1`, [username])).rows.length) throw fail('Akun tidak ditemukan.');
    }
    const d = await rapikanAbsensi(body);
    const lama = (await q(`SELECT ${kolomAbsensi} FROM kinerja.absensi WHERE username=$1 AND tanggal=$2`, [username, tanggal])).rows[0] || null;
    const row = (await q(`INSERT INTO kinerja.absensi(username,tanggal,hadir,alasan,mulai,selesai,kegiatan,nonharian,imam,izin,lembur,poin,poin_maks,lembur_jam,catatan,diubah_oleh)
      VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16)
      ON CONFLICT(username,tanggal) DO UPDATE SET hadir=excluded.hadir,alasan=excluded.alasan,mulai=excluded.mulai,selesai=excluded.selesai,kegiatan=excluded.kegiatan,
        nonharian=excluded.nonharian,imam=excluded.imam,izin=excluded.izin,lembur=excluded.lembur,poin=excluded.poin,poin_maks=excluded.poin_maks,lembur_jam=excluded.lembur_jam,
        catatan=excluded.catatan,diubah_oleh=excluded.diubah_oleh,diubah_pada=now()
      RETURNING ${kolomAbsensi}`,
      [username, tanggal, d.hadir, d.alasan, d.mulai, d.selesai, JSON.stringify(d.kegiatan), JSON.stringify(d.nonharian), d.imam, d.izin ? JSON.stringify(d.izin) : null, d.lembur ? JSON.stringify(d.lembur) : null, d.poin, d.poin_maks, d.lembur_jam, d.catatan, a.username])).rows[0];
    await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sebelum,sesudah) VALUES($1,$2,$3,$4,$5)`, [a.username, koreksi ? 'absen-koreksi' : 'absen', `${username}@${tanggal}`, lama ? JSON.stringify(lama) : null, JSON.stringify(row)]);
    return { entri: row };
  }
  if (path === 'absen-hapus') {
    if (!a.monitor && !a.admin) throw fail('Hanya pimpinan yang dapat menghapus absensi.', 403);
    const username = String(body.username || ''), tanggal = String(body.tanggal || '');
    if (!TGL_RE.test(tanggal)) throw fail('Tanggal tidak valid.');
    const lama = (await q(`DELETE FROM kinerja.absensi WHERE username=$1 AND tanggal=$2 RETURNING ${kolomAbsensi}`, [username, tanggal])).rows[0];
    if (!lama) throw fail('Absensi tidak ditemukan.', 404);
    await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sebelum) VALUES($1,'absen-hapus',$2,$3)`, [a.username, `${username}@${tanggal}`, JSON.stringify(lama)]);
    return { dihapus: true };
  }
  if (path === 'absen-riwayat') {
    const bulan = bulanOf(body.bulan); const username = String(body.username || a.username);
    if (!(await bolehLihatAbsensi(a, username))) throw fail('Anda tidak memiliki akses ke absensi akun ini.', 403);
    const entri = (await q(`SELECT ${kolomAbsensi} FROM kinerja.absensi WHERE username=$1 AND to_char(tanggal,'YYYY-MM')=$2 ORDER BY tanggal DESC`, [username, bulan])).rows;
    const nama = (await q(`SELECT nama FROM public.akun WHERE username=$1`, [username])).rows[0]?.nama || username;
    return { username, nama, bulan, entri, hari_berjalan: hariBerjalan(bulan) };
  }
  if (path === 'absen-rekap') {
    const bulan = bulanOf(body.bulan);
    let users = await daftarMusyrif();
    if (!a.monitor && !a.admin) {
      if (!a.koordinator.length) throw fail('Rekap absensi hanya untuk koordinator unit dan pimpinan.', 403);
      users = users.filter((u) => u.unit && a.koordinator.includes(u.unit));
    }
    return { bulan, berlaku: BERLAKU, resmi: bulan >= BERLAKU.slice(0, 7), rekap: await rekapAbsensi(bulan, users), pengaturan: { kegiatan: set.kegiatan, nonharian: set.nonharian } };
  }
  if (path === 'absen-harian') {
    // Daftar isian seluruh musyrif/ah pada satu tanggal (pimpinan: semua; koordinator: unitnya).
    const tanggal = String(body.tanggal || tugasKini()); if (!TGL_RE.test(tanggal)) throw fail('Tanggal tidak valid.');
    let users = await daftarMusyrif();
    if (!a.monitor && !a.admin) { if (!a.koordinator.length) throw fail('Hanya koordinator unit dan pimpinan.', 403); users = users.filter((u) => u.unit && a.koordinator.includes(u.unit)); }
    const rows = (await q(`SELECT ${kolomAbsensi} FROM kinerja.absensi WHERE tanggal=$1 AND username=ANY($2::text[])`, [tanggal, users.map((u) => u.username)])).rows;
    const by = new Map(rows.map((r: any) => [r.username, r]));
    return { tanggal, daftar: users.map((u) => ({ ...u, entri: by.get(u.username) || null })) };
  }

  // Laporan kinerja bulanan Kasi (format Formulir Laporan Kinerja Bulanan: A–E).
  if (path === 'kasi-get' || path === 'kasi-simpan') {
    const bidang = String(body.bidang || a.kasi[0] || ''); const periode = bulanOf(body.periode);
    const info = (set.kasi as any[]).find((k) => k.bidang === bidang);
    if (!info) throw fail('Bidang Kasi tidak dikenal.');
    const boleh = a.kasi.includes(bidang) || a.monitor;
    if (!boleh) throw fail('Laporan ini hanya untuk Kasi bidangnya dan pimpinan.', 403);
    if (path === 'kasi-get') {
      const row = (await q(`SELECT bidang,periode,data,status,tinjauan,diubah_oleh,diubah_pada FROM kinerja.laporan_kasi WHERE bidang=$1 AND periode=$2`, [bidang, periode])).rows[0] || null;
      const lalu = row ? null : (await q(`SELECT data FROM kinerja.laporan_kasi WHERE bidang=$1 AND periode<$2 ORDER BY periode DESC LIMIT 1`, [bidang, periode])).rows[0]?.data || null;
      return { info, laporan: row, sebelumnya: lalu, bidang_saya: a.kasi };
    }
    const data = bersihLaporan(body.data);
    const status = body.kirim ? 'dikirim' : 'draf';
    const lama = (await q(`SELECT status FROM kinerja.laporan_kasi WHERE bidang=$1 AND periode=$2`, [bidang, periode])).rows[0];
    if (lama?.status === 'ditinjau' && !a.monitor) throw fail('Laporan sudah ditinjau pimpinan dan tidak dapat diubah lagi.', 409);
    const row = (await q(`INSERT INTO kinerja.laporan_kasi(bidang,periode,data,status,diubah_oleh) VALUES($1,$2,$3::jsonb,$4,$5)
      ON CONFLICT(bidang,periode) DO UPDATE SET data=excluded.data,status=CASE WHEN kinerja.laporan_kasi.status='ditinjau' THEN 'ditinjau' ELSE excluded.status END,diubah_oleh=excluded.diubah_oleh,diubah_pada=now()
      RETURNING bidang,periode,data,status,tinjauan,diubah_oleh,diubah_pada`, [bidang, periode, JSON.stringify(data), status, a.username])).rows[0];
    await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES($1,'kasi-simpan',$2,$3)`, [a.username, `${bidang}@${periode}`, JSON.stringify({ status: row.status })]);
    return { laporan: row };
  }

  // ===== Mulai sini: khusus Monitoring =====
  if (!a.monitor) throw fail('Monitoring kinerja hanya untuk akun pimpinan yang ditugaskan.', 403);
  if (path === 'mon-ringkas') return await ringkasan(bulanOf(body.bulan));
  if (path === 'mon-musyrif') {
    const bulan = bulanOf(body.bulan); const username = String(body.username || '');
    const r = (await ringkasan(bulan)).musyrif.find((x) => x.username === username);
    if (!r) throw fail('Musyrif/ah tidak ditemukan.', 404);
    const absen = (await q(`SELECT ${kolomAbsensi} FROM kinerja.absensi WHERE username=$1 AND to_char(tanggal,'YYYY-MM')=$2 ORDER BY tanggal DESC`, [username, bulan])).rows;
    const tren = (await q(`SELECT to_char(tanggal,'YYYY-MM') bulan, round(100.0*sum(poin) FILTER (WHERE hadir)/nullif(sum(poin_maks) FILTER (WHERE hadir),0),1)::float persen, count(*)::int isi
      FROM kinerja.absensi WHERE username=$1 AND tanggal >= ($2||'-01')::date - interval '5 months' GROUP BY 1 ORDER BY 1`, [username, bulan])).rows;
    const catatan = (await q(`SELECT * FROM kinerja.catatan WHERE sasaran=$1 ORDER BY dibuat_pada DESC LIMIT 30`, [username])).rows;
    return { ringkas: r, absensi: absen, tren, catatan, pengaturan: { kegiatan: set.kegiatan, nonharian: set.nonharian } };
  }
  if (path === 'kasi-tinjau') {
    const bidang = String(body.bidang || ''), periode = bulanOf(body.periode);
    const tinjauan = { catatan: String(body.catatan || '').trim().slice(0, 1500), nilai: ['H', 'K', 'M'].includes(body.nilai) ? body.nilai : '', oleh: a.nama, pada: new Date().toISOString() };
    const row = (await q(`UPDATE kinerja.laporan_kasi SET tinjauan=$3::jsonb,status=CASE WHEN $4 THEN 'ditinjau' ELSE status END,diubah_pada=now() WHERE bidang=$1 AND periode=$2
      RETURNING bidang,periode,data,status,tinjauan,diubah_oleh,diubah_pada`, [bidang, periode, JSON.stringify(tinjauan), !!body.selesai])).rows[0];
    if (!row) throw fail('Laporan bulan ini belum dibuat oleh Kasi.', 404);
    await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES($1,'kasi-tinjau',$2,$3)`, [a.username, `${bidang}@${periode}`, JSON.stringify(tinjauan)]);
    return { laporan: row };
  }
  if (path === 'kasi-buka') {
    // Buka kembali laporan yang sudah ditinjau agar Kasi dapat memperbaikinya.
    const row = (await q(`UPDATE kinerja.laporan_kasi SET status='dikirim',diubah_pada=now() WHERE bidang=$1 AND periode=$2 RETURNING bidang,periode,status`, [String(body.bidang || ''), bulanOf(body.periode)])).rows[0];
    if (!row) throw fail('Laporan tidak ditemukan.', 404);
    return { laporan: row };
  }
  if (path === 'catatan-list') {
    const rows = (await q(`SELECT * FROM kinerja.catatan WHERE ($1='' OR sasaran=$1) AND ($2='' OR status=$2) ORDER BY status='selesai', dibuat_pada DESC LIMIT 200`, [String(body.sasaran || ''), String(body.status || '')])).rows;
    return { catatan: rows };
  }
  if (path === 'catatan-simpan') {
    const sasaran = String(body.sasaran || '').slice(0, 120); const isi = String(body.isi || '').trim();
    if (!sasaran || !isi) throw fail('Isi catatan dan sasarannya.');
    const periode = bulanOf(body.periode);
    const tl = body.tindak_lanjut ? String(body.tindak_lanjut).trim().slice(0, 1500) : null;
    const status = body.status === 'selesai' ? 'selesai' : 'terbuka';
    const row = body.id
      ? (await q(`UPDATE kinerja.catatan SET isi=$2,tindak_lanjut=$3,status=$4,diubah_pada=now() WHERE id=$1 RETURNING *`, [String(body.id), isi.slice(0, 1500), tl, status])).rows[0]
      : (await q(`INSERT INTO kinerja.catatan(sasaran,periode,isi,tindak_lanjut,status,dibuat_oleh) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`, [sasaran, periode, isi.slice(0, 1500), tl, status, a.nama])).rows[0];
    if (!row) throw fail('Catatan tidak ditemukan.', 404);
    return { catatan: row };
  }
  if (path === 'catatan-hapus') {
    const row = (await q(`DELETE FROM kinerja.catatan WHERE id=$1 RETURNING id`, [String(body.id || '')])).rows[0];
    if (!row) throw fail('Catatan tidak ditemukan.', 404);
    return { dihapus: true };
  }
  if (path === 'pengaturan-get') {
    const akun = (await q(`SELECT username,nama,lower(role) role FROM public.akun WHERE upper(aktif)<>'N' ORDER BY nama`)).rows;
    return { pengaturan: set, akun };
  }
  if (path === 'pengaturan-simpan') {
    const key = String(body.key || ''); const v = body.value;
    if (!(KUNCI_SET as readonly string[]).includes(key)) throw fail('Pengaturan tidak dikenal.');
    if (JSON.stringify(v ?? null).length > 20000) throw fail('Pengaturan terlalu besar.');
    let bersih: any;
    if (key === 'kegiatan') {
      if (!Array.isArray(v) || !v.length || v.length > 30) throw fail('Daftar kegiatan tidak valid.');
      bersih = v.map((x: any) => ({ k: String(x.k || '').trim(), l: String(x.l || '').trim().slice(0, 160), p: Number(x.p) }));
      if (bersih.some((x: any) => !/^[a-z0-9_]{2,30}$/.test(x.k) || !x.l || !Number.isInteger(x.p) || x.p < 0 || x.p > 10) || new Set(bersih.map((x: any) => x.k)).size !== bersih.length) throw fail('Setiap kegiatan perlu kode unik, nama, dan poin 0–10.');
    } else if (key === 'nonharian') {
      if (!Array.isArray(v) || v.length > 30) throw fail('Daftar kegiatan tidak valid.');
      bersih = v.map((x: any) => ({ k: String(x.k || '').trim(), l: String(x.l || '').trim().slice(0, 160) }));
      if (bersih.some((x: any) => !/^[a-z0-9_]{2,30}$/.test(x.k) || !x.l) || new Set(bersih.map((x: any) => x.k)).size !== bersih.length) throw fail('Setiap kegiatan perlu kode unik dan nama.');
    } else if (key === 'lembur') {
      if (!Array.isArray(v) || v.length > 20) throw fail('Daftar lembur tidak valid.');
      bersih = v.map((x: any) => String(x).trim().slice(0, 120)).filter(Boolean);
    } else if (key === 'jendela') {
      if (!JAM_RE.test(v?.batas || '') || !JAM_RE.test(v?.pengingat || '')) throw fail('Jam tidak valid.');
      bersih = { batas: v.batas, pengingat: v.pengingat, berlaku: TGL_RE.test(v.berlaku || '') ? v.berlaku : (set.jendela.berlaku || BERLAKU) };
    } else if (key === 'kasi') {
      if (!Array.isArray(v) || v.length > 10) throw fail('Daftar Kasi tidak valid.');
      bersih = v.map((x: any) => ({ bidang: String(x.bidang || '').trim(), nama: String(x.nama || '').trim().slice(0, 80), username: String(x.username || '').trim() }));
      if (bersih.some((x: any) => !/^[a-z0-9_-]{2,30}$/.test(x.bidang) || !x.nama)) throw fail('Setiap Kasi perlu kode bidang dan nama jabatan.');
    } else if (key === 'wa') {
      // Nomor WA per akun untuk pengingat; kosong = hapus (kembali ke direktori Mutabaah).
      const u = String(v?.username || ''), n = String(v?.nomor || '').replace(/\D/g, '').replace(/^0/, '62');
      if (!/^[\w.@-]{1,120}$/.test(u)) throw fail('Akun tidak valid.');
      if (n && !/^62\d{8,13}$/.test(n)) throw fail('Nomor WhatsApp tidak valid. Gunakan format 08… atau 62….');
      bersih = { ...(set.wa || {}) }; if (n) bersih[u] = n; else delete bersih[u];
    } else if (key === 'monitor') {
      if (!Array.isArray(v) || !v.length || v.length > 10) throw fail('Daftar akun monitoring tidak valid.');
      bersih = [...new Set(v.map((x: any) => String(x).trim()).filter(Boolean))];
      if (!bersih.includes(a.username)) throw fail('Akun Anda sendiri harus tetap ada di daftar agar tidak terkunci.');
    }
    await q(`INSERT INTO kinerja.pengaturan(key,value,diubah_oleh) VALUES($1,$2::jsonb,$3) ON CONFLICT(key) DO UPDATE SET value=excluded.value,diubah_oleh=excluded.diubah_oleh,diubah_pada=now()`, [key, JSON.stringify(bersih), a.username]);
    await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES($1,'pengaturan',$2,$3)`, [a.username, key, JSON.stringify(bersih)]);
    setCache = null;
    return { pengaturan: await pengaturan() };
  }
  throw fail('Rute tidak dikenal.', 404);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return reply(req, { ok: true, app: 'Kinerja Kepesantrenan Nuris' });
  try {
    if (Number(req.headers.get('content-length')) > 200000) throw fail('Permintaan terlalu besar.');
    const body = await req.json().catch(() => ({}));
    const path = new URL(req.url).pathname.split('/').pop() || '';
    if (path === 'pengingat') return reply(req, { ok: true, ...(await pengingat(req, body)) });
    const a = await identity(req);
    return reply(req, { ok: true, ...(await handle(path, a, body)) });
  } catch (e: any) {
    console.error('kinerja', e.status || e.code || 'error', e.status ? '' : e.message);
    const msg = e.status ? e.message : /^(23505|23503|23514|23502|22P02|22007|22008)$/.test(e.code || '') ? 'Data tidak valid.' : 'Permintaan gagal. Coba lagi sebentar.';
    return reply(req, { ok: false, error: { message: msg } }, e.status || 400);
  }
});
