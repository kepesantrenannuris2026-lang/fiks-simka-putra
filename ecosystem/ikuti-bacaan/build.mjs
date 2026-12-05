// Build Ikuti Bacaan (beta): ui.js (antarmuka) & mesin.js (Tilawa Lite + pelacak) → server/modul-teks.ts.
// onnxruntime-web dimuat dari jsDelivr pada versi yang sama dengan runtime WASM di tilawa.dev (1.30.0).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const E = process.env.ESBUILD || 'esbuild';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/ort.all.min.mjs';
mkdirSync('dist', { recursive: true });
const b = (entry, out, extra = []) => execFileSync(E, [entry, '--bundle', '--format=esm', '--platform=browser', '--target=es2020', '--minify', '--legal-comments=inline', '--loader:.css=text', `--outfile=${out}`, ...extra], { stdio: 'inherit' });
b('src/ui.ts', 'dist/ui.js');
b('src/mesin.ts', 'dist/mesin.js', ['--external:onnxruntime-web/all']);
let mesin = readFileSync('dist/mesin.js', 'utf8');
const n = mesin.split('"onnxruntime-web/all"').length - 1; if (n < 1) throw new Error('import onnxruntime tidak ditemukan');
mesin = '/* Tilawa (MIT, yazinsai/tilawa @3e2361f) · model © Tilawa/Tarteel CC-BY · onnxruntime-web (MIT) */\n' + mesin.replaceAll('"onnxruntime-web/all"', JSON.stringify(ORT));
writeFileSync('dist/mesin.js', mesin);
const ui = readFileSync('dist/ui.js', 'utf8');
const wav = readFileSync('vendor/tlog-clean-00010-630.wav').toString('base64');
writeFileSync('server/modul-teks.ts', `// DIHASILKAN build.mjs — jangan diedit.\n// Sampel uji: tarteel-ai/tlog (CC-BY), klip tlog-clean-00010-630.\nexport const UI = ${JSON.stringify(ui)};\nexport const MESIN = ${JSON.stringify(mesin)};\nexport const SAMPEL_B64 = ${JSON.stringify(wav)};\n`);
console.log('ui', ui.length, 'mesin', mesin.length, 'wav', wav.length);
