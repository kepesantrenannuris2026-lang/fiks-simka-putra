// Log-mel 80 bin ala Whisper / faster-whisper FeatureExtractor (n_fft 400, hop 160, Hann periodik, center+reflect,
// frame terakhir dibuang, log10 clip 1e-10, max−8, (x+4)/4). Dipakai model HisnLabs tajweed-v2 (input `mel`).
const SR = 16000, NFFT = 400, HOP = 160, NMEL = 80, NB = NFFT / 2 + 1;
let filt: Float32Array | null = null, cosT: Float32Array | null = null, sinT: Float32Array | null = null, win: Float32Array | null = null;
function melFilters() {
  const fft = new Float64Array(NB); for (let i = 0; i < NB; i++) fft[i] = (i * SR) / NFFT;
  const maxMel = 45.245640471924965, fSp = 200 / 3, minLogHz = 1000, minLogMel = minLogHz / fSp, logstep = Math.log(6.4) / 27;
  const f = new Float64Array(NMEL + 2);
  for (let i = 0; i < NMEL + 2; i++) { const m = (maxMel * i) / (NMEL + 1); f[i] = m >= minLogMel ? minLogHz * Math.exp(logstep * (m - minLogMel)) : fSp * m; }
  const w = new Float32Array(NMEL * NB);
  for (let m = 0; m < NMEL; m++) {
    const enorm = 2 / (f[m + 2] - f[m]);
    for (let k = 0; k < NB; k++) {
      const lower = -(f[m] - fft[k]) / (f[m + 1] - f[m]), upper = (f[m + 2] - fft[k]) / (f[m + 2] - f[m + 1]);
      w[m * NB + k] = Math.max(0, Math.min(lower, upper)) * enorm;
    }
  }
  return w;
}
function siapkan() {
  if (filt) return;
  filt = melFilters();
  win = new Float32Array(NFFT); for (let i = 0; i < NFFT; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / NFFT);
  cosT = new Float32Array(NB * NFFT); sinT = new Float32Array(NB * NFFT);
  for (let k = 0; k < NB; k++) for (let n = 0; n < NFFT; n++) { const a = (2 * Math.PI * ((k * n) % NFFT)) / NFFT; cosT[k * NFFT + n] = Math.cos(a); sinT[k * NFFT + n] = Math.sin(a); }
}
/** audio 16 kHz mono → { data: Float32Array [80 × frames] (baris = bin mel), frames }. */
export function logMel(audio: Float32Array): { data: Float32Array; frames: number } {
  siapkan();
  const pad = NFFT / 2, L = audio.length;
  const x = new Float32Array(L + 2 * pad);
  x.set(audio, pad);
  for (let i = 0; i < pad; i++) { x[pad - 1 - i] = audio[Math.min(L - 1, i + 1)] || 0; x[pad + L + i] = audio[Math.max(0, L - 2 - i)] || 0; }
  const nFr = 1 + Math.floor((x.length - NFFT) / HOP) - 1; // stft[..., :-1]
  const frames = Math.max(0, nFr);
  const out = new Float32Array(NMEL * frames);
  const seg = new Float32Array(NFFT), pow = new Float32Array(NB);
  let mx = -Infinity;
  for (let t = 0; t < frames; t++) {
    const o = t * HOP;
    for (let n = 0; n < NFFT; n++) seg[n] = x[o + n] * win![n];
    for (let k = 0; k < NB; k++) {
      let re = 0, im = 0; const b = k * NFFT;
      for (let n = 0; n < NFFT; n++) { re += seg[n] * cosT![b + n]; im -= seg[n] * sinT![b + n]; }
      pow[k] = re * re + im * im;
    }
    for (let m = 0; m < NMEL; m++) {
      let s = 0; const b = m * NB;
      for (let k = 0; k < NB; k++) s += filt![b + k] * pow[k];
      const v = Math.log10(Math.max(s, 1e-10));
      out[m * frames + t] = v; if (v > mx) mx = v;
    }
  }
  const lo = mx - 8;
  for (let i = 0; i < out.length; i++) out[i] = (Math.max(out[i], lo) + 4) / 4;
  return { data: out, frames };
}
