// Tasmi' Musyrif/ah: materi per semester (28 Des 2026). Memakai Postgres dalam memori (pglite), tanpa data asli.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const klien = { query: (t: string, p?: any[]) => (p?.length ? db.query(t, p) : db.query(t)), release() {} };
(globalThis as any).__POOL = { query: klien.query, connect: async () => klien, on() {}, end: async () => {} };
const T = await import('../../apps/mutabaah/lib/tasmi.ts');
const pim = { username: 'pimpinan', nama: 'Pimpinan', role: 'pimpinan', musyrif_master: '' }, a = { username: 'a', nama: 'Ust. A', role: 'musyrif', musyrif_master: 'A' };
const nol = { khafi: 0, jali: 0, lupa: 0 };

test('siapkan skema lama + migrasi materi', async () => {
  await db.exec(`create table akun (username text primary key, nama text, role text, aktif text);
    create table audit (id serial, username text, aksi text, entitas text, entitas_id text, sebelum text, sesudah text);
    create table tasmi_putaran (id text primary key, label text, aktif boolean default true, dibuat_oleh text, dibuat_pada timestamptz default now());
    create table tasmi_musyrif (id text primary key, putaran text, peserta_username text, peserta_nama text, kelompok text, penyimak_username text, penyimak_nama text, status text,
      rincian jsonb, skor numeric, nilai numeric, catatan text, dikirim_oleh text, dikirim_pada timestamptz, disimpan_pada timestamptz, jumlah_kirim int default 0, unique (putaran, peserta_username));
    insert into akun values ('a','Ust. A','musyrif','Y'),('b','Ust. B','musyrif','Y'),('c','Usth. C','musyrif','Y'),('pimpinan','Pimpinan','pimpinan','Y');
    insert into tasmi_putaran (id, label, dibuat_oleh) values ('lama','Desember 2026','pimpinan');`);
  const sql = readFileSync(new URL('../../apps/mutabaah/db/migrations/20261228_tasmi_materi.sql', import.meta.url), 'utf8');
  await db.exec(sql); await db.exec(sql); // aman dijalankan ulang
  assert.equal((await db.query<any>('select materi from tasmi_putaran')).rows[0].materi, 'ganjil');
});
test('semester menurut bulan', () => {
  assert.equal(T.semesterDari('2026-12-31'), 'ganjil'); assert.equal(T.semesterDari('2027-01-01'), 'genap');
  assert.equal(T.semesterDari('2027-06-30'), 'genap'); assert.equal(T.semesterDari('2027-07-01'), 'ganjil');
});
test('putaran berjalan tetap materi ganjil; materi genap tampil sebagai persiapan', async () => {
  const d: any = await T.getTasmi(a);
  assert.equal(d.materi.kunci, 'ganjil'); assert.equal(d.berikutnya.kunci, 'genap');
  assert.deepEqual(d.bagian.map((b: any) => b.juz), [30, 30, 29]); assert.deepEqual(d.berikutnya.bagian.map((b: any) => b.juz), [29, 1, 1]);
  await T.kirimTasmi(a, 'b', { items: [{ ...nol, jali: 3 }, nol, nol], materi: 'ganjil' });
});
test('putaran genap: nilai lama tersimpan, status kembali belum, label rincian ikut materi', async () => {
  await assert.rejects(() => T.buatPutaranTasmi(a, 'x', 'genap'), /Hanya pimpinan/);
  await assert.rejects(() => T.buatPutaranTasmi(pim, 'x', 'lain'), /tidak dikenal/);
  const d: any = await T.buatPutaranTasmi(pim, "Tasmi' semester genap 2026/2027", 'genap');
  assert.equal(d.materi.kunci, 'genap'); assert.ok(d.peserta.every((p: any) => p.status === 'belum'));
  await assert.rejects(() => T.kirimTasmi(a, 'b', { items: [nol, nol, nol], materi: 'ganjil' }), /sudah berganti/);
  const r: any = await T.kirimTasmi(pim, 'b', { items: [{ ...nol, lupa: 1 }, { ...nol, khafi: 2 }, nol], materi: 'genap' });
  assert.equal(r.skor, 146); assert.equal(r.nilai, 97.3);
  const baris = (await db.query<any>('select putaran, nilai, rincian from tasmi_musyrif order by dikirim_pada')).rows;
  assert.equal(baris.length, 2); assert.equal(Number(baris[0].nilai), 98); assert.match(baris[1].rincian[0].label, /Al-Jinn – Al-Mursalat/); assert.match(baris[1].rincian[2].label, /Al-Baqarah 75–141/);
});
test('klien lama tanpa keterangan materi tetap dapat mengirim', async () => {
  const r: any = await T.kirimTasmi(a, 'b', { items: [nol, nol, nol] }); assert.equal(r.ulang, true);
});
