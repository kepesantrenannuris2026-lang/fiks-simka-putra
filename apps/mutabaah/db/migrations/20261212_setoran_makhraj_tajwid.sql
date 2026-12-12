-- Makhraj & tajwid dinilai per pekan/hari di Setor › Tahsin (12 Des 2026); rerata bulanan → penilaian_tajwid.
alter table public.setoran add column if not exists nilai_makhraj numeric, add column if not exists nilai_tajwid numeric;
alter table public.setoran_harian add column if not exists nilai_makhraj text, add column if not exists nilai_tajwid text;
