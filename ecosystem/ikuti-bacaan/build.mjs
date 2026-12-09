// Build Ikuti Bacaan (beta): ui.js (antarmuka) & mesin.js (Tilawa Lite + pelacak) → server/modul-teks.ts.
// onnxruntime-web dimuat dari jsDelivr pada versi yang sama dengan runtime WASM di tilawa.dev (1.30.0).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const E = process.env.ESBUILD || 'esbuild';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/ort.all.min.mjs';
mkdirSync('dist', { recursive: true });
const b = (entry, out, extra = []) => execFileSync(E, [entry, '--bundle', '--format=esm', '--platform=browser', '--target=es2020', '--minify', '--legal-comments=inline', '--loader:.css=text', `--outfile=${out}`, ...extra], { stdio: 'inherit' });
b('src/ui.ts', 'dist/ui.js');
// Analisis tajwid (9 Des 2026): worker dibundel terpisah lalu disisipkan ke mesin sebagai teks (dibuat lewat Blob URL).
const TJ = { __HF_REV__: 'b3b0503d32b4d9a8a0447880b4564fd3e9d69c15', __ORT__: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/ort.wasm.min.mjs',
  __PYODIDE__: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/', __IMAM__: '/ikuti-bacaan/tajwid/imam.py?v=b3b0503', __WHEEL__: '/ikuti-bacaan/tajwid/quran_transcript-0.7.2-py3-none-any.whl', __PYVENDOR__: '/ikuti-bacaan/tajwid/pyvendor.tar.gz?v=1',
  __ASET__: 'bda22e219034464c64d4805fbbfdb90d587a7385', __MODEL_SHA__: '79cca1a2fc7ef81e325a3071a5f26cfec69203ef2c63177549065cdc1022c373' };
b('tajwid/src/pekerja.ts', 'dist/pekerja.js', ['--loader:.py=text', ...Object.entries(TJ).map(([k, v]) => `--define:${k}=${JSON.stringify(v)}`)]);
const pekerja = '/* Analisis tajwid: HisnLabs tajweed-v2 & imam.py (Apache-2.0), quran_transcript (MIT), Pyodide (MPL-2.0), onnxruntime-web (MIT) */\n' + readFileSync('dist/pekerja.js', 'utf8');
writeFileSync('dist/pekerja-teks.json', JSON.stringify(pekerja));
b('src/mesin.ts', 'dist/mesin.js', ['--external:onnxruntime-web/all', `--define:__PEKERJA__=${JSON.stringify(pekerja)}`]);
let mesin = readFileSync('dist/mesin.js', 'utf8');
const n = mesin.split('"onnxruntime-web/all"').length - 1; if (n < 1) throw new Error('import onnxruntime tidak ditemukan');
mesin = '/* Tilawa (MIT, yazinsai/tilawa @3e2361f) · model © Tilawa/Tarteel CC-BY · onnxruntime-web (MIT) */\n' + mesin.replaceAll('"onnxruntime-web/all"', JSON.stringify(ORT));
writeFileSync('dist/mesin.js', mesin);
const ui = readFileSync('dist/ui.js', 'utf8');
const wav = readFileSync('vendor/tlog-clean-00010-630.wav').toString('base64');
writeFileSync('server/modul-teks.ts', `// DIHASILKAN build.mjs — jangan diedit.\n// Sampel uji: tarteel-ai/tlog (CC-BY), klip tlog-clean-00010-630.\nexport const UI = ${JSON.stringify(ui)};\nexport const MESIN = ${JSON.stringify(mesin)};\nexport const SAMPEL_B64 = ${JSON.stringify(wav)};\n`);
console.log('ui', ui.length, 'mesin', mesin.length, 'pekerja', pekerja.length, 'wav', wav.length);
