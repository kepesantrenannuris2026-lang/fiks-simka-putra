// Uji tanda juz otomatis dengan database lokal (data rekaan). Jalankan lewat ecosystem/tests/juz-otomatis.sh
import { handleRpc } from "../../apps/mutabaah/lib/rpc";
import * as C from "../../apps/mutabaah/lib/core";
import { q } from "../../apps/mutabaah/lib/db";
import * as U from "../../apps/mutabaah/lib/util";
let gagal = 0, lulus = 0;
const cek = (nama: string, a: any, b: any) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { lulus++; console.log("  ok  ", nama); } else { gagal++; console.log("  GAGAL", nama, "\n     dapat", x, "\n     harap", y); } };
await q("TRUNCATE santri, hafalan, setoran, setoran_harian, ujian_juz, audit, sync_queue, sesi, akun, keanggotaan_histori, meta");
await q("INSERT INTO akun (username,password,nama,role,musyrif_master) VALUES ('uji','uji','Ustadz Uji','musyrif','Ustadz Uji')");
const pn = U.periodeNow(), hari = U.todayWib();
const mundur = (n: number) => { let { tahun: t, bulan: b, pekan: p } = pn; while (n--) { p--; if (p < 1) { b--; if (b < 1) { b = 12; t--; } p = U.jumlahPekan(t, b); } } return { tahun: t, bulan: b, pekan: p }; };
const ym = (p: any) => `${p.tahun}-${String(p.bulan).padStart(2, "0")}`;
/** v = baris terverifikasi sampai 9 pekan lalu. */
async function santri(id: string, v: number | null, sel = "", uji = "", awal = 0) {
  await q("INSERT INTO santri (id,nama,unit,tingkat,halaqah,halaqah_key,musyrif) VALUES ($1,$2,'MA Ikhwan','10','HALAQAH 1','hq1','Ustadz Uji')", [id, "SANTRI " + id.toUpperCase()]);
  const b = mundur(9);
  await q("INSERT INTO hafalan (santri_id,santri_nama,baris_awal,baris_terverifikasi,terverifikasi_sampai_ym,terverifikasi_sampai_pekan,juz_selesai,juz_diuji) VALUES ($1,$1,$2,$3,$4,$5,$6,$7)", [id, awal, v, v == null ? "" : ym(b), v == null ? null : b.pekan, sel, uji]);
}
// Semua santri dibuat lebih dulu (daftar santri binaan disimpan sementara oleh server).
await santri("a", 300, "30", "30");
await santri("b", 600, "29,30", "29,30");
await santri("c", 1200, "29,30", "29,30");
await santri("d", 1500, "29,30");
await santri("e", 150);
await santri("f", 285);
await santri("g", 300, "30", "30");
await santri("h", null, "", "", 0);
await santri("i", null);
await santri("j", 840, "29,30");
const token: string = (await handleRpc({ fn: "login", args: ["uji", "uji"] }, "", () => {})).data.token;
const rpc = async (fn: string, ...args: any[]) => { const r = await handleRpc({ fn, args }, "Bearer " + token, () => {}); if (!r.ok) throw new Error(fn + ": " + r.error); return r.data; };
const setor = (p: any, id: string, ziyadah_surat: string, hal = 0) => rpc("saveSetoranBatch", p, [{ santri_id: id, hadir: 3, ziyadah_hal: hal, ziyadah_surat }]);
const tanda = async (id: string) => { const h = (await q("SELECT juz_selesai s, juz_diuji d FROM hafalan WHERE santri_id=$1", [id]))[0]; return [h.s, h.d]; };
const baru = (r: any) => r.juz_baru.map((x: any) => x.nama + ":" + x.juz.join());

console.log("Setoran pekanan");
cek("separuh Juz 29 belum ditandai", baru(await setor(mundur(3), "a", "Al-Mulk 1 s.d. Nuh 28", 10)), []);
cek("Juz 29 tuntas ditandai dan dikabarkan", baru(await setor(mundur(2), "a", "Al-Jinn 1 s.d. Al-Mursalat 50", 10)), ["SANTRI A:29"]);
cek("tersimpan hijau, yang biru tetap", await tanda("a"), ["29,30", "30"]);
cek("simpan ulang tidak mengabarkan lagi", baru(await setor(mundur(2), "a", "Al-Jinn 1 s.d. Al-Mursalat 50", 10)), []);

console.log("Catatan berlubang, dipastikan dari urutan dan total hafalan");
await setor(mundur(4), "b", "Al-Baqarah 1 – 29", 5);
cek("belum tuntas", await tanda("b"), ["29,30", "29,30"]);
cek("masuk Juz 2 → Juz 1 selesai", baru(await setor(mundur(1), "b", "Al-Baqarah 130 – 150", 17)), ["SANTRI B:1"]);
cek("Juz 1 dan 2 yang terlewat ikut terisi", baru(await setor(mundur(1), "c", "Al-Baqarah 253 – 260", 2)), ["SANTRI C:1,2"]);
cek("jumlah tanda tidak melebihi total hafalan", (await tanda("c"))[0], "1,2,29,30");
cek("posisi tidak cocok dengan total → tidak ditebak", baru(await setor(mundur(1), "d", "Al-Baqarah 30 – 40", 1)), []);
cek("kurang 1 halaman dari ujung juz → belum ditandai", baru(await setor(mundur(1), "j", "Al-Baqarah 117 – 137", 3)), []);
cek("sampai ujung juz → ditandai", baru(await setor(mundur(0), "j", "Al-Baqarah 138 – 141", 1)), ["SANTRI J:1"]);
cek("belum satu juz → kosong", baru(await setor(mundur(1), "e", "An-Naba' 1 – 40", 2)), []);
cek("hanya jumlah halaman: 1 juz pertama = Juz 30", baru(await setor(mundur(1), "f", "", 1)), ["SANTRI F:30"]);

console.log("Setoran harian");
await setor(mundur(2), "g", "Al-Mulk 1 s.d. Al-Muzzammil 20", 12);
const r = await rpc("saveSetoranHarian", hari, [{ santri_id: "g", hadir: 1, ziyadah_hal: 8, ziyadah_surat: "Al-Muddassir 1 s.d. Al-Mursalat 50" }], {});
cek("Juz 29 tuntas dari setoran harian", baru(r), ["SANTRI G:29"]);

console.log("Ujian kenaikan juz");
const soal = (lupa: number) => Array.from({ length: 5 }, (_, i) => ({ label: "Soal " + (i + 1), khafi: 0, jali: 0, lupa, tidak: 0 }));
const g1 = await rpc("saveUjianJuz", "a", { juz: 29, metode: "soal", items: soal(9), tanggal: hari });
cek("gagal ujian tetap hijau", [g1.lulus, ...(await tanda("a"))], [false, "29,30", "30"]);
const g2 = await rpc("saveUjianJuz", "a", { juz: 29, metode: "soal", items: soal(0), tanggal: hari });
cek("lulus ujian menjadi biru", [g2.lulus, ...(await tanda("a"))], [true, "29,30", "29,30"]);

console.log("Tanda yang sengaja dihapus musyrif");
await rpc("saveJuzHafalan", "b", [29, 30], [29, 30]);
cek("tidak muncul lagi saat simpan ulang", [baru(await setor(mundur(1), "b", "Al-Baqarah 130 – 151", 17)), (await tanda("b"))[0]], [[], "29,30"]);
cek("tidak muncul lagi saat verifikasi", [baru(await rpc("verifikasiHafalanBanyak", [{ id: "b" }])), (await tanda("b"))[0]], [[], "29,30"]);
await q("UPDATE audit SET waktu = waktu - interval '40 days' WHERE entitas='Hafalan' AND entitas_id='b' AND aksi='UPDATE_JUZ'");
cek("disetorkan lagi pekan berikutnya → ditandai lagi", baru(await setor(mundur(0), "b", "Al-Baqarah 135 – 155", 1)), ["SANTRI B:1"]);

console.log("Verifikasi dan hafalan awal");
cek("verifikasi 2 juz → Juz 29 dan 30", baru(await rpc("saveHafalanTerverifikasi", "h", 2, 0, 0, "", "")), ["SANTRI H:29,30"]);
cek("hafalan awal 1 juz → Juz 30", baru(await rpc("saveHafalanAwal", "i", 1, 3, 0, 0, "")), ["SANTRI I:30"]);

console.log("Rekap seluruh santri");
await q("UPDATE hafalan SET juz_selesai='30' WHERE santri_id='g'");
const coba = await C.rekapJuzZiyadahSemua({ kick: async () => {} } as any, "", 500, false);
cek("percobaan tidak menyimpan", [coba.baru.map((x: any) => x.santri_id + x.juz), (await tanda("g"))[0]], [["g29"], "30"]);
const sungguh = await C.rekapJuzZiyadahSemua({ kick: async () => {} } as any, "", 500);
cek("rekap mengisi", [sungguh.jumlah, sungguh.juz, (await tanda("g"))[0]], [1, 1, "29,30"]);
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
