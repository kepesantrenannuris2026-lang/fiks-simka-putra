// Mutabaah Yaumiyyah — 8 ibadah sesuai aspek Ibadah Rapor Pesantren, diisi PER BULAN (jumlah pelaksanaan sebulan).
// Data di yaumiyyah.bulanan; isian harian lama sudah dikonversi. Target & rincian predikat dihitung otomatis per bulan.
import { activities, monthlyReport, semesterReport, semesterMonths, todayWIB, MonthEntry, monthTarget, monthMax, kategori, scoreOf, grade, hadir, daysInMonth, targetLabel, SKALA, gugurHaid, skalaTeks, setLibur, hariLibur, MIN_BULAN } from '../../../src/yaumiyyah/model';
import { shell, $, $$, esc, icon, I, toast, apiOf, token, needLogin, loading, empty, sessionEnded, unitLabel } from '../../shared/ui';
import { APP, navGabungan, bottomOf, bersama, segmen, jembatan } from './nav';

const api = apiOf('https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/');
const today = todayWIB(), thisMonth = today.slice(0, 7);
const st: any = { user: null, students: [], sid: '', view: 'isian', month: thisMonth, period: 'month', year: Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 7 ? 1 : 0), sem: Number(today.slice(5, 7)) >= 7 ? 1 : 2, entries: [] as MonthEntry[], draft: null as MonthEntry | null, dirty: false, busy: false, loading: true, logo: '', rincian: false };
try { st.imode = localStorage.getItem('yw-imode') || ''; st.fokus = sessionStorage.getItem('yw-fokus') || 'jamaah'; } catch { st.imode = ''; st.fokus = 'jamaah'; }
try { st.rmode = sessionStorage.getItem('yw-rmode') || 'kamar'; st.kamarId = sessionStorage.getItem('yw-kamar') || ''; } catch { st.rmode = 'kamar'; }
const app = document.getElementById('app')!;
const fresh = (month: string): MonthEntry => ({ month, values: {}, izin: 0, note: '' });
const student = () => st.students.find((s: any) => s.id === st.sid);
/** Santri akhwat: isian hari haid ditampilkan (target shalat, dzikir ba'da shalat, dan tilawah dikurangi). */
const akhwat = () => /akhwat|putri/i.test(String(student()?.unit || ''));
const months = () => (st.view !== 'isian' && st.period === 'semester' ? semesterMonths(st.year, st.sem) : [st.month]);
const monthLabel = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const peran = () => (st.user?.admin ? 'Pimpinan · semua santri' : st.user?.koordinator?.length ? `Koordinator ${st.user.koordinator.map(unitLabel).join(', ')}` : 'Musyrif/ah');
const predClass = (p: string) => (p === 'A' ? 'a' : p === 'B+' ? 'bp' : p === 'B' ? 'b' : p === 'C' ? 'c' : 'none');
const fmt = (n: number | null | undefined, d = 1) => (n == null ? '–' : n.toFixed(d).replace('.', ','));

// Modul Yaumiyyah di dalam aplikasi gabungan: aktif hanya saat menu Yaumiyyah dibuka (lihat gabung.ts).
export const yaum = { views: ['isian', 'rekap'], active: false, started: false, canLeave: () => leave(), show: async (_v: string) => {} };
function render() {
  if (!yaum.active) return;
  const title = { isian: 'Isian bulanan', rekap: 'Rekap ibadah' }[st.view as string] || '';
  app.innerHTML = shell({ app: APP, title, nav: navGabungan(), bottom: bottomOf(st.view), active: st.view, top: segmen(st.view), user: st.user && { nama: st.user.nama, peran: peran() } }, body());
}
// Pilih santri: satu kolom yang bisa diketik; daftar nama yang cocok muncul di bawahnya (tanpa kolom "Cari santri" terpisah).
const sLabel = (x: any) => `${x.nama} · ${x.kelas} · ${unitLabel(x.unit)}${x.kamar ? ' · ' + x.kamar : ''}`;
function picker() {
  const s = student();
  return `<section class="ns-card yw-pick"><div class="ns-field yw-combo"><label for="yw-santri">Santri</label>
    <input id="yw-santri" type="text" data-act="sq" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="yw-opts" autocomplete="off" spellcheck="false" value="${esc(s?.nama || '')}" placeholder="Ketik nama santri">
    <div id="yw-opts" class="yw-opts" role="listbox" hidden></div></div>
    ${s ? `<p class="ns-muted yw-who">${esc(unitLabel(s.unit))} · Kelas ${esc(s.kelas)}${s.kamar ? ` · Kamar ${esc(s.kamar)}` : ' · Belum masuk kamar'}${s.wali ? ` · Wali kamar: ${esc(s.wali)}` : ''}</p>${skorBaris()}
    <div class="yg-link"><span class="yg-link-ic">${icon(I.award, 18)}</span><div class="yg-link-tx"><b>Ujian praktik ibadah</b>${jembatan.ringkasUjian?.(s.id) || '<small>Lihat nilai subujian santri ini</small>'}</div><a href="#peserta" data-nav="peserta" data-ujian-santri="${esc(s.id)}" data-nama="${esc(s.nama)}" class="ns-btn sm">Buka</a></div>` : ''}</section>`;
}
const combo = { hi: 0, list: [] as any[] };
function comboShow(q: string) {
  const box = $('#yw-opts'), inp = $<HTMLInputElement>('#yw-santri'); if (!box || !inp) return;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  combo.list = st.students.filter((x: any) => { const t = `${x.nama} ${x.kelas} ${unitLabel(x.unit)} ${x.unit} ${x.kamar || ''} ${x.halaqah || ''}`.toLowerCase(); return words.every((w) => t.includes(w)); });
  combo.hi = Math.max(0, combo.list.findIndex((x: any) => x.id === st.sid && !words.length));
  const shown = combo.list.slice(0, 60);
  // Hasil dikelompokkan per jenjang (unit · kelas): judul kelompok muncul setiap kali jenjang berganti.
  const jj = (x: any) => `${unitLabel(x.unit)} · Kelas ${x.kelas}`;
  box.innerHTML = shown.length ? shown.map((x: any, i: number) => `${i === 0 || jj(shown[i - 1]) !== jj(x) ? `<p class="yw-opt-grp" role="presentation">${esc(jj(x))}</p>` : ''}<div role="option" id="yw-o${i}" data-sid="${esc(x.id)}" aria-selected="${x.id === st.sid}" class="${i === combo.hi ? 'hi' : ''}"><b>${esc(x.nama)}</b><small>${esc(x.kelas)} · ${esc(unitLabel(x.unit))}${x.kamar ? ' · ' + esc(x.kamar) : ''}</small></div>`).join('') + (combo.list.length > 60 ? `<p class="yw-opt-more">${combo.list.length - 60} santri lain, ketik nama untuk mempersempit.</p>` : '')
    : '<p class="yw-opt-more">Tidak ada santri yang cocok.</p>';
  box.hidden = false; inp.setAttribute('aria-expanded', 'true'); inp.setAttribute('aria-activedescendant', shown.length ? 'yw-o' + combo.hi : '');
  box.querySelector('.hi')?.scrollIntoView({ block: 'nearest' });
}
function comboHide() { const box = $('#yw-opts'), inp = $<HTMLInputElement>('#yw-santri'); if (box) box.hidden = true; if (inp) { inp.setAttribute('aria-expanded', 'false'); inp.value = student()?.nama || ''; } }
async function comboPick(id: string) {
  comboHide();
  if (!id || id === st.sid) return;
  if (!leave()) return;
  st.sid = id; sessionStorage.setItem('yw-sid', st.sid); await load();
}
function body() {
  if (st.loading && !st.students.length) return loading();
  if (!st.students.length) return empty('Belum ada santri binaan.', 'Akun ini belum memegang santri, kamar, atau unit. Hubungi pimpinan melalui Mutabaah Tahfidz.');
  if (st.view === 'rekap') return modeSeg() + (st.rmode === 'kamar' ? kamarPick() + (st.kloading ? loading() : rekapKamar()) : picker() + (st.loading ? loading() : rekap()));
  return isianSeg() + (perKamar() ? kisi() : liburKartu() + picker() + (st.loading ? loading() : isian()));
}
const tglPendek = (t: string) => new Date(t + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/** Libur pesantren (hari libur tidak dihitung dalam target); pimpinan dapat menambah/menghapus. Dilipat agar isian langsung terlihat. */
function liburKartu() {
  const l = (st.libur || []) as any[], adm = !!st.user?.admin;
  if (!l.length && !adm) return '';
  return `<details class="ns-card yw-libur"${st.liburBuka ? ' open' : ''}><summary>Libur pesantren <span class="ns-pill">${l.length}</span></summary>
    ${l.length ? `<ul>${l.map((x, i) => `<li>${esc(tglPendek(x.dari))} – ${esc(tglPendek(x.sampai))}${x.ket ? ` · ${esc(x.ket)}` : ''}${adm ? ` <button class="yw-link" data-act="libur-hapus" data-i="${i}" aria-label="Hapus libur ${esc(tglPendek(x.dari))}">Hapus</button>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="ns-muted">Hari libur tidak dihitung dalam target. Minimal ${MIN_BULAN} bulan terisi per semester.</p>
    ${adm ? `<div class="ns-section-title" style="margin:10px 0 0"><label class="ns-field">Libur dari<input type="date" id="yw-lb-a" min="2026-12-28" class="yw-in"></label><label class="ns-field">Sampai<input type="date" id="yw-lb-b" min="2026-12-28" class="yw-in"></label><label class="ns-field">Keterangan<input type="text" id="yw-lb-k" maxlength="60" class="yw-in" placeholder="mis. Libur semester"></label><button class="ns-btn" data-act="libur-tambah">Tambah libur</button></div>` : ''}</details>`;
}
async function liburSimpan(daftar: any[]) {
  try { const r = await api('yaum-libur-simpan', { daftar }); st.libur = r.libur; setLibur(st.libur); toast('Jadwal libur tersimpan.'); } catch (e: any) { toast(e.message, 'err'); }
  refreshCard();
}
/** Nilai bulan ini, sebaris di kartu santri (isian per santri). */
function skorBaris() {
  if (st.loading || st.view !== 'isian' || !st.entries) return '';
  const r = monthlyReport(st.month, st.draft);
  return `<p class="yw-skor"><span class="ns-pill ${predClass(r.predikat)}">${r.score == null ? '–' : r.predikat}</span><b class="tabular">${fmt(r.score, 0)}</b><span class="ns-muted">${r.filled}/${activities.length} ibadah terisi</span></p>`;
}
function rincianTabel(month: string, izin: number, haid = 0) {
  return `<div class="ns-table-wrap"><table class="ns-table yw-rinci"><thead><tr><th>Ibadah</th><th>Target</th>${SKALA.map((k) => `<th><span class="ns-pill ${predClass(k.p)}">${k.p}</span></th>`).join('')}</tr></thead><tbody>
    ${activities.map((a) => { const ks = kategori(a, month, izin, haid); const t = monthTarget(a, month, izin, haid); return `<tr><td><b>${esc(a.name)}</b><small>${esc(targetLabel(a))}</small></td><td class="tabular">${t || '–'} ${esc(a.unit)}</td>${SKALA.map((k) => `<td class="tabular">${esc(ks.find((x) => x.p === k.p)?.teks || '–')}</td>`).join('')}</tr>`; }).join('')}
  </tbody></table></div><p class="ns-muted" style="font-size:12.5px">Predikat dari persentase capaian target bulan ini: umumnya A ≥ 90% · B+ 80–89% · B 70–79% · C &lt; 70% (skala Rapor Pesantren). ${activities.filter((x) => skalaTeks(x)).map((x) => `${esc(x.name)}: ${esc(skalaTeks(x))}.`).join(' ')} Puasa Sunnah: 1 kali sebulan = B. Target = harian × ${hadir(month, izin)} hari di pondok; pekanan × ${Math.floor(hadir(month, izin) / 7)} pekan; puasa sunnah per bulan.${haid ? ` Hari haid (${haid}) mengurangi hari untuk shalat, dzikir ba'da shalat, dan tilawah.` : ''}</p>`;
}
function isian() {
  const d = st.draft || fresh(st.month), m = st.month, izin = d.izin || 0, ak = akhwat(), haid = ak ? d.haid || 0 : 0;
  const cards = activities.map((a, i) => {
    const v = d.values[a.id], t = monthTarget(a, m, izin, haid), sc = scoreOf(a, m, v, izin, haid), p = grade(sc), ks = kategori(a, m, izin, haid);
    return `<article class="yw-act"><header><span class="yw-no">${i + 1}</span><div><b>${esc(a.name)}</b><small>${esc(a.detail)} · ${esc(targetLabel(a))}</small></div><span class="ns-pill ${predClass(p)}" title="Nilai ${fmt(sc)}">${sc == null ? '–' : p}</span></header>
      <div class="yw-row"><div class="yw-step"><button type="button" data-step="${a.id}" data-d="-1" aria-label="Kurangi">−</button><input inputmode="numeric" data-val="${a.id}" value="${v ?? ''}" placeholder="–" aria-label="${esc(a.name)} sebulan"><button type="button" data-step="${a.id}" data-d="1" aria-label="Tambah">+</button></div>
        <span class="yw-tgt">dari target <b>${t}</b> ${esc(a.unit)}${sc != null && t ? ` · ${Math.round((Math.min(v ?? 0, t) / t) * 100)}%` : ''}${haid && gugurHaid(a) ? `<small>tanpa ${haid} hari haid</small>` : ''}</span></div>
      <div class="yw-kat">${ks.map((k) => `<span class="${p === k.p && sc != null ? 'on ' : ''}${predClass(k.p)}"><b>${k.p}</b> ${esc(k.teks)}</span>`).join('')}</div></article>`;
  }).join('');
  const r = monthlyReport(m, d);
  return `<div class="ns-section-title"><label class="ns-field" style="flex-direction:row;align-items:center;gap:8px">Bulan<input type="month" data-act="month" value="${m}" max="${thisMonth}" class="yw-in"></label>
    <label class="ns-field" style="flex-direction:row;align-items:center;gap:8px">Hari izin/pulang<input inputmode="numeric" data-act="izin" value="${izin}" class="yw-in" style="width:70px"></label>
    ${ak ? `<label class="ns-field" style="flex-direction:row;align-items:center;gap:8px">Hari haid<input inputmode="numeric" data-act="haid" value="${haid}" class="yw-in" style="width:70px"></label>` : ''}
    <button class="ns-btn" data-act="rincian" aria-expanded="${st.rincian}">${st.rincian ? 'Tutup keterangan' : 'Keterangan'}</button></div>
    ${st.rincian ? `<section class="ns-card yw-rinci" style="padding:12px;margin-bottom:12px"><p class="ns-muted" id="yw-izin-help" style="margin:0 0 8px">${hadir(m, izin)} dari ${daysInMonth(m)} hari di pondok${hariLibur(m) ? ` (libur pesantren ${hariLibur(m)} hari sudah dikurangi, tidak perlu ditulis sebagai izin)` : ''}. Kosong = belum dicatat, 0 = tidak terlaksana.</p>
      ${ak ? `<p class="ns-muted" id="yw-haid-help" style="margin:0 0 8px">${KET_HAID}</p>` : ''}${rincianTabel(m, izin, haid)}</section>` : ''}
    <div class="yw-grid">${cards}</div>
    <label class="ns-field" style="margin-top:12px">Catatan (opsional)<textarea rows="2" maxlength="2000" data-act="note">${esc(d.note || '')}</textarea></label>
    ${simpanBar(d, r)}`;
}
const KET_HAID = "Hari haid tidak dihitung untuk shalat (berjamaah, qiyamul lail, dhuha, rawatib), dzikir ba'da shalat, dan tilawah. Istihadhah tetap shalat, jadi tidak diisikan di sini.";
/** Santri sesudahnya menurut urutan daftar (unit, kelas, kamar, nama). */
function berikut() { const i = st.students.findIndex((x: any) => x.id === st.sid); return i < 0 ? null : st.students[i + 1] || null; }
function simpanBar(d: MonthEntry, r: any) {
  const n = berikut();
  return `<div class="yw-savebar ${st.dirty ? 'dirty' : ''}"><span>${st.dirty ? 'Belum disimpan' : d.version ? `Tersimpan · ${fmt(r.score)} (${r.predikat})` : 'Belum ada isian'}</span><div class="yw-aksi">${n ? `<button class="ns-btn" data-act="save" ${st.busy || !st.dirty ? 'disabled' : ''}>Simpan</button><button class="ns-btn primary" data-act="lanjut" title="${esc(n.nama)}" ${st.busy ? 'disabled' : ''}>${st.dirty ? 'Simpan & berikutnya' : 'Santri berikutnya'}</button>` : `<button class="ns-btn primary" data-act="save" ${st.busy ? 'disabled' : ''}>${icon(I.check, 16)}Simpan</button>`}</div></div>`;
}

/* ---------- Isian per kamar (28 Des 2026): satu tabel, satu bulan, semua santri kamar ----------
   HP: satu ibadah tampil sekaligus (dipilih lewat deretan tab), jadi musyrif cukup menurun mengisi angka. Layar lebar: semua kolom. */
type Kolom = { k: string; l: string; judul: string; a?: (typeof activities)[number] };
const kunciEntri = (e: MonthEntry) => JSON.stringify([activities.map((a) => e.values?.[a.id] ?? null), e.izin || 0, e.haid || 0]);
const perKamar = () => kamarList().length > 0 && st.imode !== 'santri';
const kotor = () => !!st.dirty || !!st.kisi?.ubah.size;
const kamarPutri = () => /akhwat|putri/i.test(String(kamarList().find((k) => k.id === st.kamarId)?.unit || ''));
function kolomKisi(): Kolom[] {
  return [...activities.map((a) => ({ k: a.id as string, l: SINGKAT[a.id] || a.name, judul: `${a.name} · ${targetLabel(a)}`, a })), { k: 'izin', l: 'Izin', judul: 'Hari izin/pulang' }, ...(kamarPutri() ? [{ k: 'haid', l: 'Haid', judul: 'Hari haid' }] : [])];
}
const nilaiSel = (e: MonthEntry, c: Kolom) => (c.a ? e.values[c.k] ?? null : ((e as any)[c.k] || null));
const maksSel = (e: MonthEntry, c: Kolom) => (c.a ? monthMax(c.a, st.month, e.izin || 0) : c.k === 'izin' ? hadir(st.month) : hadir(st.month, e.izin || 0));
const hurufSel = (e: MonthEntry, c: Kolom) => { if (!c.a) return ''; const v = e.values[c.k]; return v == null ? '' : grade(scoreOf(c.a, st.month, v, e.izin || 0, e.haid || 0)); };
function setSel(id: string, c: Kolom, v: number | null) {
  const K = st.kisi, e: MonthEntry = K.draft.get(id); if (!e) return;
  // `asli` = angka yang diketik. Batas (hari di pondok) dihitung ulang dari situ, jadi hari izin yang salah ketik lalu dibetulkan tidak menghapus angka ibadah.
  const asli = K.asli.get(id) || { ...e.values, izin: e.izin || 0, haid: e.haid || 0 }; K.asli.set(id, asli);
  asli[c.k] = v == null ? null : Math.max(0, Math.round(v));
  if (c.a) e.values[c.k] = asli[c.k] = asli[c.k] == null ? null : Math.min(maksSel(e, c), asli[c.k]);
  else {
    e.izin = Math.min(hadir(st.month), asli.izin || 0); e.haid = Math.min(hadir(st.month, e.izin), asli.haid || 0);
    if (c.k === 'izin') for (const a of activities) { const x = asli[a.id]; e.values[a.id] = x == null ? null : Math.min(x, monthMax(a, st.month, e.izin)); }
  }
  if (kunciEntri(e) === K.awal.get(id)) K.ubah.delete(id); else K.ubah.add(id);
}
function isianSeg() {
  if (!kamarList().length) return '';
  return `<div class="ns-section-title"><div class="ns-seg" role="tablist" aria-label="Cara isi" data-nuris-glass><button role="tab" aria-selected="${perKamar()}" data-act="imode" data-v="kamar">Per kamar</button><button role="tab" aria-selected="${!perKamar()}" data-act="imode" data-v="santri">Per santri</button></div></div>`;
}
function nilaiBaris(e: MonthEntry) { const r = monthlyReport(st.month, e); return `<span class="ns-pill ${predClass(r.predikat)}">${r.score == null ? '–' : `${r.predikat} ${Math.round(r.score)}`}</span>`; }
const terisiKolom = (c: Kolom) => st.kisi.students.filter((x: any) => nilaiSel(st.kisi.draft.get(x.id), c) != null).length;
function barKisi() {
  const K = st.kisi, n = K.ubah.size;
  return `<div class="yw-savebar yi-bar ${n ? 'dirty' : ''}"><span>${n ? `${n} santri belum disimpan` : K.students.some((x: any) => K.draft.get(x.id).version) ? 'Semua tersimpan' : 'Belum ada isian'}</span><button class="ns-btn primary" data-act="kisi-simpan" ${st.busy || !n ? 'disabled' : ''}>${icon(I.check, 16)}${st.busy ? 'Menyimpan…' : 'Simpan'}</button></div>`;
}
function kisi() {
  const atas = kamarPick(`<label class="ns-field">Bulan<input type="month" data-act="month" value="${st.month}" max="${thisMonth}" class="yw-in"></label>`);
  if (st.kloading || !st.kisi) return atas + (st.kloading ? loading() : empty('Isian kamar belum dapat dimuat.', st.kerr || '', '<button class="ns-btn primary" data-act="kisi-muat">Coba lagi</button>'));
  const K = st.kisi, C = kolomKisi(), f = C.find((c) => c.k === st.fokus) || C[0], n = K.students.length, t = f.a ? monthTarget(f.a, st.month) : 0;
  const kos = n - terisiKolom(f);
  return `${atas}<nav class="yi-tab" aria-label="Pilih ibadah">${C.map((c) => { const x = terisiKolom(c); return `<button type="button" data-act="fokus" data-v="${c.k}" aria-pressed="${c.k === f.k}">${esc(c.l)}${c.a ? `<small class="${x === n ? 'penuh' : ''}">${x}/${n}</small>` : x ? `<small>${x}</small>` : ''}</button>`; }).join('')}</nav>
    <div class="yi-kepala"><p><b>${esc(f.a ? f.a.name : f.judul)}</b><span class="ns-muted">${f.a ? `Target ${t} ${esc(f.a.unit)} · ${hadir(st.month)} hari` : f.k === 'haid' ? 'Mengurangi target shalat, dzikir, dan tilawah' : 'Mengurangi target semua ibadah'}</span></p>
      ${f.a && kos ? `<form class="yi-isi" data-form="isi-kosong"><label for="yi-angka">Isi ${kos} yang kosong</label><input id="yi-angka" inputmode="numeric" autocomplete="off" placeholder="${t}" class="yk-in"><button class="ns-btn">Terapkan</button></form>` : ''}</div>
    <div class="ns-table-wrap yi-wrap"><table class="ns-table yi"><thead><tr><th scope="col">Santri</th>${C.map((c) => `<th scope="col" data-k="${c.k}" class="${c.k === f.k ? 'on' : ''}" title="${esc(c.judul)}">${esc(c.l)}</th>`).join('')}<th scope="col">Nilai</th></tr></thead><tbody>
      ${K.students.map((x: any) => { const e = K.draft.get(x.id); return `<tr data-sid="${esc(x.id)}" class="${K.ubah.has(x.id) ? 'ubah' : ''}"><th scope="row"><button class="yw-link" data-act="buka" data-sid="${esc(x.id)}">${esc(x.nama)}</button></th>${C.map((c) => { const v = nilaiSel(e, c); return `<td data-k="${c.k}" class="${c.k === f.k ? 'on' : ''}"><input class="yk-in" inputmode="numeric" autocomplete="off" data-sel="${c.k}" value="${v ?? ''}" placeholder="–" aria-label="${esc(c.l)} ${esc(x.nama)}"><i class="yi-h">${hurufSel(e, c)}</i></td>`; }).join('')}<td class="yi-n">${nilaiBaris(e)}</td></tr>`; }).join('')}
    </tbody></table></div><p class="ns-muted yi-ket">Kosong = belum dicatat, 0 = tidak terlaksana.</p>${barKisi()}`;
}
async function loadKisi(paksa = false) {
  if (!kamarList().some((k) => k.id === st.kamarId)) st.kamarId = (kamarList().find((k) => k.ampu) || kamarList()[0])?.id || '';
  const kunci = st.kamarId + '|' + st.month;
  if (!paksa && st.kisi?.kunci === kunci && st.kisi.ubah.size) { render(); return; } // isian yang belum disimpan tidak hilang saat pindah menu
  st.kisi = null; st.kerr = ''; st.kloading = true; render();
  try {
    const r = await api('yaum-rekap-kamar', { kamar: st.kamarId, months: [st.month] });
    const draft = new Map<string, MonthEntry>(), awal = new Map<string, string>();
    for (const x of r.students) { const e = r.entries.find((y: any) => y.santri_id === x.id); const d: MonthEntry = e ? { month: st.month, values: { ...e.values }, izin: e.izin || 0, haid: e.haid || 0, note: e.note || '', version: e.version } : { ...fresh(st.month), haid: 0 }; draft.set(x.id, d); awal.set(x.id, kunciEntri(d)); }
    st.kisi = { kunci, students: r.students, draft, awal, asli: new Map<string, any>(), ubah: new Set<string>() };
  } catch (e: any) { st.kerr = e.message; if (e.status === 401) sessionEnded(); }
  st.kloading = false; render();
}
async function simpanKisi() {
  const K = st.kisi; if (!K?.ubah.size || st.busy) return;
  const ids = [...K.ubah] as string[]; st.busy = true; render();
  try {
    const bentrok: string[] = [];
    for (let i = 0; i < ids.length; i += 80) {
      const r = await api('yaum-save-kamar', { items: ids.slice(i, i + 80).map((id) => ({ santri_id: id, entry: K.draft.get(id) })) });
      for (const x of r.saved) { const d = { ...K.draft.get(x.santri_id), version: x.entry.version }; K.draft.set(x.santri_id, d); K.awal.set(x.santri_id, kunciEntri(d)); K.ubah.delete(x.santri_id); }
      bentrok.push(...r.bentrok);
    }
    if (bentrok.length) {
      const nama = bentrok.map((id) => K.students.find((x: any) => x.id === id)?.nama).join(', ');
      toast(`${ids.length - bentrok.length} santri tersimpan. Isian ${nama} sudah diubah di perangkat lain, jadi dimuat ulang.`, 'err');
      st.busy = false; await loadKisi(true); return;
    }
    toast(`${ids.length} santri tersimpan.`);
  } catch (e: any) { toast(e.message, 'err'); if (e.status === 401) sessionEnded(); }
  st.busy = false; render();
}
/** Perbarui satu baris, tab, dan bilah simpan tanpa menggambar ulang tabel (kolom yang sedang diketik tetap fokus). */
function segarBaris(id: string, semua = false) {
  const tr = document.querySelector<HTMLElement>(`tr[data-sid="${CSS.escape(id)}"]`), K = st.kisi; if (!tr || !K) return;
  const e = K.draft.get(id), C = kolomKisi();
  tr.classList.toggle('ubah', K.ubah.has(id));
  for (const c of C) { const td = tr.querySelector<HTMLElement>(`td[data-k="${c.k}"]`)!; td.querySelector('.yi-h')!.textContent = hurufSel(e, c); const i = td.querySelector('input')!; if (semua || document.activeElement !== i) i.value = String(nilaiSel(e, c) ?? ''); }
  tr.querySelector('.yi-n')!.innerHTML = nilaiBaris(e);
  const bar = $('.yi-bar'); if (bar) samakan(bar, dariHtml(barKisi()).firstChild!);
  for (const c of C) { const s = document.querySelector<HTMLElement>(`.yi-tab [data-v="${c.k}"] small`); if (s && c.a) { const x = terisiKolom(c); s.textContent = `${x}/${K.students.length}`; s.classList.toggle('penuh', x === K.students.length); } }
}
function periodBar() {
  const yOpts = [st.year - 1, st.year, st.year + 1].map((y) => `<option value="${y}" ${y === st.year ? 'selected' : ''}>${y}/${y + 1}</option>`).join('');
  return `<div class="ns-section-title"><div class="ns-seg" role="tablist" data-nuris-glass><button role="tab" aria-selected="${st.period === 'month'}" data-act="period" data-v="month">Bulanan</button><button role="tab" aria-selected="${st.period === 'semester'}" data-act="period" data-v="semester">Semester</button></div>
    ${st.period === 'month' ? `<input type="month" data-act="month" value="${st.month}" class="yw-in">` : `<span><select data-act="year" class="yw-in">${yOpts}</select> <select data-act="semx" class="yw-in"><option value="1" ${st.sem === 1 ? 'selected' : ''}>Ganjil (Jul–Des)</option><option value="2" ${st.sem === 2 ? 'selected' : ''}>Genap (Jan–Jun)</option></select></span>`}</div>`;
}
function report() { const m = months(); return m.length > 1 ? semesterReport(m, st.entries) : null; }
function rows() {
  const m = months();
  if (m.length > 1) { const r: any = semesterReport(m, st.entries); return { sem: true, r, list: r.rows.map((x: any) => ({ ...x, cells: x.months })) }; }
  const r: any = monthlyReport(m[0], st.entries.find((e: MonthEntry) => e.month === m[0])); return { sem: false, r, list: r.rows };
}
function rekap() {
  const { sem, r, list } = rows(), m = months();
  const body = list.map((x: any) => `<tr><td><b>${esc(x.name)}</b><small>Target ${esc(x.label)}</small></td>${sem ? x.cells.map((v: any) => `<td class="tabular">${v == null ? '–' : Math.round(v)}</td>`).join('') : `<td class="tabular">${x.value ?? '–'}</td><td class="tabular">${x.target || '–'}</td>`}<td class="tabular"><b>${fmt(x.score)}</b></td><td><span class="ns-pill ${predClass(x.predikat)}">${x.predikat}</span></td></tr>`).join('');
  return `${periodBar()}<div class="ns-stats"><div class="ns-stat"><strong>${fmt(r.score, 2)}</strong><span>nilai rata-rata</span></div><div class="ns-stat acc"><strong>${r.predikat}</strong><span>predikat</span></div><div class="ns-stat"><strong>${sem ? `${r.bulanTerisi}/${r.wajib}` : `${r.filled}/8`}</strong><span>${sem ? 'bulan terisi (minimal)' : 'ibadah terisi'}</span></div><div class="ns-stat"><strong>${sem ? (r.provisional ? 'Sementara' : 'Lengkap') : `${r.hadir} hari`}</strong><span>${sem ? 'status data' : 'di pondok'}</span></div></div>
    <div class="ns-table-wrap"><table class="ns-table"><thead><tr><th>Ibadah</th>${sem ? m.map((x) => `<th>${monthLabel(x).split(' ')[0].slice(0, 3)}</th>`).join('') : '<th>Jumlah</th><th>Target</th>'}<th>Nilai</th><th>Predikat</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="ns-muted" style="font-size:13px">Predikat: A ≥ 90 · B+ 80–89 · B 70–79 · C &lt; 70 (skala Rapor Pesantren). ${sem ? 'Nilai semester = rata-rata bulan yang terisi.' : ''}</p>
    ${sem ? '' : `<details class="ns-card" style="padding:10px 12px"><summary style="cursor:pointer;font-weight:700">Rincian kategori nilai ${esc(monthLabel(m[0]))}</summary>${rincianTabel(m[0], r.izin, r.haid || 0)}</details>`}`;
}
// Nilai ujian siap → perbarui kartu santri saja (tanpa menggambar ulang isian yang sedang diketik).
jembatan.onUjian = () => { const el = $('.yg-link-tx'), s = student(); if (el && s && yaum.active) el.innerHTML = `<b>Ujian praktik ibadah</b>${jembatan.ringkasUjian?.(s.id) || '<small>Lihat nilai subujian santri ini</small>'}`; };
/* ---------- Rekap per kamar (kelompok = kamar, bukan halaqah tahfidz) ---------- */
const SINGKAT: Record<string, string> = { jamaah: 'Jamaah', qiyam: 'Qiyam', dhuha: 'Dhuha', rawatib: 'Rawatib', dzikir: 'Dzikir', matsurat: 'Ma’tsurat', quran: 'Tilawah', puasa: 'Puasa' };
function kamarList() {
  const m = new Map<string, any>();
  for (const x of st.students) if (x.kamar_id && !m.has(x.kamar_id)) m.set(x.kamar_id, { id: x.kamar_id, nama: x.kamar, wali: x.wali, unit: x.unit, kelas: x.kelas, ampu: x.ampu, n: 0 });
  for (const x of st.students) if (x.kamar_id) m.get(x.kamar_id).n++;
  return [...m.values()];
}
function modeSeg() {
  return `<div class="ns-section-title"><div class="ns-seg" role="tablist" aria-label="Jenis rekap" data-nuris-glass><button role="tab" aria-selected="${st.rmode === 'kamar'}" data-act="rmode" data-v="kamar">Per kamar</button><button role="tab" aria-selected="${st.rmode !== 'kamar'}" data-act="rmode" data-v="santri">Per santri</button></div></div>`;
}
function kamarPick(tambahan = '') {
  const ks = kamarList();
  if (!ks.length) return '';
  const opt = (k: any) => `<option value="${esc(k.id)}" ${k.id === st.kamarId ? 'selected' : ''}>${esc(k.nama)} · ${esc(unitLabel(k.unit))} ${esc(k.kelas)} · ${k.n} santri</option>`;
  // Dikelompokkan per jenjang (unit · kelas); jenjang yang memuat kamar ampuan di atas.
  const g = new Map<string, { ampu: boolean; ks: any[] }>();
  for (const k of ks) { const key = `${unitLabel(k.unit)} · Kelas ${k.kelas}`; const e = g.get(key) || { ampu: false, ks: [] }; e.ks.push(k); e.ampu ||= !!k.ampu; g.set(key, e); }
  const grp = [...g.entries()].sort((x, y) => Number(y[1].ampu) - Number(x[1].ampu));
  const opt2 = (k: any) => opt(k).replace(` · ${esc(unitLabel(k.unit))} ${esc(k.kelas)}`, k.ampu ? ' (ampuan)' : '');
  return `<section class="ns-card yw-pick"><div class="yw-pick2"><label class="ns-field">Kamar<select data-act="kamar" class="yw-in" style="width:100%">${grp.map(([lbl, e]) => `<optgroup label="${esc(lbl)}">${e.ks.map(opt2).join('')}</optgroup>`).join('')}</select></label>${tambahan}</div>
    ${(() => { const k = ks.find((x) => x.id === st.kamarId); return k ? `<p class="ns-muted yw-who">Wali kamar: ${esc(k.wali || '–')}</p>` : ''; })()}</section>`;
}
function rekapKamar() {
  const ks = kamarList();
  if (!ks.length) return empty('Belum ada kamar.', 'Santri binaan Anda belum tercatat di kamar mana pun (Rapor Pesantren › anggota kamar).');
  const d = st.kdata; if (!d) return '';
  const m = months(), sem = m.length > 1;
  const rows = d.students.map((x: any) => {
    const en = d.entries.filter((e: any) => e.santri_id === x.id);
    const r: any = sem ? semesterReport(m, en) : monthlyReport(m[0], en.find((e: any) => e.month === m[0]));
    return { x, r };
  });
  const rata = (vals: (number | null)[]) => { const v = vals.filter((n): n is number => n != null); return v.length ? v.reduce((p, n) => p + n, 0) / v.length : null; };
  const isi = rows.filter((o: any) => o.r.score != null).length;
  const kr = rata(rows.map((o: any) => o.r.score));
  const sel = (v: number | null) => `<td class="tabular">${v == null ? '–' : Math.round(v)}</td>`;
  const body = rows.map(({ x, r }: any) => `<tr><th scope="row"><button class="yw-link" data-act="pilih" data-sid="${esc(x.id)}">${esc(x.nama)}</button><small>Kelas ${esc(x.kelas)}</small></th>${r.rows.map((y: any) => sel(y.score)).join('')}<td class="tabular"><b>${fmt(r.score)}</b></td><td><span class="ns-pill ${predClass(r.predikat)}">${r.predikat}</span></td></tr>`).join('');
  const foot = `<tr class="yw-foot"><th scope="row">Rata-rata kamar</th>${activities.map((a) => sel(rata(rows.map((o: any) => o.r.rows.find((y: any) => y.id === a.id)?.score ?? null)))).join('')}<td class="tabular"><b>${fmt(kr)}</b></td><td><span class="ns-pill ${predClass(grade(kr))}">${grade(kr)}</span></td></tr>`;
  return `${periodBar()}<div class="ns-stats"><div class="ns-stat"><strong>${fmt(kr, 2)}</strong><span>rata-rata kamar</span></div><div class="ns-stat acc"><strong>${grade(kr)}</strong><span>predikat</span></div><div class="ns-stat"><strong>${isi}/${rows.length}</strong><span>santri ada isian</span></div></div>
    <div class="ns-table-wrap"><table class="ns-table yw-kamar"><thead><tr><th>Santri</th>${activities.map((a) => `<th title="${esc(a.name)}">${esc(SINGKAT[a.id] || a.name)}</th>`).join('')}<th>Nilai</th><th>Predikat</th></tr></thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div>
    <p class="ns-muted" style="font-size:13px">Kelompok rekap = kamar santri (Rapor Pesantren). ${sem ? 'Nilai semester = rata-rata bulan yang terisi.' : ''} Ketuk nama santri untuk membuka rekap per santri.</p>`;
}
async function loadKamar() {
  if (!st.kamarId || !kamarList().some((k) => k.id === st.kamarId)) st.kamarId = (kamarList().find((k) => k.ampu) || kamarList()[0])?.id || '';
  if (!st.kamarId) { render(); return; }
  st.kloading = true; render();
  try { st.kdata = await api('yaum-rekap-kamar', { kamar: st.kamarId, months: months() }); }
  catch (e: any) { st.kdata = null; toast(e.message, 'err'); if (e.status === 401) sessionEnded(); }
  st.kloading = false; render();
}
/* ---------- Data ---------- */
async function load() {
  if (st.view === 'rekap' && st.rmode === 'kamar') return loadKamar();
  if (st.view === 'isian' && perKamar()) return loadKisi();
  if (!st.sid) return;
  st.loading = true; render();
  try { const r = await api('yaum-load', { santri_id: st.sid, months: months() }); st.entries = r.entries; st.draft = structuredClone(st.entries.find((e: MonthEntry) => e.month === st.month) || fresh(st.month)); st.dirty = false; }
  catch (e: any) { toast(e.message, 'err'); st.entries = []; }
  st.loading = false; render();
}
const leave = () => { if (!kotor()) return true; if (!confirm('Ada isian belum tersimpan. Tinggalkan perubahan?')) return false; st.dirty = false; st.kisi = null; return true; };
async function save(lanjut = false) {
  if (!st.draft || st.busy) return;
  const n = lanjut ? berikut() : null;
  if (lanjut && !st.dirty) { if (n) await bukaSantri(n.id); return; }
  st.busy = true; render();
  try { const r = await api('yaum-save', { santri_id: st.sid, entry: st.draft }); st.entries = [...st.entries.filter((e: MonthEntry) => e.month !== r.entry.month), r.entry]; st.draft = structuredClone(r.entry); st.dirty = false; toast(`Isian ${student()?.nama || 'bulan ini'} tersimpan.`); }
  catch (e: any) { toast(e.message, 'err'); st.busy = false; render(); return; }
  st.busy = false; if (n) await bukaSantri(n.id); else render();
}
async function bukaSantri(id: string) { st.sid = id; sessionStorage.setItem('yw-sid', id); await load(); scrollTo(0, 0); }
yaum.show = async (view: string) => {
  st.view = view === 'rekap' ? 'rekap' : 'isian';
  const ke = jembatan.keIbadah; jembatan.keIbadah = null;
  if (ke && yaum.started && st.students.some((x: any) => x.id === ke) && leave()) { st.sid = ke; if (st.view === 'isian') st.imode = 'santri'; }
  if (ke && !yaum.started) st.imode = 'santri';
  if (!yaum.started) { yaum.started = true; await boot(); return; }
  if (st.loading && !st.students.length) { render(); return; }
  await load();
};
async function boot() {
  if (!token()) { app.innerHTML = shell({ app: APP, title: APP, nav: [], active: '' }, needLogin(APP)); return; }
  render();
  try {
    const r = await api('yaum-students'); st.user = r.user; st.students = r.students; st.libur = r.libur || []; setLibur(st.libur); if (r.user?.admin) bersama.admin = true;
    st.sid = sessionStorage.getItem('yw-sid') && st.students.some((s: any) => s.id === sessionStorage.getItem('yw-sid')) ? sessionStorage.getItem('yw-sid') : st.students[0]?.id || '';
    st.loading = false; await load();
  } catch (e: any) {
    if (e.status === 401) sessionEnded();
    if (yaum.active) app.innerHTML = shell({ app: APP, title: APP, nav: navGabungan(), active: '' }, empty(e.status === 401 ? 'Sesi berakhir.' : 'Data belum dapat dimuat.', e.message, '<a class="ns-btn primary" href="/" target="_top">Buka portal</a>'));
  }
}

/* ---------- Peristiwa ---------- */
function setVal(id: string, v: number | null) { const a = activities.find((x) => x.id === id)!; if (v != null) v = Math.max(0, Math.min(monthMax(a, st.month, st.draft.izin || 0), Math.round(v))); st.draft.values[id] = v; st.dirty = true; }
/* Pembaruan di tempat: simpul lama dipertahankan. Kolom yang sedang diketik tetap fokus dan tombol yang sedang ditekan tidak terganti
   (dulu layar digambar ulang pada saat `change`, sehingga ketukan pertama pada Simpan hilang). */
function samakan(a: Node, b: Node, tulisFokus = false) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { (a as ChildNode).replaceWith(b.cloneNode(true)); return; }
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  const x = a as HTMLElement, y = b as HTMLElement;
  for (const n of [...x.getAttributeNames()]) if (!y.hasAttribute(n)) x.removeAttribute(n);
  for (const n of y.getAttributeNames()) if (x.getAttribute(n) !== y.getAttribute(n)) x.setAttribute(n, y.getAttribute(n)!);
  if (x instanceof HTMLInputElement && (tulisFokus || document.activeElement !== x) && x.value !== (y.getAttribute('value') || '')) x.value = y.getAttribute('value') || '';
  const p = [...x.childNodes], q = [...y.childNodes];
  q.forEach((n, i) => (p[i] ? samakan(p[i], n, tulisFokus) : x.append(n.cloneNode(true)))); p.slice(q.length).forEach((n) => n.remove());
}
const dariHtml = (h: string) => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
function segarSantri(tulisFokus = true) {
  const baru = dariHtml(picker() + isian());
  for (const q of ['.yw-skor', '.yw-rinci', '.yw-grid', '.yw-savebar']) { const a = document.querySelector(q), b = baru.querySelector(q); if (a && b) samakan(a, b, tulisFokus); }
}
function refreshCard() { const y = scrollY; render(); scrollTo(0, y); }
document.addEventListener('click', async (e) => {
  if (!yaum.active) return; // perpindahan menu ditangani gabung.ts
  const t = (e.target as HTMLElement).closest<HTMLElement>('[data-act],[data-step]'); if (!t) return;
  if (t.dataset.step) { const id = t.dataset.step; setVal(id, (st.draft.values[id] ?? 0) + Number(t.dataset.d)); refreshCard(); ($(`[data-val="${id}"]`) as HTMLInputElement)?.focus(); return; }
  const a = t.dataset.act;
  if (a === 'save') save();
  else if (a === 'lanjut') save(true);
  else if (a === 'kisi-simpan') simpanKisi();
  else if (a === 'kisi-muat') loadKisi(true);
  else if (a === 'fokus') { st.fokus = t.dataset.v; try { sessionStorage.setItem('yw-fokus', st.fokus); } catch {} const g = $('.yi-tab')?.scrollLeft || 0; refreshCard(); const nav = $('.yi-tab'); if (nav) nav.scrollLeft = g; $('.yi-tab [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  else if (a === 'imode') { if (t.dataset.v === (perKamar() ? 'kamar' : 'santri') || !leave()) return; st.imode = t.dataset.v; try { localStorage.setItem('yw-imode', st.imode); } catch {} await load(); }
  else if (a === 'buka') { if (!leave()) return; st.imode = 'santri'; await bukaSantri(t.dataset.sid!); }
  else if (a === 'rincian') { st.rincian = !st.rincian; refreshCard(); }
  else if (a === 'libur-tambah') {
    const v = (id: string) => ($<HTMLInputElement>(id)?.value || '').trim(), dari = v('#yw-lb-a'), sampai = v('#yw-lb-b');
    if (!dari || !sampai || dari > sampai) { toast('Isi tanggal mulai dan selesai libur dengan benar.', 'err'); return; }
    await liburSimpan([...(st.libur || []), { dari, sampai, ket: v('#yw-lb-k') }]);
  }
  else if (a === 'libur-hapus') { if (confirm('Hapus masa libur ini? Target ibadah bulan itu akan dihitung ulang.')) await liburSimpan((st.libur || []).filter((_: any, i: number) => i !== Number(t.dataset.i))); }
  else if (a === 'period') { st.period = t.dataset.v; await load(); }
  else if (a === 'rmode') { st.rmode = t.dataset.v; try { sessionStorage.setItem('yw-rmode', st.rmode); } catch {} await load(); }
  else if (a === 'pilih') { st.sid = t.dataset.sid; sessionStorage.setItem('yw-sid', st.sid); st.rmode = 'santri'; await load(); }
});
document.addEventListener('input', (e) => {
  if (!yaum.active) return;
  const t = e.target as HTMLInputElement;
  if (t.dataset.act === 'sq') comboShow(t.value);
  else if (t.dataset.sel && st.kisi) { const v = t.value.replace(/\D/g, ''); t.value = v; const id = t.closest<HTMLElement>('tr')!.dataset.sid!; setSel(id, kolomKisi().find((c) => c.k === t.dataset.sel)!, v === '' ? null : Number(v)); segarBaris(id); }
  else if (t.dataset.val) { const v = t.value.replace(/\D/g, ''); t.value = v; setVal(t.dataset.val, v === '' ? null : Number(v)); segarSantri(false); }
  else if (t.dataset.act === 'note') { st.draft.note = t.value; st.dirty = true; $('.yw-savebar')?.classList.add('dirty'); }
});
document.addEventListener('change', async (e) => {
  if (!yaum.active) return;
  const t = e.target as HTMLInputElement;
  if (t.dataset.val) { segarSantri(); return; }
  if (t.dataset.sel && st.kisi) { const id = t.closest<HTMLElement>('tr')!.dataset.sid!; segarBaris(id, true); return; }
  const a = t.dataset.act;
  if (a === 'haid') { const n = Math.max(0, Math.min(hadir(st.month, st.draft.izin || 0), Number(t.value.replace(/\D/g, '')) || 0)); st.draft.haid = n; t.value = String(n); st.dirty = true; segarSantri(); return; }
  if (a === 'izin') { const n = Math.max(0, Math.min(hadir(st.month), Number(t.value.replace(/\D/g, '')) || 0)); st.draft.izin = n; for (const x of activities) if (st.draft.values[x.id] != null) setVal(x.id, st.draft.values[x.id]); t.value = String(n); st.dirty = true; segarSantri(); }
  else if (a === 'month') { if (!t.value || t.value > thisMonth) { toast('Bulan tidak boleh melewati bulan ini.', 'err'); render(); return; } if (!leave()) { render(); return; } st.month = t.value; await load(); }
  else if (a === 'year') { st.year = Number(t.value); await load(); }
  else if (a === 'semx') { st.sem = Number(t.value); await load(); }
  else if (a === 'kamar') { if (!leave()) { t.value = st.kamarId; return; } st.kamarId = t.value; try { sessionStorage.setItem('yw-kamar', st.kamarId); } catch {} await load(); }
});
// Isi semua yang kosong pada satu ibadah dengan angka yang diketik; yang sudah terisi tidak diubah.
document.addEventListener('submit', (e) => {
  if (!yaum.active || (e.target as HTMLElement).dataset.form !== 'isi-kosong' || !st.kisi) return;
  e.preventDefault(); const teks = ($<HTMLInputElement>('#yi-angka')?.value || '').replace(/\D/g, ''), c = kolomKisi().find((x) => x.k === st.fokus) || kolomKisi()[0];
  if (!teks) { toast('Ketik angkanya lebih dahulu.', 'err'); $('#yi-angka')?.focus(); return; }
  let n = 0; for (const x of st.kisi.students) if (nilaiSel(st.kisi.draft.get(x.id), c) == null) { setSel(x.id, c, Number(teks)); n++; }
  refreshCard(); toast(`${n} santri diisi. Ubah yang berbeda, lalu Simpan.`);
});
// Enter pada tabel kamar: turun ke santri berikutnya di kolom yang sama.
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement; if (!yaum.active || !t.dataset?.sel || !['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault(); const tr = t.closest('tr')!, ke = (e.key === 'ArrowUp' ? tr.previousElementSibling : tr.nextElementSibling)?.querySelector<HTMLInputElement>(`[data-sel="${t.dataset.sel}"]`); if (ke) { ke.focus(); ke.select(); } else t.blur();
});
document.addEventListener('toggle', (e) => { if ((e.target as HTMLElement).classList?.contains('yw-libur')) st.liburBuka = (e.target as HTMLDetailsElement).open; }, true);
document.addEventListener('focusin', (e) => { if (!yaum.active) return; const t = e.target as HTMLInputElement; if (t.dataset?.sel) t.select(); if (t.dataset?.act === 'sq') { t.select(); comboShow(''); } });
document.addEventListener('focusout', (e) => { const t = e.target as HTMLInputElement; if (t.dataset?.act === 'sq') setTimeout(() => { if (document.activeElement !== t) comboHide(); }, 120); });
// mousedown (bukan click) agar pilihan terambil sebelum kolom kehilangan fokus
document.addEventListener('mousedown', (e) => { const o = (e.target as HTMLElement).closest<HTMLElement>('#yw-opts [data-sid]'); if (o) { e.preventDefault(); comboPick(o.dataset.sid!); } });
document.addEventListener('click', (e) => { const o = (e.target as HTMLElement).closest<HTMLElement>('#yw-opts [data-sid]'); if (o) comboPick(o.dataset.sid!); });
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement; if (t.dataset?.act !== 'sq') return;
  const box = $('#yw-opts'); const n = Math.min(60, combo.list.length);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (box?.hidden) { comboShow(t.value); return; } if (!n) return; combo.hi = (combo.hi + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; $$('#yw-opts [data-sid]').forEach((o, i) => o.classList.toggle('hi', i === combo.hi)); t.setAttribute('aria-activedescendant', 'yw-o' + combo.hi); $('#yw-opts .hi')?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter') { e.preventDefault(); const x = combo.list[combo.hi]; if (x && !box?.hidden) comboPick(x.id); }
  else if (e.key === 'Escape') { comboHide(); t.blur(); }
});
addEventListener('beforeunload', (e) => { if (kotor()) e.preventDefault(); });
