-- DEMO: semua data aplikasi hanya-baca (terpasang 23 Des 2026, migrasi demo_hanya_baca). Jangan dijalankan di produksi.
-- Pengecualian: sesi login, cache, penanda baca/tutup pemberitahuan, batas login, antrean sinkron.
-- Untuk mengisi ulang data demo: SET demo.isi = 'ya' di sesi yang sama sebelum menulis. Tabel baru: jalankan ulang berkas ini.
create or replace function public.demo_hanya_baca() returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('demo.isi', true), '') = 'ya' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  raise exception 'Mode tamu: aplikasi demo hanya untuk dilihat, perubahan tidak disimpan.' using errcode = 'P0001';
end $$;
do $$
declare r record;
begin
  for r in select n.nspname s, c.relname t from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where c.relkind = 'r' and n.nspname in ('public','portal','rapor_pesantren','simka','simka_putri','tahfidz_exam','ujian_praktik','yaumiyyah','kinerja','wali')
      and (n.nspname, c.relname) not in (('public','sesi'),('public','cache_hasil'),('public','notif_abaikan'),('public','sync_queue'),
        ('simka','login_limits'),('simka','handoffs'),('portal','pemberitahuan_baca'),('portal','pemberitahuan_buang'),('wali','sesi'),('wali','gagal_masuk'))
  loop
    execute format('create or replace trigger zz_demo_hanya_baca before insert or update or delete on %I.%I for each row execute function public.demo_hanya_baca()', r.s, r.t);
  end loop;
end $$;
