// Ikuti Bacaan · Analisis tajwid (perkiraan otomatis) — Web Worker.
// Model: HisnLabs tajweed-v2 (Apache-2.0), ONNX int8 ±23 MB dari Hugging Face (revisi dipatok), onnxruntime-web.
// Aturan: imam.py (HisnLabs, Apache-2.0) + quran_transcript (obadx, MIT) dijalankan apa adanya lewat Pyodide.
// Audio hanya diproses di memori perangkat ini; tidak diunggah atau disimpan.
import { siapkanMasukan, dekode } from './ctc';
// @ts-ignore teks disisipkan saat build
import NURIS_PY from '../py/nuris_tajwid.py';
// @ts-ignore
import LEVSHIM_PY from '../py/levshim.py';

declare const __HF_REV__: string, __ORT__: string, __PYODIDE__: string, __IMAM__: string, __WHEEL__: string, __PYVENDOR__: string;
let ASAL = '';
/** config.json `phonemes` model revisi b3b0503 (indeks model − 1; 0 = blank). */
const FONEM: string[] = ["ء", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي", "ا", "ۦ", "ۥ", "َ", "ُ", "ِ", "۪", "ـ", "ٲ", "ڇ", "ں", "۾", "ۜ", "ؙ"]; // origin halaman (worker dari blob: tidak punya origin sendiri)
const MODEL_URL = `https://huggingface.co/Hisnlabs/tajweed-v2/resolve/${__HF_REV__}/onnx/model-int8.onnx`;
const CACHE = 'nuris-tajwid-v1';
// Salinan model (identik, diverifikasi SHA-256) di jsDelivr (cabang aset-tajwid, dua bagian ≤ 20 MB): HF kadang menolak (405).
declare const __ASET__: string, __MODEL_SHA__: string;
const BAGIAN = [0, 1].map((i) => `https://cdn.jsdelivr.net/gh/kepesantrenannuris2026-lang/fiks-simka-putra@${__ASET__}/tajweed-v2-int8.onnx.part${i}`);
const KUNCI_MODEL = `https://nuris.local/tajwid/model-${__MODEL_SHA__.slice(0, 16)}.onnx`;
const kirim = (m: any, t?: Transferable[]) => (self as any).postMessage(m, t || []);
const progres = (tahap: string, persen: number) => kirim({ t: 'progres', tahap, persen });

async function unduh(url: string, onN: (n: number) => void): Promise<Uint8Array> {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`Unduhan gagal (${r.status}).`);
  const rd = r.body.getReader(); const bag: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bag.push(value); n += value.length; onN(n); }
  const buf = new Uint8Array(n); let o = 0; for (const b of bag) { buf.set(b, o); o += b.length; } return buf;
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
/** Model 23 MB: dari Cache API; bila belum ada, dari jsDelivr (2 bagian) lalu Hugging Face; selalu dicek SHA-256. */
async function ambilModel(): Promise<ArrayBuffer> {
  let c: Cache | null = null;
  try { c = await caches.open(CACHE); const r = await c.match(KUNCI_MODEL); if (r) { progres('model', 100); return await r.arrayBuffer(); } } catch {}
  const TOTAL = 23173931; const cek = async (b: Uint8Array) => hex(await crypto.subtle.digest('SHA-256', b as Uint8Array<ArrayBuffer>)) === __MODEL_SHA__;
  let model: Uint8Array | null = null; const galat: string[] = [];
  try {
    const n = [0, 0]; const tampil = () => progres('model', Math.min(99, Math.floor(((n[0] + n[1]) / TOTAL) * 100)));
    const [a, b] = await Promise.all(BAGIAN.map((u, i) => unduh(u, (x) => { n[i] = x; tampil(); })));
    const g = new Uint8Array(a.length + b.length); g.set(a); g.set(b, a.length);
    if (await cek(g)) model = g; else galat.push('cdn: sha');
  } catch (e: any) { galat.push('cdn: ' + (e?.message || e)); }
  if (!model) {
    try { const g = await unduh(MODEL_URL, (x) => progres('model', Math.min(99, Math.floor((x / TOTAL) * 100)))); if (await cek(g)) model = g; else galat.push('hf: sha'); }
    catch (e: any) { galat.push('hf: ' + (e?.message || e)); }
  }
  if (!model) throw new Error('Model tajwid gagal diunduh (' + galat.join('; ') + ').');
  try { await c?.put(KUNCI_MODEL, new Response(model as Uint8Array<ArrayBuffer>, { headers: { 'content-type': 'application/octet-stream' } })); } catch {}
  progres('model', 100);
  return model.buffer as ArrayBuffer;
}

let siap: Promise<{ ort: any; sess: any; fonem: string[]; py: any }> | null = null;
function muat() {
  return (siap ??= (async () => {
    progres('runtime', 0);
    const ort: any = await import(/* @vite-ignore */ __ORT__);
    ort.env.wasm.numThreads = 1;
    const model = await ambilModel();
    const sess = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
    progres('aturan', 0);
    const { loadPyodide }: any = await import(/* @vite-ignore */ __PYODIDE__ + 'pyodide.mjs');
    const py = await loadPyodide({ indexURL: __PYODIDE__ });
    progres('aturan', 30);
    await py.loadPackage(['micropip', 'numpy', 'pydantic', 'attrs']);
    progres('aturan', 55);
    // rapidfuzz (fallback Python murni, = paket Levenshtein asli) + fuzzysearch (Python) + shim Levenshtein
    const rv = await fetch(ASAL + __PYVENDOR__); if (!rv.ok) throw new Error('Paket aturan tajwid gagal dimuat.');
    py.unpackArchive(await rv.arrayBuffer(), 'gztar', { extractDir: '/lib/python3.12/site-packages' });
    await py.runPythonAsync('import os; os.environ["RAPIDFUZZ_IMPLEMENTATION"] = "python"');
    progres('aturan', 65);
    const mp = py.pyimport('micropip');
    await mp.install(['xmltodict']);
    await mp.install.callKwargs(ASAL + __WHEEL__, { deps: false });
    progres('aturan', 85);
    const ri = await fetch(ASAL + __IMAM__); if (!ri.ok) throw new Error('Aturan tajwid gagal dimuat.');
    const imam = await ri.text();
    py.FS.mkdirTree('/home/pyodide/nuris');
    py.FS.writeFile('/home/pyodide/nuris/imam.py', imam);
    py.FS.writeFile('/home/pyodide/nuris/levshim.py', LEVSHIM_PY);
    py.FS.writeFile('/home/pyodide/nuris/nuris_tajwid.py', NURIS_PY);
    try { await py.runPythonAsync('import sys; sys.path.insert(0, "/home/pyodide/nuris")\nimport nuris_tajwid'); }
    catch {
      py.FS.writeFile('/home/pyodide/nuris/fuzzysearch.py', 'def find_near_matches(*a, **k):\n    raise NotImplementedError("fuzzysearch tidak tersedia")\n');
      await py.runPythonAsync('import sys\nfor m in [m for m in sys.modules if m.startswith("quran_transcript")]: del sys.modules[m]\nimport nuris_tajwid');
    }
    // pemanasan: memuat data mushaf quran_transcript sekali
    py.runPython('import nuris_tajwid\nnuris_tajwid.kata_ayat(1, 1)');
    progres('siap', 100);
    return { ort, sess, fonem: FONEM, py };
  })().catch((e) => { siap = null; throw e; }));
}

async function analisis(m: { surah: number; ayah: number; pcm: Float32Array; dari?: number; sampai?: number }) {
  const { ort, sess, fonem, py } = await muat();
  const t0 = performance.now();
  const { mel, T, panjang } = siapkanMasukan(m.pcm);
  const r = await sess.run({ mel: new ort.Tensor('float32', mel, [1, 80, T]), riwaya: new ort.Tensor('int64', BigInt64Array.from([0n]), [1]) });
  const lp = r[sess.outputNames[0]]; const [, F, V] = lp.dims;
  const d = dekode(lp.data as Float32Array, F, V, fonem, panjang);
  const fn = py.globals.get('nuris_tajwid') || py.pyimport('nuris_tajwid');
  const s: string = fn.analisis(m.surah, m.ayah, d.heard, JSON.stringify(d.probs), JSON.stringify(d.times), m.dari ?? null, m.sampai ?? null);
  const o = JSON.parse(s); o.ms = Math.round(performance.now() - t0); o.detik_audio = m.pcm.length / 16000;
  return o;
}

self.onmessage = async (e: MessageEvent) => {
  const m = e.data || {};
  try {
    if (m.t === 'muat') { ASAL = String(m.asal || ''); await muat(); kirim({ t: 'siap' }); }
    else if (m.t === 'sesi') { const { py } = await muat(); py.runPython('import nuris_tajwid\nnuris_tajwid.mulai_sesi()'); }
    else if (m.t === 'analisis') kirim({ t: 'hasil', id: m.id, hasil: await analisis(m) });
  } catch (err: any) {
    kirim({ t: m.t === 'analisis' ? 'gagal' : 'galat', id: m.id, pesan: String(err?.message || err).slice(0, 300) });
  }
};
