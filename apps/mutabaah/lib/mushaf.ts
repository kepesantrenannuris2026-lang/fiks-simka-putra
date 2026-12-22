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
  muat ??= q("SELECT m, p FROM public.mushaf_baris()")
    .then((r: any[]) => { if (r.length === 6236) M = { mulai: r.map((x) => Number(x.m)), pjg: r.map((x) => Number(x.p)) }; })
    .catch((e) => { console.error("mushaf", e); muat = null; });
  await muat; return !!M;
}
/** Baris dari ayat yang ditandai (tanpa ganda). null bila data mushaf belum tersedia. */
function barisDariPilih(pilih: Uint8Array): number | null {
  if (!M) return null;
  const akhir = (i: number) => M!.mulai[i] + M!.pjg[i] - 1, awal = (i: number) => (!AWAL_SURAT.has(i) ? M!.mulai[i] : i === 0 ? 0 : akhir(i - 1) + 1);
  const tanda = new Uint8Array(604 * 15);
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
/** Baris dari gabungan rentang ayat (tanpa ganda). null bila data mushaf belum tersedia. */
export function barisDariRentang(rentang: [number, number][]): number | null {
  if (!M) return null;
  const pilih = new Uint8Array(6236);
  for (const [i0, i1] of rentang) for (let i = Math.max(0, i0); i <= Math.min(6235, i1); i++) pilih[i] = 1;
  return barisDariPilih(pilih);
}
/** Baca satu catatan ziyadah. Bagian tasmi'/ujian juz (bukan hafalan baru) dibuang; "Al Qolam : 42" = "Al Qolam 42".
 *  Satu rentang > 700 ayat dianggap salah ketik. */
export function bacaCatatan(teks: string): [number, number][] {
  const t = String(teks || "")
    .replace(/\b(tasmi['’]?|tasmik|sima['’]?an|ujian|uji|muraja['’]?ah|muroja['’]?ah|murojaah)\s*(juz|jus)\s*\d+(\s*(-|–|—|s\.?\s*d\.?)\s*\d+)?/gi, " ")
    .replace(/([a-z])\s*:\s*(\d)/gi, "$1 $2");
  return bacaZiyadah(t).filter((g) => g[1] - g[0] <= 700);
}
/** Baris hafalan dari kumpulan catatan ziyadah (tanpa ganda). */
export function barisDariTeks(teks: string[]): number | null {
  const r: [number, number][] = [];
  for (const t of teks) r.push(...bacaCatatan(t));
  return barisDariRentang(r);
}

/* ---- Capaian ziyadah dari posisi hafalan (16 Des 2026) ----
 * Catatan surat yang ditulis berulang ("Al Balad – Al Insyirah" dua pekan, "Nuh" lalu "Nuh s.d. Al-Jinn 13") dulu
 * dijumlahkan sehingga capaian berlebih; pekan yang tidak tercatat membuat capaian kurang. Sekarang capaian = halaman
 * baru yang tercakup (gabungan rentang ayat, tanpa ganda), dengan aturan:
 *  - catatan satu ayat ("Al-Baqarah 29") = penanda posisi: dihitung dari ayat sesudah catatan sebelumnya; bila juznya
 *    baru dimulai (selain Juz 30), dihitung dari awal juz;
 *  - celah kecil di dalam satu juz (≤ 150 ayat, mis. pekan yang tidak tercatat) dan awal juz yang terlewat ≤ 40 ayat
 *    dianggap sudah dihafal;
 *  - catatan tanpa surat/ayat (hanya angka halaman) tetap memakai jumlah halaman yang diisi. */
export type Catat = { ym: string; pekan: number; baris: number; teks: string };
const JUZ_IDX = AWAL_JUZ.map(([s, a]) => idx(s, a));
const juzDari = (i: number) => { let j = 1; while (j < 30 && JUZ_IDX[j] <= i) j++; return j; };
const CELAH_MAKS = 150, AWAL_MAKS = 40;
function isiCelah(pilih: Uint8Array) {
  for (let j = 1; j <= 30; j++) {
    const [a, b] = rentangJuz(j); let last = -1;
    // Awal juz yang terlewat sedikit (≤ 40 ayat, mis. "Al Mulk 27-30" sebagai catatan pertama Juz 29) dianggap sudah.
    for (let i = a; i <= Math.min(b, a + AWAL_MAKS); i++) if (pilih[i]) { for (let k = a; k < i; k++) pilih[k] = 1; break; }
    for (let i = a; i <= b; i++) if (pilih[i]) {
      if (last >= 0 && i - last - 1 > 0 && i - last - 1 <= CELAH_MAKS) for (let k = last + 1; k < i; k++) pilih[k] = 1;
      last = i;
    }
  }
}
/** Ziyadah (baris) dalam rentang bulan [dari, sampai] (format "YYYY-MM"; dari kosong = sejak awal, ekslusif bila
 *  diakhiri "~"). catat harus urut waktu. null bila tidak ada catatan surat/ayat yang terbaca di rentang itu. */
export function hitungZiyadah(catat: Catat[], dari: string, sampai: string, serap = true): number | null {
  if (!M) return null;
  const c = cakupanZiyadah(catat, dari, sampai, serap);
  if (!c) return null;
  return Math.max(0, (barisDariPilih(c.semua) || 0) - (barisDariPilih(c.sebelum) || 0)) + c.lepas;
}
export function cakupanZiyadah(catat: Catat[], dari: string, sampai: string, serap = true) {
  const sebelum = new Uint8Array(6236), semua = new Uint8Array(6236);
  let akhir: number | null = null, lepas = 0, terbaca = false;
  // 17 Des 2026: setoran tanpa nama surat yang terletak di antara dua catatan surat dalam satu juz (mis. "An-Naba' – At-Takwir",
  // lalu 2 pekan hanya jumlah halaman, lalu "Al-Qadr – An-Nas") dianggap mengisi celah di antara keduanya, bukan hafalan tambahan.
  let tunda: { baris: number; dalam: boolean }[] = [];
  const lepaskan = () => { for (const t of tunda) if (t.dalam) lepas += t.baris; tunda = []; };
  for (const c of catat) {
    if (sampai && c.ym > sampai) break;
    const dalam = !dari || c.ym >= dari, segs = c.teks ? bacaCatatan(c.teks) : [];
    if (!segs.length) { const b = Math.max(0, Number(c.baris) || 0); if (b > 0) tunda.push({ baris: b, dalam }); continue; }
    if (dalam) terbaca = true;
    for (let [x, y] of segs) {
      if (tunda.length) {
        let diserap = false;
        if (serap && akhir != null && M && x > akhir + 1 && juzDari(akhir) === juzDari(x)) {
          let celah = 0; for (let i = akhir + 1; i < x; i++) if (!semua[i]) celah += M.pjg[i];
          const tb = tunda.reduce((n, t) => n + t.baris, 0);
          if (celah <= 2 * tb + 45) {
            const dlm = tunda.some((t) => t.dalam);
            for (let i = akhir + 1; i < x; i++) { semua[i] = 1; if (!dlm) sebelum[i] = 1; }
            diserap = true; tunda = [];
          }
        }
        if (!diserap) lepaskan();
      }
      if (x === y) {
        if (akhir != null && akhir < x && x - akhir <= 300) x = akhir + 1;
        else { const j = juzDari(x), a = JUZ_IDX[j - 1]; if (j !== 30) { let ada = false; for (let i = a; i < x; i++) if (semua[i]) { ada = true; break; } if (!ada) x = a; } }
      }
      // Pengaman salah ketik: catatan yang menambah jauh lebih banyak dari jumlah halaman yang diisi (> 3× + 3 hlm)
      // tidak dipakai sebagai rentang; jumlah halaman yang diisi yang dihitung.
      if (c.baris > 0 && M) { let baru = 0; for (let i = x; i <= y; i++) if (!semua[i]) baru += M.pjg[i]; if (baru > 3 * c.baris + 45) { if (dalam) lepas += c.baris; continue; } }
      for (let i = x; i <= y; i++) { semua[i] = 1; if (!dalam) sebelum[i] = 1; }
      akhir = y;
    }
  }
  lepaskan();
  if (!terbaca) return null;
  isiCelah(sebelum); isiCelah(semua);
  return { sebelum, semua, lepas };
}

/** Hafalan awal semester menurut posisi (16 Des 2026): juz tuntas yang tidak tersentuh ziyadah semester ini + catatan sebelum
 *  semester + bagian juz yang sedang dihafal sebelum ayat pertama semester ini (dihafal dari awal juz; Juz 30 tidak).
 *  null bila catatan semester tidak terbaca. Dipakai untuk menguji angka hafalan awal yang dibulatkan (mis. "15 juz"). */
export function barisAwalPosisi(catat: Catat[], dari: string, sampai: string, juzSelesai: number[], serap = true): number | null {
  if (!M) return null;
  const c = cakupanZiyadah(catat, dari, sampai, serap);
  if (!c) return null;
  const baru = new Uint8Array(6236); for (let i = 0; i < 6236; i++) baru[i] = c.semua[i] && !c.sebelum[i] ? 1 : 0;
  const pilih = new Uint8Array(c.sebelum);
  for (const j of juzSelesai) {
    if (j < 1 || j > 30) continue;
    const [a, b] = rentangJuz(j); let kena = false;
    for (let i = a; i <= b; i++) if (baru[i]) { kena = true; break; }
    if (!kena) for (let i = a; i <= b; i++) pilih[i] = 1;
  }
  let pertama = -1; for (let i = 0; i < 6236; i++) if (baru[i]) { pertama = i; break; }
  if (pertama >= 0) { const j = juzDari(pertama); if (j !== 30) for (let i = JUZ_IDX[j - 1]; i < pertama; i++) pilih[i] = 1; }
  return barisDariPilih(pilih);
}

/** Juz yang tuntas menurut catatan ziyadah (23 Des 2026), memakai pembacaan yang sama dengan hitungan capaian (posisi hafalan & celah kecil).
 *  Bila hafalan awal berakhir di tengah juz (`sisaAwal` baris), awal juz pertama yang disetorkan dianggap berasal dari hafalan awal itu. */
export function juzTuntas(catat: Catat[], sisaAwal = 0): number[] {
  if (!M) return [];
  const c = cakupanZiyadah(catat, "", "");
  if (!c) return [];
  const hasil: number[] = [], sebagian: number[] = [];
  let pertama = 0;
  for (const x of catat) { const g = x.teks ? bacaCatatan(x.teks) : []; if (g.length) { pertama = juzDari(g[0][0]); break; } }
  for (let j = 1; j <= 30; j++) {
    const [a, b] = rentangJuz(j); let n = 0;
    for (let i = a; i <= b; i++) n += c.semua[i] ? 1 : 0;
    if (n === b - a + 1) hasil.push(j); else if (n) sebagian.push(j);
  }
  if (sisaAwal > 0 && pertama && sebagian.includes(pertama)) {
    const [a, b] = rentangJuz(pertama); let k = a; while (k <= b && !c.semua[k]) k++;
    let utuh = true; for (let i = k; i <= b; i++) if (!c.semua[i]) { utuh = false; break; }
    if (utuh) { const p = new Uint8Array(6236); for (let i = a; i < k; i++) p[i] = 1; if ((barisDariPilih(p) || 0) <= sisaAwal + 15) hasil.push(pertama); }
  }
  return hasil.sort((x, y) => x - y);
}
