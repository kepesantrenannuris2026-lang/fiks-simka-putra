// Uji fungsi server dengan Postgres dalam memori (pglite): simpan Yaumiyyah per kamar & pengingat harian gabungan (28 Des 2026).
// Kode fungsi Deno dibundel apa adanya; hanya driver pg dan pengiriman push yang diganti tiruan. Data seluruhnya fiktif.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const jalan = (t: string, p?: any[]) => (p?.length ? db.query(t, p) : db.query(t));
(globalThis as any).__PG = { Pool: class { on() {} query = jalan; async end() {} async connect() { return { query: jalan, release() {} }; } } };
const terkirim: any[] = []; (globalThis as any).__PUSH = terkirim;
let layani: (r: Request) => Promise<Response>;
(globalThis as any).Deno = { env: { get: () => 'postgres://u:p@db.contoh.supabase.co:5432/postgres' }, serve: (f: any) => { layani = f; } };
async function muat(nama: string) {
  const r = await build({ entryPoints: [`ecosystem/functions/${nama}/index.ts`], bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'error', plugins: [{ name: 'tiruan', setup(b) {
    b.onResolve({ filter: /^npm:pg@/ }, () => ({ path: 'pg', namespace: 't' })); b.onLoad({ filter: /^pg$/, namespace: 't' }, () => ({ contents: 'export default globalThis.__PG' }));
    b.onResolve({ filter: /webpush\.ts$/ }, () => ({ path: 'push', namespace: 't' }));
    b.onLoad({ filter: /^push$/, namespace: 't' }, () => ({ contents: 'export const endpointSah=()=>true,vapid=async()=>({pub:"x"});export async function kirimPush(q,s,p){globalThis.__PUSH.push({hp:s.length,akun:s[0].username,...p});return{terkirim:s.length,gagal:0}}' }));
  } }] });
  await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); return layani;
}
const panggil = async (f: any, rute: string, body: any, token = 'tok-a', h: any = {}) => { const r = await f(new Request('http://x/' + rute, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...h }, body: JSON.stringify(body) })); return { status: r.status, ...(await r.json()) }; };

test('siapkan data fiktif', async () => {
  await db.exec(`create schema rapor_pesantren; create schema yaumiyyah; create schema kinerja; create schema portal; create schema cadangan_sistem;
    create table public.akun (username text primary key, nama text, role text, aktif text, musyrif_master text);
    create table public.sesi (token text, data jsonb, expires_at timestamptz);
    create table public.santri (id text primary key, nama text, tingkat text, unit text, halaqah text, halaqah_key text, musyrif text, aktif boolean);
    create table public.meta (key text primary key, value jsonb, updated_at timestamptz);
    create table public.hafalan (santri_id text, baris_terverifikasi int, baris_awal int, juz_selesai text);
    create table public.setoran (santri_id text, ym text, pekan int); create table public.notif_abaikan (username text, kunci text);
    create table rapor_pesantren.kamar (id text primary key, nama text, unit text, lingkungan text, tingkat text, urut int, aktif boolean, wali_username text, wali_label text);
    create table rapor_pesantren.anggota (santri_id text, kamar_id text, wali_username text);
    create table rapor_pesantren.pengaturan (key text primary key, value jsonb); create table rapor_pesantren.nilai (santri_id text, tahun_ajaran text, semester int, data jsonb);
    create table yaumiyyah.bulanan (santri_id text, bulan text, aktivitas jsonb, izin int, haid int, catatan text, version uuid default gen_random_uuid(), updated_by text, updated_at timestamptz default now(), primary key (santri_id, bulan));
    create table yaumiyyah.audit (username text, santri_id text, tanggal date, bulan text);
    create table kinerja.pengaturan (key text, value jsonb); create table kinerja.absensi (username text, tanggal date); create table kinerja.audit (username text, aksi text, sasaran text, sesudah text);
    create table portal.push_langganan (endpoint text, p256dh text, auth text, username text); create table cadangan_sistem.pengaturan (kunci text, nilai text);
    insert into public.akun values ('a','Ust. A','musyrif','Y','A'),('b','Ust. B','musyrif','Y','B'),('pim','Pimpinan','pimpinan','Y','');
    insert into public.sesi values ('tok-a','{"username":"a"}',now()+interval '1 day'),('tok-b','{"username":"b"}',now()+interval '1 day');
    insert into public.santri values ('s1','Satu','7','SMP Ikhwan','H1','h1','A',true),('s2','Dua','7','SMP Ikhwan','H1','h1','A',true),('s3','Tiga','7','SMP Ikhwan','H2','h2','B',true);
    insert into rapor_pesantren.kamar values ('k1','Kamar 1','SMP','PUTRA','7',1,true,'a',null),('k2','Kamar 2','SMP','PUTRA','7',2,true,'b',null);
    insert into rapor_pesantren.anggota values ('s1','k1',null),('s2','k1',null),('s3','k2',null);
    insert into public.hafalan values ('s1',700,0,'30'),('s2',100,0,''),('s3',0,0,'');
    insert into kinerja.pengaturan values ('jendela','{"batas":"14:30","pengingat":"07:30","berlaku":"2027-01-04"}');
    insert into cadangan_sistem.pengaturan values ('kunci_pemanggil','rahasia');
    insert into portal.push_langganan values ('e1','p','a','a'),('e2','p','a','a'),('e3','p','a','b'),('e4','p','a','pim');`);
});

const kosong = { izin: 0, haid: 0, note: '' };
test('Yaumiyyah: simpan satu kamar sekaligus', async (t) => {
  const f = await muat('rapor-pesantren');
  const entri = (v: any, x: any = {}) => ({ month: '2026-12', values: { jamaah: v }, ...kosong, ...x });
  let r = await panggil(f, 'yaum-save-kamar', { items: [{ santri_id: 's1', entry: entri(150, { note: 'baik' }) }, { santri_id: 's2', entry: entri(120, { izin: 2 }) }] });
  assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.saved.length, 2); assert.deepEqual(r.bentrok, []);
  const lama = r.saved.find((x: any) => x.santri_id === 's1').entry;
  r = await panggil(f, 'yaum-rekap-kamar', { kamar: 'k1', months: ['2026-12'] });
  assert.equal(r.entries.length, 2); assert.equal(r.entries.find((e: any) => e.santri_id === 's1').note, 'baik'); assert.ok(r.entries[0].version);
  await t.test('versi usang tidak menimpa, santri lain tetap tersimpan', async () => {
    const v2 = r.entries.find((e: any) => e.santri_id === 's2').version;
    await panggil(f, 'yaum-save', { santri_id: 's1', entry: entri(155, { version: lama.version }) }); // perangkat lain
    const x = await panggil(f, 'yaum-save-kamar', { items: [{ santri_id: 's1', entry: entri(10, { version: lama.version }) }, { santri_id: 's2', entry: entri(100, { version: v2 }) }] });
    assert.deepEqual(x.bentrok, ['s1']); assert.equal(x.saved.length, 1);
    const isi = (await db.query<any>(`select santri_id, aktivitas->>'jamaah' n from yaumiyyah.bulanan order by 1`)).rows;
    assert.deepEqual(isi.map((y) => y.n), ['155', '100']);
  });
  await t.test('satu isian tidak valid → tidak ada yang disimpan, nama santri disebut', async () => {
    const n = (await db.query<any>('select count(*)::int n from yaumiyyah.audit')).rows[0].n;
    const x = await panggil(f, 'yaum-save-kamar', { items: [{ santri_id: 's1', entry: { ...entri(1), month: '2026-11' } }, { santri_id: 's2', entry: { ...entri(9999), month: '2026-11' } }] });
    assert.equal(x.status, 400); assert.match(x.error.message, /^Dua: Jumlah Sholat Berjamaah/); assert.equal((await db.query<any>('select count(*)::int n from yaumiyyah.audit')).rows[0].n, n);
  });
  await t.test('santri kamar lain & daftar ganda ditolak', async () => {
    assert.equal((await panggil(f, 'yaum-save-kamar', { items: [{ santri_id: 's3', entry: entri(1) }] })).status, 403);
    assert.equal((await panggil(f, 'yaum-save-kamar', { items: [{ santri_id: 's1', entry: entri(1) }, { santri_id: 's1', entry: entri(1) }] })).status, 400);
    assert.equal((await panggil(f, 'yaum-save-kamar', { items: [] })).status, 400);
    assert.equal((await panggil(f, 'yaum-save-kamar', { items: [{ santri_id: 's1', entry: entri(1) }] }, 'palsu')).status, 401);
  });
});

test('Pengingat harian: satu notifikasi berisi semua tugas', async (t) => {
  const f = await muat('tugas'), K = { 'x-cadangan-key': 'rahasia' };
  assert.equal((await panggil(f, 'pengingat', { uji: true })).status, 403);
  let r = await panggil(f, 'pengingat', { uji: true, tanggal: '2027-01-12', jam: '07:30' }, '', K);
  assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(terkirim.length, 0); assert.equal(r.akun, 2);
  const a = r.contoh.find((x: any) => x.hp === 2);
  assert.equal(a.title, '3 tugas menunggu'); assert.equal(a.url, '/'); assert.equal(a.tag, 'tugas-2027-01-12');
  assert.deepEqual(a.body.split('\n'), ['Absensi hari ini, ditutup pukul 14.30', 'Rekap setoran pekanan: 2 isian santri', 'Tanda juz hafalan: 1 santri']);
  await t.test('sebelum 4 Januari: absensi disebut masa penyesuaian; satu tugas langsung ke tempatnya', async () => {
    r = await panggil(f, 'pengingat', { uji: true, tanggal: '2026-12-30', jam: '07:30' }, '', K);
    const b = r.contoh.find((x: any) => x.hp === 1); assert.equal(b.title, 'Satu tugas menunggu'); assert.match(b.body, /masa penyesuaian/); assert.equal(b.url, '/#absensi');
  });
  await t.test('libur pesantren: hanya absensi; sudah absen → tidak dikirimi', async () => {
    await db.query(`insert into public.meta values ('libur_pesantren','{"daftar":[{"dari":"2027-01-12","sampai":"2027-01-12"}]}',now())`);
    await db.query(`insert into kinerja.absensi values ('b','2027-01-11')`);
    r = await panggil(f, 'pengingat', { uji: true, tanggal: '2027-01-12', jam: '07:30' }, '', K);
    assert.equal(r.akun, 1); assert.equal(r.contoh[0].body, 'Absensi hari ini, ditutup pukul 14.30');
  });
  await t.test('Beranda sebelum 4 Januari tetap tidak menagih absensi', async () => {
    r = await panggil(f, 'uji', { username: 'a', tanggal: '2026-12-30', jam: '08:00' }, '', K); assert.deepEqual(r.tugas.map((x: any) => x.id), ['juz']);
  });
  await t.test('pengiriman sungguhan: satu pesan per akun ke semua HP-nya, tercatat di audit', async () => {
    r = await panggil(f, 'pengingat', {}, '', K); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(terkirim.length, r.akun); assert.ok(terkirim.every((x) => x.akun !== 'pim'));
    assert.equal((await db.query<any>(`select count(*)::int n from kinerja.audit where aksi='pengingat-harian'`)).rows[0].n, 1);
  });
});

test('Asisten Beranda: hanya santri yang boleh dibuka akun itu, dengan nama di balik tiap tugas', async (t) => {
  const f = await muat('tugas'), K = { 'x-cadangan-key': 'rahasia' };
  await db.exec(`insert into public.santri values ('s4','Empat','10','SMA Ikhwan','H9','h9','C',true),('s5','Lima','7','SMP Ikhwan','H1','h1','A',false); insert into public.akun values ('c','Ust. C','musyrif','Y','C'); insert into public.sesi values ('tok-c','{"username":"c"}',now()+interval '1 day'),('tok-pim','{"username":"pim"}',now()+interval '1 day')`);
  const id = (r: any) => r.santri.map((x: any) => x.id).sort();
  let r = await panggil(f, 'asisten', {}); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.peran, 'musyrif');
  assert.deepEqual(id(r), ['s1', 's2', 's3']); // halaqah & kamarnya (s1, s2) + kamar lain seunit (s3); bukan SMA, bukan yang keluar
  const s1 = r.santri.find((x: any) => x.id === 's1'), s3 = r.santri.find((x: any) => x.id === 's3');
  assert.deepEqual([s1.h, s1.k, s1.kamar, s1.wali, s1.musyrif], [true, true, 'Kamar 1', 'Ust. A', 'A']); assert.deepEqual([s3.h, s3.k], [false, false]);
  r = await panggil(f, 'asisten', {}, 'tok-c'); assert.deepEqual(id(r), ['s4']); assert.equal(r.santri[0].kamar, null);
  r = await panggil(f, 'asisten', {}, 'tok-pim'); assert.equal(r.peran, 'pimpinan'); assert.deepEqual(id(r), ['s1', 's2', 's3', 's4']); assert.deepEqual(r.rincian, {});
  assert.equal((await panggil(f, 'asisten', {}, 'palsu')).status, 401); assert.equal((await panggil(f, 'asisten', {}, '')).status, 401);
  await t.test('jumlah nama sama dengan angka di kartu tugas', async () => {
    for (const w of [{ tanggal: '2027-01-25', jam: '20:00' }, { tanggal: '2027-05-10', jam: '20:00' }]) for (const u of ['a', 'b']) {
      const x = await panggil(f, 'uji', { username: u, asisten: true, ...w }, '', K), y = await panggil(f, 'uji', { username: u, ...w }, '', K);
      const jml = (k: string) => y.tugas.find((z: any) => z.id === k)?.jumlah || 0, d = x.rincian;
      assert.equal((d.setoran || []).reduce((n: number, p: any) => n + p.id.length, 0), jml('setoran')); assert.equal((d.juz || []).length, jml('juz'));
      assert.equal((d.yaumiyyah || []).length, jml('yaumiyyah')); assert.equal((d.akhlak || []).length, jml('akhlak'));
      if (w.tanggal > '2027-02') { assert.ok(d.yaumiyyah.length && d.akhlak.length); assert.match(d.setoran[0].pekan, /^\d+ \w{3}–\d+ \w{3}$/); }
    }
  });
});
