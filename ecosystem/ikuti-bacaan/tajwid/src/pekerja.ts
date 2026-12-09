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
let ASAL = ''; // origin halaman (worker dari blob: tidak punya origin sendiri)
const MODEL_URL = `https://huggingface.co/Hisnlabs/tajweed-v2/resolve/${__HF_REV__}/onnx/model-int8.onnx`;
const CONFIG_URL = `https://huggingface.co/Hisnlabs/tajweed-v2/resolve/${__HF_REV__}/config.json`;
const CACHE = 'nuris-tajwid-v1';
const kirim = (m: any, t?: Transferable[]) => (self as any).postMessage(m, t || []);
const progres = (tahap: string, persen: number) => kirim({ t: 'progres', tahap, persen });

async function ambilTersimpan(url: string, tahap: string): Promise<ArrayBuffer> {
  let c: Cache | null = null;
  try { c = await caches.open(CACHE); const r = await c.match(url); if (r) { progres(tahap, 100); return await r.arrayBuffer(); } } catch {}
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error(`Unduhan gagal (${r.status}).`);
  const total = Number(r.headers.get('content-length')) || 0; const rd = r.body.getReader(); const bag: Uint8Array[] = []; let n = 0, last = -1;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bag.push(value); n += value.length; const p = total ? Math.floor((n / total) * 100) : 0; if (p !== last) { last = p; progres(tahap, p); } }
  const buf = new Uint8Array(n); let o = 0; for (const b of bag) { buf.set(b, o); o += b.length; }
  try { await c?.put(url, new Response(buf, { headers: { 'content-type': 'application/octet-stream' } })); } catch {}
  return buf.buffer;
}

let siap: Promise<{ ort: any; sess: any; fonem: string[]; py: any }> | null = null;
function muat() {
  return (siap ??= (async () => {
    progres('runtime', 0);
    const ort: any = await import(/* @vite-ignore */ __ORT__);
    ort.env.wasm.numThreads = 1;
    const cfg = JSON.parse(new TextDecoder().decode(await ambilTersimpan(CONFIG_URL, 'konfigurasi')));
    const model = await ambilTersimpan(MODEL_URL, 'model');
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
    return { ort, sess, fonem: cfg.phonemes as string[], py };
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
