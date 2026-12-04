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
export async function dengar(siap: Siap, onEvent: (e: any) => void, onLevel?: (db: number) => void, onProgres?: (p: Progres) => void) {
  let t: Tilawa;
  try { t = await muat(onProgres); } catch (e) { siap.release(); throw e; }
  const s = t.startFreeRecitation();
  s.subscribe(onEvent);
  const mic = await t.listen(s, { prepared: siap, onLevel });
  let henti: Promise<void> | null = null;
  return {
    stop: () => (henti ??= mic.stop().then(() => { s.dispose(); }, () => { s.dispose(); })),
  };
}
