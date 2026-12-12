// Koneksi basis data (pooler Supabase, transaksi).
import pg from 'npm:pg@8.13.1';
const direct = new URL(Deno.env.get('SUPABASE_DB_URL')!);
const ref = direct.hostname.replace(/^db\./, '').split('.')[0];
let poolPromise: Promise<any> | null = null;
async function connectPool() {
  for (const host of ['aws-0-ap-southeast-1.pooler.supabase.com', 'aws-1-ap-southeast-1.pooler.supabase.com']) {
    const pool = new pg.Pool({ host, port: 6543, database: 'postgres', user: 'postgres.' + ref, password: decodeURIComponent(direct.password), ssl: { rejectUnauthorized: false }, max: 1, idleTimeoutMillis: 4000, connectionTimeoutMillis: 10000 });
    pool.on('error', () => {});
    try { await pool.query('SELECT 1'); return pool; } catch { await pool.end().catch(() => {}); }
  }
  throw Object.assign(new Error('Server database belum dapat dihubungi. Coba lagi sebentar.'), { status: 503 });
}
const getPool = () => poolPromise ??= connectPool().catch((e) => { poolPromise = null; throw e; });
export const q = async (sql: string, args: unknown[] = []) => (await getPool()).query(sql, args);
// Akun dari sesi Mutabaah (public.sesi); galat 401 bila sesi berakhir atau akun nonaktif.
export async function akunSesi(req: Request) {
  const kunci = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const galat = () => Object.assign(new Error('Sesi berakhir atau akun dinonaktifkan. Silakan masuk kembali.'), { status: 401 });
  if (!kunci || kunci.length > 512) throw galat();
  const { rows } = await q(`SELECT a.username,a.nama,a.role,a.musyrif_master FROM public.sesi s JOIN public.akun a ON a.username=s.data->>'username'
    WHERE s.token=$1 AND s.expires_at>now() AND upper(a.aktif)<>'N'`, [kunci]);
  if (!rows.length) throw galat();
  return rows;
}
