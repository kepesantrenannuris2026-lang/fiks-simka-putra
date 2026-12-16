-- 16 Des 2026: nama musyrif/ah yang tercetak di rapor; diubah sekali untuk semua rapor santri binaannya. Kosong = nama akun.
alter table public.akun add column if not exists nama_rapor text;
