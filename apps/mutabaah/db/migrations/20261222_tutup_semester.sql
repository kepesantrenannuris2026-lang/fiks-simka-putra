-- 22 Des 2026: penutupan semester (rapor dibekukan) & verifikasi hafalan sampai pekan. Hanya menambah.
create table if not exists public.rapor_beku (
  santri_id text not null, tahun_ajaran text not null, semester int not null,
  data jsonb not null, dasar jsonb not null, dibuat_pada timestamptz not null default now(),
  primary key (santri_id, tahun_ajaran, semester));
alter table public.rapor_beku enable row level security;
revoke all on public.rapor_beku from anon, authenticated;
grant select, insert, update, delete on public.rapor_beku to mutabaah_app;
drop policy if exists app_full_access on public.rapor_beku;
create policy app_full_access on public.rapor_beku for all to mutabaah_app using (true) with check (true);
alter table public.hafalan add column if not exists terverifikasi_sampai_pekan int;
