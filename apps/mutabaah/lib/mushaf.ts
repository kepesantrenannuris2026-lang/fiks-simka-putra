/* Hitung baris hafalan dari teks surat/ayat (15 Des 2026) — Mushaf Madinah 15 baris (604 halaman), sama dengan pemilih
 * Setor di aplikasi (nuris-shell barisDari): judul/basmalah ikut ayat pertama surat; juz yang tercakup penuh = 300 baris.
 * Dipakai bila catatan setoran hanya berisi nama surat/ayat tanpa jumlah halaman (catatan lama awal semester). */
import { q } from "./db";
import { SURAT114, bacaZiyadah } from "./riwayat";

const KUM = [0]; SURAT114.forEach(([, n]) => KUM.push(KUM[KUM.length - 1] + n));
const idx = (s: number, a: number) => KUM[s - 1] + a - 1;
const AWAL_JUZ: [number, number][] = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
const rentangJuz = (j: number): [number, number] => [idx(...AWAL_JUZ[j - 1]), j < 30 ? idx(...AWAL_JUZ[j]) - 1 : 6235];
const AWAL_SURAT = new Set(KUM.slice(0, 114));

let M: { mulai: number[]; pjg: number[] } | null = null, muat: Promise<any> | null = null;
export async function siapMushaf() {
  if (M) return true;
  muat ??= q(`SELECT ((hal-1)*15+baris_awal-1) AS m, (baris_akhir-baris_awal+1) AS p FROM portal.mushaf_ayat ORDER BY surat, ayat`)
    .then((r: any[]) => { if (r.length === 6236) M = { mulai: r.map((x) => Number(x.m)), pjg: r.map((x) => Number(x.p)) }; })
    .catch((e) => { console.error("mushaf", e); muat = null; });
  await muat; return !!M;
}
/** Baris dari gabungan rentang ayat (tanpa ganda). null bila data mushaf belum tersedia. */
export function barisDariRentang(rentang: [number, number][]): number | null {
  if (!M || !rentang.length) return M ? 0 : null;
  const akhir = (i: number) => M!.mulai[i] + M!.pjg[i] - 1, awal = (i: number) => (!AWAL_SURAT.has(i) ? M!.mulai[i] : i === 0 ? 0 : akhir(i - 1) + 1);
  const pilih = new Uint8Array(6236), tanda = new Uint8Array(604 * 15);
  for (const [i0, i1] of rentang) for (let i = Math.max(0, i0); i <= Math.min(6235, i1); i++) pilih[i] = 1;
  for (let i = 0; i < 6236; i++) if (pilih[i]) for (let l = awal(i); l <= akhir(i); l++) tanda[l] = 1;
  let penuh = 0;
  for (let j = 1; j <= 30; j++) {
    const [a, b] = rentangJuz(j); let ok = true;
    for (let i = a; i <= b; i++) if (!pilih[i]) { ok = false; break; }
    if (ok) { penuh++; for (let l = awal(a); l <= akhir(b); l++) tanda[l] = 0; }
  }
  let tot = 0; for (let l = 0; l < tanda.length; l++) tot += tanda[l];
  return tot + penuh * 300;
}
/** Baris hafalan dari kumpulan catatan ziyadah (dibaca luwes; satu catatan > 700 ayat dianggap salah ketik). */
export function barisDariTeks(teks: string[]): number | null {
  const r: [number, number][] = [];
  for (const t of teks) for (const g of bacaZiyadah(t)) if (g[1] - g[0] <= 700) r.push(g);
  return barisDariRentang(r);
}
