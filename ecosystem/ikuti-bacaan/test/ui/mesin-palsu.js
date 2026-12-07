// Mesin palsu untuk uji alur antarmuka (model asli tidak dapat diunduh di lingkungan uji).
const L = (s, a, w, c = 0.9) => ({ type: 'position', state: 'locked', observed: [{ word: { surah: s, ayah: a, word: w }, confidence: c, span: { start: { surah: s, ayah: a, word: 1 }, end: { surah: s, ayah: a, word: w } } }] });
const X = (state) => ({ type: 'position', state, observed: [] });
function skenario() {
  const ev = [];
  const baca = (s, a, n) => { for (let w = 1; w <= n; w++) ev.push(L(s, a, w)); };
  ev.push(L(114, 1, 1), L(114, 1, 2)); // tebakan keliru di awal
  baca(112, 1, 4); baca(112, 2, 3);
  ev.push(X('ambiguous'), X('lost'), L(112, 3, 1, 0.2)); // suara tidak jelas
  baca(112, 3, 4); baca(112, 4, 6);
  [5, 4, 5, 5, 5].forEach((n, i) => baca(113, i + 1, n));
  ev.push(L(2, 255, 3)); // satu kata ambigu
  ev.push({ type: 'checker', id: 'c1', state: 'suspected', errorClass: 'wrong_word', location: { surah: 113, ayah: 2, word: 2 } });
  ev.push({ type: 'checker', id: 'c1', state: 'confirmed', errorClass: 'wrong_word', location: { surah: 113, ayah: 2, word: 2 } });
  ev.push({ type: 'checker', id: 'c2', state: 'suspected', errorClass: 'omitted_word', location: { surah: 113, ayah: 3, word: 1 } });
  ev.push({ type: 'checker', id: 'c2', state: 'resolved', errorClass: 'omitted_word', location: { surah: 113, ayah: 3, word: 1 } });
  ev.push({ type: 'checker', id: 'c3', state: 'confirmed', errorClass: 'omitted_word', location: { surah: 112, ayah: 4, word: 3 } });
  baca(114, 1, 5); baca(114, 2, 2); baca(114, 5, 4); baca(114, 6, 3); // lompat 114:3–4
  return ev;
}
window.__mesinPanggilan = { dengar: 0, uji: 0 };
export async function ujiHP() { window.__mesinPanggilan.uji++; await new Promise((r) => setTimeout(r, 200)); return { muatMs: 900, durasiMs: 5888, prosesMs: 1700, rasio: 0.29, siap: true, ayat: [] }; }
export async function dengar(siap, onEvent, onLevel, onProgres) {
  window.__mesinPanggilan.dengar++;
  onProgres?.({ tahap: 'model', persen: 50, dariCache: false });
  await siap.stream;
  const ev = skenario(); let i = 0, mati = false;
  const t = setInterval(() => { if (mati) return; onLevel?.(-30); if (i < ev.length) onEvent(ev[i++]); }, 25);
  window.__langkahUjiSelesai = () => i >= ev.length;
  return { stop: async () => { mati = true; clearInterval(t); siap.release(); } };
}
