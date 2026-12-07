// Ikuti Bacaan (beta) — pelacak ayat yang STABIL di atas event posisi Tilawa.
// Tujuan: hanya mendeteksi ayat yang sedang dibaca; BUKAN menilai hafalan, tajwid, atau makhraj.
// Aturan:
// - Tebakan pertama tidak langsung dipakai: posisi awal baru diterima setelah ≥ bukti (4) kata berurutan yang saling bersambung.
// - Maju bersambung (ayat sama atau ayat sesudahnya, termasuk lintas surat) diterima langsung.
// - Lompatan (maju jauh / mundur / pindah surat tidak berurutan) butuh bukti ≥ BUKTI kata berurutan di tempat baru;
//   ayat di antaranya TIDAK dianggap dibaca.
// - Saat mesin ragu (acquiring/ambiguous/lost) posisi ditahan di ayat stabil terakhir.

export type Kata = { surah: number; ayah: number; word: number };
export type EventPosisi = {
  type: 'position';
  state: 'acquiring' | 'locked' | 'ambiguous' | 'lost';
  observed: { word: Kata; span?: { start: Kata; end: Kata }; confidence: number }[];
  timeMs?: number;
};
export type Segmen = { n: number; a: number; m: number; b: number };
export type Keadaan = {
  status: 'mencari' | 'stabil' | 'ragu';
  stabil: { surah: number; ayah: number; kata: number } | null;
  dibaca: number; // jumlah ayat yang tercatat dibaca
};

export const AYAT_PER_SURAT = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const KUM = [0]; for (const n of AYAT_PER_SURAT) KUM.push(KUM[KUM.length - 1] + n);
export const idx = (s: number, a: number) => KUM[s - 1] + a - 1;
export const dariIdx = (g: number) => { let s = 1; while (s < 114 && KUM[s] <= g) s++; return { surah: s, ayah: g - KUM[s - 1] + 1 }; };

export type Opsi = { bukti?: number; minYakin?: number; maksMaju?: number };

export class Pelacak {
  private bukti: number; private minYakin: number; private maksMaju: number;
  private stabilG = -1; private stabilKata = -1;
  private run: { g0: number; g: number; w: number; n: number } | null = null; // rangkaian kata bersambung (calon posisi)
  private set = new Set<number>();
  status: Keadaan['status'] = 'mencari';
  constructor(o: Opsi = {}) { this.bukti = o.bukti ?? 4; this.minYakin = o.minYakin ?? 0.6; this.maksMaju = o.maksMaju ?? 1; }

  get keadaan(): Keadaan {
    return { status: this.status, stabil: this.stabilG >= 0 ? { ...dariIdx(this.stabilG), kata: this.stabilKata } : null, dibaca: this.set.size };
  }
  /** Masukkan satu event; true bila tampilan perlu diperbarui. */
  feed(e: EventPosisi): boolean {
    if (e?.type !== 'position') return false;
    const sebelum = `${this.status}|${this.stabilG}|${this.set.size}`;
    const top = e.observed?.[0];
    if (e.state !== 'locked' || !top || !(top.confidence >= this.minYakin)) {
      // Mesin belum yakin: tahan posisi stabil, jangan menebak.
      this.status = this.stabilG >= 0 ? 'ragu' : 'mencari';
      if (e.state === 'lost') this.run = null;
      return sebelum !== `${this.status}|${this.stabilG}|${this.set.size}`;
    }
    const w = top.word, g = idx(w.surah, w.ayah);
    if (!(g >= 0 && g < 6236)) return false;
    this.majukanRun(g, w.word);
    if (this.stabilG >= 0) {
      const d = g - this.stabilG;
      const spanAwal = top.span ? idx(top.span.start.surah, top.span.start.ayah) : g;
      // Bersambung: ayat yang sama (kata tidak mundur jauh) atau ayat berikutnya (≤ maksMaju) dengan bukti yang menyambung.
      const sama = d === 0 && w.word >= this.stabilKata - 1;
      const maju = d > 0 && d <= this.maksMaju && spanAwal <= this.stabilG + 1;
      if (sama || maju) { this.terima(this.stabilG, g, w.word); return this.berubah(sebelum); }
    }
    // Posisi awal atau lompatan: tunggu bukti kata berurutan di tempat baru.
    if (this.run && this.run.n >= this.bukti) this.terima(this.run.g0, g, w.word);
    else this.status = this.stabilG >= 0 ? 'ragu' : 'mencari';
    return this.berubah(sebelum);
  }
  private berubah(s: string) { return s !== `${this.status}|${this.stabilG}|${this.set.size}`; }
  private majukanRun(g: number, kata: number) {
    const r = this.run;
    // Kata bersambung: ayat sama dengan kata maju (boleh tetap/ulang 1), atau ayat berikutnya mulai dari awal-awal ayat.
    const lanjut = r && ((g === r.g && kata >= r.w - 1 && kata <= r.w + 3) || (g === r.g + 1 && kata <= 3));
    if (lanjut) { if (g !== r!.g || kata > r!.w) r!.n++; r!.g = g; r!.w = kata; }
    else this.run = { g0: g, g, w: kata, n: 1 };
  }
  private terima(dariG: number, keG: number, kata: number) {
    const a = Math.min(dariG, keG), b = Math.max(dariG, keG);
    for (let i = a; i <= b; i++) this.set.add(i);
    this.stabilG = keG; this.stabilKata = kata; this.status = 'stabil';
    this.run = { g0: keG, g: keG, w: kata, n: Math.max(this.run?.n || 1, this.bukti) };
  }
  /** Usulan per surat: rangkaian ayat yang benar-benar terdengar, urut mushaf, dipisah per surat. */
  /** Apakah ayat (indeks global) tercatat dibaca. */
  terbaca(g: number) { return this.set.has(g); }
  usulan(): Segmen[] {
    const l = [...this.set].sort((x, y) => x - y), out: Segmen[] = [];
    for (const g of l) {
      const { surah, ayah } = dariIdx(g), p = out[out.length - 1];
      if (p && p.n === surah && p.b === ayah - 1) p.b = ayah; else out.push({ n: surah, a: ayah, m: surah, b: ayah });
    }
    return out;
  }
  reset() { this.stabilG = this.stabilKata = -1; this.run = null; this.set.clear(); this.status = 'mencari'; }
}
