// Uji pelacak dengan event sintetis (urutan event mengikuti bentuk event posisi Tilawa).
import assert from 'node:assert/strict';
import { Pelacak } from '../dist-test/pelacak.js';
const L = (s, a, w, c = 0.9, span) => ({ type: 'position', state: 'locked', observed: [{ word: { surah: s, ayah: a, word: w }, confidence: c, span: span || { start: { surah: s, ayah: a, word: 1 }, end: { surah: s, ayah: a, word: w } } }] });
const X = (state) => ({ type: 'position', state, observed: [] });
const baca = (p, s, a, n) => { for (let w = 1; w <= n; w++) p.feed(L(s, a, w)); };
const teks = (p) => p.usulan().map((g) => `${g.n}:${g.a}-${g.b}`).join(' ');
let lulus = 0; const uji = (nama, f) => { f(); lulus++; console.log('✓', nama); };

uji('Al-Ikhlas → Al-Falaq → An-Nas berurutan', () => {
  const p = new Pelacak();
  [[112,[4,3,4,6]],[113,[5,4,5,5,5]],[114,[5,2,2,6,4,3]]].forEach(([s, ws]) => ws.forEach((n, i) => baca(p, s, i + 1, n)));
  assert.equal(teks(p), '112:1-4 113:1-5 114:1-6'); assert.equal(p.keadaan.stabil.surah, 114); assert.equal(p.keadaan.stabil.ayah, 6);
});
uji('Tebakan keliru di awal (2 kata An-Nas lalu ternyata Al-Falaq) tidak dipakai', () => {
  const p = new Pelacak();
  p.feed(L(114, 1, 1)); p.feed(L(114, 1, 2));
  assert.equal(p.keadaan.stabil, null); assert.equal(p.keadaan.status, 'mencari');
  baca(p, 113, 1, 5); baca(p, 113, 2, 4);
  assert.equal(teks(p), '113:1-2');
});
uji('Satu kata ambigu di tempat jauh tidak memindahkan posisi', () => {
  const p = new Pelacak(); baca(p, 112, 1, 4); baca(p, 112, 2, 3);
  p.feed(L(2, 255, 3)); assert.equal(p.keadaan.stabil.surah, 112); assert.equal(p.keadaan.stabil.ayah, 2);
  baca(p, 112, 3, 4); assert.equal(teks(p), '112:1-3');
});
uji('Suara tidak jelas: posisi ditahan di ayat stabil terakhir', () => {
  const p = new Pelacak(); baca(p, 112, 1, 4);
  p.feed(X('ambiguous')); p.feed(X('lost')); p.feed(L(112, 2, 1, 0.3));
  assert.equal(p.keadaan.status, 'ragu'); assert.equal(p.keadaan.stabil.ayah, 1);
  baca(p, 112, 2, 3); assert.equal(p.keadaan.status, 'stabil'); assert.equal(teks(p), '112:1-2');
});
uji('Lompatan ayat: ayat yang dilewati tidak dianggap dibaca', () => {
  const p = new Pelacak(); baca(p, 112, 1, 4); baca(p, 112, 2, 3);
  baca(p, 112, 4, 6); // ayat 3 dilewati
  assert.equal(teks(p), '112:1-2 112:4-4');
});
uji('Lompat antarsurat tidak berurutan (Al-Ikhlas → An-Nas) tidak mengisi Al-Falaq', () => {
  const p = new Pelacak(); [4,3,4,6].forEach((n, i) => baca(p, 112, i + 1, n));
  [5,2,2,6].forEach((n, i) => baca(p, 114, i + 1, n));
  assert.equal(teks(p), '112:1-4 114:1-4');
});
uji('Mengulang ayat sebelumnya tidak membuat celah', () => {
  const p = new Pelacak(); baca(p, 112, 1, 4); baca(p, 112, 2, 3); baca(p, 112, 1, 4); baca(p, 112, 2, 3); baca(p, 112, 3, 4);
  assert.equal(teks(p), '112:1-3');
});
uji('Bukti lompatan yang terputus (kata tidak bersambung) tidak diterima', () => {
  const p = new Pelacak(); baca(p, 112, 1, 4);
  p.feed(L(36, 1, 1)); p.feed(L(2, 1, 1)); p.feed(L(36, 1, 2)); p.feed(L(18, 10, 1));
  assert.equal(p.keadaan.stabil.surah, 112); assert.equal(teks(p), '112:1-1');
});
console.log(`${lulus} uji lulus`);
