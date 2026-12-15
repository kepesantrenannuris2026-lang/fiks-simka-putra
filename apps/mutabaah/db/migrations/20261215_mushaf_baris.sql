-- 15 Des 2026: posisi baris tiap ayat Mushaf Madinah untuk aplikasi Mutabaah (hitung capaian ziyadah dari surat/ayat).
-- Fungsi SECURITY DEFINER agar mutabaah_app tidak perlu akses ke skema portal.
create or replace function public.mushaf_baris()
returns table(m int, p int)
language sql stable security definer
set search_path = pg_catalog, public
as $$ select ((hal-1)*15+baris_awal-1)::int, (baris_akhir-baris_awal+1)::int from portal.mushaf_ayat order by surat, ayat $$;
revoke all on function public.mushaf_baris() from public, anon, authenticated;
grant execute on function public.mushaf_baris() to mutabaah_app;
