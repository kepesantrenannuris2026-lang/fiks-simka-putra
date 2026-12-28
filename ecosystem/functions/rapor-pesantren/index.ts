// Rapor Pesantren (per kamar). Sesi & akun = Mutabaah (public.sesi/public.akun). Data di skema privat rapor_pesantren.
// Wali kamar: akses PENUH untuk kamar ampuannya, dan dapat membuka seluruh kamar di unit yang sama (mis. MA Putra)
// khusus untuk mengisi nilai Kajian Kitab & Pidato (penguji sering musyrif lain). Koordinator unit & pimpinan: penuh.
import pg from 'npm:pg@8.13.1';
import { semesterMonths, semesterReport, validateMonth, validMonth, setLibur } from './yaumiyyahModel.ts';
import { endpointSah, kirimPush, vapid } from './webpush.ts';

const origins = ['https://kepesantrenan-nuris.kepesantrenannuris.workers.dev', 'https://kepesantrenannuris.netlify.app', 'http://localhost:4173', 'http://localhost:3400'];
const direct = new URL(Deno.env.get('SUPABASE_DB_URL')!);
const ref = direct.hostname.replace(/^db\./, '').split('.')[0];
let poolPromise: Promise<any> | null = null;
async function connectPool() {
  for (const host of ['aws-0-ap-southeast-1.pooler.supabase.com', 'aws-1-ap-southeast-1.pooler.supabase.com']) {
    const pool = new pg.Pool({ connectionString: `postgres://postgres.${ref}:${encodeURIComponent(decodeURIComponent(direct.password))}@${host}:6543/postgres`, ssl: { rejectUnauthorized: false }, max: 1, idleTimeoutMillis: 4000, connectionTimeoutMillis: 10000 });
    pool.on('error', () => {});
    try { await pool.query('SELECT 1'); return pool; } catch { await pool.end().catch(() => {}); }
  }
  throw Object.assign(new Error('Server database belum dapat dihubungi. Coba lagi sebentar.'), { status: 503 });
}
const getPool = () => poolPromise ??= connectPool().catch((e) => { poolPromise = null; throw e; });
const q = async (sql: string, args: unknown[] = []) => (await getPool()).query(sql, args);
const fail = (message: string, status = 400) => Object.assign(new Error(message), { status });

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return { 'Access-Control-Allow-Origin': origins.includes(o) ? o : origins[0], 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Max-Age': '600', Vary: 'Origin', 'Cache-Control': 'no-store' };
}
const reply = (req: Request, data: unknown, status = 200) => Response.json(data, { status, headers: cors(req) });

async function identity(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || token.length > 512) throw fail('Sesi berakhir. Silakan masuk kembali.', 401);
  const { rows } = await q(`SELECT a.username,a.nama,a.role,a.musyrif_master FROM public.sesi s JOIN public.akun a ON a.username=s.data->>'username'
    WHERE s.token=$1 AND s.expires_at>now() AND upper(a.aktif)<>'N'`, [token]);
  if (!rows.length) throw fail('Sesi berakhir atau akun dinonaktifkan. Silakan masuk kembali.', 401);
  const a = rows[0];
  const admin = ['pimpinan', 'admin'].includes(String(a.role).toLowerCase());
  const koor: string[] = admin ? [] : (await koordinatorMap())[a.username] || [];
  // Unit kamar ampuan (wali kamar atau wali anggota): seluruh kamar di unit itu dapat dibuka untuk Kajian Kitab.
  const ampu: string[] = admin ? [] : (await q(`SELECT DISTINCT ${KAMAR_UNIT} AS u FROM rapor_pesantren.kamar k WHERE k.aktif AND (k.wali_username=$1
      OR EXISTS (SELECT 1 FROM rapor_pesantren.anggota x WHERE x.kamar_id=k.id AND x.wali_username=$1))`, [a.username])).rows.map((r: any) => r.u);
  return { username: a.username as string, nama: a.nama as string, admin, koordinator: koor, unitAmpu: ampu, units: [...new Set([...koor, ...ampu])], musyrif: String(a.musyrif_master || '') };
}
// Koordinator unit (Pengaturan > Koordinator): username → ['MA Ikhwan', ...]. Bawaan sesuai daftar koordinator SIMKA.
export const KOOR_UNITS = ['SMP Ikhwan', 'SMA Ikhwan', 'MA Ikhwan', 'SMP Akhwat', 'SMA Akhwat', 'MA Akhwat'];
const KOOR_DEFAULT: Record<string, string[]> = { 'arif.haryadi': ['SMP Ikhwan'], 'muh.hisom': ['SMA Ikhwan'], muhlisin: ['MA Ikhwan'], 'lubna.nadiyatuz': ['SMP Akhwat'], 'hajar.nur': ['SMA Akhwat'], 'siti.muawanah': ['MA Akhwat'] };
let koorCache: { at: number; map: Record<string, string[]> } | null = null;
async function koordinatorMap() {
  if (koorCache && Date.now() - koorCache.at < 30000) return koorCache.map;
  const row = (await q(`SELECT value FROM rapor_pesantren.pengaturan WHERE key='koordinator'`)).rows[0];
  koorCache = { at: Date.now(), map: row?.value || KOOR_DEFAULT };
  return koorCache.map;
}
// Unit kamar ('MA' + 'PUTRA') dalam penamaan santri ('MA Ikhwan').
const KAMAR_UNIT = `(k.unit||' '||CASE k.lingkungan WHEN 'PUTRA' THEN 'Ikhwan' ELSE 'Akhwat' END)`;
type Actor = Awaited<ReturnType<typeof identity>>;

// Santri yang boleh DIBUKA: wali efektif (wali anggota bila ada, atau wali kamar), unit koordinasi, atau unit kamar ampuan.
const scopeSql = (a: Actor, args: unknown[]) => {
  if (a.admin) return 'true';
  args.push(a.username, a.units);
  return `(coalesce(g.wali_username,k.wali_username)=$${args.length - 1} OR ${KAMAR_UNIT}=ANY($${args.length}::text[]))`;
};
// Akses PENUH (semua kelompok nilai): wali efektif santri, koordinator unitnya, atau pimpinan. Selain itu hanya Kajian Kitab.
const penuhSql = (a: Actor, args: unknown[]) => {
  if (a.admin) return 'true';
  args.push(a.username, a.koordinator);
  return `(coalesce(g.wali_username,k.wali_username)=$${args.length - 1} OR ${KAMAR_UNIT}=ANY($${args.length}::text[]))`;
};
export const KITAB_KEYS = ['tajwid', 'safinah', 'taisir', 'mabadi', 'yaqut', 'ayyuhal', 'tafsir', 'tuhfah'];
// Kelompok nilai yang boleh diisi penguji dari kamar lain di unit yang sama (juga lewat Mutabaah Yaumiyyah).
export const GRUP_UNIT: Record<string, string[]> = { kitab: KITAB_KEYS, pidato: ['arab', 'inggris', 'pidato'] };

const DEFAULTS = {
  umum: {
    judul: 'RAPOR SANTRI', sub: 'PESANTREN NURUL ISLAM TENGARAN', tempat: 'Tengaran', tanggal: '',
    kabid_nama: 'Abdul Fattah Ismail Farras, Lc., M.IRKH', kabid_jabatan: 'Kepala Bidang Kepesantrenan', kkm: 75,
    sekolah: { SMP: 'SMP IT NURUL ISLAM TENGARAN', SMA: 'SMA IT NURUL ISLAM TENGARAN', MA: 'MA NURUL ISLAM TENGARAN' },
    hadis_target: { '7': 10, '8': 20, '9': 30, '10': 10, '11': 20, '12': 30 },
  },
};

function periodOf(body: any) {
  const ta = String(body.ta || ''); const sem = Number(body.sem);
  if (!/^\d{4}\/\d{4}$/.test(ta) || Number(ta.slice(5)) !== Number(ta.slice(0, 4)) + 1 || ![1, 2].includes(sem)) throw fail('Tahun ajaran atau semester tidak valid.');
  return { ta, sem };
}

const LETTER = /^(A|B\+|B|C)$/;
const KEY = /^[a-z0-9_]{1,24}$/;
function cleanData(input: any) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw fail('Data nilai tidak valid.');
  const out: Record<string, any> = {};
  for (const [group, val] of Object.entries(input)) {
    if (!KEY.test(group)) throw fail('Kelompok nilai tidak dikenal.');
    if (group === 'catatan') { if (typeof val !== 'string' || val.length > 800) throw fail('Catatan maksimal 800 karakter.'); out.catatan = val.trim(); continue; }
    if (group === 'hadir') {
      const h: Record<string, number> = {};
      for (const k of ['sakit', 'izin', 'alpa']) { const v = (val as any)?.[k]; if (v === '' || v == null) continue; if (!Number.isInteger(v) || v < 0 || v > 365) throw fail('Ketidakhadiran tidak valid.'); h[k] = v; }
      out.hadir = h; continue;
    }
    if (!val || typeof val !== 'object' || Array.isArray(val)) throw fail('Data nilai tidak valid.');
    const g: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(val as any)) {
      if (!KEY.test(k)) throw fail('Butir nilai tidak dikenal.');
      if (v === '' || v == null) continue;
      if (typeof v === 'string') { const s = v.trim().toUpperCase(); if (!LETTER.test(s)) throw fail('Predikat harus A, B+, B, atau C.'); g[k] = s; }
      else if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100) g[k] = Math.round(v * 100) / 100;
      else throw fail('Nilai angka harus 0–100.');
    }
    out[group] = g;
  }
  return out;
}

/** Libur pesantren disimpan di public.meta 'libur_pesantren' {daftar:[{dari,sampai,ket}]}; dipakai juga oleh notifikasi Mutabaah. */
let liburAt = 0, liburDaftar: any[] = [];
async function muatLibur(paksa = false) {
  if (!paksa && Date.now() - liburAt < 60000) return liburDaftar;
  const v = (await q(`SELECT value FROM public.meta WHERE key='libur_pesantren'`)).rows[0]?.value;
  liburDaftar = Array.isArray(v?.daftar) ? v.daftar : []; liburAt = Date.now(); setLibur(liburDaftar);
  return liburDaftar;
}
async function autoSources(ids: string[], ta: string, sem: number) {
  await muatLibur();
  const out: Record<string, any> = Object.fromEntries(ids.map((id) => [id, {}]));
  if (!ids.length) return out;
  // Mutabaah Yaumiyyah (isian bulanan, 8 ibadah = aspek Ibadah rapor) → saran predikat: rata-rata nilai bulan yang terisi.
  const months = semesterMonths(Number(ta.slice(0, 4)), sem);
  const bulanan = (await q(`SELECT santri_id,bulan AS month,aktivitas AS values,izin,haid,catatan AS note,version FROM yaumiyyah.bulanan
    WHERE santri_id=ANY($1::text[]) AND bulan=ANY($2::text[])`, [ids, months])).rows;
  const by = new Map<string, any[]>();
  for (const r of bulanan) (by.get(r.santri_id) ?? by.set(r.santri_id, []).get(r.santri_id)!).push(r);
  for (const [id, entries] of by) {
    const rep = semesterReport(months, entries);
    const ibadah: Record<string, number> = {};
    for (const row of rep.rows) if (row.score != null) ibadah[row.rapor] = row.score;
    out[id].yaumiyyah = { skor: ibadah, bulan: rep.bulanTerisi, sementara: rep.provisional };
  }
  // Ujian Praktik Ibadah → nilai tiap subujian (wudhu, tayamum, lisan, …) pada periode tahun ajaran & semester yang sama.
  const ent = (await q(`SELECT n.santri_id,n.nilai,p.nama FROM ujian_praktik.nilai n JOIN ujian_praktik.periode p ON p.id=n.periode_id
      WHERE p.tahun_ajaran=$1 AND p.semester=$2 AND n.santri_id=ANY($3::text[]) ORDER BY p.dibuat_pada`, [ta, sem, ids])).rows;
  for (const e of ent) out[e.santri_id].praktik = { nilai: { ...(out[e.santri_id].praktik?.nilai || {}), ...(e.nilai || {}) }, periode: e.nama };
  // Hadis Arbain (Mutabaah) → jumlah hadis yang sudah disetorkan hafal.
  // Nilai hadis rapor = rata-rata nilai hadis hafal (hadis tanpa nilai dihitung B+ = 85).
  const hadis = (await q(`SELECT santri_id,count(*) FILTER (WHERE status='hafal')::int AS hafal,
      round(avg(coalesce(nilai,85)) FILTER (WHERE status='hafal'),1)::float AS rata,
      array_agg(nomor ORDER BY nomor) FILTER (WHERE status='hafal') AS nomor FROM public.hadis_arbain WHERE santri_id=ANY($1::text[]) GROUP BY 1`, [ids])).rows;
  for (const h of hadis) out[h.santri_id].hadis = { hafal: h.hafal, rata: h.rata, nomor: h.nomor || [] };
  return out;
}

async function settings() {
  const rows = (await q('SELECT key,value FROM rapor_pesantren.pengaturan')).rows;
  const s: Record<string, any> = { ...DEFAULTS };
  for (const r of rows) s[r.key] = r.key === 'umum' ? { ...DEFAULTS.umum, ...r.value } : r.value;
  s.koordinator ??= KOOR_DEFAULT;
  // Ejaan nama Kabid yang benar: Farras (13 Des 2026). Isian lama berejaan "Farr" + "os" disamakan ke nama bawaan.
  if (/Farros/.test(s.umum.kabid_nama || '')) s.umum.kabid_nama = DEFAULTS.umum.kabid_nama;
  return s;
}

// Daftar kamar yang dapat dibuka; ampu = kamar binaan sendiri, penuh = boleh mengisi semua kelompok nilai.
async function kamarList(a: Actor, ta: string, sem: number) {
  return (await q(`SELECT k.id,k.nama,k.unit,k.lingkungan,k.tingkat,k.wali_username,coalesce(nullif(w.nama_rapor,''),w.nama,k.wali_label) AS wali_nama,k.urut,
        (coalesce(k.wali_username=$1,false) OR coalesce(bool_or(g.wali_username=$1),false)) AS ampu,
        ($2 OR coalesce(k.wali_username=$1,false) OR coalesce(bool_or(g.wali_username=$1),false) OR ${KAMAR_UNIT}=ANY($6::text[])) AS penuh,
        count(s.id) FILTER (WHERE $2 OR coalesce(g.wali_username,k.wali_username)=$1 OR ${KAMAR_UNIT}=ANY($5::text[]))::int AS jumlah,
        count(n.santri_id) FILTER (WHERE $2 OR coalesce(g.wali_username,k.wali_username)=$1 OR ${KAMAR_UNIT}=ANY($5::text[]))::int AS terisi,
        count(n.santri_id) FILTER (WHERE n.data ? 'kitab' AND n.data->'kitab'<>'{}'::jsonb)::int AS kitab_terisi,
        count(n.santri_id) FILTER (WHERE n.data ? 'pidato' AND n.data->'pidato'<>'{}'::jsonb)::int AS pidato_terisi
        FROM rapor_pesantren.kamar k LEFT JOIN public.akun w ON w.username=k.wali_username
        LEFT JOIN rapor_pesantren.anggota g ON g.kamar_id=k.id LEFT JOIN public.santri s ON s.id=g.santri_id AND s.aktif
        LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$3 AND n.semester=$4
        WHERE k.aktif AND ($2 OR k.wali_username=$1 OR ${KAMAR_UNIT}=ANY($5::text[]) OR EXISTS (SELECT 1 FROM rapor_pesantren.anggota x WHERE x.kamar_id=k.id AND x.wali_username=$1))
        GROUP BY k.id,w.nama,w.nama_rapor ORDER BY k.lingkungan,array_position(ARRAY['SMP','SMA','MA'],k.unit),k.tingkat::int,k.urut`, [a.username, a.admin, ta, sem || 0, a.units, a.koordinator])).rows;
}
// Daftar nama santri di semua kamar yang dapat diakses (untuk pencarian nama lintas kamar di Yaumiyyah › Nilai).
// Ikut dikirim: butir nilai Kajian Kitab & Pidato yang SUDAH terisi per santri (periode aktif), untuk progres per jenjang/kajian.
async function kamarNama(a: Actor, ta: string, sem: number) {
  const args: unknown[] = [ta, sem];
  const scope = scopeSql(a, args);
  const kunci = (g: string) => `ARRAY(SELECT x FROM jsonb_object_keys(CASE WHEN jsonb_typeof(n.data->'${g}')='object' THEN n.data->'${g}' ELSE '{}'::jsonb END) x)`;
  return (await q(`SELECT s.id,s.nama,s.unit,s.tingkat,g.kamar_id,${kunci('kitab')} AS kitab_isi,${kunci('pidato')} AS pidato_isi
        FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif
        JOIN public.santri s ON s.id=g.santri_id AND s.aktif
        LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$1 AND n.semester=$2
        WHERE ${scope} ORDER BY s.nama`, args)).rows;
}
// Santri satu kamar beserta hak penuh per santri.
async function kamarStudents(a: Actor, kamarId: string, ta: string, sem: number) {
  const args: unknown[] = [kamarId, ta, sem];
  const scope = scopeSql(a, args), penuh = penuhSql(a, args);
  return (await q(`SELECT s.id,s.nama,s.unit,s.tingkat,s.halaqah,g.wali_username,coalesce(nullif(gw.nama_rapor,''),gw.nama,nullif(kw.nama_rapor,''),kw.nama,k.wali_label) AS wali_nama,coalesce(gw.username,kw.username,'') AS wali_user,
        n.data,n.version,n.updated_at,n.updated_by,coalesce(${penuh},false) AS penuh
        FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id JOIN public.santri s ON s.id=g.santri_id AND s.aktif
        LEFT JOIN public.akun gw ON gw.username=g.wali_username LEFT JOIN public.akun kw ON kw.username=k.wali_username
        LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$2 AND n.semester=$3
        WHERE g.kamar_id=$1 AND ${scope} ORDER BY s.nama`, args)).rows;
}

// Ujian Tahfidz semester (Mutabaah, tabel public.ujian_semester): hasil FINAL dapat DIPERBAIKI (dibuka kembali menjadi
// draft milik pengguna, isi tetap) atau DIHAPUS (kembali "Belum diuji"). Hak: penguji yang menginput, musyrif/ah SATU UNIT
// (unit santri halaqahnya, unit kamar ampuan, unit koordinasi), dan pimpinan. Isi lama disimpan di audit Mutabaah.
async function tahfidzUnits(a: Actor): Promise<string[]> {
  const m = a.musyrif.trim() ? (await q(`SELECT DISTINCT unit FROM public.santri WHERE aktif AND lower(trim(musyrif))=lower(trim($1))`, [a.musyrif])).rows.map((r: any) => r.unit) : [];
  return [...new Set([...m, ...a.units])];
}
function tahfidzHakSql(a: Actor, units: string[], args: unknown[]) {
  if (a.admin) return 'true';
  args.push(a.username, units);
  return `(r.penguji_username=$${args.length - 1} OR s.unit=ANY($${args.length}::text[]))`;
}
async function tahfidzUjian(path: string, a: Actor, body: any) {
  const units = a.admin ? [] : await tahfidzUnits(a);
  if (path === 'tahfidz-final') {
    const args: unknown[] = [];
    const hak = tahfidzHakSql(a, units, args);
    const rows = (await q(`SELECT r.id,r.santri_id,s.nama,s.unit,s.tingkat,r.tahun_ajaran,r.semester,r.tahfidz_nilai AS nilai,r.penguji,r.diperbarui_pada
      FROM public.ujian_semester r JOIN public.santri s ON s.id=r.santri_id
      WHERE r.ujian_status='final' AND r.diperbarui_pada > now() - interval '400 days' AND ${hak} ORDER BY r.diperbarui_pada DESC LIMIT 3000`, args)).rows;
    return { rows };
  }
  if (path === 'tahfidz-kamar') {
    // Daftar kamar (dengan nama santrinya) untuk menyaring daftar santri di Mutabaah (mis. Setor Hadis) menurut kamar.
    const args: unknown[] = [a.username, a.admin, units];
    const kamars = (await q(`SELECT k.id,k.nama,k.unit,k.lingkungan,k.tingkat,coalesce(w.nama,k.wali_label,'') AS wali,
        (coalesce(k.wali_username=$1,false) OR coalesce(bool_or(g.wali_username=$1),false)) AS ampu,
        json_agg(json_build_object('n',s.nama,'u',s.unit,'t',s.tingkat) ORDER BY s.nama) AS santri
      FROM rapor_pesantren.kamar k JOIN rapor_pesantren.anggota g ON g.kamar_id=k.id JOIN public.santri s ON s.id=g.santri_id AND s.aktif
      LEFT JOIN public.akun w ON w.username=k.wali_username
      WHERE k.aktif AND ($2 OR ${KAMAR_UNIT}=ANY($3::text[]) OR k.wali_username=$1 OR g.wali_username=$1)
      GROUP BY k.id,w.nama ORDER BY k.lingkungan,array_position(ARRAY['SMP','SMA','MA'],k.unit),k.tingkat::int,k.urut,k.nama`, args)).rows;
    return { kamars };
  }
  if (path === 'tahfidz-hapus' || path === 'tahfidz-buka') {
    const id = String(body.id || '');
    if (!/^[^|]{1,80}\|\d{4}\/\d{4}\|[12]$/.test(id)) throw fail('Data ujian tidak valid.');
    const client = await (await getPool()).connect();
    try {
      await client.query('BEGIN');
      const args: unknown[] = [id];
      const hak = tahfidzHakSql(a, units, args);
      const old = (await client.query(`SELECT r.*,(${hak}) AS boleh FROM public.ujian_semester r JOIN public.santri s ON s.id=r.santri_id WHERE r.id=$1 FOR UPDATE OF r`, args)).rows[0];
      if (!old) throw fail('Data ujian tidak ditemukan.', 404);
      if (old.ujian_status !== 'final') throw fail('Ujian ini belum final; gunakan Lanjutkan atau Restart pada draft.');
      if (!old.boleh) throw fail('Hanya penguji, musyrif/ah satu unit, koordinator, atau pimpinan yang dapat mengubah nilai ini.', 403);
      const lama = { status: old.ujian_status, nilai: old.tahfidz_nilai, penguji: old.penguji, penguji_username: old.penguji_username, tanggal: old.tanggal, data: old.tahfidz_ujian };
      if (path === 'tahfidz-hapus') {
        await client.query(`UPDATE public.ujian_semester SET tahfidz_ujian='[]'::jsonb, tahfidz_nilai=NULL, ujian_status='', penguji_username='', ujian_mulai=NULL,
            diperbarui_oleh=$2, diperbarui_pada=now() WHERE id=$1`, [id, a.username.slice(0, 100)]);
      } else {
        // Buka kembali sebagai DRAFT milik pengguna ini: rincian ujian tetap, bisa diperbaiki lalu diselesaikan lagi di Mutabaah.
        await client.query(`UPDATE public.ujian_semester SET ujian_status='draft', penguji=$3, penguji_username=$2, ujian_mulai=coalesce(ujian_mulai, now()),
            diperbarui_oleh=$2, diperbarui_pada=now() WHERE id=$1`, [id, a.username.slice(0, 100), a.nama.slice(0, 120)]);
      }
      await client.query('INSERT INTO public.audit (username, aksi, entitas, entitas_id, sebelum, sesudah) VALUES ($1,$2,$3,$4,$5,$6)',
        [a.username, path === 'tahfidz-hapus' ? 'UJIAN_HAPUS' : 'UJIAN_BUKA', 'UjianSemester', id, JSON.stringify(lama), path === 'tahfidz-buka' ? JSON.stringify({ status: 'draft', penguji_username: a.username }) : null]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    return { ok: true };
  }
  throw fail('Rute tidak dikenal.', 404);
}

// ================= Akses orang tua / wali santri (9 Des 2026) =================
// Akun di skema `wali` (terpisah dari akun musyrif), sandi bcrypt. Semua rute di bawah HANYA MEMBACA data anak pemilik
// token (santri_id dari sesi, bukan dari permintaan), kecuali ganti sandi akunnya sendiri. Rapor hanya tampil bila
// pimpinan menerbitkan semester itu (pengaturan `wali`). Pelanggaran: ringkas (tanpa catatan/pencatat).
async function waliSesi(req: Request) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!t || t.length > 200) throw fail('Sesi berakhir. Silakan masuk kembali.', 401);
  const r = (await q('SELECT username,santri_id,sandi_bawaan FROM wali.cek($1)', [t])).rows[0];
  if (!r) throw fail('Sesi berakhir. Silakan masuk kembali.', 401);
  return { ...r, token: t };
}
const semKini = () => { const d = new Date(Date.now() + 7 * 3600e3); const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1; return m >= 7 ? { ta: `${y}/${y + 1}`, sem: 1 } : { ta: `${y - 1}/${y}`, sem: 2 }; };
async function waliRute(path: string, req: Request, body: any) {
  if (path === 'wali-masuk') {
    const r = (await q('SELECT wali.masuk($1,$2) AS r', [String(body.username || '').slice(0, 80), String(body.sandi || '').slice(0, 80)])).rows[0].r;
    if (!r.ok) throw fail(r.pesan || 'Gagal masuk.', 401);
    return { token: r.token, username: r.username, sandi_bawaan: r.sandi_bawaan };
  }
  const w = await waliSesi(req);
  if (path === 'wali-keluar') { await q('DELETE FROM wali.sesi WHERE token=$1', [w.token]); return { ok: true }; }
  if (path === 'wali-sandi') {
    const r = (await q('SELECT wali.ganti_sandi($1,$2,$3) AS r', [w.token, String(body.lama || '').slice(0, 80), String(body.baru || '').slice(0, 80)])).rows[0].r;
    if (!r.ok) throw fail(r.pesan || 'Gagal mengganti sandi.');
    return { ok: true };
  }
  if (path === 'wali-data') {
    const { ta, sem } = body.ta ? periodOf(body) : semKini();
    const s = (await q(`SELECT s.id,s.nama,s.unit,s.tingkat,s.halaqah,s.musyrif,k.nama AS kamar,k.id AS kamar_id,
        coalesce(nullif(gw.nama_rapor,''),gw.nama,nullif(kw.nama_rapor,''),kw.nama,k.wali_label) AS wali_kamar
        FROM public.santri s LEFT JOIN rapor_pesantren.anggota g ON g.santri_id=s.id LEFT JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id
        LEFT JOIN public.akun gw ON gw.username=g.wali_username LEFT JOIN public.akun kw ON kw.username=k.wali_username
        WHERE s.id=$1`, [w.santri_id])).rows[0];
    if (!s) throw fail('Data santri tidak ditemukan.', 404);
    const st = await settings();
    const terbit = (st.wali || {}) as { tahfidz?: string[]; pesantren?: string[] };
    const kunci = `${ta}-${sem}`;
    // Ibadah yaumiyyah: per ibadah, predikat tiap bulan & semester (tanpa catatan musyrif).
    const months = semesterMonths(Number(ta.slice(0, 4)), sem);
    await muatLibur();
    const bulanan = (await q(`SELECT bulan AS month,aktivitas AS values,izin,haid FROM yaumiyyah.bulanan WHERE santri_id=$1 AND bulan=ANY($2::text[])`, [s.id, months])).rows;
    const rep = semesterReport(months, bulanan);
    const ibadah = { bulan: months, skor: rep.score, predikat: rep.predikat, bulan_terisi: rep.bulanTerisi,
      baris: rep.rows.map((r: any) => ({ nama: r.name, target: r.label, bulan: r.months.map((x: number | null) => x == null ? null : Math.round(x)), skor: r.score == null ? null : Math.round(r.score), predikat: r.predikat })) };
    // Hadis Arbain
    const hadis = (await q(`SELECT nomor,nilai FROM public.hadis_arbain WHERE santri_id=$1 AND status='hafal' ORDER BY nomor`, [s.id])).rows.map((r: any) => ({ nomor: Number(r.nomor), nilai: r.nilai == null ? null : Number(r.nilai) }));
    // Pelanggaran SIMKA semester ini (ringkas)
    const pel = ((await pelanggaranSimka([s], ta, sem))[s.id] || []).filter((p: any) => p.semester_ini)
      .map((p: any) => ({ tanggal: p.tanggal, jenis: p.jenis, kategori: p.kategori, poin: p.poin, status: p.status }));
    // Rapor Pesantren bila sudah diterbitkan
    let rapor_pesantren: any = null;
    if ((terbit.pesantren || []).includes(kunci) && s.kamar_id) {
      const n = (await q('SELECT data FROM rapor_pesantren.nilai WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3', [s.id, ta, sem])).rows[0];
      const auto = (await autoSources([s.id], ta, sem))[s.id] || {};
      rapor_pesantren = { data: n?.data || {}, auto, kamar: { nama: s.kamar, wali_nama: s.wali_kamar }, settings: { umum: st.umum, kurikulum: st.kurikulum } };
    }
    return {
      santri: { id: s.id, nama: s.nama, unit: s.unit, tingkat: s.tingkat, halaqah: s.halaqah, musyrif: s.musyrif, kamar: s.kamar, wali_kamar: s.wali_kamar, wali_nama: s.wali_kamar },
      periode: { ta, sem }, akun: { username: w.username, sandi_bawaan: w.sandi_bawaan },
      terbit: { tahfidz: (terbit.tahfidz || []).includes(kunci), pesantren: (terbit.pesantren || []).includes(kunci) },
      ibadah, hadis: { hafal: hadis, target_smt: st.umum?.hadis_target_smt || null }, pelanggaran: pel, rapor_pesantren,
    };
  }
  throw fail('Rute tidak dikenal.', 404);
}
// Pimpinan: daftar akun orang tua, reset sandi, sinkron akun santri baru, terbitkan rapor per semester.
async function waliAdmin(path: string, a: Actor, body: any) {
  if (!a.admin) throw fail('Hanya pimpinan.', 403);
  if (path === 'wali-admin-daftar') {
    const rows = (await q(`SELECT w.username,w.aktif,w.sandi_bawaan,w.masuk_terakhir,w.jumlah_masuk,s.nama,s.unit,s.tingkat,s.halaqah,s.musyrif
        FROM wali.akun w JOIN public.santri s ON s.id=w.santri_id WHERE w.aktif ORDER BY s.unit,s.tingkat,s.nama`)).rows;
    return { akun: rows, terbit: (await settings()).wali || { tahfidz: [], pesantren: [] } };
  }
  if (path === 'wali-admin-reset') {
    const r = (await q('SELECT wali.reset_sandi($1,$2) AS r', [String(body.username || ''), a.username])).rows[0].r;
    if (!r.ok) throw fail(r.pesan || 'Gagal.'); return { ok: true };
  }
  if (path === 'wali-admin-sinkron') return { hasil: (await q('SELECT wali.sinkron($1) AS r', [a.username])).rows[0].r };
  if (path === 'wali-admin-terbit') {
    const { ta, sem } = periodOf(body); const jenis = body.jenis === 'pesantren' ? 'pesantren' : body.jenis === 'tahfidz' ? 'tahfidz' : '';
    if (!jenis) throw fail('Jenis rapor tidak valid.');
    const kunci = `${ta}-${sem}`, cur = (await settings()).wali || { tahfidz: [], pesantren: [] };
    const list = new Set<string>(cur[jenis] || []); if (body.terbit === true) list.add(kunci); else list.delete(kunci);
    const value = { ...cur, [jenis]: [...list].sort() };
    await q(`INSERT INTO rapor_pesantren.pengaturan(key,value,updated_by) VALUES('wali',$1::jsonb,$2) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=now()`, [JSON.stringify(value), a.username]);
    await q('INSERT INTO wali.audit(aksi,oleh,data) VALUES($1,$2,$3::jsonb)', ['terbit', a.username, JSON.stringify({ jenis, kunci, terbit: body.terbit === true })]);
    return { terbit: value };
  }
  throw fail('Rute tidak dikenal.', 404);
}

let mushafCache: any = null;
async function handle(path: string, a: Actor, body: any) {
  if (path.startsWith('tahfidz-')) return tahfidzUjian(path, a, body);
  if (path.startsWith('wali-admin-')) return waliAdmin(path, a, body);
  // Pemberitahuan pembaruan aplikasi di beranda portal; dibuat pimpinan lewat Infrastructure Manager (30 Nov 2026).
  if (path === 'info-list') {
    const semua = a.admin && body.semua === true; // Infrastructure Manager: semua, termasuk yang disembunyikan/dibuang
    const items = (await q(`SELECT id,judul,isi,aplikasi,aktif,dibuat_oleh,dibuat_pada FROM portal.pemberitahuan p
        WHERE ($1 OR aktif) AND ($1 OR NOT EXISTS (SELECT 1 FROM portal.pemberitahuan_buang b WHERE b.username=$2 AND b.pemberitahuan_id=p.id))
        ORDER BY dibuat_pada DESC LIMIT 40`, [semua, a.username])).rows;
    const baca = (await q('SELECT terakhir_baca FROM portal.pemberitahuan_baca WHERE username=$1', [a.username])).rows[0]?.terakhir_baca || null;
    return { items, terakhir_baca: baca, admin: a.admin };
  }
  // Data Mushaf Madinah (baris awal & panjang tiap ayat) untuk hitung halaman/baris setoran di Mutabaah.
  if (path === 'mushaf') {
    mushafCache ??= (await q(`SELECT string_agg(((hal-1)*15+baris_awal-1)::text, ',' ORDER BY surat,ayat) AS mulai,
        string_agg(to_hex(baris_akhir-baris_awal+1), '' ORDER BY surat,ayat) AS pjg FROM portal.mushaf_ayat`)).rows[0];
    return mushafCache;
  }
  if (path === 'info-push-kunci') return { publicKey: (await vapid(q)).pub };
  if (path === 'info-push-daftar') {
    const e = String(body.endpoint || ''), p = String(body.p256dh || ''), au = String(body.auth || '');
    if (!endpointSah(e) || !/^[A-Za-z0-9_-]{80,100}$/.test(p) || !/^[A-Za-z0-9_-]{16,32}$/.test(au)) throw fail('Langganan notifikasi tidak valid.');
    await q(`INSERT INTO portal.push_langganan(endpoint,username,p256dh,auth) VALUES($1,$2,$3,$4)
      ON CONFLICT(endpoint) DO UPDATE SET username=excluded.username,p256dh=excluded.p256dh,auth=excluded.auth,dipakai_pada=now()`, [e, a.username, p, au]);
    return { ok: true };
  }
  if (path === 'info-push-hapus') { await q('DELETE FROM portal.push_langganan WHERE endpoint=$1 AND username=$2', [String(body.endpoint || ''), a.username]); return { ok: true }; }
  if (path === 'info-push-uji') {
    const subs = (await q('SELECT endpoint,p256dh,auth FROM portal.push_langganan WHERE username=$1', [a.username])).rows;
    return { push: await kirimPush(q, subs, { title: 'Notifikasi Kepesantrenan aktif', body: 'Pemberitahuan pembaruan aplikasi akan muncul di sini.', url: '/', tag: 'uji' }) };
  }
  if (path === 'info-push-jumlah') { if (!a.admin) throw fail('Hanya pimpinan.', 403); return { perangkat: Number((await q('SELECT count(*) FROM portal.push_langganan')).rows[0].count) }; }
  // Buang pemberitahuan yang sudah dibaca dari lonceng akun ini (geser untuk membuang).
  if (path === 'info-buang') {
    const id = typeof body.id === 'string' && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : null; if (!id) throw fail('Pilih pemberitahuan.');
    await q(`INSERT INTO portal.pemberitahuan_buang(username,pemberitahuan_id) SELECT $1,id FROM portal.pemberitahuan WHERE id=$2 ON CONFLICT DO NOTHING`, [a.username, id]);
    return { ok: true };
  }
  if (path === 'info-baca') {
    await q(`INSERT INTO portal.pemberitahuan_baca(username,terakhir_baca) VALUES($1,now()) ON CONFLICT(username) DO UPDATE SET terakhir_baca=now()`, [a.username]);
    return { ok: true };
  }
  if (path === 'info-simpan' || path === 'info-hapus') {
    if (!a.admin) throw fail('Hanya pimpinan yang dapat mengelola pemberitahuan.', 403);
    const id = typeof body.id === 'string' && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : null;
    if (path === 'info-hapus') { if (!id) throw fail('Pilih pemberitahuan.'); await q('DELETE FROM portal.pemberitahuan WHERE id=$1', [id]); return { ok: true }; }
    const judul = typeof body.judul === 'string' ? body.judul.trim() : '';
    const isi = typeof body.isi === 'string' ? body.isi.trim() : '';
    const aplikasi = ['beranda', 'mutabaah', 'yaumiyyah', 'rapor-pesantren', 'simka', 'infrastruktur'].includes(body.aplikasi) ? body.aplikasi : 'beranda';
    if (!judul || judul.length > 140) throw fail('Judul wajib diisi (maksimal 140 karakter).');
    if (isi.length > 2000) throw fail('Isi maksimal 2.000 karakter.');
    const aktif = body.aktif !== false;
    const row = id
      ? (await q(`UPDATE portal.pemberitahuan SET judul=$2,isi=$3,aplikasi=$4,aktif=$5,diubah_pada=now() WHERE id=$1 RETURNING *`, [id, judul, isi, aplikasi, aktif])).rows[0]
      : (await q(`INSERT INTO portal.pemberitahuan(judul,isi,aplikasi,aktif,dibuat_oleh) VALUES($1,$2,$3,$4,$5) RETURNING *`, [judul, isi, aplikasi, aktif, a.nama])).rows[0];
    if (!row) throw fail('Pemberitahuan tidak ditemukan.', 404);
    // Notifikasi HP: otomatis untuk pemberitahuan baru yang tampil; untuk ubahan hanya bila diminta (kirim=true).
    let push = null;
    if (row.aktif && (!id || body.kirim === true)) {
      const subs = (await q('SELECT endpoint,p256dh,auth FROM portal.push_langganan')).rows;
      const NAMA: Record<string, string> = { beranda: 'Portal', mutabaah: 'Mutabaah Tahfidz', yaumiyyah: 'Mutabaah Yaumiyyah', 'rapor-pesantren': 'Rapor Pesantren', simka: 'SIMKA', infrastruktur: 'Infrastructure Manager' };
      push = subs.length ? await kirimPush(q, subs, { title: row.judul, body: (NAMA[row.aplikasi] || 'Portal') + (row.isi ? ' · ' + String(row.isi).replace(/\s+/g, ' ').slice(0, 160) : ''), url: row.aplikasi && row.aplikasi !== 'beranda' ? '/#' + row.aplikasi : '/', tag: 'info-' + row.id }) : { terkirim: 0, gagal: 0 };
    }
    return { item: row, push };
  }
  if (path === 'boot') {
    let ta = '', sem = 0;
    try { ({ ta, sem } = periodOf(body)); } catch { /* tanpa periode: jumlah terisi tidak dihitung */ }
    const kamars = await kamarList(a, ta, sem);
    const extra: any = {};
    if (a.admin) {
      extra.akun = (await q(`SELECT username,nama FROM public.akun WHERE upper(aktif)<>'N' ORDER BY nama`)).rows;
      extra.tanpaKamar = (await q(`SELECT s.id,s.nama,s.unit,s.tingkat FROM public.santri s WHERE s.aktif AND NOT EXISTS (SELECT 1 FROM rapor_pesantren.anggota g WHERE g.santri_id=s.id) ORDER BY s.unit,s.tingkat,s.nama`)).rows;
      extra.tidakCocok = (await q('SELECT id,kamar_id,nama FROM rapor_pesantren.impor_tidak_cocok WHERE NOT selesai ORDER BY id')).rows;
    }
    return { user: a, kamars, settings: await settings(), ...extra };
  }
  // Kelengkapan isian rapor seluruh kamar (pimpinan: semua; koordinator: unitnya). Dihitung di klien dengan logika rapor yang sama (30 Nov 2026).
  if (path === 'kelengkapan') {
    if (!a.admin && !a.koordinator.length) throw fail('Hanya pimpinan dan koordinator unit.', 403);
    const { ta, sem } = periodOf(body);
    const rows = (await q(`SELECT s.id,s.unit,s.tingkat,g.kamar_id,n.data FROM rapor_pesantren.anggota g
        JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif JOIN public.santri s ON s.id=g.santri_id AND s.aktif
        LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$1 AND n.semester=$2
        WHERE $3 OR ${KAMAR_UNIT}=ANY($4::text[])`, [ta, sem, a.admin, a.koordinator])).rows;
    const auto = await autoSources(rows.map((r: any) => r.id), ta, sem);
    // Kirim hanya penanda keberadaan nilai otomatis agar ringan.
    const ringkas = (x: any) => ({ ...(x.yaumiyyah ? { yaumiyyah: { skor: x.yaumiyyah.skor } } : {}), ...(x.praktik ? { praktik: { nilai: x.praktik.nilai } } : {}), ...(x.hadis ? { hadis: { hafal: x.hadis.hafal, rata: x.hadis.rata } } : {}) });
    return { santri: rows.map((r: any) => ({ id: r.id, unit: r.unit, tingkat: r.tingkat, kamar_id: r.kamar_id, data: r.data || {}, auto: ringkas(auto[r.id] || {}) })) };
  }
  if (path === 'kamar') {
    const { ta, sem } = periodOf(body);
    if (typeof body.kamar !== 'string' || body.kamar.length > 120) throw fail('Pilih kamar.');
    const kamar = (await q(`SELECT k.*,coalesce(nullif(w.nama_rapor,''),w.nama,k.wali_label) AS wali_nama FROM rapor_pesantren.kamar k LEFT JOIN public.akun w ON w.username=k.wali_username WHERE k.id=$1`, [body.kamar])).rows[0];
    if (!kamar) throw fail('Kamar tidak ditemukan.', 404);
    const students = await kamarStudents(a, body.kamar, ta, sem);
    if (!a.admin && !students.length) throw fail('Kamar ini bukan binaan atau unit akun Anda.', 403);
    kamar.ampu = !a.admin && (kamar.wali_username === a.username || students.some((s: any) => s.wali_username === a.username));
    kamar.penuh = students.every((s: any) => s.penuh);
    return { kamar, students, auto: await autoSources(students.map((s: any) => s.id), ta, sem) };
  }
  if (path === 'save') {
    const { ta, sem } = periodOf(body);
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 60) throw fail('Maksimal 60 santri per simpan.');
    const client = await (await getPool()).connect();
    const saved: any[] = [], conflicts: string[] = [];
    try {
      await client.query('BEGIN');
      for (const item of body.items) {
        const id = String(item.santri_id || '');
        const data = cleanData(item.data);
        const version = item.version ?? null;
        if (version !== null && !/^[0-9a-f-]{36}$/i.test(version)) throw fail('Versi data tidak valid.');
        const args: unknown[] = [id];
        const scope = scopeSql(a, args), penuhQ = penuhSql(a, args);
        const hak = (await client.query(`SELECT coalesce(${penuhQ},false) AS penuh FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id JOIN public.santri s ON s.id=g.santri_id AND s.aktif WHERE g.santri_id=$1 AND ${scope}`, args)).rows[0];
        if (!hak) throw fail('Ada santri di luar kamar binaan atau unit Anda.', 403);
        if (!hak.penuh) {
          // Kamar lain di unit yang sama: hanya Kajian Kitab & Pidato yang boleh berubah; kelompok lain tetap seperti tersimpan.
          const lama = (await client.query('SELECT data FROM rapor_pesantren.nilai WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3', [id, ta, sem])).rows[0]?.data || {};
          const baru: Record<string, any> = {}; for (const g of Object.keys(GRUP_UNIT)) baru[g] = data[g];
          for (const key of Object.keys(data)) delete data[key]; Object.assign(data, lama);
          for (const g of Object.keys(GRUP_UNIT)) { if (baru[g] && Object.keys(baru[g]).length) data[g] = baru[g]; else delete data[g]; }
        }
        const r = (await client.query(`INSERT INTO rapor_pesantren.nilai(santri_id,tahun_ajaran,semester,data,updated_by) SELECT $1,$2,$3,$4::jsonb,$5 WHERE $6::uuid IS NULL
            ON CONFLICT (santri_id,tahun_ajaran,semester) DO NOTHING RETURNING santri_id,version,updated_at,updated_by`, [id, ta, sem, JSON.stringify(data), a.username, version])).rows[0]
          || (await client.query(`UPDATE rapor_pesantren.nilai SET data=$4::jsonb,updated_by=$5,updated_at=now(),version=gen_random_uuid()
            WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3 AND version=$6::uuid RETURNING santri_id,version,updated_at,updated_by`, [id, ta, sem, JSON.stringify(data), a.username, version])).rows[0];
        if (!r) { conflicts.push(id); continue; }
        await client.query('INSERT INTO rapor_pesantren.audit(username,aksi,ref,data) VALUES($1,$2,$3,$4::jsonb)', [a.username, 'nilai', `${id}|${ta}|${sem}`, JSON.stringify(data)]);
        saved.push(r);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    return { saved, conflicts };
  }
  // Mutabaah Yaumiyyah (aplikasi baru): binaan musyrif, anggota kamar yang diwalikan, atau seluruh unit koordinator.
  const am = /^yaum-akhlak-(kamar|load|save)$/.exec(path);
  if (am) return akhlakSemester(am[1], a, body);
  const gm = /^yaum-(kitab|pidato)-(kamar|load|save)$/.exec(path);
  if (gm) return nilaiUnit(gm[1], gm[2], a, body);
  if (path.startsWith('yaum-')) return yaumiyyah(path, a, body);
  if (!a.admin) throw fail('Hanya pimpinan yang dapat mengatur kamar dan rapor.', 403);
  if (path === 'kamar-save') {
    const k = body.kamar || {};
    const nama = String(k.nama || '').trim();
    if (!nama || nama.length > 80 || !['SMP', 'SMA', 'MA'].includes(k.unit) || !['PUTRA', 'PUTRI'].includes(k.lingkungan) || !/^(7|8|9|10|11|12)$/.test(String(k.tingkat))) throw fail('Lengkapi nama, unit, lingkungan, dan kelas kamar.');
    const wali = k.wali_username ? String(k.wali_username) : null;
    const id = k.id ? String(k.id) : `${k.lingkungan}-${k.unit}-${nama.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    const row = (await q(`INSERT INTO rapor_pesantren.kamar(id,nama,unit,lingkungan,tingkat,wali_username,urut,updated_by) VALUES($1,$2,$3,$4,$5,$6,999,$7)
      ON CONFLICT(id) DO UPDATE SET nama=excluded.nama,unit=excluded.unit,lingkungan=excluded.lingkungan,tingkat=excluded.tingkat,wali_username=excluded.wali_username,updated_by=excluded.updated_by,updated_at=now() RETURNING *`,
      [id, nama, k.unit, k.lingkungan, String(k.tingkat), wali, a.username])).rows[0];
    await q('INSERT INTO rapor_pesantren.audit(username,aksi,ref,data) VALUES($1,$2,$3,$4::jsonb)', [a.username, 'kamar', id, JSON.stringify(row)]);
    return { kamar: row };
  }
  if (path === 'anggota-save') {
    const id = String(body.santri_id || '');
    if (!(await q('SELECT 1 FROM public.santri WHERE id=$1 AND aktif', [id])).rows.length) throw fail('Santri tidak ditemukan.');
    if (body.kamar_id === null) await q('DELETE FROM rapor_pesantren.anggota WHERE santri_id=$1', [id]);
    else await q(`INSERT INTO rapor_pesantren.anggota(santri_id,kamar_id,wali_username,updated_by) VALUES($1,$2,$3,$4)
      ON CONFLICT(santri_id) DO UPDATE SET kamar_id=excluded.kamar_id,wali_username=excluded.wali_username,updated_by=excluded.updated_by,updated_at=now()`,
      [id, String(body.kamar_id), body.wali_username || null, a.username]);
    if (body.tidak_cocok) await q('UPDATE rapor_pesantren.impor_tidak_cocok SET selesai=true WHERE id=$1', [Number(body.tidak_cocok)]);
    await q('INSERT INTO rapor_pesantren.audit(username,aksi,ref,data) VALUES($1,$2,$3,$4::jsonb)', [a.username, 'anggota', id, JSON.stringify(body)]);
    return {};
  }
  if (path === 'santri-cari') {
    const s = String(body.q || '').trim();
    if (s.length < 2 || s.length > 60) return { santri: [] };
    return { santri: (await q(`SELECT s.id,s.nama,s.unit,s.tingkat,g.kamar_id FROM public.santri s LEFT JOIN rapor_pesantren.anggota g ON g.santri_id=s.id WHERE s.aktif AND s.nama ILIKE $1 ORDER BY s.nama LIMIT 20`, ['%' + s.replace(/[%_]/g, '') + '%'])).rows };
  }
  if (path === 'settings-save') {
    if (!['umum', 'kurikulum', 'koordinator'].includes(body.key) || !body.value || typeof body.value !== 'object' || Array.isArray(body.value) || JSON.stringify(body.value).length > 20000) throw fail('Pengaturan tidak valid.');
    if (body.key === 'koordinator') {
      for (const [u, units] of Object.entries(body.value)) if (!/^[\w.@-]{1,120}$/.test(u) || !Array.isArray(units) || (units as any[]).some((x) => !KOOR_UNITS.includes(x))) throw fail('Daftar koordinator tidak valid.');
      koorCache = null;
    }
    await q(`INSERT INTO rapor_pesantren.pengaturan(key,value,updated_by) VALUES($1,$2::jsonb,$3) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=now()`, [body.key, JSON.stringify(body.value), a.username]);
    return { settings: await settings() };
  }
  throw fail('Rute tidak dikenal.', 404);
}

// Penilaian AKHLAK semester dari Mutabaah Yaumiyyah (9 Des 2026): 5 aspek × 4 indikator, skor 1–4, diisi sekali per semester.
// Disimpan ke rapor_pesantren.nilai: data.akhlak_skor (skor indikator) & data.akhlak (predikat per aspek, dari jumlah skor) —
// sama persis dengan dialog indikator di Rapor Pesantren. Hanya wali efektif, koordinator unit, dan pimpinan (akses penuh).
// Ikut dikirim: catatan pelanggaran SIMKA (putra/putri) santri, dicocokkan dengan nama + jenjang + lingkungan, sebagai pertimbangan.
export const AKHLAK_ASPEK = ['pergaulan', 'lisan', 'bersih', 'disiplin', 'mandiri'];
const hurufJumlah = (j: number) => (j >= 14 ? 'A' : j >= 11 ? 'B+' : j >= 8 ? 'B' : 'C');
const AKHLAK_KUNCI = new Set(AKHLAK_ASPEK.flatMap((x) => [1, 2, 3, 4].map((i) => `${x}_${i}`)));
export function terapkanSkorAkhlak(lama: any, ubah: Record<string, number | null>) {
  const skor: Record<string, number> = { ...(lama?.akhlak_skor || {}) };
  const sebelum: Record<string, boolean> = Object.fromEntries(AKHLAK_ASPEK.map((x) => [x, [1, 2, 3, 4].every((i) => typeof skor[`${x}_${i}`] === 'number')]));
  for (const [k, v] of Object.entries(ubah)) { if (v === null) delete skor[k]; else skor[k] = v; }
  const akhlak: Record<string, string> = { ...(lama?.akhlak || {}) };
  for (const x of AKHLAK_ASPEK) {
    const n = [1, 2, 3, 4].map((i) => skor[`${x}_${i}`]).filter((v) => typeof v === 'number') as number[];
    if (n.length === 4) akhlak[x] = hurufJumlah(n.reduce((a, b) => a + b, 0));
    else if (sebelum[x]) delete akhlak[x]; // predikat lama dari indikator yang kini tidak lengkap dihapus
  }
  const data = { ...(lama || {}), akhlak_skor: skor, akhlak };
  if (!Object.keys(skor).length) delete data.akhlak_skor;
  if (!Object.keys(akhlak).length) delete data.akhlak;
  return data;
}
const NORM_NAMA = (x: string) => `upper(regexp_replace(trim(${x}),'\\s+',' ','g'))`;
async function pelanggaranSimka(students: any[], ta: string, sem: number) {
  if (!students.length) return {};
  const y = Number(ta.slice(0, 4)); const dari = sem === 1 ? `${y}-07-01` : `${y + 1}-01-01`; const sampai = sem === 1 ? `${y + 1}-01-01` : `${y + 1}-07-01`;
  const rows = (await q(`WITH s AS (SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text,nama text,unit text)),
      p AS (SELECT 'PUTRA' AS l,id,santri_nama,santri_unit,tanggal_waktu,jenis_pelanggaran_nama,coalesce(jenis_pelanggaran_id,pelanggaran_id) AS mid,poin,status,catatan,hukuman,pencatat_nama FROM simka.pelanggaran
        UNION ALL SELECT 'PUTRI',id,santri_nama,santri_unit,tanggal_waktu,jenis_pelanggaran_nama,coalesce(jenis_pelanggaran_id,pelanggaran_id),poin,status,catatan,hukuman,pencatat_nama FROM simka_putri.pelanggaran)
    SELECT s.id AS santri_id,p.id,to_char(p.tanggal_waktu AT TIME ZONE 'Asia/Jakarta','YYYY-MM-DD') AS tanggal,p.jenis_pelanggaran_nama AS jenis,
      coalesce(m1.kategori,m2.kategori,'') AS kategori,coalesce(p.poin,0) AS poin,coalesce(p.status,'') AS status,
      CASE WHEN p.catatan ILIKE 'Tercatat melalui sistem%' THEN '' ELSE coalesce(p.catatan,'') END AS catatan,coalesce(p.hukuman,'') AS hukuman,coalesce(p.pencatat_nama,'') AS pencatat,
      (p.tanggal_waktu AT TIME ZONE 'Asia/Jakarta')::date >= $2::date AND (p.tanggal_waktu AT TIME ZONE 'Asia/Jakarta')::date < $3::date AS semester_ini
    FROM s JOIN p ON ${NORM_NAMA('p.santri_nama')}=${NORM_NAMA('s.nama')} AND p.santri_unit=split_part(s.unit,' ',1)
      AND p.l=CASE WHEN s.unit ~* 'ikhwan' THEN 'PUTRA' ELSE 'PUTRI' END
    LEFT JOIN simka.master_pelanggaran m1 ON p.l='PUTRA' AND m1.id=p.mid LEFT JOIN simka_putri.master_pelanggaran m2 ON p.l='PUTRI' AND m2.id=p.mid
    WHERE (p.tanggal_waktu AT TIME ZONE 'Asia/Jakarta')::date < $3::date
    ORDER BY p.tanggal_waktu DESC`, [JSON.stringify(students.map((x) => ({ id: x.id, nama: x.nama, unit: x.unit }))), dari, sampai])).rows;
  const out: Record<string, any[]> = {};
  for (const r of rows) (out[r.santri_id] ??= []).push({ ...r, santri_id: undefined });
  return out;
}
async function akhlakSemester(aksi: string, a: Actor, body: any) {
  const { ta, sem } = periodOf(body);
  if (aksi === 'kamar') {
    const kamars = (await kamarList(a, ta, sem)).filter((k: any) => k.penuh);
    const args: unknown[] = [ta, sem];
    const penuh = penuhSql(a, args);
    const santri = (await q(`SELECT s.id,s.nama,s.unit,s.tingkat,g.kamar_id,
        ARRAY(SELECT x FROM jsonb_object_keys(CASE WHEN jsonb_typeof(n.data->'akhlak')='object' THEN n.data->'akhlak' ELSE '{}'::jsonb END) x) AS akhlak_isi
        FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id AND k.aktif JOIN public.santri s ON s.id=g.santri_id AND s.aktif
        LEFT JOIN rapor_pesantren.nilai n ON n.santri_id=s.id AND n.tahun_ajaran=$1 AND n.semester=$2
        WHERE ${penuh} ORDER BY s.nama`, args)).rows;
    return { user: { username: a.username, nama: a.nama, admin: a.admin, koordinator: a.koordinator }, kamars, santri };
  }
  if (aksi === 'load') {
    if (typeof body.kamar !== 'string' || !body.kamar || body.kamar.length > 120) throw fail('Pilih kamar.');
    const all = await kamarStudents(a, body.kamar, ta, sem);
    const students = all.filter((s: any) => s.penuh);
    if (!students.length) throw fail('Penilaian akhlak hanya untuk kamar ampuan, unit koordinasi, atau pimpinan.', 403);
    const pel = await pelanggaranSimka(students, ta, sem);
    return { students: students.map((s: any) => ({ id: s.id, nama: s.nama, unit: s.unit, tingkat: s.tingkat, skor: s.data?.akhlak_skor || {}, akhlak: s.data?.akhlak || {}, version: s.version, updated_by: s.updated_by, updated_at: s.updated_at, pelanggaran: pel[s.id] || [] })) };
  }
  if (aksi === 'save') {
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 60) throw fail('Maksimal 60 santri per simpan.');
    const client = await (await getPool()).connect();
    const saved: any[] = [];
    try {
      await client.query('BEGIN');
      for (const item of body.items) {
        const id = String(item.santri_id || '');
        const ubah = item.skor;
        if (!ubah || typeof ubah !== 'object' || Array.isArray(ubah) || !Object.keys(ubah).length) throw fail('Data skor akhlak tidak valid.');
        for (const [k, v] of Object.entries(ubah)) {
          if (!AKHLAK_KUNCI.has(k)) throw fail('Indikator akhlak tidak dikenal.');
          if (v !== null && !(typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 4)) throw fail('Skor indikator harus 1–4.');
        }
        const args: unknown[] = [id];
        const ok = (await client.query(`SELECT 1 FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id JOIN public.santri s ON s.id=g.santri_id AND s.aktif WHERE g.santri_id=$1 AND ${penuhSql(a, args)}`, args)).rows.length;
        if (!ok) throw fail('Penilaian akhlak hanya untuk santri kamar ampuan, unit koordinasi, atau pimpinan.', 403);
        await client.query(`INSERT INTO rapor_pesantren.nilai(santri_id,tahun_ajaran,semester,data,updated_by) VALUES($1,$2,$3,'{}'::jsonb,$4) ON CONFLICT DO NOTHING`, [id, ta, sem, a.username]);
        const lama = (await client.query('SELECT data FROM rapor_pesantren.nilai WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3 FOR UPDATE', [id, ta, sem])).rows[0].data || {};
        const data = terapkanSkorAkhlak(lama, ubah as Record<string, number | null>);
        const r = (await client.query(`UPDATE rapor_pesantren.nilai SET data=$4::jsonb,updated_by=$5,updated_at=now(),version=gen_random_uuid()
            WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3 RETURNING santri_id,coalesce(data->'akhlak_skor','{}'::jsonb) AS skor,coalesce(data->'akhlak','{}'::jsonb) AS akhlak,version,updated_at,updated_by`, [id, ta, sem, JSON.stringify(data), a.username])).rows[0];
        await client.query('INSERT INTO rapor_pesantren.audit(username,aksi,ref,data) VALUES($1,$2,$3,$4::jsonb)', [a.username, 'akhlak', `${id}|${ta}|${sem}`, JSON.stringify({ ubah, sebelum: { akhlak_skor: lama.akhlak_skor || null, akhlak: lama.akhlak || null } })]);
        saved.push(r);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    return { saved };
  }
  throw fail('Rute tidak dikenal.', 404);
}

// Nilai Kajian Kitab (hasil ujian semester kitab) & Pidato dari Mutabaah Yaumiyyah, 0–100. Disimpan ke rapor_pesantren.nilai
// kelompok 'kitab' / 'pidato' — satu sumber dengan Rapor Pesantren. Hanya butir yang diubah yang digabung (tidak menimpa nilai lain).
async function nilaiUnit(grup: string, aksi: string, a: Actor, body: any) {
  const KUNCI = GRUP_UNIT[grup];
  const { ta, sem } = periodOf(body);
  if (aksi === 'kamar') return { user: { username: a.username, nama: a.nama, admin: a.admin, koordinator: a.koordinator }, kamars: await kamarList(a, ta, sem), santri: await kamarNama(a, ta, sem), kurikulum: (await settings()).kurikulum || {} };
  if (aksi === 'load') {
    if (typeof body.kamar !== 'string' || body.kamar.length > 120) throw fail('Pilih kamar.');
    const students = await kamarStudents(a, body.kamar, ta, sem);
    if (!a.admin && !students.length) throw fail('Kamar ini bukan binaan atau unit akun Anda.', 403);
    return { students: students.map((s: any) => ({ id: s.id, nama: s.nama, unit: s.unit, tingkat: s.tingkat, nilai: s.data?.[grup] || {}, kitab: s.data?.kitab || {}, updated_by: s.updated_by, updated_at: s.updated_at })) };
  }
  if (aksi === 'save') {
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 80) throw fail('Maksimal 80 santri per simpan.');
    const client = await (await getPool()).connect();
    const saved: any[] = [];
    try {
      await client.query('BEGIN');
      for (const item of body.items) {
        const id = String(item.santri_id || '');
        const ubah = item.nilai ?? item.kitab;
        if (!ubah || typeof ubah !== 'object' || Array.isArray(ubah)) throw fail('Data nilai tidak valid.');
        for (const [k, v] of Object.entries(ubah)) {
          if (!KUNCI.includes(k)) throw fail(grup === 'kitab' ? 'Kitab tidak dikenal.' : 'Butir pidato tidak dikenal.');
          if (v !== null && !(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100)) throw fail('Nilai harus 0–100.');
        }
        const args: unknown[] = [id];
        const ok = (await client.query(`SELECT 1 FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id JOIN public.santri s ON s.id=g.santri_id AND s.aktif WHERE g.santri_id=$1 AND ${scopeSql(a, args)}`, args)).rows.length;
        if (!ok) throw fail('Ada santri di luar kamar binaan atau unit Anda.', 403);
        await client.query(`INSERT INTO rapor_pesantren.nilai(santri_id,tahun_ajaran,semester,data,updated_by) VALUES($1,$2,$3,'{}'::jsonb,$4) ON CONFLICT DO NOTHING`, [id, ta, sem, a.username]);
        const lama = (await client.query('SELECT data FROM rapor_pesantren.nilai WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3 FOR UPDATE', [id, ta, sem])).rows[0].data || {};
        const kb: Record<string, number> = { ...(lama[grup] || {}) };
        for (const [k, v] of Object.entries(ubah)) { if (v === null) delete kb[k]; else kb[k] = Math.round((v as number) * 100) / 100; }
        const data = { ...lama, [grup]: kb };
        const r = (await client.query(`UPDATE rapor_pesantren.nilai SET data=$4::jsonb,updated_by=$5,updated_at=now(),version=gen_random_uuid()
            WHERE santri_id=$1 AND tahun_ajaran=$2 AND semester=$3 RETURNING santri_id,data->$6 AS nilai,updated_at,updated_by`, [id, ta, sem, JSON.stringify(data), a.username, grup])).rows[0];
        await client.query('INSERT INTO rapor_pesantren.audit(username,aksi,ref,data) VALUES($1,$2,$3,$4::jsonb)', [a.username, grup, `${id}|${ta}|${sem}`, JSON.stringify(ubah)]);
        saved.push(r);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    return { saved };
  }
  throw fail('Rute tidak dikenal.', 404);
}

// Santri Mutabaah Yaumiyyah mengikuti KAMAR (wali kamar / wali anggota), bukan halaqah tahfidz (26 Nov 2026).
// Koordinator unit & pimpinan tetap seluruh unitnya.
function yaumScope(a: Actor, args: unknown[]) {
  if (a.admin) return 'true';
  args.push(a.koordinator, a.username);
  const k = args.length - 1, w = args.length;
  return `(s.unit=ANY($${k}::text[])
    OR EXISTS (SELECT 1 FROM rapor_pesantren.anggota g JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id WHERE g.santri_id=s.id AND coalesce(g.wali_username,k.wali_username)=$${w}))`;
}
/** Simpan isian satu santri untuk satu bulan. Hasil kosong = isian sudah berubah di perangkat lain (versi berbeda). */
async function simpanBulan(jalan: (sql: string, args?: unknown[]) => Promise<any>, a: Actor, id: string, entry: any, version: string | null) {
  const vals: unknown[] = [id, entry.month, JSON.stringify(entry.values), entry.izin, entry.note, a.username, version, entry.haid];
  const scope = yaumScope(a, vals);
  return (await jalan(`WITH saved AS (INSERT INTO yaumiyyah.bulanan(santri_id,bulan,aktivitas,izin,catatan,updated_by,haid)
      SELECT $1,$2,$3::jsonb,$4,$5,$6,$8::int FROM public.santri s WHERE s.id=$1 AND s.aktif AND ${scope}
      ON CONFLICT(santri_id,bulan) DO UPDATE SET aktivitas=excluded.aktivitas,izin=excluded.izin,haid=excluded.haid,catatan=excluded.catatan,updated_by=excluded.updated_by,updated_at=now(),version=gen_random_uuid()
      WHERE $7::uuid IS NOT NULL AND yaumiyyah.bulanan.version=$7::uuid RETURNING *),
    audit AS (INSERT INTO yaumiyyah.audit(username,santri_id,tanggal,bulan) SELECT updated_by,santri_id,(bulan||'-01')::date,bulan FROM saved)
    SELECT bulan AS month,aktivitas AS values,izin,haid,catatan AS note,version FROM saved`, vals)).rows;
}
const VERSI_RE = /^[0-9a-f-]{36}$/i;
async function yaumiyyah(path: string, a: Actor, body: any) {
  if (path === 'yaum-save-kamar') {
    // Isian per kamar (28 Des 2026): satu bulan, banyak santri sekaligus. Santri yang isiannya berubah di perangkat lain tidak
    // ditimpa dan dilaporkan di `bentrok`; yang lain tetap tersimpan. Bila ada isian tidak valid, tidak ada yang disimpan.
    const items = body.items;
    if (!Array.isArray(items) || !items.length || items.length > 80) throw fail('Maksimal 80 santri per simpan.');
    const ids = items.map((x: any) => String(x?.santri_id || ''));
    if (ids.some((x: string) => !x || x.length > 150) || new Set(ids).size !== ids.length) throw fail('Daftar santri tidak valid.');
    await muatLibur();
    const args: unknown[] = [ids];
    const nama = new Map((await q(`SELECT s.id,s.nama FROM public.santri s WHERE s.id=ANY($1::text[]) AND s.aktif AND ${yaumScope(a, args)}`, args)).rows.map((r: any) => [r.id, r.nama]));
    if (ids.some((x: string) => !nama.has(x))) throw fail('Ada santri di luar binaan atau unit Anda.', 403);
    const siap = items.map((x: any, i: number) => {
      const version = x.entry?.version ?? null;
      if (version !== null && !VERSI_RE.test(version)) throw fail('Versi data tidak valid.');
      try { return { id: ids[i], version, entry: validateMonth(x.entry || {}) }; } catch (e: any) { throw fail(`${nama.get(ids[i])}: ${e.message}`); }
    });
    const client = await (await getPool()).connect();
    const saved: any[] = [], bentrok: string[] = [];
    try {
      await client.query('BEGIN');
      for (const x of siap) {
        const r = await simpanBulan((sql, v) => client.query(sql, v), a, x.id, x.entry, x.version);
        if (r.length) saved.push({ santri_id: x.id, entry: r[0] }); else bentrok.push(x.id);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    return { saved, bentrok };
  }
  if (path === 'yaum-students') {
    const args: unknown[] = [];
    const scope = yaumScope(a, args); args.push(a.username);
    const students = (await q(`SELECT s.id,s.nama,s.tingkat AS kelas,s.unit,s.halaqah,s.musyrif,coalesce(k.nama,'') AS kamar,g.kamar_id,
      coalesce(gw.nama,kw.nama,k.wali_label,'') AS wali,coalesce(coalesce(g.wali_username,k.wali_username)=$${args.length},false) AS ampu FROM public.santri s
      LEFT JOIN rapor_pesantren.anggota g ON g.santri_id=s.id LEFT JOIN rapor_pesantren.kamar k ON k.id=g.kamar_id
      LEFT JOIN public.akun gw ON gw.username=g.wali_username LEFT JOIN public.akun kw ON kw.username=k.wali_username
      WHERE s.aktif AND ${scope} ORDER BY array_position(ARRAY['SMP Ikhwan','SMA Ikhwan','MA Ikhwan','SMP Akhwat','SMA Akhwat','MA Akhwat'],s.unit),s.tingkat,k.urut,k.nama,s.nama LIMIT 5000`, args)).rows;
    return { user: { username: a.username, nama: a.nama, admin: a.admin, koordinator: a.koordinator }, students, libur: await muatLibur(true) };
  }
  if (path === 'yaum-libur-simpan') {
    if (!a.admin) throw fail('Libur pesantren diatur oleh pimpinan.', 403);
    const d = body.daftar, tgl = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    if (!Array.isArray(d) || d.length > 30) throw fail('Daftar libur tidak valid.');
    const daftar = d.map((x: any) => ({ dari: String(x?.dari || ''), sampai: String(x?.sampai || ''), ket: String(x?.ket || '').trim().slice(0, 60) }));
    for (const x of daftar) {
      if (!tgl.test(x.dari) || !tgl.test(x.sampai) || x.dari > x.sampai) throw fail('Tanggal libur tidak valid.');
      if (x.dari < '2026-12-28') throw fail('Libur hanya diatur mulai semester genap; nilai semester ganjil sudah tuntas.');
      if (Date.parse(x.sampai) - Date.parse(x.dari) > 70 * 864e5) throw fail('Satu masa libur maksimal 70 hari.');
    }
    daftar.sort((x: any, y: any) => x.dari.localeCompare(y.dari));
    await q(`INSERT INTO public.meta(key,value,updated_at) VALUES('libur_pesantren',$1::jsonb,now()) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=now()`, [JSON.stringify({ daftar, oleh: a.username })]);
    await q('INSERT INTO rapor_pesantren.audit(username,aksi,ref,data) VALUES($1,$2,$3,$4::jsonb)', [a.username, 'libur', 'libur_pesantren', JSON.stringify(daftar)]);
    return { libur: await muatLibur(true) };
  }
  if (path === 'yaum-rekap-kamar') {
    // Rekap ibadah satu kamar (seluruh santri kamar yang boleh diakses) untuk 1–6 bulan.
    if (typeof body.kamar !== 'string' || !body.kamar || body.kamar.length > 120) throw fail('Pilih kamar.');
    if (!Array.isArray(body.months) || body.months.length < 1 || body.months.length > 6 || new Set(body.months).size !== body.months.length || !body.months.every((m: any) => validMonth(String(m)))) throw fail('Pilih maksimal enam bulan.');
    const args: unknown[] = [body.kamar];
    const students = (await q(`SELECT s.id,s.nama,s.tingkat AS kelas,s.unit FROM public.santri s JOIN rapor_pesantren.anggota g0 ON g0.santri_id=s.id
      WHERE g0.kamar_id=$1 AND s.aktif AND ${yaumScope(a, args)} ORDER BY s.nama`, args)).rows;
    if (!students.length) throw fail('Kamar ini bukan binaan atau unit Anda.', 403);
    const entries = (await q(`SELECT santri_id,bulan AS month,aktivitas AS values,izin,haid,catatan AS note,version FROM yaumiyyah.bulanan WHERE santri_id=ANY($1::text[]) AND bulan=ANY($2::text[])`, [students.map((x: any) => x.id), body.months])).rows;
    return { students, entries };
  }
  const id = String(body.santri_id || '');
  if (!id || id.length > 150) throw fail('Pilih santri.');
  const args: unknown[] = [id];
  const student = (await q(`SELECT s.id,s.nama,s.tingkat AS kelas,s.unit,s.musyrif FROM public.santri s WHERE s.id=$1 AND s.aktif AND ${yaumScope(a, args)}`, args)).rows[0];
  if (!student) throw fail('Santri tidak termasuk binaan atau unit Anda.', 403);
  if (path === 'yaum-load') {
    if (!Array.isArray(body.months) || body.months.length < 1 || body.months.length > 6 || new Set(body.months).size !== body.months.length || !body.months.every((m: any) => validMonth(String(m)))) throw fail('Pilih maksimal enam bulan.');
    const entries = (await q(`SELECT bulan AS month,aktivitas AS values,izin,haid,catatan AS note,version FROM yaumiyyah.bulanan WHERE santri_id=$1 AND bulan=ANY($2::text[]) ORDER BY bulan`, [id, body.months])).rows;
    return { student, entries };
  }
  if (path === 'yaum-save') {
    await muatLibur();
    let entry;
    try { entry = validateMonth(body.entry || {}); } catch (e: any) { throw fail(e.message); }
    const version = body.entry?.version ?? null;
    if (version !== null && !VERSI_RE.test(version)) throw fail('Versi data tidak valid.');
    const rows = await simpanBulan(q, a, id, entry, version);
    if (!rows.length) throw fail('Isian bulan ini telah berubah di perangkat lain atau penugasan diperbarui. Muat ulang sebelum menyimpan.', 409);
    return { entry: rows[0] };
  }
  throw fail('Rute tidak dikenal.', 404);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return reply(req, { ok: true, app: 'Rapor Pesantren Nuris' });
  try {
    if (Number(req.headers.get('content-length')) > 400000) throw fail('Permintaan terlalu besar.');
    const body = await req.json();
    const path = new URL(req.url).pathname.split('/').pop() || '';
    // Penerbitan pemberitahuan oleh sistem (dipanggil dari basis data dengan kunci pemanggil privat), mis. pengumuman fitur baru.
    if (path === 'info-terbit-sistem') {
      const k = req.headers.get('x-cadangan-key') || '';
      const sah = (await q(`SELECT 1 FROM cadangan_sistem.pengaturan WHERE kunci='kunci_pemanggil' AND nilai=$1`, [k])).rows.length > 0;
      if (!k || !sah) throw fail('Tidak diizinkan.', 403);
      return reply(req, { ok: true, ...(await handle('info-simpan', { username: 'sistem', nama: String(body.oleh || 'Pimpinan Pesantren').slice(0, 80), admin: true, koordinator: [], unitAmpu: [], units: [], musyrif: '' } as any, body)) });
    }
    // Akses orang tua/wali santri (9 Des 2026): token sendiri (skema wali), hanya-baca untuk anaknya.
    if (path.startsWith('wali-') && !path.startsWith('wali-admin-')) return reply(req, { ok: true, ...(await waliRute(path, req, body)) });
    const a = await identity(req);
    return reply(req, { ok: true, ...(await handle(path, a, body)) });
  } catch (e: any) {
    console.error('rapor-pesantren', e.status || e.code || 'error');
    const msg = e.status ? e.message : /^(23505|23503|23514|23502)$/.test(e.code || '') ? 'Data tidak valid atau berhubungan dengan data lain.' : e.message || 'Permintaan gagal.';
    return reply(req, { ok: false, error: { message: msg } }, e.status || 400);
  }
});
