# Ikuti Bacaan (beta) — Mutabaah Tahfidz

Mendeteksi ayat yang sedang dibaca santri saat setoran/murāja‘ah agar musyrif tidak memilih surah & ayat satu per satu.
**Tidak** menilai hafalan, tajwid, atau makhraj.

## Akses
- **5 Des 2026: dibuka untuk semua akun Mutabaah aktif** (`IZIN_SEMUA = true`), saklar `ikuti_bacaan_beta='aktif'`.
  Pratinjau (fungsi `ikuti-bacaan-pratinjau`, Worker `nuris-pratinjau-ikuti-bacaan`) sudah dihapus.
- Hanya akun Mutabaah `muhyiddin.syarif` (kunci utama `public.akun.username`; dicocokkan 4 Des 2026, satu-satunya
  akun "Ust. Muhyiddin Syarif, S.E"). Izin diputuskan di server (`server/index.ts`) dari token sesi `public.sesi`.
- Akun lain/tanpa sesi: 401/403 dari `/modul`, `/mesin`, `/sampel`; shell tidak memuat apa pun.
- Produksi (fungsi `ikuti-bacaan`, belum dideploy): saklar bawaan MATI; nyala bila
  `cadangan_sistem.pengaturan(kunci='ikuti_bacaan_beta', nilai='aktif')`.
- Pratinjau: fungsi `ikuti-bacaan-pratinjau` + Worker `nuris-pratinjau-ikuti-bacaan` (proksi produksi, data asli).

## Mematikan
- Pratinjau: hapus fungsi `ikuti-bacaan-pratinjau` (Supabase) dan Worker `nuris-pratinjau-ikuti-bacaan` (Cloudflare).
- Produksi: `UPDATE cadangan_sistem.pengaturan SET nilai='mati' WHERE kunci='ikuti_bacaan_beta';` (langsung berlaku),
  atau hapus `muhyiddin.syarif` dari `IZIN` lalu deploy ulang fungsi.

## Mesin
- Tilawa Lite (`tilawa-v2-lite-c16-l128-int8@1`, 25 MB) mode free recitation; kode `vendor/` = yazinsai/tilawa @3e2361f (MIT).
- Unduhan pertama ± 62 MB (model 25 MB + referensi 8,5 MB + runtime WASM 28 MB) dari tilawa.dev, onnxruntime-web 1.30.0
  dari jsDelivr; model & referensi disimpan di Cache API. Audio tidak diunggah/disimpan/dicatat.
- Batas Tilawa: belum mendukung suara anak & bacaan cepat (hadr) — akurasi pada santri belum terbukti.

## Build & uji
    ESBUILD=…/esbuild node build.mjs          # dist/ui.js, dist/mesin.js → server/modul-teks.ts
    esbuild src/pelacak.ts --format=esm --outdir=dist-test && node test/pelacak.test.mjs
    node test/ui/t-ikuti.mjs                  # alur antarmuka (Playwright, mesin palsu)
