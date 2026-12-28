-- 28 Des 2026: materi tasmi' per putaran ('ganjil' = Juz 30 + ½ awal Juz 29; 'genap' = ½ akhir Juz 29 + Juz 1).
-- Hanya menambah kolom; putaran yang sudah ada ditandai 'ganjil' (materi saat itu). Jalankan SEBELUM memasang api baru.
alter table public.tasmi_putaran add column if not exists materi text;
update public.tasmi_putaran set materi = 'ganjil' where materi is null;
alter table public.tasmi_putaran drop constraint if exists tasmi_putaran_materi_check;
alter table public.tasmi_putaran add constraint tasmi_putaran_materi_check check (materi in ('ganjil','genap'));
