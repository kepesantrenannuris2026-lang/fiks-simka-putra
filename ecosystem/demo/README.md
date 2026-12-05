# Demo Tamu — Kepesantrenan Nuris

Lingkungan DEMO terpisah untuk tamu (tamu1 pimpinan, tamu2 koordinator SMP Ikhwan, tamu3 musyrif; sandi tamu123).
- Database: proyek Supabase `nuris-demo-tamu` (okiorshxbcubroegilpe), hanya santri fiktif; skema disalin dari produksi.
- Frontend: Worker Cloudflare `nuris-demo` (proksi tampilan produksi; panggilan Supabase diarahkan ke proyek demo).
- Hanya-baca: trigger `zz_demo_hanya_baca` pada semua tabel data (kecuali sesi/cache/penanda pemberitahuan).
- Fungsi demo memakai kode yang sama dengan produksi (stub impor raw GitHub pada commit tertentu).
- Proyek gratis tidur setelah 7 hari tanpa aktivitas: produksi memanggil demo tiap hari lewat pg_cron (job `demo-tetap-bangun`).
