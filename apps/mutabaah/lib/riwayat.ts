/* Riwayat hafalan rapor Al-Qur'an (15 Des 2026): pembaca luwes untuk catatan ziyadah lama (tulisan bebas awal semester)
 * dan penulisan baku "Surat ayat–ayat" / "Surat ayat – Surat ayat". Data asli setoran TIDAK diubah; hanya tampilan rapor. */
import { lipat, ALIAS_SURAT, urutanJuz, urutkanJuz } from "./target";

/** [nama baku (sama dengan pemilih surat di Setor), jumlah ayat] — nomor surat = indeks + 1. */
export const SURAT114: [string, number][] = [["Al-Fatihah",7],["Al-Baqarah",286],["Ali 'Imran",200],["An-Nisa'",176],["Al-Ma'idah",120],["Al-An'am",165],["Al-A'raf",206],["Al-Anfal",75],["At-Taubah",129],["Yunus",109],["Hud",123],["Yusuf",111],["Ar-Ra'd",43],["Ibrahim",52],["Al-Hijr",99],["An-Nahl",128],["Al-Isra'",111],["Al-Kahf",110],["Maryam",98],["Taha",135],["Al-Anbiya'",112],["Al-Hajj",78],["Al-Mu'minun",118],["An-Nur",64],["Al-Furqan",77],["Asy-Syu'ara'",227],["An-Naml",93],["Al-Qasas",88],["Al-'Ankabut",69],["Ar-Rum",60],["Luqman",34],["As-Sajdah",30],["Al-Ahzab",73],["Saba'",54],["Fatir",45],["Yasin",83],["As-Saffat",182],["Sad",88],["Az-Zumar",75],["Gafir",85],["Fussilat",54],["Asy-Syura",53],["Az-Zukhruf",89],["Ad-Dukhan",59],["Al-Jasiyah",37],["Al-Ahqaf",35],["Muhammad",38],["Al-Fath",29],["Al-Hujurat",18],["Qaf",45],["Az-Zariyat",60],["At-Tur",49],["An-Najm",62],["Al-Qamar",55],["Ar-Rahman",78],["Al-Waqi'ah",96],["Al-Hadid",29],["Al-Mujadalah",22],["Al-Hasyr",24],["Al-Mumtahanah",13],["As-Saff",14],["Al-Jumu'ah",11],["Al-Munafiqun",11],["At-Tagabun",18],["At-Talaq",12],["At-Tahrim",12],["Al-Mulk",30],["Al-Qalam",52],["Al-Haqqah",52],["Al-Ma'arij",44],["Nuh",28],["Al-Jinn",28],["Al-Muzzammil",20],["Al-Muddassir",56],["Al-Qiyamah",40],["Al-Insan",31],["Al-Mursalat",50],["An-Naba'",40],["An-Nazi'at",46],["'Abasa",42],["At-Takwir",29],["Al-Infitar",19],["Al-Mutaffifin",36],["Al-Insyiqaq",25],["Al-Buruj",22],["At-Tariq",17],["Al-A'la",19],["Al-Gasyiyah",26],["Al-Fajr",30],["Al-Balad",20],["Asy-Syams",15],["Al-Lail",21],["Ad-Duha",11],["Asy-Syarh",8],["At-Tin",8],["Al-'Alaq",19],["Al-Qadr",5],["Al-Bayyinah",8],["Az-Zalzalah",8],["Al-'Adiyat",11],["Al-Qari'ah",11],["At-Takasur",8],["Al-'Asr",3],["Al-Humazah",9],["Al-Fil",5],["Quraisy",4],["Al-Ma'un",7],["Al-Kausar",3],["Al-Kafirun",6],["An-Nasr",3],["Al-Lahab",5],["Al-Ikhlas",4],["Al-Falaq",5],["An-Nas",6]];
const KUM = [0]; SURAT114.forEach(([, n]) => KUM.push(KUM[KUM.length - 1] + n));
const TOTAL_AYAT = KUM[114];
const idx = (s: number, a: number) => KUM[s - 1] + a - 1;
const dariIdx = (i: number) => { let s = 1; while (s < 114 && KUM[s] <= i) s++; return { s, a: i - KUM[s - 1] + 1 }; };

const ARTIKEL = /^(asy|ash|ath|adz|adh|ats|al|an|at|ad|as|az|ar)(?=[a-z]{3,})/;
const ABAI = new Set(["al", "an", "at", "ad", "as", "asy", "ash", "az", "ath", "adz", "adh", "ar", "ats", "surah", "surat", "qs", "ayat", "ay", "dan", "sd", "sampai", "hingga", "s"]);
const TAMBAHAN: Record<number, string[]> = { 3: ["imran", "imron", "aliimran", "aliimron"], 6: ["anam"], 13: ["radu", "rodu"], 17: ["isro", "isra"], 18: ["kahfi"], 26: ["syuara", "suara", "asyuara", "asysyuara"], 77: ["mursalat", "mulsalat"], 2: ["baqarah", "baqoroh", "baqara"], 4: ["nisa", "annisa"], 112: ["ikhlas"], 36: ["yasin", "yaasin"], 20: ["taha", "thaha", "toha"] };
const KAMUS: { k: string; s: number }[] = (() => {
  const out: { k: string; s: number }[] = [];
  const tambah = (t: string, s: number) => { const k = lipat(t); if (k.length >= 2) out.push({ k, s }); };
  SURAT114.forEach(([nama], i) => {
    const s = i + 1, kata = nama.toLowerCase().replace(/['’]/g, "").split(/[^a-z]+/).filter((w) => w && !ABAI.has(w));
    tambah(kata.join(""), s); if (kata.length > 1) tambah(kata[kata.length - 1], s);
    [...(ALIAS_SURAT[s] || []), ...(TAMBAHAN[s] || [])].forEach((a) => tambah(a, s));
  });
  return out;
})();
function cariSurat(kata: string): number {
  const coba = [kata, kata.replace(ARTIKEL, "")];
  for (const c of coba) { const k = lipat(c); const hit = KAMUS.find((x) => x.k === k); if (hit) return hit.s; }
  return 0;
}
type Seg = [number, number]; // indeks ayat global (awal, akhir)
/** Baca satu catatan ziyadah menjadi rentang ayat. Mengenali: "Al-A'raf 31–51", "Al-An'am 158 s.d. Al-A'raf 30",
 *  "Al baqoroh 183", "Al mulk" (satu surat penuh), "Adduha - annas", "Al Baqarah ayat 77 - 105", "78:1-20". */
export function bacaZiyadah(teks: string): Seg[] {
  const hasil: Seg[] = [];
  const bersih = String(teks || "").toLowerCase().replace(/\ban\s*'?\s*am\b/g, "anam").replace(/[’‘`ʼʻ]/g, "'").replace(/\bs\s*\.?\s*d\s*\.?(?=\s|\d|$)/g, " - ").replace(/\b(sampai|hingga)\b/g, " - ").replace(/[–—]/g, "-");
  if (/\b(juz|hal|halaman|hlm|iqro|hadis|hadits|arbain)\b/.test(bersih) && !/[a-z]{4,}\s*\d/.test(bersih.replace(/\b(juz|hal|halaman|hlm)\s*\d+/g, ""))) return [];
  for (const bag of bersih.split(/[;,&+]|\bdan\b|\n/)) {
    for (const m of bag.matchAll(/\b(\d{1,3})\s*:\s*(\d{1,3})(?:\s*-\s*(?:(\d{1,3})\s*:\s*)?(\d{1,3}))?/g)) {
      const s = +m[1], a = +m[2], s2 = m[3] ? +m[3] : s, b = m[4] ? +m[4] : a;
      if (s >= 1 && s <= 114 && s2 >= s && a >= 1 && a <= SURAT114[s - 1][1] && b >= 1 && b <= SURAT114[s2 - 1][1]) hasil.push([idx(s, a), idx(s2, b)]);
    }
    if (/\d\s*:\s*\d/.test(bag)) continue;
    // Token: kata dan angka berurutan; gabung kata berurutan untuk nama dua kata ("ali imran", "al baqarah").
    const tok = [...bag.matchAll(/[a-z']+|\d+|-/g)].map((x) => x[0].replace(/'/g, ""));
    const sebut: { s: number; i: number }[] = [];
    for (let i = 0; i < tok.length; i++) {
      if (!/[a-z]/.test(tok[i]) || ABAI.has(tok[i])) continue;
      let s = 0, pakai = 1;
      if (i + 1 < tok.length && /[a-z]/.test(tok[i + 1])) { s = cariSurat(tok[i] + tok[i + 1]); if (s) pakai = 2; }
      if (!s) s = cariSurat(tok[i]);
      if (s) { sebut.push({ s, i }); i += pakai - 1; }
    }
    if (!sebut.length) continue;
    const angkaSetelah = (i: number, batas: number) => { const out: number[] = []; for (let j = i + 1; j < batas; j++) if (/^\d+$/.test(tok[j])) out.push(+tok[j]); return out; };
    const sah = (s: number, a: number) => a >= 1 && a <= SURAT114[s - 1][1];
    if (sebut.length === 1) {
      const { s, i } = sebut[0], n = angkaSetelah(i, tok.length);
      const a = n[0], b = n[1] ?? n[0];
      if (a == null) hasil.push([idx(s, 1), idx(s, SURAT114[s - 1][1])]);
      else if (sah(s, a) && sah(s, b) && b >= a) hasil.push([idx(s, a), idx(s, b)]);
      continue;
    }
    for (let k = 0; k + 1 < sebut.length; k += 2) { // pasangan "Surat a - Surat b"
      const A = sebut[k], B = sebut[k + 1];
      const na = angkaSetelah(A.i, B.i), nb = angkaSetelah(B.i, sebut[k + 2]?.i ?? tok.length);
      const a = na[0] ?? 1, b = nb[nb.length - 1] ?? SURAT114[B.s - 1][1];
      let x = idx(A.s, Math.min(a, SURAT114[A.s - 1][1])), y = idx(B.s, Math.min(b, SURAT114[B.s - 1][1]));
      if (x > y) { // urutan mundur (Juz 30: "An-Nas - Ad-Duha") → ambil seluruh surat di antaranya
        x = idx(B.s, 1); y = idx(A.s, SURAT114[A.s - 1][1]);
      }
      hasil.push([x, y]);
    }
    if (sebut.length % 2 === 1) { const L = sebut[sebut.length - 1]; if (sebut.length > 1) hasil.push([idx(L.s, 1), idx(L.s, SURAT114[L.s - 1][1])]); }
  }
  return hasil.filter(([x, y]) => x >= 0 && y < TOTAL_AYAT && y >= x);
}
/** Gabungkan rentang yang beririsan/bersambung. */
export function gabungRentang(segs: Seg[]): Seg[] {
  const s = [...segs].sort((a, b) => a[0] - b[0]), out: Seg[] = [];
  for (const g of s) { const t = out[out.length - 1]; if (t && g[0] <= t[1] + 1) t[1] = Math.max(t[1], g[1]); else out.push([g[0], g[1]]); }
  return out;
}
/** Tulisan baku satu rentang: "Al-Mulk", "Al-A'raf 31–51", "An-Naba' – An-Nas", "Al-An'am 158 – Al-A'raf 30". */
export function teksRentang([x, y]: Seg) {
  const A = dariIdx(x), B = dariIdx(y), [na, ma] = SURAT114[A.s - 1], [nb, mb] = SURAT114[B.s - 1];
  if (A.s === B.s) return A.a === 1 && B.a === ma ? na : A.a === B.a ? `${na} ${A.a}` : `${na} ${A.a}–${B.a}`;
  return `${A.a === 1 ? na : `${na} ${A.a}`} – ${B.a === mb ? nb : `${nb} ${B.a}`}`;
}
/** Urutan tampil: menurut urutan hafalan pesantren (Juz 30, 29, lalu 1…28) berdasarkan juz awal rentang. */
/** Awal tiap juz (surat, ayat) — mushaf standar Madinah. */
const AWAL_JUZ: [number, number][] = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
const JUZ_IDX = AWAL_JUZ.map(([s, a]) => idx(s, a));
const juzDariIdx = (i: number) => { let j = 1; while (j < 30 && JUZ_IDX[j] <= i) j++; return j; };
export function ringkasZiyadah(teks: string[], maks = 3) {
  // Catatan diproses berurutan waktu. Catatan lama berisi satu angka ("An-Nisa 68") = penanda "sampai ayat 68":
  // dibaca dari ayat sesudah catatan sebelumnya. Satu catatan yang melompat jauh (> 700 ayat, mis. salah ketik
  // "An-Nisa 122 - At-Tagabun 9") tidak ikut diringkas.
  const semua: Seg[] = []; let akhir: number | null = null;
  for (const t of teks) for (const g of bacaZiyadah(t)) {
    let [x, y] = g; if (y - x > 700) continue;
    if (x === y && akhir != null && akhir < x && x - akhir <= 300) x = akhir + 1;
    semua.push([x, y]); akhir = y;
  }
  // Celah kecil (≤ 60 ayat, umumnya pekan yang tidak tercatat) disambung agar riwayat tidak terpecah-pecah.
  const s0 = [...semua].sort((a, b) => a[0] - b[0]), gab: Seg[] = [];
  for (const g of s0) { const t = gab[gab.length - 1]; if (t && g[0] <= t[1] + 61) t[1] = Math.max(t[1], g[1]); else gab.push([g[0], g[1]]); }
  const r = gab.sort((a, b) => urutanJuz(juzDariIdx(a[0])) - urutanJuz(juzDariIdx(b[0])) || a[0] - b[0]);
  const tampil = r.slice(0, maks).map(teksRentang);
  return { teks: tampil.join("; ") + (r.length > maks ? `; dan ${r.length - maks} bagian lain` : ""), jumlah: r.length };
}
/** "30, 29, 1, 2, 3, 4, 5, 28" → "30, 29, 1–5, 28" (urutan hafalan). */
export function ringkasJuz(list: number[]) {
  const u = urutkanJuz([...new Set(list)]), out: string[] = [];
  for (let i = 0; i < u.length; ) { let j = i; while (j + 1 < u.length && u[j + 1] === u[j] + 1 && u[j] !== 30) j++; out.push(j - i >= 2 ? `${u[i]}–${u[j]}` : u.slice(i, j + 1).join(", ")); i = j + 1; }
  return out.join(", ");
}
