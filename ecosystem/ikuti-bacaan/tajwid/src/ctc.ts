// Jalur model HisnLabs tajweed-v2 (inference.py `hear`, Apache-2.0) di JavaScript: jeda 0,4 dtk di kedua ujung,
// log-mel, potong ≤ 3000 frame & genap, CTC best path (blank 0, ulangan digabung), peluang & waktu tiap simbol.
import { logMel } from './mel';
export const LEAD = Math.round(16000 * 0.4);
export function siapkanMasukan(audio: Float32Array) {
  const a = new Float32Array(audio.length + 2 * LEAD); a.set(audio, LEAD);
  const { data, frames } = logMel(a);
  const T = Math.min(3000, Math.floor(frames / 2) * 2);
  const mel = new Float32Array(80 * T);
  for (let m = 0; m < 80; m++) mel.set(data.subarray(m * frames, m * frames + T), m * T);
  return { mel, T, panjang: a.length };
}
/** lp: logprobs [frames × V] (baris), fonem: config.phonemes (indeks model − 1). */
export function dekode(lp: Float32Array, frames: number, V: number, fonem: string[], panjang: number) {
  const step = panjang / 16000 / frames;
  const ids: number[] = [];
  for (let t = 0; t < frames; t++) { let bi = 0, bv = -Infinity; for (let v = 0; v < V; v++) { const x = lp[t * V + v]; if (x > bv) { bv = x; bi = v; } } ids.push(bi); }
  const out: string[] = [], probs: number[] = [], times: number[] = []; let prev = 0;
  ids.forEach((i, t) => { if (i !== prev && i !== 0) { out.push(fonem[i - 1]); probs.push(Math.exp(lp[t * V + i])); times.push((t + 0.5) * step - LEAD / 16000); } prev = i; });
  let last = -1; ids.forEach((i, t) => { if (i !== 0) last = t; });
  times.push(last >= 0 ? (last + 1) * step - LEAD / 16000 : 0);
  return { heard: out.join(''), probs, times };
}
