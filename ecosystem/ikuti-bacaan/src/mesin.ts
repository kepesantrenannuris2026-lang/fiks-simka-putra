// Ikuti Bacaan (beta) — mesin: Tilawa Lite (free recitation) di perangkat.
// Model & referensi diunduh dari tilawa.dev saat fitur pertama kali dipakai lalu disimpan di Cache API (tilawa-v2).
// Audio hanya mengalir mikrofon → mesin di memori; tidak diunggah, disimpan, atau dicatat. Modul laporan Tilawa tidak disertakan.
import { createTilawa, decodeWav } from '../vendor/tilawa-core-src/web';
import type { Tilawa } from '../vendor/tilawa-core-src/tilawa';

export type Siap = { context: AudioContext; stream: Promise<MediaStream>; release(): void };
export type Progres = { tahap: string; persen: number; dariCache: boolean };
let tw: Promise<Tilawa> | null = null;

/** Muat Tilawa Lite (sekali per halaman; berikutnya dari cache). */
export function muat(onProgres?: (p: Progres) => void): Promise<Tilawa> {
  tw ??= createTilawa({
    tier: 'lite',
    recordEvidence: false,
    onProgress: (p) => onProgres?.({ tahap: p.stage, persen: Math.round(p.fraction * 100), dariCache: p.fromCache }),
  }).catch((e) => { tw = null; throw e; });
  return tw;
}

/** Uji HP ini: proses sampel pendek tanpa mikrofon; siap bila pemrosesan ≤ setengah durasi sampel (margin 2×). */
export async function ujiHP(sampel: ArrayBuffer, onProgres?: (p: Progres) => void) {
  const t0 = performance.now();
  const t = await muat(onProgres);
  const muatMs = performance.now() - t0;
  const { samples, sampleRate } = decodeWav(new Uint8Array(sampel));
  const durasiMs = (samples.length / sampleRate) * 1000;
  const s = t.startFreeRecitation();
  const ayat: string[] = [];
  s.subscribe((e: any) => { if (e.type === 'position' && e.state === 'locked' && e.observed[0]) { const w = e.observed[0].word; const k = `${w.surah}:${w.ayah}`; if (ayat[ayat.length - 1] !== k) ayat.push(k); } });
  const blok = Math.round(sampleRate * 0.02);
  const t1 = performance.now();
  for (let i = 0; i < samples.length; i += blok) void s.pushAudio(samples.subarray(i, i + blok), sampleRate).catch(() => {});
  await s.end();
  const prosesMs = performance.now() - t1;
  s.dispose();
  const rasio = prosesMs / durasiMs;
  return { muatMs, durasiMs, prosesMs, rasio, siap: rasio <= 0.5, ayat, model: t.model };
}

/** Mulai mendengar dengan mikrofon yang sudah disiapkan di dalam ketukan (wajib di Safari iPhone). */
export async function dengar(siap: Siap, onEvent: (e: any) => void, onLevel?: (db: number) => void, onProgres?: (p: Progres) => void, onAudio?: (pcm: Float32Array, ms: number) => void) {
  let t: Tilawa;
  try { t = await muat(onProgres); } catch (e) { siap.release(); throw e; }
  const s = t.startFreeRecitation();
  s.subscribe(onEvent);
  if (onAudio) s.onAudio(onAudio); // salinan 16 kHz untuk analisis tajwid (hanya di memori)
  const mic = await t.listen(s, { prepared: siap, onLevel });
  let henti: Promise<void> | null = null;
  return {
    stop: () => (henti ??= mic.stop().then(() => { s.dispose(); }, () => { s.dispose(); })),
  };
}

// ---- Analisis tajwid (perkiraan otomatis; HisnLabs tajweed-v2 + imam.py via Pyodide) di Web Worker ----
declare const __PEKERJA__: string;
export { Perekam, PenandaAyat } from '../tajwid/src/potong';
type ProgresTajwid = { tahap: string; persen: number };
let pek: Worker | null = null, pekSiap: Promise<void> | null = null, nomor = 0;
const tunggu = new Map<number, { ok: (x: any) => void; gagal: (e: Error) => void }>();
let progresCb: ((p: ProgresTajwid) => void) | null = null;
export function tajwidMuat(onProgres?: (p: ProgresTajwid) => void): Promise<void> {
  progresCb = onProgres || null;
  return (pekSiap ??= new Promise<void>((ok, gagal) => {
    const url = URL.createObjectURL(new Blob([__PEKERJA__], { type: 'text/javascript' }));
    pek = new Worker(url, { type: 'module', name: 'tajwid' });
    pek.onmessage = (e) => {
      const m = e.data || {};
      if (m.t === 'progres') progresCb?.(m);
      else if (m.t === 'siap') ok();
      else if (m.t === 'galat') gagal(new Error(m.pesan || 'Analisis tajwid gagal dimuat.'));
      else if (m.t === 'hasil' || m.t === 'gagal') { const w = tunggu.get(m.id); tunggu.delete(m.id); if (m.t === 'hasil') w?.ok(m.hasil); else w?.gagal(new Error(m.pesan)); }
    };
    pek.onerror = (e) => gagal(new Error(e.message || 'Worker tajwid gagal.'));
    pek.postMessage({ t: 'muat', asal: location.origin });
  }).catch((e) => { pek?.terminate(); pek = null; pekSiap = null; throw e; }));
}
export function tajwidSesi() { pek?.postMessage({ t: 'sesi' }); }
export function tajwidAnalisis(p: { surah: number; ayah: number; pcm: Float32Array; dari: number; sampai: number }): Promise<any> {
  if (!pek) return Promise.reject(new Error('Analisis tajwid belum dimuat.'));
  const id = ++nomor;
  return new Promise((ok, gagal) => { tunggu.set(id, { ok, gagal }); pek!.postMessage({ t: 'analisis', id, ...p }, [p.pcm.buffer]); });
}
