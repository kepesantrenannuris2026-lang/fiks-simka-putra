// Mutabaah Yaumiyyah — Penilaian AKHLAK semester (9 Des 2026). Diisi sekali per semester oleh wali kamar (atau koordinator/pimpinan):
// 5 aspek × 4 indikator, skor 1–4; predikat aspek = jumlah skor (14–16 A · 11–13 B+ · 8–10 B · 4–7 C) — sama dengan Rapor Pesantren.
// Disimpan langsung ke rapor_pesantren.nilai (data.akhlak_skor & data.akhlak). Saat mengisi, catatan pelanggaran SIMKA santri
// ditampilkan sebagai bahan pertimbangan (indikator 4.2 & 4.3 terkait langsung dengan catatan pelanggaran).
import { shell, $, esc, icon, I, toast, apiOf, token, needLogin, loading, empty, sessionEnded, unitLabel } from '../../shared/ui';
import { AKHLAK, INDIKATOR_AKHLAK } from '../../rapor-pesantren/src/kurikulum';
import { hurufAkhlakJumlah, RUBRIK_AKHLAK } from '../../shared/skala';
import { APP, navGabungan, bottomOf, segmen } from './nav';

const IC_HATI = '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>';
const IC_PERINGATAN = '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4m0 3h.01"/>';
const api = apiOf('https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/');
const app = document.getElementById('app')!;
const now = new Date(Date.now() + 7 * 3600e3); // WIB
const y0 = now.getUTCFullYear() - (now.getUTCMonth() < 6 ? 1 : 0);
type Pel = { id: string; tanggal: string; jenis: string; kategori: string; poin: number; status: string; catatan: string; hukuman: string; pencatat: string; semester_ini: boolean };
type S = { id: string; nama: string; unit: string; tingkat: string; skor: Record<string, number>; akhlak: Record<string, string>; pelanggaran: Pel[]; updated_by?: string; updated_at?: string };
const st: any = { user: null, kamars: [], santri: [], kamarId: '', students: [] as S[], ta: `${y0}/${y0 + 1}`, sem: now.getUTCMonth() >= 6 ? 1 : 2, loading: false, err: '' };
try { const k = sessionStorage.getItem('yk-kamar'); if (k) st.kamarId = k; } catch {}

const VIEW = 'akhlak';
export const akhlak = { views: [VIEW], active: false, started: false, canLeave: () => { if (dlg.dirty && !confirm('Skor akhlak yang belum disimpan akan hilang. Lanjutkan?')) return false; $('#ya-modal')?.remove(); dlg.i = -1; dlg.dirty = false; return true; }, show: async (_v: string) => {} };
const kamar = () => st.kamars.find((k: any) => k.id === st.kamarId);
const peran = () => (st.user?.admin ? 'Pimpinan · semua kamar' : st.user?.koordinator?.length ? `Koordinator ${st.user.koordinator.map(unitLabel).join(', ')}` : 'Musyrif/ah');

// ---- perhitungan ----
const jumlah = (skor: Record<string, number>, k: string) => { const n = [1, 2, 3, 4].map((i) => skor[`${k}_${i}`]).filter((v) => typeof v === 'number'); return { jml: n.length === 4 ? n.reduce((a, b) => a + b, 0) : null, isi: n.length }; };
const lengkap = (s: { akhlak?: Record<string, string> }) => AKHLAK.every((a) => s.akhlak?.[a.k]);
const nAspek = (s: { akhlak?: Record<string, string> }) => AKHLAK.filter((a) => s.akhlak?.[a.k]).length;
const pelSem = (s: S) => s.pelanggaran.filter((p) => p.semester_ini);
const kat = (k: string) => (/berat/i.test(k) ? 'berat' : /sedang/i.test(k) ? 'sedang' : 'ringan');

function render() {
  if (!akhlak.active) return;
  app.innerHTML = shell({ app: APP, title: 'Penilaian akhlak', nav: navGabungan(), bottom: bottomOf(VIEW), active: VIEW, top: segmen(VIEW), user: st.user && { nama: st.user.nama, peran: peran() } }, body());
}
function periode() {
  const ys = [y0 + 1, y0, y0 - 1].map((y) => `${y}/${y + 1}`);
  return `<div class="yk-periode"><label class="ns-field"><span>Tahun ajaran</span><select data-ya="ta">${ys.map((t) => `<option ${t === st.ta ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="ns-field"><span>Semester</span><select data-ya="sem"><option value="1" ${st.sem === 1 ? 'selected' : ''}>1 (ganjil)</option><option value="2" ${st.sem === 2 ? 'selected' : ''}>2 (genap)</option></select></label></div>`;
}
function pilihKamar() {
  const per = new Map<string, { n: number; ok: number }>();
  for (const x of st.santri) { const t = per.get(x.kamar_id) || { n: 0, ok: 0 }; t.n++; if (AKHLAK.every((a) => (x.akhlak_isi || []).includes(a.k))) t.ok++; per.set(x.kamar_id, t); }
  const opt = (k: any) => { const t = per.get(k.id); return `<option value="${esc(k.id)}" ${k.id === st.kamarId ? 'selected' : ''}>${esc(k.nama)}${k.ampu ? ' (ampuan)' : ''} · ${unitLabel(`${k.unit} ${k.lingkungan === 'PUTRA' ? 'Ikhwan' : 'Akhwat'}`)} ${esc(k.tingkat)}${t ? ` · ${t.ok}/${t.n} lengkap` : ''}</option>`; };
  const ampu = st.kamars.filter((k: any) => k.ampu), lain = st.kamars.filter((k: any) => !k.ampu);
  return `<label class="ns-field yk-kamar"><span>Kamar</span><select data-ya="kamar"><option value="">Pilih kamar…</option>${ampu.length ? `<optgroup label="Kamar ampuan">${ampu.map(opt).join('')}</optgroup>` : ''}${lain.length ? `<optgroup label="${ampu.length ? 'Kamar lain (koordinasi)' : 'Kamar'}">${lain.map(opt).join('')}</optgroup>` : ''}</select></label>`;
}
function daftar() {
  if (!st.kamarId) return empty('Pilih kamar', 'Pilih kamar ampuan untuk menilai akhlak santri semester ini.');
  if (st.loading) return loading();
  if (!st.students.length) return empty('Belum ada santri di kamar ini.');
  const ok = st.students.filter(lengkap).length, n = st.students.length;
  const p = Math.round((ok / n) * 100);
  const kartu = st.students.map((s: S, i: number) => {
    const ps = pelSem(s), poin = ps.reduce((a, b) => a + (b.poin || 0), 0);
    const chip = AKHLAK.map((a) => { const h = s.akhlak?.[a.k]; const j = jumlah(s.skor || {}, a.k); return `<span class="ya-chip${h ? ' on' : j.isi ? ' sebagian' : ''}" title="${esc(a.id)}${h ? `: ${h}` : j.isi ? `: ${j.isi}/4 indikator` : ': belum dinilai'}"><small>${esc(a.id.replace(/^Adab /, '').split(' ')[0])}</small><b>${esc(h || (j.isi ? `${j.isi}/4` : '–'))}</b></span>`; }).join('');
    const pel = ps.length ? `<span class="ya-pel ${ps.some((x) => kat(x.kategori) !== 'ringan') ? 'berat' : ''}">${icon(IC_PERINGATAN, 14)}${ps.length} pelanggaran · ${poin} poin</span>` : `<span class="ya-pel nihil">${icon(I.check, 14)}Tidak ada pelanggaran SIMKA semester ini</span>`;
    return `<button type="button" class="ya-card${lengkap(s) ? ' ok' : ''}" data-ya="buka" data-i="${i}"><span class="ya-card-top"><b>${esc(s.nama)}</b><small>Kelas ${esc(s.tingkat)} · ${lengkap(s) ? 'lengkap ✓' : `${nAspek(s)}/5 aspek`}</small></span><span class="ya-chips">${chip}</span>${pel}</button>`;
  }).join('');
  const k = kamar();
  return `${k && !k.ampu ? `<p class="yk-note">${icon(IC_HATI, 16)}<span>Kamar ${esc(k.nama)} diampu ${esc(k.wali_nama || '–')}. Anda menilai sebagai koordinator/pimpinan.</span></p>` : ''}
  <section class="ns-card ya-ring"><div><b>${ok}/${n} santri lengkap</b><small>${n - ok ? `${n - ok} santri belum lengkap kelima aspeknya` : 'Semua santri kamar ini sudah dinilai ✓'}</small></div><span class="yk-meter${p === 100 ? ' penuh' : ''}" aria-hidden="true"><i style="width:${p}%"></i></span></section>
  <div class="ya-list">${kartu}</div>
  <details class="rp-legend ya-legend"><summary>Rubrik penilaian akhlak</summary><table><thead><tr><th>Skor</th><th>Pedoman (per indikator)</th><th>Nilai aspek</th><th>Jumlah 4 indikator</th></tr></thead><tbody>${RUBRIK_AKHLAK.map((r) => `<tr><td>${r.skor}</td><td>${r.pedoman}</td><td><b>${r.huruf}</b> ${r.label}</td><td>${r.jumlah}</td></tr>`).join('')}</tbody></table></details>`;
}
function body() {
  if (!st.user) return st.err ? empty('Gagal memuat.', st.err, '<button class="ns-btn" data-ya="ulang">Coba lagi</button>') : loading();
  if (!st.kamars.length) return empty('Tidak ada kamar untuk dinilai.', 'Penilaian akhlak diisi oleh wali kamar ampuan, koordinator unit, atau pimpinan.');
  return `<section class="ns-hero anim-rise"><div><p class="ns-eyebrow">Semester ${st.sem} · ${esc(st.ta)} · sekali per semester</p><h2>Penilaian akhlak</h2><p>Beri skor 1–4 pada keempat indikator setiap aspek. Predikat dihitung otomatis dan langsung masuk ke Rapor Pesantren bagian B · Akhlak. Catatan pelanggaran SIMKA ditampilkan sebagai bahan pertimbangan.</p></div></section>
  <section class="ns-card yk-pilih">${periode()}${pilihKamar()}</section>${daftar()}`;
}

// ---- dialog penilaian satu santri ----
const dlg: { i: number; skor: Record<string, number>; awal: Record<string, number>; dirty: boolean; saving: boolean } = { i: -1, skor: {}, awal: {}, dirty: false, saving: false };
function simkaPanel(s: S) {
  const ps = pelSem(s), lalu = s.pelanggaran.filter((p) => !p.semester_ini);
  const baris = (p: Pel) => `<li class="ya-pl ${kat(p.kategori)}"><div><b>${esc(p.jenis)}</b><small>${esc(new Date(p.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))}${p.kategori ? ` · ${esc(p.kategori)}` : ''} · ${p.poin} poin${p.status ? ` · ${esc(p.status)}` : ''}${p.pencatat ? ` · dicatat ${esc(p.pencatat)}` : ''}</small>${p.catatan ? `<p>${esc(p.catatan)}</p>` : ''}${p.hukuman ? `<p class="ya-huk">Konsekuensi: ${esc(p.hukuman)}</p>` : ''}</div></li>`;
  const poin = ps.reduce((a, b) => a + (b.poin || 0), 0);
  const ring = ps.length ? `${ps.length} pelanggaran · ${poin} poin${ps.some((p) => kat(p.kategori) === 'berat') ? ' · ada kategori berat' : ps.some((p) => kat(p.kategori) === 'sedang') ? ' · ada kategori sedang' : ''}` : 'Tidak ada pelanggaran tercatat semester ini';
  return `<section class="ya-simka${ps.length ? ' ada' : ''}"><header>${icon(ps.length ? IC_PERINGATAN : I.check, 18)}<div><b>Catatan pelanggaran SIMKA</b><small>${esc(ring)}</small></div></header>
    ${ps.length ? `<ul>${ps.map(baris).join('')}</ul>` : ''}
    ${lalu.length ? `<details><summary>${lalu.length} pelanggaran sebelum semester ini</summary><ul>${lalu.map(baris).join('')}</ul></details>` : ''}
    <p class="ya-simka-ket">Pertimbangkan terutama untuk aspek <b>Ketertiban dan Kedisiplinan</b> (indikator 4.2: tidak melakukan pelanggaran sedang–berat atau ringan berulang). Data dicocokkan dari nama dan unit santri di SIMKA.</p></section>`;
}
function dlgIsi(s: S) {
  const aspek = AKHLAK.map((a, ai) => {
    const j = jumlah(dlg.skor, a.k);
    return `<fieldset class="ya-asp"><legend><span>${ai + 1}. ${esc(a.id)} <small lang="ar" dir="rtl">${a.ar}</small></span><b class="ya-jml${j.jml != null ? ' ok' : j.isi ? ' kurang' : ''}">${j.jml != null ? `${j.jml} → ${hurufAkhlakJumlah(j.jml)}` : j.isi ? `${j.isi}/4 indikator` : 'belum dinilai'}</b></legend>
    ${INDIKATOR_AKHLAK[a.k].map((t, i) => { const key = `${a.k}_${i + 1}`; return `<div class="ya-ind"><p><small>${ai + 1}.${i + 1}</small> ${esc(t)}</p><span class="ya-skor" role="group" aria-label="Skor indikator ${ai + 1}.${i + 1}">${[4, 3, 2, 1].map((n) => `<button type="button" data-k="${key}" data-n="${n}" class="${dlg.skor[key] === n ? 'on' : ''}" aria-pressed="${dlg.skor[key] === n}">${n}</button>`).join('')}<button type="button" data-k="${key}" data-n="0" class="kosong${dlg.skor[key] == null ? ' on' : ''}" title="Kosongkan" aria-label="Kosongkan">–</button></span></div>`; }).join('')}</fieldset>`;
  }).join('');
  const isi4 = (k: string) => [1, 2, 3, 4].every((i) => dlg.skor[`${k}_${i}`]);
  const semua = AKHLAK.every((a) => isi4(a.k));
  const n = st.students.length;
  return `<div class="ns-modal-box ya-box"><header><div><small>Penilaian akhlak · ${dlg.i + 1}/${n} · Kelas ${esc(s.tingkat)}</small><h2>${esc(s.nama)}</h2></div><button class="ns-icon" data-d="tutup" aria-label="Tutup">${icon(I.x)}</button></header>
  <div class="ns-modal-body">${simkaPanel(s)}
    <div class="ya-isi-semua"><span>Isi semua indikator yang kosong dengan</span>${[4, 3, 2, 1].map((x) => `<button type="button" data-d="isi" data-n="${x}">${x}</button>`).join('')}</div>
    ${aspek}${s.updated_by ? `<p class="ns-muted ya-upd">Terakhir diubah ${esc(s.updated_by)}${s.updated_at ? ` · ${esc(new Date(s.updated_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}` : ''}</p>` : ''}</div>
  <footer><small>${semua ? 'Kelima aspek lengkap.' : 'Aspek yang keempat indikatornya belum lengkap belum mendapat predikat.'}</small><span style="flex:1"></span>
    <button class="ns-btn" data-d="prev" ${dlg.i ? '' : 'disabled'}>${icon(I.back, 16)}Sebelumnya</button>
    <button class="ns-btn primary" data-d="simpan" ${dlg.saving ? 'disabled' : ''}>${dlg.saving ? 'Menyimpan…' : dlg.i < n - 1 ? 'Simpan & berikutnya' : 'Simpan'}</button></footer></div>`;
}
function bukaDialog(i: number) {
  const s: S = st.students[i]; if (!s) return;
  dlg.i = i; dlg.skor = { ...(s.skor || {}) }; dlg.awal = { ...(s.skor || {}) }; dlg.dirty = false; dlg.saving = false;
  let m = $('#ya-modal');
  if (!m) { m = document.createElement('div'); m.id = 'ya-modal'; m.className = 'ns-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.append(m); m.addEventListener('click', klikDialog); m.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); }); }
  m.setAttribute('aria-label', `Penilaian akhlak ${s.nama}`);
  gambar(true);
}
function gambar(atas = false) {
  const m = $('#ya-modal'); const s = st.students[dlg.i]; if (!m || !s) return;
  const b = m.querySelector('.ns-modal-body') as HTMLElement | null; const y = b?.scrollTop || 0;
  m.innerHTML = dlgIsi(s);
  const nb = m.querySelector('.ns-modal-body') as HTMLElement | null; if (nb) nb.scrollTop = atas ? 0 : y;
  if (atas) (m.querySelector('[data-d="tutup"]') as HTMLElement)?.focus();
}
function tutup(paksa = false) {
  if (!paksa && dlg.dirty && !confirm('Skor yang belum disimpan akan hilang. Tutup?')) return;
  $('#ya-modal')?.remove(); dlg.i = -1; dlg.dirty = false; render();
}
async function simpan(lanjut: boolean) {
  const s: S = st.students[dlg.i]; if (!s || dlg.saving) return;
  const ubah: Record<string, number | null> = {};
  for (const k of new Set([...Object.keys(dlg.awal), ...Object.keys(dlg.skor)])) if (dlg.awal[k] !== dlg.skor[k]) ubah[k] = dlg.skor[k] ?? null;
  const pindah = () => { if (lanjut && dlg.i < st.students.length - 1) bukaDialog(dlg.i + 1); else tutup(true); };
  if (!Object.keys(ubah).length) return pindah();
  const kurang = AKHLAK.filter((a) => { const j = jumlah(dlg.skor, a.k); return j.isi && j.isi < 4; }).map((a) => a.id);
  dlg.saving = true; gambar();
  try {
    const r = await api('yaum-akhlak-save', { ta: st.ta, sem: st.sem, items: [{ santri_id: s.id, skor: ubah }] });
    const sv = r.saved?.[0]; if (sv) { s.skor = sv.skor || {}; s.akhlak = sv.akhlak || {}; s.updated_by = sv.updated_by; s.updated_at = sv.updated_at; }
    const x = st.santri.find((y: any) => y.id === s.id); if (x) x.akhlak_isi = Object.keys(s.akhlak || {});
    dlg.saving = false; dlg.dirty = false;
    toast(kurang.length ? `Tersimpan. ${kurang.join(', ')} belum berpredikat: lengkapi keempat indikatornya.` : `Akhlak ${s.nama} tersimpan ke rapor.`, kurang.length ? 'err' : 'ok');
    pindah();
  } catch (e: any) {
    dlg.saving = false; gambar();
    if (e.status === 401) sessionEnded(); toast(e.message, 'err');
  }
}
function klikDialog(e: Event) {
  const m = $('#ya-modal')!;
  if (e.target === m) return tutup();
  const t = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (!t) return;
  if (t.dataset.k) { const n = Number(t.dataset.n); if (n) dlg.skor[t.dataset.k] = n; else delete dlg.skor[t.dataset.k]; dlg.dirty = true; return gambar(); }
  const d = t.dataset.d;
  if (d === 'tutup') return tutup();
  if (d === 'isi') { const n = Number(t.dataset.n); for (const a of AKHLAK) for (let i = 1; i <= 4; i++) dlg.skor[`${a.k}_${i}`] ??= n; dlg.dirty = true; return gambar(); }
  if (d === 'simpan') return void simpan(true);
  if (d === 'prev') { if (dlg.dirty && !confirm('Skor santri ini belum disimpan. Pindah tanpa menyimpan?')) return; bukaDialog(dlg.i - 1); }
}

// ---- data ----
async function muatDaftar() {
  try {
    const r = await api('yaum-akhlak-kamar', { ta: st.ta, sem: st.sem });
    st.user = r.user; st.kamars = r.kamars || []; st.santri = r.santri || []; st.err = '';
    if (!kamar()) st.kamarId = (st.kamars.find((k: any) => k.ampu) || (st.kamars.length === 1 ? st.kamars[0] : null))?.id || '';
  } catch (e: any) { st.err = e.message; if (e.status === 401) sessionEnded(); }
}
async function muatKamar() {
  if (!st.kamarId) { st.students = []; render(); return; }
  st.loading = true; render();
  try { st.students = (await api('yaum-akhlak-load', { ta: st.ta, sem: st.sem, kamar: st.kamarId })).students; }
  catch (e: any) { st.students = []; toast(e.message, 'err'); if (e.status === 401) sessionEnded(); }
  finally { st.loading = false; render(); }
}
akhlak.show = async () => {
  if (!token()) { app.innerHTML = shell({ app: APP, title: APP, nav: [], active: '' }, needLogin(APP)); return; }
  if (!akhlak.started || st.err) { akhlak.started = true; render(); await muatDaftar(); if (st.kamarId) return muatKamar(); }
  render(); ($('#main') as HTMLElement)?.focus();
};
document.addEventListener('change', (e) => {
  if (!akhlak.active) return;
  const t = e.target as HTMLSelectElement; const k = t.dataset?.ya;
  if (k === 'kamar') { st.kamarId = t.value; try { sessionStorage.setItem('yk-kamar', st.kamarId); } catch {} void muatKamar(); }
  if (k === 'ta' || k === 'sem') { if (k === 'ta') st.ta = t.value; else st.sem = Number(t.value); st.students = []; void muatDaftar().then(muatKamar); }
});
document.addEventListener('click', (e) => {
  if (!akhlak.active) return;
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ya]'); if (!b || b.tagName === 'SELECT') return;
  if (b.dataset.ya === 'buka') bukaDialog(Number(b.dataset.i));
  if (b.dataset.ya === 'ulang') { st.err = ''; akhlak.started = false; void akhlak.show(VIEW); }
});
