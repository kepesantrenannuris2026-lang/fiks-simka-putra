-- 18 Des 2026: Tasmi' musyrif/ah (lihat migrasi Supabase tasmi_musyrif).
-- 18 Des 2026 (revisi): kebijakan akses aplikasi untuk tabel tasmi'.
create policy app_full_access on public.tasmi_putaran for all to mutabaah_app using (true) with check (true);
create policy app_full_access on public.tasmi_musyrif for all to mutabaah_app using (true) with check (true);
-- 19 Des 2026: simpan sementara (draf) & edit nilai tasmi'.
alter table public.tasmi_musyrif add column if not exists disimpan_pada timestamptz;
alter table public.tasmi_musyrif drop constraint tasmi_musyrif_status_check;
alter table public.tasmi_musyrif add constraint tasmi_musyrif_status_check check (status in ('ditugaskan','draf','terkirim'));
