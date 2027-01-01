#!/bin/sh
# Bangun ulang subaplikasi yang berubah langsung ke deploy/ (tanpa menghapus isi deploy/, berbeda dengan build-subapps.sh).
set -e
cd "$(dirname "$0")/../.."
E=node_modules/.bin/esbuild; T=$(mktemp -d); O="--minify --log-level=warning"
cat ecosystem/shared/ui.css ecosystem/yaumiyyah-app/src/style.css ecosystem/ujian-praktik/src/style.css > $T/y.css; $E $T/y.css $O --outfile=deploy/yaumiyyah/app.css
$E ecosystem/yaumiyyah-app/src/gabung.ts --bundle --format=iife --charset=utf8 --target=es2020 $O --outfile=deploy/yaumiyyah/app.js
cat ecosystem/shared/ui.css ecosystem/kinerja/src/style.css > $T/k.css
for k in absensi monitoring; do $E $T/k.css $O --outfile=deploy/$k/app.css; $E ecosystem/kinerja/src/$k.ts --bundle --format=iife --charset=utf8 --target=es2020 $O --outfile=deploy/$k/app.js; cp deploy/$k/app.js deploy/$k/app.css ecosystem/kinerja/$k/; done
cp deploy/yaumiyyah/app.js deploy/yaumiyyah/app.css ecosystem/yaumiyyah-app/dist/ 2>/dev/null || true
# Rapor Pesantren & modul Rapor Al-Qur'an di Mutabaah (1 Jan 2027)
cat ecosystem/shared/ui.css ecosystem/rapor-pesantren/src/style.css > $T/r.css; $E $T/r.css $O --outfile=deploy/rapor-pesantren/app.css
$E ecosystem/rapor-pesantren/src/main.ts --bundle --format=iife --charset=utf8 --target=es2020 $O --outfile=deploy/rapor-pesantren/app.js
$E ecosystem/mutabaah-rapor/src/main.ts --bundle --format=iife --charset=ascii --target=es2020 $O --outfile=deploy/mutabaah/rapor-edit.js
