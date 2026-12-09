# Ikuti Bacaan (beta) — Mutabaah Tahfidz

Mendeteksi ayat yang sedang dibaca santri saat setoran/murāja‘ah agar musyrif tidak memilih surah & ayat satu per satu.
Opsional (9 Des 2026): **analisis tajwid perkiraan otomatis** + saran nilai — lihat bagian *Analisis tajwid*. Makhraj tidak dinilai.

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

## Analisis tajwid (9 Des 2026, opsional per perangkat)
- Diaktifkan musyrif dengan tombol "Aktifkan analisis tajwid" (localStorage `nik-tajwid=1`); unduhan pertama ± 60 MB.
- Model **HisnLabs tajweed-v2** (Apache-2.0) ONNX int8 23 MB dari Hugging Face, revisi dipatok `b3b0503d…`; onnxruntime-web 1.30.0.
  Log-mel & CTC ditulis ulang di JS (`tajwid/src/mel.ts`, `ctc.ts`) — identik dengan `inference.py` (uji Actions: selisih mel 0, tulisan fonetis sama).
- Aturan: `imam.py` (HisnLabs, Apache-2.0) + `quran_transcript` 0.7.2 (MIT, wheel dirakit sendiri) dijalankan **apa adanya** di Pyodide 0.27.7.
  `Levenshtein` diganti implementasi Python murni rapidfuzz 3.14.7 (MIT) — identik 3000/3000 kasus dengan paket asli; catatan Pyodide = CPython.
  Berkas: `/ikuti-bacaan/tajwid/{imam.py, quran_transcript-0.7.2-py3-none-any.whl, pyvendor.tar.gz}`.
- Alur: audio 16 kHz (salinan `session.onAudio`) → dipotong per ayat di titik paling hening sekitar perpindahan ayat pelacak
  (`tajwid/src/potong.ts`; ayat > 28 dtk dipotong di jeda dengan rentang kata dari waktu kata) → Web Worker → catatan per kata.
  Audio tidak diunggah/disimpan; dibuang setelah dipotong.
- Saran nilai = 100 − hafalan (kata keliru/tambahan −1, terlewat −3) − tajwid per kata (lahn jali −1, khafi −0,5; satu potongan per kata).
  Hanya usulan berlabel "perkiraan otomatis"; tombol "Pakai usulan + nilai" mengisi pilihan nilai, musyrif tetap bisa mengubah.
- Batas (kartu model): ± 4–9% kata benar tetap diberi catatan; data latih mayoritas qari dewasa laki-laki (suara anak/santriwati belum teruji);
  makhraj, tarqiq ra', taghlizh lam tidak dinilai; bukan untuk sertifikasi/ujian resmi.
- Uji: `.github/workflows/uji-tajwid.yml` (cabang `uji-tajwid`) — CPython rujukan, JS/Node, Pyodide, dan worker asli di Chromium.
