// Ikuti Bacaan · analisis tajwid: memotong audio sesi menjadi potongan per ayat (≤ 28 dtk) untuk model tajwid.
// Waktu ayat/kata dari pelacak Tilawa (event `position` terkunci, jam sesi = jam `onAudio`); batas potong digeser
// ke titik paling hening di sekitarnya agar tidak memotong suara. Audio hanya di memori dan dibuang setelah dipotong.
export const SR = 16000;
export const MAKS_DTK = 28;

export class Perekam {
  private bag: { ms: number; pcm: Float32Array }[] = [];
  akhirMs = 0;
  push(pcm: Float32Array, startMs: number) { this.bag.push({ ms: startMs, pcm: pcm.slice() }); this.akhirMs = startMs + (pcm.length / SR) * 1000; }
  /** sampel [ms0, ms1) sebagai satu Float32Array */
  ambil(ms0: number, ms1: number) {
    const n = Math.max(0, Math.round(((ms1 - ms0) / 1000) * SR)); const out = new Float32Array(n);
    for (const c of this.bag) {
      const c0 = c.ms, c1 = c.ms + (c.pcm.length / SR) * 1000; if (c1 <= ms0 || c0 >= ms1) continue;
      const a = Math.max(0, Math.round(((ms0 - c0) / 1000) * SR)), b = Math.min(c.pcm.length, Math.round(((ms1 - c0) / 1000) * SR));
      const o = Math.round(((c0 + (a / SR) * 1000 - ms0) / 1000) * SR); if (b > a) out.set(c.pcm.subarray(a, b).subarray(0, Math.max(0, n - o)), Math.max(0, o));
    }
    return out;
  }
  /** titik (ms) dengan energi terendah (jendela 80 ms) di [msA, msB] */
  hening(msA: number, msB: number) {
    const a = Math.max(0, msA), b = Math.min(this.akhirMs, msB); if (b - a < 100) return Math.max(0, Math.min(this.akhirMs, (msA + msB) / 2));
    const x = this.ambil(a, b), w = Math.round(0.08 * SR), step = Math.round(0.02 * SR);
    let best = Infinity, at = (a + b) / 2;
    for (let i = 0; i + w <= x.length; i += step) { let e = 0; for (let k = i; k < i + w; k++) e += x[k] * x[k]; if (e < best) { best = e; at = a + ((i + w / 2) / SR) * 1000; } }
    return at;
  }
  buang(sebelumMs: number) { this.bag = this.bag.filter((c) => c.ms + (c.pcm.length / SR) * 1000 > sebelumMs); }
}

export type Ayat = { surah: number; ayah: number; ms0: number; ms1: number; kata: Map<number, number> };
export type Potongan = { surah: number; ayah: number; pcm: Float32Array; dari: number; sampai: number; sebagian: boolean };

/** Mengikuti event posisi; memanggil `selesai(potongan[])` setiap satu ayat tuntas dibaca (pindah ke ayat lain / berhenti). */
export class PenandaAyat {
  private kini: Ayat | null = null; private potongTerakhir = 0;
  constructor(private rek: Perekam, private jumlahKata: (s: number, a: number) => number, private selesai: (p: Potongan[], ayat: Ayat) => void) {}
  posisi(e: any) {
    if (e?.type !== 'position' || e.state !== 'locked' || !e.observed?.[0]) return;
    const w = e.observed[0].word; const t = Number(e.timeMs) || 0;
    if (this.kini && this.kini.surah === w.surah && this.kini.ayah === w.ayah) { this.kini.ms1 = t; if (!this.kini.kata.has(w.word)) this.kini.kata.set(w.word, t); return; }
    if (this.kini) this.tutup(t);
    this.kini = { surah: w.surah, ayah: w.ayah, ms0: t, ms1: t, kata: new Map([[w.word, t]]) };
  }
  /** saat berhenti: ayat terakhir ditutup di akhir audio */
  akhiri() { if (this.kini) this.tutup(null); this.kini = null; }
  private tutup(mulaiBerikut: number | null) {
    const A = this.kini!; this.kini = null;
    const akhir = mulaiBerikut == null ? this.rek.akhirMs : this.rek.hening(mulaiBerikut - 2500, mulaiBerikut + 150);
    const awal = Math.max(this.potongTerakhir, this.rek.hening(A.ms0 - 3000, A.ms0 - 100));
    this.potongTerakhir = akhir;
    const n = this.jumlahKata(A.surah, A.ayah);
    const ks = [...A.kata.keys()].sort((x, y) => x - y);
    let dari = ks[0] ?? 1, sampai = ks[ks.length - 1] ?? n;
    if (dari <= 2) dari = 1; if (n && sampai >= n - 1) sampai = n;
    const out: Potongan[] = [];
    if ((akhir - awal) / 1000 <= MAKS_DTK) out.push({ surah: A.surah, ayah: A.ayah, pcm: this.rek.ambil(awal, akhir), dari, sampai, sebagian: dari > 1 || (!!n && sampai < n) });
    else {
      // ayat panjang: dipotong di jeda (≤ 28 dtk), rentang kata dari waktu kata yang terdengar di tiap potongan
      let a = awal;
      while (akhir - a > 1500) {
        const b = akhir - a <= MAKS_DTK * 1000 ? akhir : this.rek.hening(a + 12000, a + MAKS_DTK * 1000 - 500);
        const kata = [...A.kata.entries()].filter(([, t]) => t > a + 300 && t <= b + 300).map(([k]) => k).sort((x, y) => x - y);
        if (kata.length) {
          const d = kata[0] <= 2 && a === awal ? 1 : kata[0], s = n && kata[kata.length - 1] >= n - 1 && b === akhir ? n : kata[kata.length - 1];
          out.push({ surah: A.surah, ayah: A.ayah, pcm: this.rek.ambil(a, b), dari: d, sampai: s, sebagian: true });
        }
        a = b;
      }
    }
    this.rek.buang(akhir - 3500);
    this.selesai(out, A);
  }
}
