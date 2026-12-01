// Bangun modul kode API Mutabaah (gzip + base64) untuk pemuat edge/loader-gz.ts.
// Pemakaian: ESBUILD=<path esbuild> node apps/mutabaah/edge/build-gz.mjs <versi yyyymmddhhmm>
import fs from 'node:fs'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import path from 'node:path';
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), versi = process.argv[2];
if (!/^\d{12}$/.test(versi || '')) throw new Error('versi yyyymmddhhmm');
execFileSync(process.env.ESBUILD || 'esbuild', ['edge/app.ts', '--bundle', '--format=iife', '--global-name=__mut', '--platform=node', '--target=es2022',
  '--alias:pg=./edge/pg-shim.js', '--minify', '--legal-comments=none', '--outfile=edge/dist/app.js', '--log-level=warning'], { cwd: dir, stdio: 'inherit' });
const gz = zlib.gzipSync(fs.readFileSync(path.join(dir, 'edge/dist/app.js')), { level: 9 });
const out = path.join(dir, `edge/dist/api-${versi}.gz.js`);
fs.writeFileSync(out, `// Kode API Mutabaah versi ${versi} (gzip + base64). Dibuka oleh fungsi Supabase "api" (edge/loader-gz.ts).\nexport default "${gz.toString('base64')}";\n`);
console.log(JSON.stringify({ out, bytes: fs.statSync(out).size }));
