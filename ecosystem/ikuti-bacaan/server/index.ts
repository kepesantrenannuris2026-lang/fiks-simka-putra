// Supabase Edge Function — Ikuti Bacaan (beta), khusus akun yang diizinkan.
// Izin DIPUTUSKAN DI SERVER (sesi sah + akun aktif + saklar) dari sesi Mutabaah (public.sesi → public.akun.username, kunci utama akun yang tidak pernah
// diganti). Nama tampilan, peran admin, localStorage, atau tombol di frontend tidak pernah dipakai sebagai izin.
// Rute (semua POST, Authorization: Bearer <token sesi Mutabaah>):
//   /modul  → modul antarmuka beta (JS)      /mesin → mesin Tilawa Lite + pelacak (JS)      /sampel → WAV uji 5,9 dtk
// Akun lain / tanpa sesi → 401/403 tanpa isi modul. Saklar: pengaturan 'ikuti_bacaan_beta' = 'aktif' (bawaan MATI);
// stub pratinjau (fungsi ikuti-bacaan-pratinjau) memanggil mulai({ pratinjau: true }) sehingga saklar dianggap menyala.
import pg from 'npm:pg@8.13.1';
import { UI, MESIN, SAMPEL_B64 } from './modul-teks.ts';

/** Sejak 5 Des 2026 beta dibuka untuk SEMUA akun Mutabaah yang aktif (permintaan pimpinan).
 *  Untuk kembali membatasi: isi IZIN dengan username (mis. 'muhyiddin.syarif') dan set IZIN_SEMUA = false. */
const IZIN_SEMUA = true;
const IZIN = new Set(['muhyiddin.syarif']);
let PRATINJAU = false;
const origins = ['https://kepesantrenan-nuris.kepesantrenannuris.workers.dev', 'https://kepesantrenannuris.netlify.app', 'https://nuris-pratinjau-ikuti-bacaan.kepesantrenannuris.workers.dev'];

const direct = new URL(Deno.env.get('SUPABASE_DB_URL')!);
const ref = direct.hostname.replace(/^db\./, '').split('.')[0];
let poolPromise: Promise<any> | null = null;
async function connectPool() {
  for (const host of ['aws-0-ap-southeast-1.pooler.supabase.com', 'aws-1-ap-southeast-1.pooler.supabase.com']) {
    const pool = new pg.Pool({ connectionString: `postgres://postgres.${ref}:${encodeURIComponent(decodeURIComponent(direct.password))}@${host}:6543/postgres`, ssl: { rejectUnauthorized: false }, max: 1, idleTimeoutMillis: 4000, connectionTimeoutMillis: 8000 });
    pool.on('error', () => {});
    try { await pool.query('SELECT 1'); return pool; } catch { await pool.end().catch(() => {}); }
  }
  throw new Error('db');
}
const getPool = () => poolPromise ??= connectPool().catch((e) => { poolPromise = null; throw e; });
const q = async (sql: string, args: unknown[] = []) => (await getPool()).query(sql, args);

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return { 'Access-Control-Allow-Origin': origins.includes(o) ? o : origins[0], 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Max-Age': '600', Vary: 'Origin', 'Cache-Control': 'no-store' };
}
const tolak = (req: Request, status: number, pesan: string) => Response.json({ ok: false, error: pesan }, { status, headers: cors(req) });

/** null = boleh; selain itu kode & pesan penolakan. */
export async function periksaIzin(token: string): Promise<{ status: number; pesan: string } | null> {
  if (!token || token.length > 512) return { status: 401, pesan: 'Sesi berakhir.' };
  const { rows } = await q(`SELECT a.username FROM public.sesi s JOIN public.akun a ON a.username=s.data->>'username'
    WHERE s.token=$1 AND s.expires_at>now() AND upper(coalesce(a.aktif,'Y'))<>'N'`, [token]);
  if (rows.length !== 1) return { status: 401, pesan: 'Sesi berakhir.' };
  if (!IZIN_SEMUA && !IZIN.has(String(rows[0].username))) return { status: 403, pesan: 'Tidak tersedia.' };
  if (!PRATINJAU) {
    const s = (await q(`SELECT nilai FROM cadangan_sistem.pengaturan WHERE kunci='ikuti_bacaan_beta'`)).rows[0];
    if (String(s?.nilai ?? '') !== 'aktif') return { status: 403, pesan: 'Tidak tersedia.' };
  }
  return null;
}

let sampel: Uint8Array | null = null;
export function mulai(o: { pratinjau?: boolean } = {}) {
  PRATINJAU = o.pratinjau === true;
  Deno.serve(layani);
}
async function layani(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return tolak(req, 405, 'Metode tidak didukung.');
  const rute = new URL(req.url).pathname.split('/').filter(Boolean).pop() || '';
  if (!['modul', 'mesin', 'sampel'].includes(rute)) return tolak(req, 404, 'Rute tidak dikenal.');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  let g;
  try { g = await periksaIzin(token); } catch { return tolak(req, 503, 'Server belum dapat dihubungi.'); }
  if (g) return tolak(req, g.status, g.pesan);
  const h = { ...cors(req), 'X-Content-Type-Options': 'nosniff' };
  if (rute === 'sampel') {
    sampel ??= Uint8Array.from(atob(SAMPEL_B64), (c) => c.charCodeAt(0));
    return new Response(sampel, { headers: { ...h, 'Content-Type': 'audio/wav' } });
  }
  return new Response(rute === 'modul' ? UI : MESIN, { headers: { ...h, 'Content-Type': 'text/javascript; charset=utf-8' } });
}
