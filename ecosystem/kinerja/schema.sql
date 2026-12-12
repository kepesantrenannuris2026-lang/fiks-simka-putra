-- Absensi Musyrif/ah & Monitoring Kinerja (12 Des 2026). Skema privat; diakses hanya lewat Edge Function `kinerja`.
create schema if not exists kinerja;
revoke all on schema kinerja from anon, authenticated;

create table if not exists kinerja.absensi (
  username text not null,
  tanggal date not null,
  hadir boolean not null,
  alasan text,
  mulai time,
  selesai time,
  kegiatan jsonb not null default '{}'::jsonb,      -- {kunci: true|false} kegiatan harian berpoin
  nonharian jsonb not null default '{}'::jsonb,     -- {kunci: true|false} kegiatan periodik/tentatif
  imam boolean not null default false,
  izin jsonb,                                      -- {dari, sampai, ket} perizinan di waktu kerja
  lembur jsonb,                                    -- {dari, sampai, kegiatan:[...]} 
  poin smallint not null default 0,
  poin_maks smallint not null default 0,
  lembur_jam smallint not null default 0,
  catatan text,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now(),
  diubah_oleh text,
  primary key (username, tanggal),
  constraint absensi_alasan_len check (alasan is null or length(alasan) <= 200),
  constraint absensi_catatan_len check (catatan is null or length(catatan) <= 500)
);
create index if not exists absensi_tanggal_idx on kinerja.absensi (tanggal);

create table if not exists kinerja.laporan_kasi (
  bidang text not null,
  periode text not null check (periode ~ '^\d{4}-\d{2}$'),
  data jsonb not null default '{}'::jsonb,
  status text not null default 'draf' check (status in ('draf','dikirim','ditinjau')),
  tinjauan jsonb,                                  -- {catatan, nilai, oleh, pada} dari pimpinan
  diubah_oleh text,
  diubah_pada timestamptz not null default now(),
  primary key (bidang, periode)
);

create table if not exists kinerja.catatan (
  id uuid primary key default gen_random_uuid(),
  sasaran text not null,                           -- username / 'unit:SMP Ikhwan' / 'kasi:ibadah'
  periode text not null check (periode ~ '^\d{4}-\d{2}$'),
  isi text not null check (length(isi) between 1 and 1500),
  tindak_lanjut text check (tindak_lanjut is null or length(tindak_lanjut) <= 1500),
  status text not null default 'terbuka' check (status in ('terbuka','selesai')),
  dibuat_oleh text not null,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create index if not exists catatan_sasaran_idx on kinerja.catatan (sasaran, periode);

create table if not exists kinerja.pengaturan (
  key text primary key,
  value jsonb not null,
  diubah_oleh text,
  diubah_pada timestamptz not null default now()
);

create table if not exists kinerja.audit (
  id bigint generated always as identity primary key,
  username text, aksi text not null, sasaran text, sebelum jsonb, sesudah jsonb,
  pada timestamptz not null default now()
);
create index if not exists audit_pada_idx on kinerja.audit (pada desc);

alter table kinerja.absensi enable row level security;
alter table kinerja.laporan_kasi enable row level security;
alter table kinerja.catatan enable row level security;
alter table kinerja.pengaturan enable row level security;
alter table kinerja.audit enable row level security;

insert into kinerja.pengaturan(key, value, diubah_oleh) values
 ('kegiatan', '[
   {"k":"bangun_sore","l":"Membangunkan santri sore hari","p":2},
   {"k":"asar","l":"Mengondisikan dan mendampingi salat Asar di masjid","p":2},
   {"k":"bersih_sore","l":"Mengondisikan kebersihan diri & kamar santri (sore)","p":2},
   {"k":"magrib","l":"Mengondisikan dan mendampingi salat Magrib di masjid","p":2},
   {"k":"tahfiz_magrib","l":"Tahsin/tahfiz bakda Magrib","p":3},
   {"k":"isya","l":"Mengondisikan dan mendampingi salat Isya di masjid","p":2},
   {"k":"belajar","l":"Mengondisikan dan mendampingi belajar malam","p":2},
   {"k":"refleksi","l":"Refleksi, mutabaah, dan pengondisian tidur malam","p":3},
   {"k":"bangun_subuh","l":"Membangunkan santri sebelum Subuh","p":2},
   {"k":"subuh","l":"Mengondisikan dan mendampingi salat Subuh di masjid","p":2},
   {"k":"tahfiz_subuh","l":"Tahsin/tahfiz bakda Subuh","p":3},
   {"k":"berangkat","l":"Kebersihan diri, kamar bersih dan rapi, serta mengondisikan santri berangkat sekolah","p":2},
   {"k":"hadis","l":"Menerima setoran hafalan hadis","p":1}
 ]'::jsonb, 'sistem'),
 ('nonharian', '[
   {"k":"kerja_bakti","l":"Kerja bakti hari Ahad"},
   {"k":"piket","l":"Piket harian"},
   {"k":"tahsin_musyrif","l":"Mengikuti tahsin musyrif/ah"},
   {"k":"imam_fardhu","l":"Menjadi imam salat fardhu di masjid"},
   {"k":"kajian","l":"Mendampingi kajian pekanan hingga selesai"},
   {"k":"kasus","l":"Penanganan kasus besar / home visit"},
   {"k":"rapat","l":"Rapat / pelatihan"}
 ]'::jsonb, 'sistem'),
 ('lembur', '["Piket hari Ahad","Rapat di luar jam kerja (bukan kepanitiaan)","Penyelesaian masalah anak di luar jam kerja"]'::jsonb, 'sistem'),
 ('jendela', '{"mulai":"07:30","selesai":"14:00"}'::jsonb, 'sistem'),
 ('kasi', '[
   {"bidang":"quran","nama":"Kasi Al-Qur''an dan Kajian","username":"muhyiddin.syarif"},
   {"bidang":"ibadah","nama":"Kasi Ibadah","username":"ahmad.fauzi"},
   {"bidang":"karakter","nama":"Kasi Akhlak dan Karakter","username":"wildan"}
 ]'::jsonb, 'sistem'),
 ('monitor', '["pimpinan"]'::jsonb, 'sistem')
on conflict (key) do nothing;
-- 12 Des 2026: jendela.berlaku = '2026-12-13' (absensi aplikasi mulai berlaku).
