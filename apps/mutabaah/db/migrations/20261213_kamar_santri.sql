-- Kamar resmi santri (data Rapor Pesantren) untuk identitas Rapor Al-Qur'an di Mutabaah (13 Des 2026).
-- Hanya-baca, hanya nama kamar per santri yang diminta; akun aplikasi Mutabaah tidak mendapat akses tabel rapor_pesantren.
create or replace function public.kamar_santri(p_ids text[])
returns table(santri_id text, kamar text)
language sql stable security definer
set search_path = pg_catalog, public
as $$
  select a.santri_id, k.nama
  from rapor_pesantren.anggota a
  join rapor_pesantren.kamar k on k.id = a.kamar_id
  where a.santri_id = any(p_ids) and coalesce(k.aktif, true);
$$;
revoke all on function public.kamar_santri(text[]) from public, anon, authenticated;
grant execute on function public.kamar_santri(text[]) to mutabaah_app;
