/* Tasmi' Musyrif/ah (18 Des 2026)
 * Musyrif/ah saling menyimak bacaan hafalan 1,5 juz: Juz 30 (poin awal 100) + setengah awal Juz 29 (poin awal 50).
 * Pasangan diacak per kelompok (musyrif putra / musyrifah putri), tidak pernah menyimak diri sendiri; setiap orang
 * menyimak satu orang dan disimak satu orang. Potongan sama dengan ujian santri: khafi 0,5 · jali 1 · lupa 3 · tidak lanjut 10.
 * Skor = 150 − potongan (min 0); nilai skala 1–100 = skor ÷ 1,5. Nilai HANYA untuk pimpinan; penyimak & peserta hanya
 * melihat status "Nilai terkirim". Mengirim ulang menggantikan nilai sebelumnya (riwayat lengkap tetap di audit). */
import { q, tx } from "./db";
import * as U from "./util";

type User = { username: string; nama: string; role: string; musyrif_master: string };
const isPimpinan = (u: User) => u.role === "pimpinan" || u.role === "admin";
const POT = { khafi: 0.5, jali: 1, lupa: 3, tidak: 10 } as const;
/** Bagian bacaan: Juz 30 dibagi per ±5 halaman (582–604), setengah awal Juz 29 (562–571: Al-Mulk – Nuh). */
export const BAGIAN = [
  { juz: 30, label: "Juz 30 · hal. 582–586 · An-Naba' – At-Takwir" },
  { juz: 30, label: "Juz 30 · hal. 587–591 · Al-Infithar – Al-A'la 15" },
  { juz: 30, label: "Juz 30 · hal. 592–596 · Al-A'la 16 – Al-Insyirah" },
  { juz: 30, label: "Juz 30 · hal. 597–600 · At-Tin – At-Takatsur" },
  { juz: 30, label: "Juz 30 · hal. 601–604 · Al-'Ashr – An-Nas" },
  { juz: 29, label: "½ Juz 29 · hal. 562–566 · Al-Mulk – Al-Haqqah 8" },
  { juz: 29, label: "½ Juz 29 · hal. 567–571 · Al-Haqqah 9 – Nuh" },
];
export const POIN_AWAL = 150;
const kelompokDari = (nama: string) => (/^\s*usth/i.test(nama) ? "putri" : "putra");

async function audit(run: any, u: User, aksi: string, id: string, before: any, after: any) {
  await run("INSERT INTO audit (username, aksi, entitas, entitas_id, sebelum, sesudah) VALUES ($1,$2,'TasmiMusyrif',$3,$4,$5)",
    [u.username, aksi, id, before == null ? null : JSON.stringify(before), after == null ? null : JSON.stringify(after)]);
}
async function putaranAktif(): Promise<any | null> {
  return (await q("SELECT id, label, dibuat_pada FROM tasmi_putaran WHERE aktif ORDER BY dibuat_pada DESC LIMIT 1"))[0] || null;
}
function acak<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const r = new Uint32Array(1); (globalThis.crypto as any).getRandomValues(r); const j = r[0] % (i + 1); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const pesertaRow = (r: any, lihatNilai: boolean) => ({
  id: r.id, peserta: r.peserta_username, peserta_nama: r.peserta_nama, kelompok: r.kelompok, penyimak: r.penyimak_username, penyimak_nama: r.penyimak_nama,
  status: r.status, dikirim_pada: r.dikirim_pada, jumlah_kirim: Number(r.jumlah_kirim) || 0,
  ...(lihatNilai ? { skor: r.skor == null ? null : Number(r.skor), nilai: r.nilai == null ? null : Number(r.nilai), rincian: r.rincian, catatan: r.catatan, dikirim_oleh: r.dikirim_oleh } : {}),
});

/** Data halaman: musyrif/ah → tugas menyimak & status dirinya (tanpa nilai); pimpinan → semua peserta beserta nilai. */
export async function getTasmi(u: User) {
  const p = await putaranAktif();
  const pim = isPimpinan(u);
  const base = { pimpinan: pim, bagian: BAGIAN, poin_awal: POIN_AWAL, potongan: POT, putaran: p };
  if (!p) return { ...base, tugas: [], saya: null, semua: pim ? [] : undefined };
  const rows = await q("SELECT * FROM tasmi_musyrif WHERE putaran=$1 ORDER BY kelompok, peserta_nama", [p.id]);
  if (pim) {
    const akun = await q("SELECT username, nama FROM akun WHERE role='musyrif' AND aktif='Y' ORDER BY nama");
    return { ...base, semua: rows.map((r: any) => pesertaRow(r, true)), musyrif: akun.map((a: any) => ({ username: a.username, nama: a.nama, kelompok: kelompokDari(a.nama) })),
      tugas: rows.filter((r: any) => r.penyimak_username === u.username).map((r: any) => pesertaRow(r, false)), saya: null };
  }
  const saya = rows.find((r: any) => r.peserta_username === u.username);
  return { ...base, tugas: rows.filter((r: any) => r.penyimak_username === u.username).map((r: any) => pesertaRow(r, false)),
    saya: saya ? { penyimak_nama: saya.penyimak_nama, status: saya.status, dikirim_pada: saya.dikirim_pada } : null };
}

/** Pimpinan: buat putaran baru & acak pasangan (putra dan putri terpisah). */
export async function buatPutaranTasmi(u: User, label: any) {
  if (!isPimpinan(u)) throw new Error("Hanya pimpinan yang dapat membuat putaran tasmi'.");
  const lb = U.clip(U.safeText(label, 120), 120).trim() || `Tasmi' Musyrif/ah ${U.todayWib()}`;
  const akun = await q("SELECT username, nama FROM akun WHERE role='musyrif' AND aktif='Y'");
  if (akun.length < 2) throw new Error("Musyrif/ah aktif kurang dari dua.");
  const id = U.uid();
  const baris: any[] = [];
  for (const k of ["putra", "putri"]) {
    const g = acak(akun.filter((a: any) => kelompokDari(a.nama) === k));
    g.forEach((a: any, i: number) => {
      const s = g.length > 1 ? g[(i + 1) % g.length] : null;
      baris.push({ id: U.uid(), putaran: id, peserta_username: a.username, peserta_nama: a.nama, kelompok: k, penyimak_username: s?.username || "", penyimak_nama: s?.nama || "" });
    });
  }
  await tx(async (run) => {
    await run("UPDATE tasmi_putaran SET aktif=false WHERE aktif");
    await run("INSERT INTO tasmi_putaran (id, label, dibuat_oleh) VALUES ($1,$2,$3)", [id, lb, u.username]);
    for (const b of baris)
      await run("INSERT INTO tasmi_musyrif (id, putaran, peserta_username, peserta_nama, kelompok, penyimak_username, penyimak_nama) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [b.id, b.putaran, b.peserta_username, b.peserta_nama, b.kelompok, b.penyimak_username, b.penyimak_nama]);
    await audit(run, u, "BUAT_PUTARAN_TASMI", id, null, { label: lb, peserta: baris.length });
  });
  return getTasmi(u);
}

/** Pimpinan: acak ulang pasangan yang nilainya belum terkirim (yang sudah terkirim tidak diubah). */
export async function acakUlangTasmi(u: User) {
  if (!isPimpinan(u)) throw new Error("Hanya pimpinan yang dapat mengacak pasangan.");
  const p = await putaranAktif(); if (!p) throw new Error("Belum ada putaran tasmi'.");
  const rows = await q("SELECT * FROM tasmi_musyrif WHERE putaran=$1", [p.id]);
  await tx(async (run) => {
    for (const k of ["putra", "putri"]) {
      const g = rows.filter((r: any) => r.kelompok === k);
      const belum = acak(g.filter((r: any) => r.status !== "terkirim"));
      // Penyimak yang tersedia: semua anggota kelompok yang belum menjadi penyimak peserta terkirim.
      const terpakai = new Set(g.filter((r: any) => r.status === "terkirim").map((r: any) => r.penyimak_username));
      let calon = acak(g.map((r: any) => ({ u: r.peserta_username, n: r.peserta_nama })).filter((x) => !terpakai.has(x.u)));
      for (const r of belum) {
        let i = calon.findIndex((c) => c.u !== r.peserta_username);
        if (i < 0) i = 0;
        const c = calon.splice(i, 1)[0];
        const s = c && c.u !== r.peserta_username ? c : null;
        await run("UPDATE tasmi_musyrif SET penyimak_username=$2, penyimak_nama=$3 WHERE id=$1", [r.id, s?.u || "", s?.n || ""]);
      }
    }
    await audit(run, u, "ACAK_ULANG_TASMI", p.id, null, { belum: rows.filter((r: any) => r.status !== "terkirim").length });
  });
  return getTasmi(u);
}

/** Pimpinan: tetapkan penyimak satu peserta secara manual (sesama kelompok, bukan diri sendiri). */
export async function aturPenyimakTasmi(u: User, id: any, penyimak: any) {
  if (!isPimpinan(u)) throw new Error("Hanya pimpinan yang dapat mengatur penyimak.");
  const r = (await q("SELECT * FROM tasmi_musyrif WHERE id=$1", [U.clip(String(id ?? ""), 80)]))[0];
  if (!r) throw new Error("Peserta tidak ditemukan.");
  const un = U.clip(String(penyimak ?? ""), 100);
  const a = un ? (await q("SELECT username, nama FROM akun WHERE username=$1 AND role='musyrif' AND aktif='Y'", [un]))[0] : null;
  if (un && !a) throw new Error("Penyimak tidak ditemukan.");
  if (a && a.username === r.peserta_username) throw new Error("Peserta tidak boleh menyimak dirinya sendiri.");
  if (a && kelompokDari(a.nama) !== r.kelompok) throw new Error("Penyimak harus dari kelompok yang sama (musyrif dengan musyrif, musyrifah dengan musyrifah).");
  await tx(async (run) => {
    await run("UPDATE tasmi_musyrif SET penyimak_username=$2, penyimak_nama=$3 WHERE id=$1", [r.id, a?.username || "", a?.nama || ""]);
    await audit(run, u, "ATUR_PENYIMAK_TASMI", r.id, { penyimak: r.penyimak_username }, { penyimak: a?.username || "" });
  });
  return getTasmi(u);
}

/** Kirim nilai tasmi' (penyimak yang ditugaskan atau pimpinan). Kirim ulang = mengganti nilai sebelumnya. */
export async function kirimTasmi(u: User, id: any, d: any) {
  const r = (await q("SELECT * FROM tasmi_musyrif WHERE id=$1", [U.clip(String(id ?? ""), 80)]))[0];
  if (!r) throw new Error("Peserta tidak ditemukan.");
  const p = await putaranAktif();
  if (!p || p.id !== r.putaran) throw new Error("Putaran tasmi' ini sudah ditutup.");
  if (!isPimpinan(u) && r.penyimak_username !== u.username) throw new Error("Anda bukan penyimak peserta ini.");
  if (r.peserta_username === u.username) throw new Error("Tidak dapat menilai diri sendiri.");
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
  await tx(async (run) => {
    await run(`UPDATE tasmi_musyrif SET status='terkirim', rincian=$2, skor=$3, nilai=$4, catatan=$5, dikirim_oleh=$6, dikirim_pada=now(), jumlah_kirim=jumlah_kirim+1 WHERE id=$1`,
      [r.id, JSON.stringify(rincian), skor, nilai, catatan, u.username]);
    await audit(run, u, r.status === "terkirim" ? "KIRIM_ULANG_TASMI" : "KIRIM_TASMI", r.id,
      r.status === "terkirim" ? { skor: r.skor, nilai: r.nilai, rincian: r.rincian, dikirim_oleh: r.dikirim_oleh } : null, { peserta: r.peserta_username, skor, nilai, rincian });
  });
  return { ok: true, status: "terkirim", ulang: r.status === "terkirim", ...(isPimpinan(u) ? { skor, nilai } : {}) };
}
