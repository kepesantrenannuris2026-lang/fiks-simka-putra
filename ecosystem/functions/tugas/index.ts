// Tugas isian musyrif/ah (26 Des 2026): daftar pekerjaan yang belum dikerjakan agar data santri lengkap.
// Rute `pengingat` (28 Des 2026): satu notifikasi HP per hari berisi semua tugas, dipanggil cron 07.30 WIB dengan kunci sistem.
// Dihitung langsung dari basis data (tanpa AI); isian santri hanya dibaca. Rute `asisten` (1 Jan 2027): data santri untuk asisten Beranda.
// Aturan: pekan setoran Senin–Ahad (pekan milik bulan Seninnya), mulai 4 Jan 2027;
// pekan yang sudah ada absennya dianggap terisi; Yaumiyyah minimal 3 bulan (bulan libur tidak ditagih); akhlak sekali per
// semester (diingatkan 2 bulan terakhir semester); semester ganjil 2026/2027 dianggap tuntas.
import { q, akunSesi } from './db.ts';
import { kirimPush } from './webpush.ts';
const origins = ['https://kepesantrenan-nuris.kepesantrenannuris.workers.dev', 'http://localhost:4173', 'http://localhost:3400'];
const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });
function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return { 'Access-Control-Allow-Origin': origins.includes(o) ? o : origins[0], 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Max-Age': '600', Vary: 'Origin', 'Cache-Control': 'no-store' };
}
const reply = (req: Request, data: unknown, status = 200) => Response.json(data, { status, headers: cors(req) });

const TGL_RE = /^\d{4}-\d{2}-\d{2}$/, JAM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const SETORAN_MULAI = '2027-01-04', TUNTAS_SAMPAI = '2026-12', MIN_BULAN = 3;
export const UNITS = ['SMP Ikhwan', 'SMA Ikhwan', 'MA Ikhwan', 'SMP Akhwat', 'SMA Akhwat', 'MA Akhwat'];
const KAMAR_UNIT = `(k.unit||' '||CASE k.lingkungan WHEN 'PUTRA' THEN 'Ikhwan' ELSE 'Akhwat' END)`;
const geser = (t: string, n: number) => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const hariDalam = (b: string) => new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7), 0)).getUTCDate();
const BULAN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tglPendek = (t: string) => `${Number(t.slice(8, 10))} ${BULAN[Number(t.slice(5, 7))].slice(0, 3)}`;

type Libur = { dari: string; sampai: string };
export type Waktu = { tanggal: string; jam: string };
/** Waktu WIB sekarang (atau waktu uji). */
function waktuKini(): Waktu { const w = new Date(Date.now() + 7 * 3600e3).toISOString(); return { tanggal: w.slice(0, 10), jam: w.slice(11, 16) }; }

/** Semester berjalan: genap Jan–Jun (sem 2, TA (y-1)/y), ganjil Jul–Des (sem 1, TA y/(y+1)). */
export function semesterOf(t: string) {
  const y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7));
  const sem = m >= 7 ? 1 : 2, ta = sem === 1 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
  const bulan = Array.from({ length: 6 }, (_, i) => `${y}-${String((sem === 1 ? 7 : 1) + i).padStart(2, '0')}`);
  return { sem, ta, bulan, awal: bulan[0] + '-01', tuntas: bulan[5] <= TUNTAS_SAMPAI, akhir: m === 5 || m === 6 || m === 11 || m === 12 };
}
const semuaLibur = (hari: string[], lib: Libur[]) => hari.every((h) => lib.some((l) => h >= l.dari && h <= l.sampai));
/** Pekan setoran yang sudah selesai (Ahad ≤ hari ini) pada semester berjalan, mulai 4 Jan 2027, tanpa pekan libur penuh. */
export function pekanSelesai(kini: string, lib: Libur[]) {
  const s = semesterOf(kini);
  let d = s.awal > SETORAN_MULAI ? s.awal : SETORAN_MULAI;
  while (new Date(d + 'T00:00:00Z').getUTCDay() !== 1) d = geser(d, 1);
  const out: { ym: string; p: number; dari: string; sampai: string }[] = [];
  for (; geser(d, 6) <= kini; d = geser(d, 7)) {
    const hari = Array.from({ length: 7 }, (_, i) => geser(d, i));
    if (semuaLibur(hari, lib)) continue;
    out.push({ ym: d.slice(0, 7), p: Math.ceil(Number(d.slice(8, 10)) / 7), dari: d, sampai: hari[6] });
  }
  return out;
}
/** Bulan Yaumiyyah yang sudah selesai dan tidak penuh libur (ditagih). Target berjalan = min(3, bulan selesai). */
export function bulanYaumiyyah(kini: string, lib: Libur[]) {
  const s = semesterOf(kini), ym = kini.slice(0, 7);
  const ditagih = (b: string) => !semuaLibur(Array.from({ length: hariDalam(b) }, (_, i) => `${b}-${String(i + 1).padStart(2, '0')}`), lib);
  const selesai = s.bulan.filter((b) => b < ym && ditagih(b));
  return { selesai, target: Math.min(MIN_BULAN, selesai.length) };
}

async function pengaturan() {
  const [lib, jen, koor] = await Promise.all([
    q(`SELECT value FROM public.meta WHERE key='libur_pesantren'`),
    q(`SELECT value FROM kinerja.pengaturan WHERE key='jendela'`).catch(() => ({ rows: [] })),
    q(`SELECT value FROM rapor_pesantren.pengaturan WHERE key='koordinator'`),
  ]);
  const libur: Libur[] = (lib.rows[0]?.value?.daftar || []).filter((l: any) => TGL_RE.test(l?.dari || '') && TGL_RE.test(l?.sampai || '') && l.dari <= l.sampai);
  const j = jen.rows[0]?.value || {};
  return { libur, berlaku: TGL_RE.test(j.berlaku || '') ? j.berlaku : '2027-01-04', batas: JAM_RE.test(j.batas || '') ? j.batas : '14:30', pengingat: JAM_RE.test(j.pengingat || '') ? j.pengingat : '07:30', koordinator: (koor.rows[0]?.value || {}) as Record<string, string[]> };
}

/** Hitungan tugas semua musyrif/ah aktif sekaligus (satu putaran kueri), per username. */
async function hitungSemua(w: Waktu, absenPenyesuaian = false) {
  const set = await pengaturan();
  const s = semesterOf(w.tanggal);
  const pekan = s.tuntas ? [] : pekanSelesai(w.tanggal, set.libur);
  const yb = s.tuntas ? { selesai: [], target: 0 } : bulanYaumiyyah(w.tanggal, set.libur);
  const tugasHari = w.jam >= set.batas ? w.tanggal : geser(w.tanggal, -1);
  const cekAbsen = (absenPenyesuaian || tugasHari >= set.berlaku) && w.jam >= set.pengingat && w.jam < set.batas;
  const [akun, setoran, juz, yaum, akhlak, absen] = await Promise.all([
    q(`WITH hal AS (SELECT lower(trim(musyrif)) m, unit, count(*) n FROM public.santri WHERE aktif AND coalesce(musyrif,'')<>'' GROUP BY 1,2),
        hal1 AS (SELECT DISTINCT ON (m) m, unit FROM hal ORDER BY m, n DESC),
        kam AS (SELECT k.wali_username u, ${KAMAR_UNIT} unit, count(*) n FROM rapor_pesantren.kamar k WHERE k.aktif AND k.wali_username IS NOT NULL GROUP BY 1,2),
        kam1 AS (SELECT DISTINCT ON (u) u, unit FROM kam ORDER BY u, n DESC)
      SELECT a.username, a.nama, coalesce(h.unit, k.unit) unit FROM public.akun a LEFT JOIN hal1 h ON h.m=lower(trim(a.musyrif_master)) LEFT JOIN kam1 k ON k.u=a.username
      WHERE upper(a.aktif)<>'N' AND lower(a.role) NOT IN ('pimpinan','admin')`),
    pekan.length ? q(`WITH w AS (SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(ym text, p int, dari text, sampai text))
      SELECT a.username, w.dari, w.sampai, count(*)::int n FROM public.akun a JOIN public.santri s ON s.aktif AND lower(trim(s.musyrif))=lower(trim(a.musyrif_master)) CROSS JOIN w
      WHERE upper(a.aktif)<>'N' AND coalesce(a.musyrif_master,'')<>''
        AND NOT EXISTS (SELECT 1 FROM public.setoran t WHERE t.santri_id=s.id AND t.ym=w.ym AND t.pekan=w.p)
        AND NOT EXISTS (SELECT 1 FROM public.notif_abaikan b WHERE b.username=a.username AND b.kunci=w.ym||'|'||w.p||'|'||s.halaqah_key)
      GROUP BY 1,2,3 ORDER BY 2`, [JSON.stringify(pekan)]) : Promise.resolve({ rows: [] }),
    // Tanda juz: juz penuh dari hafalan terverifikasi (atau hafalan awal) belum ditandai. Batas bawah, jadi tidak pernah berlebih.
    q(`SELECT a.username, count(*)::int n FROM public.akun a JOIN public.santri s ON s.aktif AND lower(trim(s.musyrif))=lower(trim(a.musyrif_master))
      JOIN public.hafalan h ON h.santri_id=s.id
      WHERE upper(a.aktif)<>'N' AND coalesce(a.musyrif_master,'')<>''
        AND floor(coalesce(h.baris_terverifikasi, h.baris_awal, 0)/300.0) > coalesce(array_length(string_to_array(nullif(trim(h.juz_selesai),''),','),1),0)
      GROUP BY 1`),
    yb.target ? q(`WITH ws AS (SELECT s.id, coalesce(g.wali_username, k.wali_username) u FROM public.santri s
          JOIN rapor_pesantren.anggota g ON g.santri_id=s.id JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif WHERE s.aktif),
        isi AS (SELECT santri_id, count(DISTINCT bulan)::int n FROM yaumiyyah.bulanan b
          WHERE b.bulan = ANY($1::text[]) AND EXISTS (SELECT 1 FROM jsonb_each(coalesce(b.aktivitas,'{}'::jsonb)) e WHERE e.value <> 'null'::jsonb) GROUP BY 1)
      SELECT ws.u username, count(*)::int n, sum($2::int - coalesce(i.n,0))::int kurang FROM ws LEFT JOIN isi i ON i.santri_id=ws.id
      WHERE ws.u IS NOT NULL AND coalesce(i.n,0) < $2 GROUP BY 1`, [s.bulan, yb.target]) : Promise.resolve({ rows: [] }),
    !s.tuntas && s.akhir ? q(`SELECT coalesce(g.wali_username, k.wali_username) username, count(*)::int n FROM public.santri s
        JOIN rapor_pesantren.anggota g ON g.santri_id=s.id JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif
        LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$1 AND n.semester=$2
      WHERE s.aktif AND (SELECT count(*) FROM jsonb_object_keys(CASE WHEN jsonb_typeof(n.data->'akhlak')='object' THEN n.data->'akhlak' ELSE '{}'::jsonb END)) < 5
      GROUP BY 1`, [s.ta, s.sem]) : Promise.resolve({ rows: [] }),
    cekAbsen ? q(`SELECT username FROM kinerja.absensi WHERE tanggal=$1`, [tugasHari]) : Promise.resolve({ rows: [] }),
  ]);
  const sudahAbsen = new Set(absen.rows.map((r: any) => r.username));
  const per = new Map<string, any>();
  for (const a of akun.rows) per.set(a.username, { username: a.username, nama: a.nama, unit: a.unit || null, tugas: [] as any[] });
  const tambah = (u: string, t: any) => per.get(u)?.tugas.push(t);
  const grupSetoran = new Map<string, any[]>();
  for (const r of setoran.rows) (grupSetoran.get(r.username) || grupSetoran.set(r.username, []).get(r.username)!).push(r);
  for (const [u, L] of grupSetoran) {
    const baru = L[L.length - 1];
    tambah(u, { id: 'setoran', judul: 'Rekap setoran pekanan', jumlah: L.reduce((x, r) => x + r.n, 0), satuan: 'isian santri', pekan: L.length,
      rincian: L.length === 1 ? `Pekan ${tglPendek(baru.dari)}–${tglPendek(baru.sampai)}: ${baru.n} santri belum ada catatan.` : `${L.length} pekan belum lengkap; terbaru ${tglPendek(baru.dari)}–${tglPendek(baru.sampai)} (${baru.n} santri).`,
      saran: 'Cukup catat kehadiran bila santri tidak setor pada pekan itu.', tautan: 'setor', prioritas: 1 });
  }
  if (cekAbsen) for (const a of akun.rows) if (!sudahAbsen.has(a.username))
    tambah(a.username, { id: 'absensi', judul: 'Absensi hari ini', jumlah: 1, satuan: 'isian', rincian: `Belum diisi. Pengisian ditutup pukul ${set.batas.replace(':', '.')} WIB.`, tautan: 'absensi', prioritas: 0 });
  for (const r of yaum.rows) tambah(r.username, { id: 'yaumiyyah', judul: 'Mutabaah Yaumiyyah', jumlah: r.n, satuan: 'santri', kurang: r.kurang,
    rincian: `${r.n} santri kamar Anda baru terisi kurang dari ${yb.target} bulan (dari ${yb.selesai.length} bulan yang sudah lewat semester ini).`,
    saran: `Minimal ${MIN_BULAN} bulan per semester; bulan libur tidak dihitung.`, tautan: 'yaumiyyah:isian', prioritas: 2 });
  for (const r of akhlak.rows) tambah(r.username, { id: 'akhlak', judul: 'Penilaian akhlak semester', jumlah: r.n, satuan: 'santri',
    rincian: `${r.n} santri kamar Anda belum lengkap kelima aspek akhlaknya.`, saran: 'Dinilai sekali per semester, sebelum rapor dicetak.', tautan: 'yaumiyyah:akhlak', prioritas: 3 });
  for (const r of juz.rows) tambah(r.username, { id: 'juz', judul: 'Tanda juz hafalan', jumlah: r.n, satuan: 'santri',
    rincian: `${r.n} santri halaqah Anda punya juz yang sudah tuntas tetapi belum bisa ditandai otomatis.`, saran: 'Catatan lamanya tidak lengkap. Cukup tandai sekali.', tautan: 'mutabaah:santri', prioritas: 4 });
  for (const p of per.values()) p.tugas.sort((a: any, b: any) => a.prioritas - b.prioritas);
  return { semester: { ta: s.ta, sem: s.sem, tuntas: s.tuntas }, per, set, penyesuaian: tugasHari < set.berlaku };
}

/** Satu notifikasi per hari: satu baris per tugas. Hari libur pesantren: hanya absensi. Kosong → tidak dikirim. */
export function pesanHarian(tugas: any[], o: { batas: string; penyesuaian: boolean; libur: boolean; tanggal: string }) {
  const L = tugas.filter((t) => !o.libur || t.id === 'absensi');
  if (!L.length) return null;
  const jam = o.batas.replace(':', '.');
  const baris = L.map((t) => t.id === 'absensi' ? `Absensi hari ini, ditutup pukul ${jam}${o.penyesuaian ? ' (masa penyesuaian)' : ''}`
    : `${t.judul}: ${t.jumlah} ${t.satuan}${t.pekan > 1 ? `, ${t.pekan} pekan` : ''}`);
  const satu = L.length === 1 ? ({ absensi: '/#absensi', setoran: '/#setor' } as Record<string, string>)[L[0].id] : '';
  return { title: L.length === 1 ? 'Satu tugas menunggu' : `${L.length} tugas menunggu`, body: baris.join('\n'), url: satu || '/', tag: 'tugas-' + o.tanggal };
}
async function pengingatHarian(w: Waktu, uji: boolean) {
  const { per, set, penyesuaian } = await hitungSemua(w, true);
  const o = { batas: set.batas, penyesuaian, libur: semuaLibur([w.tanggal], set.libur), tanggal: w.tanggal };
  const subs = (await q(`SELECT endpoint,p256dh,auth,username FROM portal.push_langganan`)).rows;
  const grup = new Map<string, any[]>();
  for (const s of subs) (grup.get(s.username) || grup.set(s.username, []).get(s.username)!).push(s);
  const antre = [...per.values()].map((p) => ({ pesan: pesanHarian(p.tugas, o), hp: grup.get(p.username) })).filter((x) => x.pesan && x.hp) as { pesan: any; hp: any[] }[];
  const akun = antre.length, contoh = antre.slice(0, 5).map((x) => ({ hp: x.hp.length, ...x.pesan }));
  let terkirim = 0, gagal = 0;
  if (!uji) await Promise.all(Array.from({ length: 6 }, async () => {
    while (antre.length) { const x = antre.shift()!; const h = await kirimPush(q as any, x.hp, x.pesan); terkirim += h.terkirim; gagal += h.gagal; }
  }));
  if (!uji) await q(`INSERT INTO kinerja.audit(username,aksi,sasaran,sesudah) VALUES('sistem','pengingat-harian',$1,$2)`, [w.tanggal, JSON.stringify({ akun, terkirim, gagal })]);
  return { ok: true, tanggal: w.tanggal, jam: w.jam, akun, terkirim, gagal, ...(uji ? { uji: true, contoh } : {}) };
}

const ringkas = (p: any) => ({ username: p.username, nama: p.nama, unit: p.unit, total: p.tugas.length, tugas: Object.fromEntries(p.tugas.map((t: any) => [t.id, t.jumlah])) });
async function tampilan(username: string, role: string, w: Waktu) {
  const { semester, per, set } = await hitungSemua(w);
  const admin = ['pimpinan', 'admin'].includes(role);
  const units = set.koordinator[username] || [];
  const saya = per.get(username) || { username, tugas: [] };
  const out: any = { ok: true, tanggal: w.tanggal, jam: w.jam, semester, tugas: saya.tugas };
  if (admin || units.length) {
    const tim = [...per.values()].filter((p) => p.username !== username && (admin || units.includes(p.unit))).map(ringkas);
    tim.sort((a, b) => b.total - a.total || String(a.nama).localeCompare(String(b.nama)));
    const unit: Record<string, any> = {};
    for (const p of tim) { const u = (unit[p.unit || 'Lainnya'] ??= { musyrif: 0, belum: 0, tugas: {} as Record<string, number> }); u.musyrif++; if (p.total) u.belum++; for (const [k, n] of Object.entries(p.tugas)) u.tugas[k] = (u.tugas[k] || 0) + (n as number); }
    out.tim = { cakupan: admin ? 'semua' : units, unit, musyrif: tim };
  }
  return out;
}

/** Data untuk asisten Beranda (1 Jan 2027): santri yang memang boleh dibuka akun ini (halaqah, kamar, atau unitnya; sama dengan
 *  Rapor Pesantren) dan nama santri di balik tiap tugas. Hanya dibaca; tidak pernah dikirim ke AI (penyamaran nama ada di peramban). */
async function dataAsisten(a: { username: string; role: string; musyrif_master?: string }, w: Waktu) {
  const set = await pengaturan(), s = semesterOf(w.tanggal), admin = ['pimpinan', 'admin'].includes(a.role);
  const mus = String(a.musyrif_master || '').trim().toLowerCase(), koor = set.koordinator[a.username] || [];
  const santri = (await q(`WITH ks AS (SELECT g.santri_id, k.id kamar_id, k.nama kamar, k.wali_label, coalesce(g.wali_username,k.wali_username) wali, ${KAMAR_UNIT} unit_kamar
        FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif),
      ampu AS (SELECT DISTINCT unit_kamar u FROM ks WHERE wali=$1)
    SELECT s.id, s.nama, s.unit, s.tingkat, s.halaqah, s.musyrif, ks.kamar_id, ks.kamar, coalesce(w.nama, ks.wali_label) wali,
      (lower(trim(s.musyrif))=$2 AND $2<>'') AS h, coalesce(ks.wali=$1,false) AS k
    FROM public.santri s LEFT JOIN ks ON ks.santri_id=s.id LEFT JOIN public.akun w ON w.username=ks.wali
    WHERE s.aktif AND ($3 OR (lower(trim(s.musyrif))=$2 AND $2<>'') OR ks.wali=$1 OR s.unit=ANY($4::text[]) OR s.unit IN (SELECT u FROM ampu))
    ORDER BY s.nama`, [a.username, mus, admin, koor])).rows;
  const rincian: Record<string, any> = {};
  if (!admin) {
    const pekan = s.tuntas ? [] : pekanSelesai(w.tanggal, set.libur), yb = s.tuntas ? { selesai: [], target: 0 } : bulanYaumiyyah(w.tanggal, set.libur);
    const kosong = Promise.resolve({ rows: [] as any[] });
    const [st, jz, ya, ak] = await Promise.all([
      mus && pekan.length ? q(`WITH w AS (SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(ym text, p int, dari text, sampai text))
        SELECT w.dari, w.sampai, json_agg(s.id ORDER BY s.nama) id FROM public.santri s CROSS JOIN w WHERE s.aktif AND lower(trim(s.musyrif))=$2
          AND NOT EXISTS (SELECT 1 FROM public.setoran t WHERE t.santri_id=s.id AND t.ym=w.ym AND t.pekan=w.p)
          AND NOT EXISTS (SELECT 1 FROM public.notif_abaikan b WHERE b.username=$3 AND b.kunci=w.ym||'|'||w.p||'|'||s.halaqah_key)
        GROUP BY 1,2 ORDER BY 1 DESC`, [JSON.stringify(pekan), mus, a.username]) : kosong,
      mus ? q(`SELECT s.id FROM public.santri s JOIN public.hafalan h ON h.santri_id=s.id WHERE s.aktif AND lower(trim(s.musyrif))=$1
        AND floor(coalesce(h.baris_terverifikasi, h.baris_awal, 0)/300.0) > coalesce(array_length(string_to_array(nullif(trim(h.juz_selesai),''),','),1),0) ORDER BY s.nama`, [mus]) : kosong,
      yb.target ? q(`SELECT s.id, ($3::int - count(DISTINCT b.bulan))::int kurang FROM public.santri s JOIN rapor_pesantren.anggota g ON g.santri_id=s.id JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif
          LEFT JOIN yaumiyyah.bulanan b ON b.santri_id=s.id AND b.bulan=ANY($2::text[]) AND EXISTS (SELECT 1 FROM jsonb_each(coalesce(b.aktivitas,'{}'::jsonb)) e WHERE e.value <> 'null'::jsonb)
        WHERE s.aktif AND coalesce(g.wali_username,k.wali_username)=$1 GROUP BY s.id, s.nama HAVING count(DISTINCT b.bulan) < $3::int ORDER BY s.nama`, [a.username, s.bulan, yb.target]) : kosong,
      !s.tuntas && s.akhir ? q(`SELECT s.id FROM public.santri s JOIN rapor_pesantren.anggota g ON g.santri_id=s.id JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif
          LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$2 AND n.semester=$3
        WHERE s.aktif AND coalesce(g.wali_username,k.wali_username)=$1
          AND (SELECT count(*) FROM jsonb_object_keys(CASE WHEN jsonb_typeof(n.data->'akhlak')='object' THEN n.data->'akhlak' ELSE '{}'::jsonb END)) < 5 ORDER BY s.nama`, [a.username, s.ta, s.sem]) : kosong,
    ]);
    if (st.rows.length) rincian.setoran = st.rows.map((r: any) => ({ pekan: `${tglPendek(r.dari)}–${tglPendek(r.sampai)}`, id: r.id }));
    if (jz.rows.length) rincian.juz = jz.rows.map((r: any) => r.id);
    if (ya.rows.length) rincian.yaumiyyah = ya.rows.map((r: any) => ({ id: r.id, kurang: r.kurang }));
    if (ak.rows.length) rincian.akhlak = ak.rows.map((r: any) => r.id);
  }
  return { ok: true, peran: admin ? 'pimpinan' : koor.length ? 'koordinator' : 'musyrif', santri, rincian };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return reply(req, { ok: true, app: 'Tugas isian Kepesantrenan Nuris' });
  try {
    if (Number(req.headers.get('content-length')) > 4000) throw fail('Permintaan terlalu besar.');
    const body = await req.json().catch(() => ({}));
    const path = new URL(req.url).pathname.split('/').pop() || '';
    if (path === 'uji' || path === 'pengingat') {
      // Pratinjau untuk pengujian: tampilan akun tertentu pada tanggal/jam tertentu. Hanya dengan kunci sistem.
      const k = req.headers.get('x-cadangan-key') || '';
      const sah = k && (await q(`SELECT 1 FROM cadangan_sistem.pengaturan WHERE kunci='kunci_pemanggil' AND nilai=$1`, [k])).rows.length > 0;
      if (!sah) throw fail('Tidak diizinkan.', 403);
      const waktu = { tanggal: TGL_RE.test(body.tanggal || '') ? body.tanggal : waktuKini().tanggal, jam: JAM_RE.test(body.jam || '') ? body.jam : waktuKini().jam };
      // {"uji":true} = hitung & tampilkan contoh pesan tanpa mengirim; tanggal/jam uji hanya berlaku di mode itu.
      if (path === 'pengingat') return reply(req, await pengingatHarian(body.uji === true ? waktu : waktuKini(), body.uji === true));
      const a = (await q(`SELECT username, lower(role) role, musyrif_master FROM public.akun WHERE username=$1`, [String(body.username || '')])).rows[0];
      if (!a) throw fail('Akun tidak ditemukan.', 404);
      if (body.asisten === true) return reply(req, await dataAsisten(a, waktu));
      return reply(req, await tampilan(a.username, a.role, waktu));
    }
    if (path !== 'saya' && path !== 'asisten') throw fail('Rute tidak dikenal.', 404);
    const a = (await akunSesi(req))[0];
    if (path === 'asisten') return reply(req, await dataAsisten({ ...a, role: String(a.role).toLowerCase() }, waktuKini()));
    return reply(req, await tampilan(a.username, String(a.role).toLowerCase(), waktuKini()));
  } catch (e: any) {
    console.error('tugas', e.status || e.code || 'error', e.status ? '' : e.message);
    return reply(req, { ok: false, error: { message: e.status ? e.message : 'Permintaan gagal. Coba lagi sebentar.' } }, e.status || 400);
  }
});
