# Absensi Musyrif/ah & Monitoring Kinerja (12 Des 2026)

Dua subaplikasi baru di portal Kepesantrenan Nuris, berbasis akun Mutabaah:

| Aplikasi | Alamat | Untuk |
|---|---|---|
| Absensi Musyrif/ah | `/absensi/` | Semua musyrif/ah mengisi absensi kerja harian (pengganti Google Form "ABSEN MUSYRIF/AH"). Koordinator unit: isian harian & rekap unitnya. Kasi: Laporan Kinerja Bulanan bidangnya. |
| Monitoring Kinerja | `/monitoring/` | Khusus akun monitoring (bawaan `pimpinan`, bukan `pimpinan.pesantren`): kinerja Kasi, Koordinator Unit, Musyrif/ah. |

## Absensi
- Butir & poin sama dengan formulir lama: 13 kegiatan harian (maks. 28 poin), 7 kegiatan nonharian, perizinan di waktu kerja, lembur (jam bulat), kehadiran/alasan.
- Diisi pukul 07.30–14.00 WIB pada hari itu, tidak bisa dirapel; dapat diubah pada hari yang sama selama jendela terbuka. Pimpinan dapat mengisi/mengoreksi tanggal lain (tercatat di audit).
- Berlaku sejak 13 Des 2026 (hari sebelumnya tidak dihitung "belum mengisi"). Semua diatur di Monitoring › Pengaturan.
- Rekap bulanan dapat diunduh CSV (untuk SDM).

## Monitoring
- Skor musyrif/ah = rata-rata komponen yang tersedia: poin kegiatan harian (absensi), setoran pekanan halaqah terisi (Mutabaah Tahfidz; pekan milik bulan hari Seninnya), isian Yaumiyyah santri kamar.
- Unit: agregat musyrif/ah unit + kasus SIMKA unit (selesai %).
- Kasi: indikator otomatis per bidang (Al-Qur'an & Kajian, Ibadah, Akhlak & Karakter) + Laporan Kinerja Bulanan (format A–E Drive "FORMULIR LAPORAN KINERJA BULANAN") dengan tinjauan H/K/M dan catatan.
- Catatan tindak lanjut untuk musyrif/ah, unit, atau Kasi.

## Komponen
- `src/` TypeScript (kerangka `ecosystem/shared/ui`), dibangun di `ecosystem/scripts/build-subapps.sh`.
- Backend: Edge Function `kinerja` (`ecosystem/functions/kinerja`), skema privat `kinerja` (`schema.sql`).
- Portal: `apps.js` entri `absensi` (requires mutabaah) & `monitoring` (`hanya:['pimpinan']`); `portal.js` & `nuris-shell.js` menghormati `hanya`.
