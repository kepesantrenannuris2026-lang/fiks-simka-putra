// Uji Actions (2/2): jalur JavaScript (mel + onnxruntime-web + CTC) dan Pyodide (quran_transcript + imam.py)
// dibandingkan dengan rujukan CPython (uji/hasil/py.json).
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { siapkanMasukan, dekode } from './build/ctc.js';
import * as ort from 'onnxruntime-web';
import { loadPyodide } from 'pyodide';
const H = new URL('./hasil/', import.meta.url).pathname;
const py = JSON.parse(readFileSync(H + 'py.json', 'utf8'));
const cfg = JSON.parse(readFileSync(H + 'config.json', 'utf8'));
const lap = { js: [], pyodide: {} };
const simpan = () => writeFileSync(H + 'js.json', JSON.stringify(lap, null, 1));
process.on('uncaughtException', (e) => { lap.fatal = String(e?.stack || e).slice(0, 2000); simpan(); process.exit(1); });
process.on('unhandledRejection', (e) => { lap.fatal = String(e?.stack || e).slice(0, 2000); simpan(); process.exit(1); });
ort.env.wasm.numThreads = 1;
const sess = await ort.InferenceSession.create(readFileSync(py.model_path));
simpan(); lap.ort_inputs = sess.inputNames; lap.ort_outputs = sess.outputNames;
for (const a of py.ayat) {
  const buf = readFileSync(H + `${a.s}_${a.a}.pcm.f32`); const x = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const t0 = performance.now(); const { mel, T, panjang } = siapkanMasukan(x); const tMel = performance.now() - t0;
  const pm = readFileSync(H + `${a.s}_${a.a}.mel.f32`); const ref = new Float32Array(pm.buffer, pm.byteOffset, pm.length / 4);
  let maxd = 0, n = Math.min(ref.length, mel.length); for (let i = 0; i < n; i++) maxd = Math.max(maxd, Math.abs(ref[i] - mel[i]));
  const t1 = performance.now();
  const r = await sess.run({ mel: new ort.Tensor('float32', mel, [1, 80, T]), riwaya: new ort.Tensor('int64', BigInt64Array.from([0n]), [1]) });
  const lp = r[sess.outputNames[0]]; const [_, F, V] = lp.dims;
  const d = dekode(lp.data, F, V, cfg.phonemes, panjang); const tOrt = performance.now() - t1;
  lap.js.push({ ayat: `${a.s}:${a.a}`, mel_T: T, mel_ref_shape: a.mel_shape, mel_maxdiff: maxd, heard_sama: d.heard === a.heard, heard_js: d.heard, heard_py: a.heard, ms_mel: Math.round(tMel), ms_ort: Math.round(tOrt), detik_audio: a.durasi });
}
// Pyodide
const t0 = performance.now();
const pyo = await loadPyodide();
const log = (k, v) => { lap.pyodide[k] = v; };
log('versi', pyo.version); simpan();
await pyo.loadPackage(['micropip', 'numpy', 'pydantic']);
for (const p of ['Levenshtein', 'levenshtein', 'rapidfuzz']) { try { await pyo.loadPackage([p]); log('paket_' + p, 'ok'); } catch (e) { log('paket_' + p, String(e).slice(0, 200)); } }
const mp = pyo.pyimport('micropip');
const whl = py.wheels.find((f) => f.startsWith('quran_transcript') && f.endsWith('.whl'));
pyo.FS.writeFile('/tmp/' + whl, new Uint8Array(readFileSync(H + whl)));
log('wheel', whl);
await pyo.loadPackage(['attrs']).catch((e) => log('attrs', String(e).slice(0, 200)));
await mp.install(['xmltodict']);
pyo.unpackArchive(new Uint8Array(readFileSync(H + 'pyvendor.tar.gz')), 'gztar', { extractDir: '/lib/python3.12/site-packages' });
await pyo.runPythonAsync('import os; os.environ["RAPIDFUZZ_IMPLEMENTATION"]="python"');
await mp.install.callKwargs('emfs:/tmp/' + whl, { deps: false }); log('qt_install', 'ok');
pyo.FS.writeFile('/home/pyodide/imam.py', readFileSync(H + 'imam.py', 'utf8'));
// levshim tidak dipakai lagi (Levenshtein dari pyvendor)
pyo.FS.writeFile('/home/pyodide/levshim.py', readFileSync(new URL('../py/levshim.py', import.meta.url), 'utf8'));
pyo.FS.writeFile('/home/pyodide/nuris_tajwid.py', readFileSync(new URL('../py/nuris_tajwid.py', import.meta.url), 'utf8'));
try {
  await pyo.runPythonAsync('import sys; sys.path.insert(0, "/home/pyodide")\nimport nuris_tajwid');
} catch (e) {
  log('import_err', String(e).slice(-1500));
  // coba stub fuzzysearch bila itu penyebabnya
  pyo.FS.writeFile('/home/pyodide/fuzzysearch.py', 'def find_near_matches(*a, **k):\n    raise NotImplementedError("fuzzysearch tidak tersedia")\n');
  try { await pyo.runPythonAsync('import importlib, sys\nfor m in list(sys.modules):\n    if m.startswith("quran_transcript"): del sys.modules[m]\nimport nuris_tajwid'); log('import_stub', 'ok'); }
  catch (e2) { log('import_err2', String(e2).slice(-1500)); }
}
log('ms_muat', Math.round(performance.now() - t0));
log('lev', pyo.runPython('import Levenshtein; Levenshtein.__file__'));
try { const k = readFileSync(H + 'kasus_lev.json', 'utf8'); pyo.globals.set('KASUS', k); log('lev_pyodide', pyo.runPython('import json, Levenshtein\nk = json.loads(KASUS)\nf"{sum(Levenshtein.distance(a,b)!=d for a,b,d,o in k)}/{sum([list(x) for x in Levenshtein.opcodes(a,b)]!=o for a,b,d,o in k)}/{len(k)}"')); } catch (e) { log('lev_pyodide', String(e).slice(-400)); }
const fn = pyo.globals.get('nuris_tajwid') ? null : null;
const hasil = [];
for (const a of py.ayat) {
  try {
    const t1 = performance.now();
    const s = pyo.runPython(`import nuris_tajwid, json\nnuris_tajwid.analisis(${a.s}, ${a.a}, ${JSON.stringify(a.heard)}, ${JSON.stringify(JSON.stringify(a.probs))}, ${JSON.stringify(JSON.stringify(a.times))})`);
    const o = JSON.parse(s);
    const notesPy = a.catatan.map((w) => w.notes.join(' | '));
    const notesJs = o.kata.map((w) => w.notes.map((n) => n.msg.ar).join(' | '));
    hasil.push({ ayat: `${a.s}:${a.a}`, ms: Math.round(performance.now() - t1), sama_py: JSON.stringify(notesPy) === JSON.stringify(notesJs), notes_pyodide: notesJs, notes_cpython: notesPy });
  } catch (e) { hasil.push({ ayat: `${a.s}:${a.a}`, err: String(e).slice(-800) }); }
}
log('analisis', hasil);
// levshim vs Levenshtein asli (bila ada)
try { log('levshim_cek', pyo.runPython(`
import levshim, random
try:
    import Levenshtein as L
except Exception:
    L = None
r = random.Random(1); beda = 0; n = 0
if L and L.__name__ != 'levshim':
    for _ in range(300):
        a = ''.join(r.choice('abcde') for _ in range(r.randint(0, 12))); b = ''.join(r.choice('abcde') for _ in range(r.randint(0, 12)))
        n += 1; beda += (levshim.distance(a, b) != L.distance(a, b)) + (levshim.opcodes(a, b) != [tuple(x) for x in L.opcodes(a, b)])
f"{beda}/{n}"
`)); } catch (e) { log('levshim_cek', String(e).slice(-300)); }
simpan();
console.log(JSON.stringify(lap).slice(0, 3000));
