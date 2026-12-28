/* Tasmi' Musyrif/ah (18 Des 2026)
 * Musyrif/ah saling menyimak bacaan hafalan 1,5 juz (poin awal 50 tiap setengah juz). Materi mengikuti semester, lihat MATERI:
 * ganjil = Juz 30 + ½ awal Juz 29; genap = ½ akhir Juz 29 + Juz 1.
 * Penyimak dipilih sendiri di lapangan: setiap musyrif/ah dapat langsung menyimak & menilai rekan mana pun di kelompoknya
 * (musyrif putra / musyrifah putri, bukan diri sendiri); pimpinan dapat menilai siapa pun. (Revisi 18 Des: tanpa pengacakan.) Potongan: khafi 0,5 · jali 1 · lupa 3.
 * Skor = 150 − potongan (min 0); nilai skala 1–100 = skor ÷ 1,5. Nilai HANYA untuk pimpinan; penyimak & peserta hanya
 * melihat status "Nilai terkirim". Mengirim ulang menggantikan nilai sebelumnya (riwayat lengkap tetap di audit). */
import { q, tx } from "./db";
import * as U from "./util";

type User = { username: string; nama: string; role: string; musyrif_master: string };
const isPimpinan = (u: User) => u.role === "pimpinan" || u.role === "admin";
const POT = { khafi: 0.5, jali: 1, lupa: 3 } as const;
/** Materi per semester (28 Des 2026): selalu 1,5 juz = tiga bagian setengah juz, jadi poin awal & rumus nilai sama.
 *  Batas bagian = batas hizb: Juz 30 di Al-A'la, Juz 29 di Al-Jinn (72:1), Juz 1 di Al-Baqarah 75. Nomor halaman Mushaf Madinah 604 hal.
 *  Tasmi' dibaca bersambung tanpa soal, jadi tidak ada potongan "tidak lanjut" (revisi 18 Des). */
export const MATERI = {
  ganjil: { judul: "Semester ganjil", ringkas: "Juz 30 dan setengah awal Juz 29", bagian: [
    { juz: 30, label: "½ Juz 30 (awal) · hal. 582–591 · An-Naba' – Ath-Thariq" },
    { juz: 30, label: "½ Juz 30 (akhir) · hal. 591–604 · Al-A'la – An-Nas" },
    { juz: 29, label: "½ Juz 29 (awal) · hal. 562–571 · Al-Mulk – Nuh" },
  ] },
  genap: { judul: "Semester genap", ringkas: "setengah akhir Juz 29 dan Juz 1", bagian: [
    { juz: 29, label: "½ Juz 29 (akhir) · hal. 572–581 · Al-Jinn – Al-Mursalat" },
    { juz: 1, label: "½ Juz 1 (awal) · hal. 1–11 · Al-Fatihah – Al-Baqarah 74" },
    { juz: 1, label: "½ Juz 1 (akhir) · hal. 11–21 · Al-Baqarah 75–141" },
  ] },
} as const;
export type KunciMateri = keyof typeof MATERI;
/** Juli–Desember = ganjil, Januari–Juni = genap (tanggal WIB yyyy-mm-dd). */
export const semesterDari = (tgl: string): KunciMateri => (Number(tgl.slice(5, 7)) >= 7 ? "ganjil" : "genap");
/** Materi sebuah putaran: yang tersimpan; putaran lama tanpa materi memakai materi ganjil (satu-satunya materi saat itu). */
const materiPutaran = (p: any): KunciMateri => (p?.materi && p.materi in MATERI ? p.materi : p ? "ganjil" : semesterDari(U.todayWib()));
const materiInfo = (k: KunciMateri) => ({ kunci: k, judul: MATERI[k].judul, ringkas: MATERI[k].ringkas, bagian: MATERI[k].bagian });
export const POIN_AWAL = 150;
const kelompokDari = (nama: string) => (/^\s*usth/i.test(nama) ? "putri" : "putra");

async function audit(run: any, u: User, aksi: string, id: string, before: any, after: any) {
  await run("INSERT INTO audit (username, aksi, entitas, entitas_id, sebelum, sesudah) VALUES ($1,$2,'TasmiMusyrif',$3,$4,$5)",
    [u.username, aksi, id, before == null ? null : JSON.stringify(before), after == null ? null : JSON.stringify(after)]);
}
async function putaranAktif(): Promise<any | null> {
  return (await q("SELECT id, label, dibuat_pada, materi FROM tasmi_putaran WHERE aktif ORDER BY dibuat_pada DESC LIMIT 1"))[0] || null;
}
const pesertaRow = (r: any, lihatNilai: boolean) => ({
  id: r.id, peserta: r.peserta_username, peserta_nama: r.peserta_nama, kelompok: r.kelompok, penyimak: r.penyimak_username, penyimak_nama: r.penyimak_nama,
  status: r.status, dikirim_pada: r.dikirim_pada, jumlah_kirim: Number(r.jumlah_kirim) || 0,
  ...(lihatNilai ? { skor: r.skor == null ? null : Number(r.skor), nilai: r.nilai == null ? null : Number(r.nilai), rincian: r.rincian, catatan: r.catatan, dikirim_oleh: r.dikirim_oleh } : {}),
});

const labelBawaan = () => {
  const B = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const t = U.todayWib(); return `Tasmi' Musyrif/ah ${B[Number(t.slice(5, 7)) - 1]} ${t.slice(0, 4)}`;
};
/** Akun ber-peran musyrif yang bukan peserta tasmi' (pengajar musyrif; 19 Des 2026). Tetap boleh menyimak. */
const BUKAN_PESERTA = new Set(["rifqi"]);
async function musyrifAktif() {
  const a = await q("SELECT username, nama FROM akun WHERE role='musyrif' AND aktif='Y' ORDER BY nama");
  return a.filter((x: any) => !BUKAN_PESERTA.has(x.username)).map((x: any) => ({ username: x.username, nama: x.nama, kelompok: kelompokDari(x.nama) }));
}

/** Data halaman. Musyrif/ah: daftar rekan sekelompok + status (tanpa nilai). Pimpinan: semua musyrif/ah beserta nilai. */
export async function getTasmi(u: User) {
  const p = await putaranAktif();
  const kunci = materiPutaran(p), BAGIAN = MATERI[kunci].bagian;
  // Materi untuk putaran berikutnya, ditampilkan lebih awal supaya musyrif/ah sempat menyiapkan hafalan.
  const lain: KunciMateri = kunci === "ganjil" ? "genap" : "ganjil";
  const pim = isPimpinan(u);
  const daftar = await musyrifAktif();
  const rows = p ? await q("SELECT * FROM tasmi_musyrif WHERE putaran=$1", [p.id]) : [];
  const by = new Map(rows.map((r: any) => [r.peserta_username, r]));
  const sayaK = kelompokDari(u.nama || "");
  const peserta = daftar
    .filter((m: any) => m.username !== u.username && (pim || m.kelompok === sayaK))
    .map((m: any) => {
      const r: any = by.get(m.username);
      const st = r?.status === "terkirim" ? "terkirim" : r?.status === "draf" ? "draf" : "belum";
      const olehSaya = !!r && r.penyimak_username === u.username;
      const o: any = { peserta: m.username, peserta_nama: m.nama, kelompok: m.kelompok, status: st,
        dikirim_pada: r?.dikirim_pada || null, disimpan_pada: r?.disimpan_pada || null, penyimak_nama: r?.penyimak_nama || "", oleh_saya: olehSaya, jumlah_kirim: Number(r?.jumlah_kirim) || 0 };
      // Edit: penyimak terakhir (dan pimpinan) mendapat isian potongannya sendiri untuk dilanjutkan/diperbaiki — tanpa skor/nilai.
      if (r && (olehSaya || pim) && Array.isArray(r.rincian) && r.rincian.length === BAGIAN.length)
        Object.assign(o, { isian: r.rincian.map((b: any) => ({ khafi: Number(b.khafi) || 0, jali: Number(b.jali) || 0, lupa: Number(b.lupa) || 0 })), isian_catatan: r.catatan || "" });
      if (pim && r) Object.assign(o, { skor: r.skor == null ? null : Number(r.skor), nilai: r.nilai == null ? null : Number(r.nilai), rincian: r.rincian, catatan: r.catatan, dikirim_oleh: r.dikirim_oleh });
      return o;
    });
  const sr: any = by.get(u.username);
  return { pimpinan: pim, bagian: BAGIAN, materi: materiInfo(kunci), berikutnya: materiInfo(lain), poin_awal: POIN_AWAL, potongan: POT, putaran: p || { id: null, label: labelBawaan() }, kelompok: sayaK, peserta,
    saya: pim || BUKAN_PESERTA.has(u.username) ? null : { status: sr?.status === "terkirim" ? "terkirim" : sr?.status === "draf" ? "draf" : "belum", penyimak_nama: sr?.penyimak_nama || "", dikirim_pada: sr?.dikirim_pada || null } };
}

/** Pimpinan: mulai putaran baru (mis. ujian berikutnya). Nilai putaran lama tetap tersimpan, status semua kembali "belum".
 *  materi = "ganjil" | "genap"; bila kosong mengikuti semester pada hari itu. */
export async function buatPutaranTasmi(u: User, label: any, materi?: any) {
  if (!isPimpinan(u)) throw new Error("Hanya pimpinan yang dapat membuat putaran tasmi'.");
  if (materi != null && materi !== "" && !Object.keys(MATERI).includes(String(materi))) throw new Error("Materi tasmi' tidak dikenal.");
  const mt: KunciMateri = materi ? (String(materi) as KunciMateri) : semesterDari(U.todayWib());
  const lb = U.clip(U.safeText(label, 120), 120).trim() || labelBawaan();
  const id = U.uid();
  await tx(async (run) => {
    await run("UPDATE tasmi_putaran SET aktif=false WHERE aktif");
    await run("INSERT INTO tasmi_putaran (id, label, dibuat_oleh, materi) VALUES ($1,$2,$3,$4)", [id, lb, u.username, mt]);
    await audit(run, u, "BUAT_PUTARAN_TASMI", id, null, { label: lb, materi: mt });
  });
  return getTasmi(u);
}

/** Kirim nilai tasmi' untuk peserta (username) yang dipilih penyimak. Kirim ulang / edit (oleh siapa pun) = mengganti nilai sebelumnya.
 *  d.draf = true → "Simpan sementara": isian disimpan (status draf, belum dihitung terkirim) agar penilaian bisa dilanjutkan nanti. */
export async function kirimTasmi(u: User, peserta: any, d: any) {
  const un = U.clip(String(peserta ?? ""), 100);
  const a = (await q("SELECT username, nama FROM akun WHERE username=$1 AND role='musyrif' AND aktif='Y'", [un]))[0];
  if (!a) throw new Error("Musyrif/ah yang disimak tidak ditemukan.");
  if (BUKAN_PESERTA.has(a.username)) throw new Error("Akun ini bukan peserta tasmi' musyrif/ah.");
  if (a.username === u.username) throw new Error("Tidak dapat menilai diri sendiri.");
  const kel = kelompokDari(a.nama);
  if (!isPimpinan(u) && kel !== kelompokDari(u.nama || "")) throw new Error("Musyrif menyimak musyrif, musyrifah menyimak musyrifah.");
  const aktif = await putaranAktif(), kunci = materiPutaran(aktif), BAGIAN = MATERI[kunci].bagian;
  // Halaman yang dibuka sebelum putaran berganti masih memuat materi lama: tolak agar nilai tidak tercatat pada bacaan yang salah.
  if (d?.materi && d.materi !== kunci) throw new Error("Materi tasmi' sudah berganti. Muat ulang halaman lalu simak kembali.");
  const items = Array.isArray(d?.items) ? d.items : [];
  if (items.length !== BAGIAN.length) throw new Error("Rincian bacaan tidak lengkap.");
  const rincian = BAGIAN.map((b, i) => {
    const o: any = { label: b.label, juz: b.juz };
    for (const k of Object.keys(POT)) o[k] = U.requiredInt(items[i]?.[k] ?? 0, `${b.label} ${k}`, 0, 99);
    return o;
  });
  const pot = rincian.reduce((t, it) => t + (Object.keys(POT) as (keyof typeof POT)[]).reduce((x, k) => x + it[k] * POT[k], 0), 0);
  const skor = Math.max(0, Math.round((POIN_AWAL - pot) * 100) / 100);
  const nilai = Math.max(1, Math.round((skor / POIN_AWAL) * 1000) / 10);
  const catatan = U.safeText(d?.catatan, 600);
  const draf = d?.draf === true;
  let ulang = false;
  await tx(async (run) => {
    let p = (await run("SELECT id FROM tasmi_putaran WHERE aktif ORDER BY dibuat_pada DESC LIMIT 1"))[0];
    if (!p) { p = { id: U.uid() }; await run("INSERT INTO tasmi_putaran (id, label, dibuat_oleh, materi) VALUES ($1,$2,$3,$4)", [p.id, labelBawaan(), u.username, kunci]); }
    const lama = (await run("SELECT * FROM tasmi_musyrif WHERE putaran=$1 AND peserta_username=$2 FOR UPDATE", [p.id, a.username]))[0];
    ulang = lama?.status === "terkirim";
    if (draf) {
      if (ulang) throw new Error("Nilai sudah terkirim. Gunakan \"Simpan perubahan\" untuk mengganti nilainya.");
      await run(`INSERT INTO tasmi_musyrif (id, putaran, peserta_username, peserta_nama, kelompok, penyimak_username, penyimak_nama, status, rincian, skor, nilai, catatan, disimpan_pada, jumlah_kirim)
        VALUES ($1,$2,$3,$4,$5,$6,$7,'draf',$8,$9,$10,$11,now(),0)
        ON CONFLICT (putaran, peserta_username) DO UPDATE SET peserta_nama=EXCLUDED.peserta_nama, penyimak_username=EXCLUDED.penyimak_username, penyimak_nama=EXCLUDED.penyimak_nama,
          status='draf', rincian=EXCLUDED.rincian, skor=EXCLUDED.skor, nilai=EXCLUDED.nilai, catatan=EXCLUDED.catatan, disimpan_pada=now()`,
        [U.uid(), p.id, a.username, a.nama, kel, u.username, u.nama || u.username, JSON.stringify(rincian), skor, nilai, catatan]);
      await audit(run, u, "DRAF_TASMI", a.username, null, { putaran: p.id, peserta: a.username, skor, nilai, rincian });
      return;
    }
    await run(`INSERT INTO tasmi_musyrif (id, putaran, peserta_username, peserta_nama, kelompok, penyimak_username, penyimak_nama, status, rincian, skor, nilai, catatan, dikirim_oleh, dikirim_pada, jumlah_kirim)
      VALUES ($1,$2,$3,$4,$5,$6,$7,'terkirim',$8,$9,$10,$11,$6,now(),1)
      ON CONFLICT (putaran, peserta_username) DO UPDATE SET peserta_nama=EXCLUDED.peserta_nama, penyimak_username=EXCLUDED.penyimak_username, penyimak_nama=EXCLUDED.penyimak_nama,
        status='terkirim', rincian=EXCLUDED.rincian, skor=EXCLUDED.skor, nilai=EXCLUDED.nilai, catatan=EXCLUDED.catatan, dikirim_oleh=EXCLUDED.dikirim_oleh, dikirim_pada=now(), disimpan_pada=now(),
        jumlah_kirim=tasmi_musyrif.jumlah_kirim+1`,
      [U.uid(), p.id, a.username, a.nama, kel, u.username, u.nama || u.username, JSON.stringify(rincian), skor, nilai, catatan]);
    await audit(run, u, ulang ? "KIRIM_ULANG_TASMI" : "KIRIM_TASMI", a.username,
      ulang ? { skor: lama.skor, nilai: lama.nilai, rincian: lama.rincian, dikirim_oleh: lama.dikirim_oleh } : null, { putaran: p.id, peserta: a.username, skor, nilai, rincian });
  });
  return { ok: true, status: draf ? "draf" : "terkirim", ulang, ...(isPimpinan(u) ? { skor, nilai } : {}) };
}
