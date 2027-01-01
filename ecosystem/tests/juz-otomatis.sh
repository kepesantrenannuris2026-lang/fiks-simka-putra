#!/bin/sh
# Uji tanda juz otomatis di database lokal berisi data rekaan. Perlu DATABASE_URL ke database kosong yang sudah dimigrasi
# (apps/mutabaah/db/migrations + tabel setoran_harian, ujian_juz, dan fungsi mushaf_baris). JANGAN arahkan ke produksi: tabel dikosongkan.
set -e; cd "$(dirname "$0")/../.."
case "$DATABASE_URL" in *@127.0.0.1:*|*@localhost:*) ;; *) echo "Hanya untuk database lokal."; exit 2;; esac
D=$(mktemp -d); mkdir -p "$D/node_modules"; for m in node_modules apps/mutabaah/node_modules; do [ -d "$m/pg" ] && ln -sfn "$PWD/$m/pg" "$D/node_modules/pg"; done
node_modules/esbuild/bin/esbuild ecosystem/tests/juz-otomatis.db.mts --bundle --platform=node --format=esm --external:pg --log-level=warning --outfile="$D/uji.mjs"
node "$D/uji.mjs"
