/** Juz yang selesai lewat ziyadah (7 Des 2026): teks surat/ayat setoran ziyadah dibaca ulang menjadi rentang ayat;
 *  juz dianggap selesai bila SELURUH ayatnya pernah tercatat di ziyadah santri. Teks bebas yang tidak jelas
 *  (mis. nama surat tanpa ayat) diabaikan agar tidak menandai juz secara keliru. */
import { lipat, ALIAS_SURAT } from "./target";

export const SURAT: [string, number][] = [["Al-Fatihah",7],["Al-Baqarah",286],["Ali 'Imran",200],["An-Nisa'",176],["Al-Ma'idah",120],["Al-An'am",165],["Al-A'raf",206],["Al-Anfal",75],["At-Taubah",129],["Yunus",109],["Hud",123],["Yusuf",111],["Ar-Ra'd",43],["Ibrahim",52],["Al-Hijr",99],["An-Nahl",128],["Al-Isra'",111],["Al-Kahf",110],["Maryam",98],["Taha",135],["Al-Anbiya'",112],["Al-Hajj",78],["Al-Mu'minun",118],["An-Nur",64],["Al-Furqan",77],["Asy-Syu'ara'",227],["An-Naml",93],["Al-Qasas",88],["Al-'Ankabut",69],["Ar-Rum",60],["Luqman",34],["As-Sajdah",30],["Al-Ahzab",73],["Saba'",54],["Fatir",45],["Yasin",83],["As-Saffat",182],["Sad",88],["Az-Zumar",75],["Gafir",85],["Fussilat",54],["Asy-Syura",53],["Az-Zukhruf",89],["Ad-Dukhan",59],["Al-Jasiyah",37],["Al-Ahqaf",35],["Muhammad",38],["Al-Fath",29],["Al-Hujurat",18],["Qaf",45],["Az-Zariyat",60],["At-Tur",49],["An-Najm",62],["Al-Qamar",55],["Ar-Rahman",78],["Al-Waqi'ah",96],["Al-Hadid",29],["Al-Mujadalah",22],["Al-Hasyr",24],["Al-Mumtahanah",13],["As-Saff",14],["Al-Jumu'ah",11],["Al-Munafiqun",11],["At-Tagabun",18],["At-Talaq",12],["At-Tahrim",12],["Al-Mulk",30],["Al-Qalam",52],["Al-Haqqah",52],["Al-Ma'arij",44],["Nuh",28],["Al-Jinn",28],["Al-Muzzammil",20],["Al-Muddassir",56],["Al-Qiyamah",40],["Al-Insan",31],["Al-Mursalat",50],["An-Naba'",40],["An-Nazi'at",46],["'Abasa",42],["At-Takwir",29],["Al-Infitar",19],["Al-Mutaffifin",36],["Al-Insyiqaq",25],["Al-Buruj",22],["At-Tariq",17],["Al-A'la",19],["Al-Gasyiyah",26],["Al-Fajr",30],["Al-Balad",20],["Asy-Syams",15],["Al-Lail",21],["Ad-Duha",11],["Asy-Syarh",8],["At-Tin",8],["Al-'Alaq",19],["Al-Qadr",5],["Al-Bayyinah",8],["Az-Zalzalah",8],["Al-'Adiyat",11],["Al-Qari'ah",11],["At-Takasur",8],["Al-'Asr",3],["Al-Humazah",9],["Al-Fil",5],["Quraisy",4],["Al-Ma'un",7],["Al-Kausar",3],["Al-Kafirun",6],["An-Nasr",3],["Al-Lahab",5],["Al-Ikhlas",4],["Al-Falaq",5],["An-Nas",6]];
/** Awal tiap juz (surat, ayat) — Mushaf Madinah. */
export const AWAL_JUZ: [number, number][] = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
const KUM = [0]; for (const [, n] of SURAT) KUM.push(KUM[KUM.length - 1] + n);
export const TOTAL_AYAT = KUM[114];
export const idxAyat = (s: number, a: number) => KUM[s - 1] + a - 1;
export function rentangJuz(j: number): [number, number] {
  const [s, a] = AWAL_JUZ[j - 1], awal = idxAyat(s, a);
  const akhir = j === 30 ? TOTAL_AYAT - 1 : idxAyat(...AWAL_JUZ[j]) - 1;
  return [awal, akhir];
}
const ABAI = new Set(["al", "an", "at", "ad", "as", "asy", "ash", "az", "ath", "adz", "adh", "ar", "ats", "surah", "surat", "qs"]);
const kunci = (t: string) => lipat(String(t).toLowerCase().replace(/['’‘`ʼʻ]/g, "").split(/[^a-z]+/).filter((w) => w && !ABAI.has(w)).join(""));
const KAMUS = new Map<string, number>();
SURAT.forEach(([nm], i) => { const k = kunci(nm); if (k && !KAMUS.has(k)) KAMUS.set(k, i + 1); });
for (const [n, l] of Object.entries(ALIAS_SURAT)) for (const a of l) { const k = lipat(a); if (k && !KAMUS.has(k)) KAMUS.set(k, Number(n)); }
export function nomorSurat(teks: string): number { const k = kunci(teks); return k ? KAMUS.get(k) || 0 : 0; }

/** Rentang indeks ayat global [awal, akhir] dari satu teks ziyadah. Bagian yang tidak jelas dilewati. */
export function rentangDariTeks(teks: string): [number, number][] {
  const out: [number, number][] = [];
  const ok = (s: number, a: number) => s >= 1 && s <= 114 && a >= 1 && a <= SURAT[s - 1][1];
  for (const mentah of String(teks || "").split(/[;\n]+/)) {
    const part = mentah.trim(); if (!part) continue;
    let m = part.match(/^(\d{1,3})\s*:\s*(\d{1,3})\s*(?:[-–—]\s*(\d{1,3}))?$/);
    if (m) { const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a; if (ok(s, a) && ok(s, b) && a <= b) out.push([idxAyat(s, a), idxAyat(s, b)]); continue; }
    m = part.match(/^(.*?[a-z'’].*?)(?:\s+(\d{1,3}))?\s+(?:s\.?\s?d\.?|sampai|hingga)\s+(.*?[a-z'’].*?)(?:\s+(\d{1,3}))?$/i);
    if (m) {
      const s1 = nomorSurat(m[1]), s2 = nomorSurat(m[3]); if (!s1 || !s2 || s2 < s1) continue;
      const a = m[2] ? +m[2] : 1, b = m[4] ? +m[4] : SURAT[s2 - 1][1];
      if (ok(s1, a) && ok(s2, b) && idxAyat(s1, a) <= idxAyat(s2, b)) out.push([idxAyat(s1, a), idxAyat(s2, b)]);
      continue;
    }
    m = part.match(/^(.*?[a-z'’].*?)\s*\(\s*penuh\s*\)$/i);
    if (m) { const s = nomorSurat(m[1]); if (s) out.push([idxAyat(s, 1), idxAyat(s, SURAT[s - 1][1])]); continue; }
    m = part.match(/^(.*?[a-z'’].*?)\s*(?:ayat\s*)?(\d{1,3})\s*(?:[-–—]\s*(\d{1,3}))?$/i);
    if (m) { const s = nomorSurat(m[1]), a = +m[2], b = m[3] ? +m[3] : a; if (s && ok(s, a) && ok(s, b) && a <= b) out.push([idxAyat(s, a), idxAyat(s, b)]); }
  }
  return out;
}
/** Juz (1–30) yang seluruh ayatnya tercakup oleh kumpulan teks ziyadah. */
export function juzSelesaiDariZiyadah(teksList: string[]): number[] {
  const tanda = new Uint8Array(TOTAL_AYAT);
  for (const t of teksList) for (const [a, b] of rentangDariTeks(t)) tanda.fill(1, a, b + 1);
  const hasil: number[] = [];
  for (let j = 1; j <= 30; j++) { const [a, b] = rentangJuz(j); let penuh = true; for (let i = a; i <= b; i++) if (!tanda[i]) { penuh = false; break; } if (penuh) hasil.push(j); }
  return hasil;
}
