-- Ubah nama musyrif/ah (pimpinan, Mutabaah › Kelola). Dipanggil RPC ubahNamaMusyrif. Diterapkan 7 Des 2026 (produksi & demo).
create or replace function public.ganti_nama_musyrif(p_username text, p_baru text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare a record; baru text; nb text; lama text[]; n int; hasil jsonb := '{}'::jsonb;
begin
  baru := left(regexp_replace(trim(coalesce(p_baru,'')), '\s+', ' ', 'g'), 120);
  if length(baru) < 4 then raise exception 'Nama musyrif/ah minimal 4 huruf.'; end if;
  nb := lower(baru);
  select * into a from akun where username = p_username and role = 'musyrif' for update;
  if not found then raise exception 'Akun musyrif/ah tidak ditemukan.'; end if;
  lama := array_remove(array[lower(regexp_replace(trim(coalesce(a.nama,'')), '\s+', ' ', 'g')), lower(regexp_replace(trim(coalesce(a.musyrif_master,'')), '\s+', ' ', 'g'))], '');
  if array_length(lama, 1) is null then raise exception 'Nama lama akun ini kosong.'; end if;
  if exists (select 1 from akun where username <> a.username and (
       lower(regexp_replace(trim(coalesce(musyrif_master,'')), '\s+', ' ', 'g')) = any (lama || nb)
    or lower(regexp_replace(trim(coalesce(nama,'')), '\s+', ' ', 'g')) = any (lama || nb))) then
    raise exception 'Nama lama atau nama baru sama dengan akun lain; ubah nama tidak dapat dilakukan otomatis.';
  end if;
  update akun set nama = baru, musyrif_master = baru where username = a.username;
  update santri set musyrif = baru where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama); get diagnostics n = row_count; hasil := hasil || jsonb_build_object('santri', n);
  update halaqah_def set musyrif = baru where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama); get diagnostics n = row_count; hasil := hasil || jsonb_build_object('halaqah', n);
  update keanggotaan_histori set musyrif = baru where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama); get diagnostics n = row_count; hasil := hasil || jsonb_build_object('histori', n);
  update setoran set musyrif = baru where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama); get diagnostics n = row_count; hasil := hasil || jsonb_build_object('setoran', n);
  update sertifikasi set musyrif = case when lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) then baru else musyrif end,
                         penguji = case when lower(regexp_replace(trim(penguji), '\s+', ' ', 'g')) = any (lama) then baru else penguji end
    where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) or lower(regexp_replace(trim(penguji), '\s+', ' ', 'g')) = any (lama);
  get diagnostics n = row_count; hasil := hasil || jsonb_build_object('sertifikasi', n);
  update hadis_arbain set musyrif = baru where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama); get diagnostics n = row_count; hasil := hasil || jsonb_build_object('arbain', n);
  update ujian_semester set musyrif = case when lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) then baru else musyrif end,
                            penguji = case when lower(regexp_replace(trim(penguji), '\s+', ' ', 'g')) = any (lama) then baru else penguji end
    where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) or lower(regexp_replace(trim(penguji), '\s+', ' ', 'g')) = any (lama);
  get diagnostics n = row_count; hasil := hasil || jsonb_build_object('ujian_semester', n);
  update penilaian_tajwid set musyrif = case when lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) then baru else musyrif end,
                              penilai = case when lower(regexp_replace(trim(penilai), '\s+', ' ', 'g')) = any (lama) then baru else penilai end
    where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) or lower(regexp_replace(trim(penilai), '\s+', ' ', 'g')) = any (lama);
  get diagnostics n = row_count; hasil := hasil || jsonb_build_object('tajwid', n);
  update ujian_juz set musyrif = case when lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) then baru else musyrif end,
                       penguji = case when penguji_username = a.username or lower(regexp_replace(trim(penguji), '\s+', ' ', 'g')) = any (lama) then baru else penguji end
    where lower(regexp_replace(trim(musyrif), '\s+', ' ', 'g')) = any (lama) or penguji_username = a.username or lower(regexp_replace(trim(penguji), '\s+', ' ', 'g')) = any (lama);
  update hm_anggota set nama = baru where username = a.username;
  update hm_grup set pengampu_nama = baru where pengampu_username = a.username;
  begin
    execute 'update rapor_pesantren.kamar set wali_label = $1 where wali_username = $2 and lower(regexp_replace(trim(wali_label), ''\s+'', '' '', ''g'')) = any ($3)' using baru, a.username, lama;
  exception when undefined_table or undefined_column then null; end;
  update sesi set data = data || jsonb_build_object('nama', baru, 'musyrif_master', baru) where lower(data->>'username') = lower(a.username);
  return hasil || jsonb_build_object('lama', a.nama, 'baru', baru, 'username', a.username);
end $$;
revoke all on function public.ganti_nama_musyrif(text, text) from public, anon, authenticated;
grant execute on function public.ganti_nama_musyrif(text, text) to mutabaah_app;
