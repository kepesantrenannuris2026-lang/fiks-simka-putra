-- 18 Des 2026: Tasmi' musyrif/ah (lihat migrasi Supabase tasmi_musyrif).
-- 18 Des 2026 (revisi): kebijakan akses aplikasi untuk tabel tasmi'.
create policy app_full_access on public.tasmi_putaran for all to mutabaah_app using (true) with check (true);
create policy app_full_access on public.tasmi_musyrif for all to mutabaah_app using (true) with check (true);
