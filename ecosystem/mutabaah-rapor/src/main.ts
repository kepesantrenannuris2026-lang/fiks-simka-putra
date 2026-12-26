// Mutabaah > Rapor semester: "Pratinjau & edit" — rapor F4 tampil seperti hasil cetak dan dapat diubah langsung
// (klik nilai, catatan, kelas, kamar, tanggal, ujian, tahsin, ketidakhadiran), seperti Rapor Pesantren.
// Modul tambahan yang dimuat halaman Mutabaah; memakai API Mutabaah yang sama (getRaporHalaqah / saveRaporSemester)
// dengan sesi pengguna, sehingga hak akses dan data identik dengan editor rapor Mutabaah.
import { PREDIKAT, PREDIKAT_TAHFIDZ, INDIKATOR_SINGKAT, narasiCatatan, IQRO_TOPIK, JALUR } from '../../../apps/mutabaah/lib/target';
import { raporHTML, RAPOR_CSS, SIZE, fitPage } from './rapor';
import { unduhPdf } from '../../shared/pdf';

const API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/kepesantrenan/mutabaah';
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const SVG = (d: string) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  edit: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  x: SVG('<path d="M18 6 6 18M6 6l12 12"/>'),
  print: SVG('<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>'),
  pdf: SVG('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M12 18v-6M9 15l3 3 3-3"/>'),
  check: SVG('<path d="M20 6 9 17l-5-5"/>'),
};

async function rpc(fn: string, ...args: any[]) {
  const tok = localStorage.getItem('mut_token') || '';
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, 'x-region': 'ap-southeast-1' }, body: JSON.stringify({ fn, args }) });
  let j: any; try { j = await r.json(); } catch { throw new Error('Server tidak merespons. Periksa koneksi internet.'); }
  if (!j.ok) throw new Error(j.error || 'Gagal memuat.');
  return j.data;
}

type Ctx = { hk: string; ta: string; sem: number; halaqah: { key: string; label: string }[] };
/* ---------- Kotak keluar (14 Des 2026) ----------
   Perubahan yang belum terkirim ikut disimpan di HP (localStorage) agar tidak hilang bila sinyal putus, sesi habis,
   atau aplikasi tertutup sebelum tersimpan; dikirim ulang otomatis saat rapor dibuka lagi dan dicoba ulang berkala. */
const OUTBOX = () => { try { return 'mrp-outbox:' + (JSON.parse(localStorage.getItem('mut_user') || '{}').username || ''); } catch { return 'mrp-outbox:'; } };
const outboxBaca = (): Record<string, { ta: string; sem: number; data: any; t: number }> => { try { return JSON.parse(localStorage.getItem(OUTBOX()) || '{}') || {}; } catch { return {}; } };
function outboxTulis() {
  try {
    const o = outboxBaca(), c = st.ctx;
    // Entri periode ini dibangun ulang dari antrean; entri periode lain dibiarkan.
    for (const k of Object.keys(o)) if (c && o[k].ta === c.ta && o[k].sem === c.sem && !st.pending.has(k.split('|')[0])) delete o[k];
    if (c) st.pending.forEach((data: any, id: string) => (o[`${id}|${c.ta}|${c.sem}`] = { ta: c.ta, sem: c.sem, data, t: Date.now() }));
    Object.keys(o).length ? localStorage.setItem(OUTBOX(), JSON.stringify(o)) : localStorage.removeItem(OUTBOX());
  } catch { /* penyimpanan HP penuh/dimatikan: tetap jalan seperti biasa */ }
}
const gabung = (a: any, b: any): any => { if (!a || typeof a !== 'object' || Array.isArray(a) || !b || typeof b !== 'object' || Array.isArray(b)) return b; const o = { ...a }; for (const k of Object.keys(b)) o[k] = gabung(a[k], b[k]); return o; };

const st: any = { open: false, ctx: null as Ctx | null, list: [] as any[], current: '', sel: new Set<string>(), logo: '', pending: new Map<string, any>(), saving: 0, timer: 0, loading: false, last: null as Ctx | null };
/** Sama dengan normalisasi editor rapor Mutabaah. */
const rapi = (r: any) => ({
  ...r, riwayat: r.riwayat || [], murajaah: r.murajaah || { baris: 0, rata: null, n: 0, halaman: 0, predikat: '' },
  tahsin: r.tahsin || { lulus: r.iqro_lulus ?? null, wajib: !!r.target?.iqro, materi: '', sumber: '' },
  rekap: { murajaah: '0', ...(r.rekap || {}) }, rekap_auto: { murajaah: '0', ...(r.rekap_auto || {}) },
  ujian: { kkm: 75, ...(r.ujian || {}) }, absen: { sakit: '', izin: '', alpa: '', otomatis: {}, ...(r.absen || {}) },
});
const REKAP: [string, string][] = [['hafalan_awal', 'Hafalan awal (juz)'], ['ziyadah', 'Ziyadah semester (hlm)'], ['total', 'Total hafalan (juz)'], ['murajaah', 'Total murajaah (hlm)'], ['target_semester', 'Target semester (juz)'], ['capaian', 'Capaian target']];
const byId = (id: string) => st.list.find((r: any) => r.santri.id === id);
const lengkap = (r: any) => { const n = r.aspek.filter((a: any) => a.predikat).length + (r.ujian.nilai != null ? 1 : 0) + (r.catatan ? 1 : 0); return Math.round((n / 8) * 100); };
const bolehPred = (key: string) => (key === 'tahfidz' ? PREDIKAT_TAHFIDZ : PREDIKAT) as readonly string[];

function toast(msg: string, err = false) {
  const t = document.createElement('div'); t.className = 'mrp-toast' + (err ? ' err' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 3200);
}

/* ---------- Konteks dari halaman Rapor semester Mutabaah ---------- */
function readCtx(): Ctx | null {
  const ps = $<HTMLSelectElement>('select[aria-label="Periode"]'), hs = $<HTMLSelectElement>('select[aria-label="Halaqah"]');
  if (!ps || !hs || !hs.value) return null;
  const [ta, s] = ps.value.split('|');
  return { hk: hs.value, ta, sem: Number(s) || 1, halaqah: [...hs.options].map((o) => ({ key: o.value, label: o.textContent || o.value })) };
}
function onRaporPage() { return !!$('select[aria-label="Halaqah"]') && $$('h2').some((h) => h.textContent?.trim() === 'Rapor semester'); }
function editorName(): string | null {
  // Editor rapor satu santri Mutabaah: tombol Pratinjau + PDF + Simpan di bilah bawah, nama santri pada judul.
  if (!$$('button').some((b) => b.textContent?.trim() === 'Pratinjau')) return null;
  const h = $$('h1,h2').find((x) => x.textContent && x.textContent === x.textContent.toUpperCase() && x.textContent.trim().length > 2);
  return h ? h.textContent!.trim() : null;
}

function inject() {
  if (onRaporPage()) {
    st.last = readCtx() || st.last;
    const cetak = $$('button').find((b) => b.textContent?.includes('Cetak 1 halaqah'));
    if (cetak && !$('#mrp-open')) {
      const b = document.createElement('button'); b.id = 'mrp-open'; b.type = 'button'; b.className = cetak.className.replace(/\bbg-\S+/g, '') + ' mrp-entry';
      b.innerHTML = `${IC.edit}Pratinjau &amp; edit`; b.title = 'Rapor F4 seperti hasil cetak; klik nilai atau catatan untuk mengubah';
      b.addEventListener('click', () => openEditor(readCtx()));
      cetak.before(b);
    }
  }
  const nm = editorName();
  if (nm && st.last) {
    const pv = $$('button').find((b) => b.textContent?.trim() === 'Pratinjau');
    if (pv && !$('#mrp-open2')) {
      const b = document.createElement('button'); b.id = 'mrp-open2'; b.type = 'button'; b.className = pv.className + ' mrp-entry2';
      b.innerHTML = `${IC.edit}Pratinjau &amp; edit`;
      b.addEventListener('click', () => openEditor(st.last, nm));
      pv.before(b);
    }
  }
}
let queued = 0;
new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; inject(); }); }).observe(document.documentElement, { childList: true, subtree: true });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject, { once: true }); else inject();
document.addEventListener('change', (e) => { const t = e.target as HTMLElement; if (t.matches?.('select[aria-label="Periode"],select[aria-label="Halaqah"]')) st.last = readCtx(); }, true);

/* ---------- Lapisan editor ---------- */
async function openEditor(ctx: Ctx | null, nama?: string) {
  if (!ctx) { toast('Pilih halaqah terlebih dahulu.', true); return; }
  st.ctx = { ...ctx }; st.open = true; st.sel = new Set(); st.current = '';
  if (!$('#mrp-style')) document.head.insertAdjacentHTML('beforeend', `<style id="mrp-style">${RAPOR_CSS}</style>`);
  if (!st.logo) fetch('/logo-mark.png').then((r) => r.blob()).then((b) => new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(b); })).then((u) => { st.logo = u; draw(); }).catch(() => {});
  document.documentElement.classList.add('mrp-lock');
  rpc('getHalaqahVerifikasi', st.ctx.ta, st.ctx.sem).then((d: any) => { st.verHalaqah = d?.halaqah || []; if (st.verHalaqah.length && st.list.length) render(); }).catch(() => {});
  await load(nama);
}
async function load(nama?: string) {
  shell('<div class="mrp-loading"><span></span>Memuat rapor…</div>');
  try {
    const d = await rpc('getRaporHalaqah', st.ctx.hk, st.ctx.ta, st.ctx.sem);
    st.list = (d.santri || []).map(rapi);
    const o = outboxBaca(); let pulih = 0;
    for (const [k, v] of Object.entries(o)) { const id = k.split('|')[0]; if (v.ta === st.ctx.ta && v.sem === st.ctx.sem && st.list.some((r: any) => r.santri.id === id)) { st.pending.set(id, gabung(st.pending.get(id) || {}, v.data)); pulih++; } }
    if (pulih) { toast(`${pulih} rapor punya perubahan yang belum terkirim — sedang disimpan ulang.`); setTimeout(flush, 300); }
    const hit = nama && st.list.find((r: any) => String(r.santri.nama).toUpperCase() === nama.toUpperCase());
    st.current = hit ? hit.santri.id : st.list[0]?.santri.id || '';
    render();
  } catch (e: any) { shell(`<div class="mrp-empty"><b>Rapor belum dapat dimuat.</b><p>${esc(e.message)}</p><button class="mrp-btn primary" data-a="reload">Coba lagi</button></div>`); }
}
function shell(body: string) {
  let root = $('#mrp');
  if (!root) { root = document.createElement('div'); root.id = 'mrp'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Pratinjau dan edit rapor'); document.body.append(root); }
  const c = st.ctx as Ctx;
  const pOpt = (() => { const [y] = c.ta.split('/').map(Number); const out: string[] = []; for (const a of [y - 1, y, y + 1]) for (const s of [1, 2]) out.push(`<option value="${a}/${a + 1}|${s}" ${`${a}/${a + 1}` === c.ta && s === c.sem ? 'selected' : ''}>${a}/${a + 1} · Semester ${s} (${s === 1 ? 'Ganjil' : 'Genap'})</option>`); return out.join(''); })();
  root.innerHTML = `<header class="mrp-head"><div class="mrp-title"><small>Rapor Al-Qur'an</small><b>Pratinjau &amp; edit</b></div>
    <select data-a="periode" aria-label="Periode">${pOpt}</select>
    <select data-a="halaqah" aria-label="Halaqah">${c.halaqah.map((h) => `<option value="${esc(h.key)}" ${h.key === c.hk ? 'selected' : ''}>${esc(h.label)}</option>`).join('')}</select>
    <span class="mrp-grow"></span>${st.verHalaqah?.length ? `<button class="mrp-btn" data-a="verlist">${IC.check}Verifikasi halaqah lain</button>` : ''}<button class="mrp-btn" data-a="close">${IC.x}Tutup</button></header><div class="mrp-body">${body}</div>`;
  saveBar();
}
function render() {
  if (!st.list.length) { shell('<div class="mrp-empty"><b>Belum ada santri pada halaqah ini.</b></div>'); return; }
  const n = st.sel.size;
  const items = st.list.map((r: any) => { const p = lengkap(r); return `<li class="${r.santri.id === st.current ? 'on' : ''}"><label class="mrp-chk"><input type="checkbox" data-a="sel" data-id="${esc(r.santri.id)}" ${st.sel.has(r.santri.id) ? 'checked' : ''}><span class="mrp-sr">Pilih ${esc(r.santri.nama)}</span></label>
    <button data-a="cur" data-id="${esc(r.santri.id)}"><b>${esc(r.santri.nama)}</b><span class="mrp-meter"><i style="width:${p}%"></i></span><small>${p}% lengkap${st.pending.has(r.santri.id) ? ' · belum disimpan' : ''}</small></button></li>`; }).join('');
  shell(`<div class="mrp-layout"><aside class="mrp-list"><div class="mrp-list-head"><label class="mrp-chk"><input type="checkbox" data-a="selall" ${n && n === st.list.length ? 'checked' : ''}><span>Pilih semua</span></label><small>${n} dipilih</small></div><ul>${items}</ul></aside>
    <section class="mrp-preview"><div class="mrp-actions"><span class="mrp-muted">F4 · 215 × 330 mm · 1 lembar</span><span class="mrp-grow"></span>
      <button class="mrp-btn" data-a="print1">${IC.print}Cetak santri ini</button><button class="mrp-btn" data-a="pdf1">${IC.pdf}PDF santri ini</button>
      <button class="mrp-btn primary" data-a="printsel" ${n ? '' : 'disabled'}>${IC.print}Cetak ${n || ''} terpilih</button><button class="mrp-btn primary" data-a="pdfsel" ${n ? '' : 'disabled'}>${IC.pdf}PDF ${n || ''} terpilih</button></div>
      <div id="mrp-verif" class="mrp-verif"></div>
      <p class="mrp-muted mrp-tip">Klik nilai, catatan, kelas, tanggal, ujian, tahsin (termasuk jalur santri &amp; Iqro'), riwayat hafalan, atau ketidakhadiran pada rapor untuk mengubahnya. Perubahan tersimpan otomatis ke Mutabaah. Teks hijau = otomatis dari aplikasi. Kamar diambil dari data kamar Rapor Pesantren.</p>
      <div class="mrp-scroll"><div id="mrp-preview"></div></div></section></div>`);
  draw();
}
function draw() {
  const box = $('#mrp-preview'); if (!box) return;
  const r = byId(st.current); if (!r) { box.innerHTML = ''; return; }
  box.innerHTML = raporHTML(r, st.logo, r.boleh_ubah !== false);
  const vb = $('#mrp-verif'); if (vb) vb.innerHTML = verifBar(r);
  const pg = $<HTMLElement>('.rt-page', box); if (pg) fitPage(pg);
  const sc = $<HTMLElement>('.mrp-scroll'); if (sc && pg) { const k = Math.min(1, (sc.clientWidth - 10) / pg.offsetWidth); box.style.transform = `scale(${k})`; box.style.height = pg.offsetHeight * k + 'px'; }
}
async function close() {
  await flush();
  $('#mrp')?.remove(); $('#mrp-save')?.remove(); $('.mrp-pop')?.remove();
  document.documentElement.classList.remove('mrp-lock'); st.open = false;
  // Muat ulang daftar Mutabaah agar nilai baru tampil: pilih ulang halaqah yang sama.
  const hs = $<HTMLSelectElement>('select[aria-label="Halaqah"]');
  if (hs) { const v = hs.value; const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!; const other = [...hs.options].find((o) => o.value !== v); if (other) { setter.call(hs, other.value); hs.dispatchEvent(new Event('change', { bubbles: true })); setter.call(hs, v); hs.dispatchEvent(new Event('change', { bubbles: true })); } }
}

/* ---------- Ubah & simpan (format sama dengan editor rapor Mutabaah) ---------- */
function queue(id: string, f: (b: any) => void) {
  const b = st.pending.get(id) || { pelengkap: {}, aspek: {} }; f(b); st.pending.set(id, b); outboxTulis(); saveBar();
  clearTimeout(st.timer); st.timer = setTimeout(flush, 800) as any;
}
async function flush() {
  if (st.saving || !st.pending.size) return;
  const jobs = [...st.pending]; st.pending.clear(); st.saving = jobs.length; saveBar();
  for (const [id, data] of jobs) {
    try {
      const baru = await rpc('saveRaporSemester', id, st.ctx.ta, st.ctx.sem, data);
      const i = st.list.findIndex((x: any) => x.santri.id === id); if (i >= 0 && baru?.santri) st.list[i] = rapi(baru);
    } catch (e: any) { toast(`${e.message} — perubahan disimpan di HP dan dikirim ulang otomatis.`, true); st.pending.set(id, gabung(data, st.pending.get(id) || {})); }
    st.saving--; saveBar();
  }
  outboxTulis();
  if (st.open) { draw(); $$('#mrp .mrp-list li').forEach((li) => { const id = li.querySelector('[data-a=cur]')?.getAttribute('data-id') || ''; const r = byId(id); const s = li.querySelector('small'); if (r && s) s.textContent = `${lengkap(r)}% lengkap${st.pending.has(id) ? ' · belum disimpan' : ''}`; const m = li.querySelector<HTMLElement>('.mrp-meter i'); if (r && m) m.style.width = lengkap(r) + '%'; }); }
}
function setAspek(r: any, key: string, p: string, ket?: string) {
  const a = r.aspek.find((x: any) => x.key === key);
  a.predikat = p; a.otomatis = false;
  if (ket !== undefined) { a.keterangan = ket; a.ket_otomatis = false; } else if (a.ket_otomatis || !a.keterangan) { a.keterangan = p ? INDIKATOR_SINGKAT[key]?.[p] || '' : ''; a.ket_otomatis = true; }
  queue(r.santri.id, (b) => (b.aspek[key] = { p: a.predikat, k: a.keterangan }));
}
function saveBar() {
  let bar = $('#mrp-save');
  if (!st.open) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'mrp-save'; bar.setAttribute('aria-live', 'polite'); document.body.append(bar); }
  bar.className = st.saving ? 'busy' : st.pending.size ? 'dirty' : 'clean';
  bar.innerHTML = st.saving ? '<span class="mrp-dot"></span>Menyimpan…' : st.pending.size ? `<span class="mrp-dot"></span>${st.pending.size} santri belum disimpan <button data-a="save">Simpan</button>` : `${IC.check}Semua tersimpan`;
}
function popover(target: HTMLElement) {
  const key = target.dataset.edit!; const r = byId(st.current); if (!r) return;
  if (r.boleh_ubah === false) { toast('Rapor halaqah ini hanya untuk dilihat & diverifikasi.', true); return; }
  $('.mrp-pop')?.remove();
  const pop = document.createElement('div'); pop.className = 'mrp-pop'; pop.setAttribute('role', 'dialog');
  const btns = '<div class="mrp-pop-act"><button class="mrp-btn" data-x="batal">Batal</button><button class="mrp-btn accent" data-x="ok">Simpan</button></div>';
  if (key.startsWith('aspek.')) {
    const k = key.slice(6), a = r.aspek.find((x: any) => x.key === k);
    pop.innerHTML = `<b>${esc(a.label)}</b><div class="mrp-choice">${bolehPred(k).map((p) => `<button type="button" data-p="${p}" class="${a.predikat === p ? 'on' : ''}">${p}</button>`).join('')}</div>
      <label>Catatan singkat<textarea rows="3" maxlength="200">${esc(a.keterangan)}</textarea></label><div class="mrp-pop-act"><button class="mrp-btn" data-x="kosong">Kosongkan</button><span class="mrp-grow"></span><button class="mrp-btn" data-x="batal">Batal</button><button class="mrp-btn accent" data-x="ok">Simpan</button></div>`;
  } else if (key === 'catatan') pop.innerHTML = `<b>Catatan pembinaan</b><textarea rows="7" maxlength="1000">${esc(r.catatan)}</textarea><button type="button" class="mrp-btn ghost" data-x="auto">Susun otomatis dari nilai</button>${btns}`;
  else if (key === 'absen') pop.innerHTML = `<b>Ketidakhadiran</b><div class="mrp-trio">${['sakit', 'izin', 'alpa'].map((k) => `<label>${k[0].toUpperCase() + k.slice(1)}<input inputmode="numeric" data-k="${k}" value="${esc(r.absen[k])}"><small>otomatis ${esc(r.absen.otomatis?.[k] ?? '')}</small></label>`).join('')}</div>${btns}`;
  else if (key === 'ujian') pop.innerHTML = `<b>Nilai ujian manual (0–100)</b><p class="mrp-muted">Belum ada ujian final di menu Ujian Semester. Isi bila santri diuji di luar aplikasi.</p><input inputmode="decimal" value="${esc(r.ujian_manual)}">${btns}`;
  else if (key === 'tahsin') {
    // Jalur santri & blok Iqro'/Tahsin klasikal (Draf Revisi Panduan Rapor Al-Qur'an 2026/2027).
    const th = r.tahsin, bawaan = !!th.bawaan, iq = r.iqro || {};
    pop.classList.add('mrp-pop-wide');
    pop.innerHTML = `<b>Jalur & tahsin / Iqro'</b>
      <label>Jalur santri<select data-k="jalur">${JALUR.map((j) => `<option value="${j.id}" ${r.jalur === j.id ? 'selected' : ''}>${j.label}</option>`).join('')}</select></label>
      <p class="mrp-muted mrp-small">Fokus Tahsin/Talaqqi: ziyadah kosong tidak otomatis C, predikat tahfidz dari ketuntasan tahsin. Fokus Sertifikasi: predikat dari capaian murajaah (5 hlm/pekan) dan sertifikasi.</p>
      <label class="mrp-check"><input type="checkbox" data-k="aktif" ${th.aktif ? 'checked' : ''} ${bawaan ? 'disabled' : ''}> Masih tahap Tahsin/Iqro' ${bawaan ? '<small>(otomatis aktif untuk kelas 7 &amp; 10)</small>' : '<small>(centang untuk kelas 8, 9, 11, 12 yang masih tahsin)</small>'}</label>
      <div class="mrp-iqro" ${th.aktif ? '' : 'hidden'}><small class="mrp-muted">Penilaian Iqro'/Tahsin klasikal (hal. 15–54) · ${th.tuntas || 0}/${th.total || IQRO_TOPIK.length} tuntas (B ke atas)</small>
        ${IQRO_TOPIK.map((t) => `<div class="mrp-iq-row"><span>${esc(t.tema)} <small>hal. ${t.hal}</small></span><span class="mrp-iq-p" data-topik="${t.id}">${PREDIKAT.map((p) => `<button type="button" data-iq="${p}" class="${iq[t.id]?.p === p ? 'on' : ''}">${p}</button>`).join('')}</span></div>`).join('')}</div>
      <label>Status lulus tahsin / Iqro'<select data-k="lulus"><option value="">Belum ada hasil</option><option value="1" ${r.iqro_lulus === true ? 'selected' : ''}>Lulus</option><option value="0" ${r.iqro_lulus === false ? 'selected' : ''}>Belum lulus</option></select></label>
      <label>Materi terakhir<input data-k="materi" maxlength="60" value="${esc(th.materi)}"></label>${btns}`;
    pop.addEventListener('change', (ev) => { const t = ev.target as HTMLElement; if ((t as HTMLInputElement).dataset.k === 'aktif' || (t as HTMLSelectElement).dataset.k === 'jalur') { const on = bawaan || (pop.querySelector('[data-k=aktif]') as HTMLInputElement).checked || (pop.querySelector('[data-k=jalur]') as HTMLSelectElement).value === 'tahsin'; (pop.querySelector('.mrp-iqro') as HTMLElement).hidden = !on; } });
  }
  else if (key === 'kelas' || key === 'kamar') pop.innerHTML = `<b>${key === 'kelas' ? 'Kelas' : 'Kamar'}</b><input maxlength="${key === 'kelas' ? 12 : 40}" value="${esc(r.identitas[key])}">${btns}`;
  else if (key === 'rekap') pop.innerHTML = `<b>Ringkasan capaian</b><p class="mrp-muted">Otomatis dari setoran & sertifikasi; ubah bila perlu. Kosongkan untuk kembali ke nilai otomatis.</p><div class="mrp-duo">${REKAP.map(([k, l]) => `<label>${l}<input data-k="${k}" value="${esc(r.rekap[k])}" ${k === 'capaian' ? 'maxlength="30"' : 'inputmode="decimal" maxlength="8"'}><small>otomatis ${esc(r.rekap_auto?.[k] ?? '')}</small></label>`).join('')}</div>${btns}`;
  else if (key === 'riwayat') {
    // Riwayat hafalan: maks. 4 baris (yang tercetak). Kosongkan semua / "Kembali otomatis" = susunan otomatis dari aplikasi.
    const rows: any[] = (r.riwayat || []).slice(0, 4);
    const baris = (x: any = { judul: '', isi: '' }) => `<div class="mrp-rw"><input data-k="judul" maxlength="40" placeholder="Judul (mis. Juz 30)" value="${esc(x.judul)}"><textarea data-k="isi" rows="2" maxlength="220" placeholder="Keterangan">${esc(x.isi)}</textarea><button type="button" class="mrp-btn ghost" data-x="hapus" aria-label="Hapus baris">${IC.x}</button></div>`;
    pop.classList.add('mrp-pop-wide');
    pop.innerHTML = `<b>Riwayat hafalan</b><p class="mrp-muted mrp-small">Maksimal 4 baris tercetak. ${r.riwayat_diubah ? 'Saat ini memakai isian manual.' : 'Saat ini disusun otomatis dari nilai per surat dan sertifikasi.'}</p>
      <div class="mrp-rws">${rows.map(baris).join('') || baris()}</div>
      <div class="mrp-pop-act"><button class="mrp-btn" data-x="tambah">Tambah baris</button><button class="mrp-btn" data-x="otomatis">Kembali otomatis</button><span class="mrp-grow"></span><button class="mrp-btn" data-x="batal">Batal</button><button class="mrp-btn accent" data-x="ok">Simpan</button></div>`;
    pop.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest('button') as HTMLElement | null; if (!b) return;
      if (b.dataset.x === 'hapus') { b.closest('.mrp-rw')?.remove(); ev.stopImmediatePropagation(); }
      else if (b.dataset.x === 'tambah') { const box = pop.querySelector('.mrp-rws')!; if (box.children.length < 4) box.insertAdjacentHTML('beforeend', baris()); else toast('Maksimal 4 baris tercetak.', true); ev.stopImmediatePropagation(); }
      else if (b.dataset.x === 'otomatis') { r.riwayat = r.riwayat_auto || []; r.riwayat_diubah = false; queue(r.santri.id, (x) => (x.pelengkap.riwayat = null)); pop.remove(); draw(); ev.stopImmediatePropagation(); }
    }, true);
  }
  else if (key === 'tanggal') pop.innerHTML = `<b>Tanggal rapor</b><input type="date" value="${esc(r.ttd.tanggal)}">${btns}`;
  else if (key === 'muhaffiz') {
    const sama = st.list.filter((x: any) => x.santri.musyrif === r.santri.musyrif).length;
    pop.innerHTML = `<b>Nama musyrif/ah di rapor</b><input maxlength="100" value="${esc(r.ttd.muhaffiz)}"><p class="mrp-muted mrp-small">Berlaku untuk <b>semua rapor santri binaan</b> ${esc(r.ttd.muhaffiz || 'musyrif/ah ini')} (${sama} di daftar ini), di Rapor Al-Qur'an dan Rapor Pesantren. Tulis lengkap dengan gelar bila ada, tanpa Ust./Usth. Kosongkan untuk kembali ke nama akun.</p>${btns}`;
  }
  else return;
  document.body.append(pop);
  const b = target.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, b.left + b.width / 2 - pop.offsetWidth / 2)) + 'px';
  pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, b.bottom + 8)) + 'px';
  (pop.querySelector('textarea,input,select,button') as HTMLElement)?.focus();
  let pred: string | null = null;
  const done = () => pop.remove();
  pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(); } });
  pop.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (!t) return;
    const k = key.slice(6), ta = pop.querySelector('textarea') as HTMLTextAreaElement | null;
    if (t.dataset.iq !== undefined) { const row = t.parentElement!; const was = t.classList.contains('on'); $$('button', row).forEach((x) => x.classList.remove('on')); if (!was) t.classList.add('on'); return; }
    if (t.dataset.p !== undefined) { pred = t.dataset.p; $$('.mrp-choice button', pop).forEach((x) => x.classList.toggle('on', x === t)); const a = r.aspek.find((x: any) => x.key === k); if (ta && (a.ket_otomatis || !ta.value)) ta.value = INDIKATOR_SINGKAT[k]?.[pred] || ''; return; }
    if (t.dataset.x === 'batal') return done();
    if (t.dataset.x === 'kosong') { pred = ''; $$('.mrp-choice button', pop).forEach((x) => x.classList.remove('on')); if (ta) ta.value = ''; return; }
    if (t.dataset.x === 'auto' && ta) { const p = Object.fromEntries(r.aspek.map((a: any) => [a.key, a.predikat])); ta.value = narasiCatatan(p, r.santri.gender, { ziyadah_hal: Number(String(r.rekap.ziyadah).replace(',', '.')) || 0, target_juz: r.target?.semester, murajaah_rata: r.murajaah?.rata, murajaah_n: r.murajaah?.n, ujian: r.ujian.nilai }); return; }
    if (t.dataset.x !== 'ok') return;
    const id = r.santri.id;
    if (key.startsWith('aspek.')) { const a = r.aspek.find((x: any) => x.key === k); const ket = ta!.value; setAspek(r, k, pred ?? a.predikat, ket !== a.keterangan ? ket : undefined); }
    else if (key === 'catatan') { r.catatan = ta!.value; r.catatan_otomatis = false; queue(id, (x) => (x.catatan = r.catatan)); }
    else if (key === 'absen') { const v: any = {}; $$<HTMLInputElement>('input', pop).forEach((x) => (v[x.dataset.k!] = x.value.replace(/\D/g, ''))); Object.assign(r.absen, v); queue(id, (x) => (x.pelengkap.absen = { sakit: r.absen.sakit, izin: r.absen.izin, alpa: r.absen.alpa })); }
    else if (key === 'ujian') { const v = (pop.querySelector('input') as HTMLInputElement).value.trim(); const n = Number(v.replace(',', '.')); if (v && !(n >= 0 && n <= 100)) { toast('Nilai ujian 0–100.', true); return; } r.ujian_manual = v; queue(id, (x) => (x.pelengkap.ujian_manual = v)); }
    else if (key === 'tahsin') {
      const s = (pop.querySelector('[data-k=lulus]') as HTMLSelectElement).value; r.iqro_lulus = s === '' ? null : s === '1'; r.tahsin.lulus = r.iqro_lulus; r.tahsin.materi = (pop.querySelector('[data-k=materi]') as HTMLInputElement).value;
      const jalur = (pop.querySelector('[data-k=jalur]') as HTMLSelectElement).value, aktif = (pop.querySelector('[data-k=aktif]') as HTMLInputElement).checked;
      const iqro: Record<string, { p: string; k: string }> = {}; $$('[data-topik]', pop).forEach((row) => { const on = row.querySelector('button.on') as HTMLElement | null; if (on) iqro[row.dataset.topik!] = { p: on.dataset.iq!, k: r.iqro?.[row.dataset.topik!]?.k || '' }; });
      r.jalur = jalur; r.iqro = iqro;
      queue(id, (x) => { x.pelengkap.iqro_lulus = r.iqro_lulus; x.pelengkap.tahsin_materi = r.tahsin.materi; x.pelengkap.jalur = jalur; if (!r.tahsin.bawaan) x.pelengkap.tahsin_aktif = aktif; x.pelengkap.iqro = iqro; });
    }
    else if (key === 'kelas' || key === 'kamar') { r.identitas[key] = (pop.querySelector('input') as HTMLInputElement).value; queue(id, (x) => (x.pelengkap[key] = r.identitas[key])); }
    else if (key === 'rekap') { const rk: any = {}; $$<HTMLInputElement>('input', pop).forEach((x) => { const k2 = x.dataset.k!; const v = x.value.trim() || String(r.rekap_auto?.[k2] ?? ''); if (v !== String(r.rekap[k2] ?? '')) { rk[k2] = v; r.rekap[k2] = v; } }); if (Object.keys(rk).length) queue(id, (x) => (x.pelengkap.rekap = { ...(x.pelengkap.rekap || {}), ...rk })); }
    else if (key === 'riwayat') { const isi = $$('.mrp-rw', pop).map((x) => ({ judul: (x.querySelector('[data-k=judul]') as HTMLInputElement).value.trim(), isi: (x.querySelector('[data-k=isi]') as HTMLTextAreaElement).value.trim() })).filter((x) => x.judul || x.isi); r.riwayat = isi.length ? isi : r.riwayat_auto || []; r.riwayat_diubah = isi.length > 0; queue(id, (x) => (x.pelengkap.riwayat = isi.length ? isi : null)); }
    else if (key === 'tanggal') { r.ttd.tanggal = (pop.querySelector('input') as HTMLInputElement).value; queue(id, (x) => (x.pelengkap.tanggal = r.ttd.tanggal)); }
    else if (key === 'muhaffiz') {
      const v = (pop.querySelector('input') as HTMLInputElement).value.trim().replace(/\s+/g, ' ');
      if (!r.ttd.muhaffiz_username) { toast('Akun musyrif/ah santri ini tidak ditemukan; hubungi admin.', true); return; }
      const ok = pop.querySelector('[data-x=ok]') as HTMLButtonElement; ok.disabled = true;
      rpc('setNamaRapor', r.ttd.muhaffiz_username, v).then((res: any) => {
        const tampil = res?.nama_tampil || v, tuju = st.list.filter((x: any) => x.ttd.muhaffiz_username === r.ttd.muhaffiz_username);
        for (const x of tuju) { x.ttd.muhaffiz_auto = tampil; if (!x.ttd.muhaffiz_diubah) x.ttd.muhaffiz = tampil; }
        toast(`Nama di rapor diperbarui untuk semua santri binaan (${tuju.length} di daftar ini).`); done(); draw();
      }).catch((e: any) => { ok.disabled = false; toast(e.message, true); });
      return;
    }
    done(); draw();
  });
  // Ketuk di luar jendela: isian yang berubah DISIMPAN (dulu dibuang tanpa peringatan — penyebab nilai hilang, 14 Des 2026).
  const jejak = () => [...pop.querySelectorAll<HTMLInputElement>('input,textarea,select')].map((x) => (x.type === 'checkbox' ? String(x.checked) : x.value)).join('\u0001') + '|' + [...pop.querySelectorAll('button.on')].map((x) => x.textContent).join(',');
  const awal = jejak();
  setTimeout(() => document.addEventListener('pointerdown', function out(ev) {
    if (!pop.isConnected) { document.removeEventListener('pointerdown', out); return; }
    if (pop.contains(ev.target as Node)) return;
    document.removeEventListener('pointerdown', out);
    if (jejak() !== awal || pred !== null) (pop.querySelector('[data-x=ok]') as HTMLElement | null)?.click(); else done();
  }), 0);
}

/* ---------- Cetak & PDF ---------- */
const pagesHTML = (ids: string[]) => ids.map((id) => raporHTML(byId(id), st.logo, false)).join('');
async function printPages(ids: string[]) {
  await flush();
  $('#mrp-print')?.remove();
  const host = document.createElement('div'); host.id = 'mrp-print';
  host.innerHTML = `<style>@page{size:215mm 330mm;margin:0}</style>` + pagesHTML(ids);
  document.body.append(host); $$<HTMLElement>('.rt-page', host).forEach(fitPage);
  const fin = () => { host.remove(); removeEventListener('afterprint', fin); }; addEventListener('afterprint', fin);
  document.fonts.ready.then(() => setTimeout(() => print(), 80));
}
async function pdf(ids: string[]) {
  await flush();
  const host = document.createElement('div'); host.className = 'mrp-offscreen'; host.innerHTML = pagesHTML(ids); document.body.append(host);
  const bar = document.createElement('div'); bar.className = 'mrp-toast'; bar.setAttribute('role', 'status'); document.body.append(bar);
  try {
    await document.fonts.ready; $$<HTMLElement>('.rt-page', host).forEach(fitPage);
    const h = st.ctx.halaqah.find((x: any) => x.key === st.ctx.hk);
    const nama = ids.length === 1 ? `Rapor Al-Qur'an ${byId(ids[0]).santri.nama} ${st.ctx.ta.replace('/', '-')} S${st.ctx.sem}` : `Rapor Al-Qur'an ${h ? h.label.replace(/\s*\(\d+\)$/, '') : 'Halaqah'} ${st.ctx.ta.replace('/', '-')} S${st.ctx.sem}`;
    await unduhPdf($$<HTMLElement>('.rt-page', host), SIZE, RAPOR_CSS, nama, (i, n) => { bar.textContent = `Menyusun PDF ${i + 1} dari ${n}…`; });
    bar.textContent = 'PDF siap diunduh.';
  } catch { bar.textContent = 'Browser belum bisa menyusun PDF langsung. Membuka dialog cetak: pilih "Simpan sebagai PDF".'; printPages(ids); }
  finally { host.remove(); setTimeout(() => bar.remove(), 2600); }
}

/* ---------- Peristiwa ---------- */
document.addEventListener('click', (e) => {
  if (!st.open) return;
  const ed = (e.target as HTMLElement).closest<HTMLElement>('#mrp-preview [data-edit]'); if (ed) { popover(ed); return; }
  const t = (e.target as HTMLElement).closest<HTMLElement>('#mrp [data-a], #mrp-save [data-a]'); if (!t) return;
  const a = t.dataset.a, sel = () => st.list.filter((r: any) => st.sel.has(r.santri.id)).map((r: any) => r.santri.id);
  if (a === 'close') close();
  else if (a === 'reload') load();
  else if (a === 'save') flush();
  else if (a === 'cur') { st.current = t.dataset.id; $$('#mrp .mrp-list li').forEach((li) => li.classList.toggle('on', !!li.querySelector(`[data-id="${CSS.escape(st.current)}"]`))); draw(); }
  else if (a === 'print1') printPages([st.current]);
  else if (a === 'pdf1') pdf([st.current]);
  else if (a === 'printsel') printPages(sel());
  else if (a === 'pdfsel') pdf(sel());
  else if (a === 'verif1') verifikasi([st.current], false);
  else if (a === 'verbatal') verifikasi([st.current], true);
  else if (a === 'verall') verifikasi(st.list.filter((r: any) => r.bisa_verifikasi).map((r: any) => r.santri.id), false);
  else if (a === 'riw1') riwayat(st.current);
  else if (a === 'riwhk') riwayat('');
  else if (a === 'cek') cekData();
  else if (a === 'aicat') aiCatatan();
  else if (a === 'airiw') aiRiwayat();
  else if (a === 'verlist') daftarVerifikasi();
  else if (a === 'verbuka') { flush().then(() => { const h = st.verHalaqah.find((x: any) => x.key === t.dataset.hk); if (h && !st.ctx.halaqah.some((x: any) => x.key === h.key)) st.ctx.halaqah.push({ key: h.key, label: `${h.label} · ${h.musyrif} (verifikasi)` }); st.ctx.hk = t.dataset.hk; st.sel = new Set(); $('#mrp-modal')?.remove(); load(); }); }
  else if (a === 'modaltutup') $('#mrp-modal')?.remove();
  else if (a === 'aipakai') aiPakai(t.dataset.k!);
});
document.addEventListener('change', async (e) => {
  if (!st.open) return;
  const t = e.target as HTMLInputElement; const a = t.dataset?.a; if (!a || !t.closest('#mrp')) return;
  if (a === 'sel') { t.checked ? st.sel.add(t.dataset.id) : st.sel.delete(t.dataset.id); render(); }
  else if (a === 'selall') { st.sel = t.checked ? new Set(st.list.map((r: any) => r.santri.id)) : new Set(); render(); }
  else if (a === 'periode' || a === 'halaqah') { await flush(); if (a === 'halaqah') st.ctx.hk = t.value; else { const [ta, s] = t.value.split('|'); st.ctx.ta = ta; st.ctx.sem = Number(s); } st.sel = new Set(); load(); }
});
document.addEventListener('keydown', (e) => {
  if (!st.open) return;
  const t = e.target as HTMLElement;
  if ((e.key === 'Enter' || e.key === ' ') && t.dataset?.edit && t.closest('#mrp-preview')) { e.preventDefault(); popover(t); }
  else if (e.key === 'Escape' && $('#mrp-modal')) $('#mrp-modal')!.remove();
  else if (e.key === 'Escape' && !$('.mrp-pop')) close();
});
addEventListener('resize', () => st.open && draw());
addEventListener('beforeunload', (e) => { if (st.pending.size) { flush(); e.preventDefault(); } });
// HP: aplikasi ditinggalkan/dikunci → kirim segera; masih ada yang tertunda → coba ulang tiap 15 detik.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && st.pending.size) { clearTimeout(st.timer); flush(); } });
setInterval(() => { if (st.pending.size && !st.saving && navigator.onLine !== false) flush(); }, 15000);


/* ---------- Verifikasi, riwayat pengisian, cek data & AI bawaan perangkat (17 Des 2026) ---------- */
const tglPendek = (iso: string) => { try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };
function verifBar(r: any) {
  const v = r.verifikasi, nVer = st.list.filter((x: any) => x.verifikasi).length, bisa = st.list.filter((x: any) => x.bisa_verifikasi).length;
  const status = v ? `<span class="mrp-chip ok">${IC.check}Terverifikasi · ${esc(v.nama || v.oleh)} · ${esc(tglPendek(v.pada))}</span>` : `<span class="mrp-chip">Belum diverifikasi</span>`;
  return `${status}<small class="mrp-muted">${nVer}/${st.list.length} terverifikasi${r.boleh_ubah === false ? ' · hanya lihat' : ''}</small><span class="mrp-grow"></span>
    ${r.bisa_verifikasi ? (v ? `<button class="mrp-btn" data-a="verbatal">Batalkan verifikasi</button>` : `<button class="mrp-btn accent" data-a="verif1">${IC.check}Verifikasi santri ini</button>`) : ''}
    ${bisa > 1 ? `<button class="mrp-btn" data-a="verall">Verifikasi semua (${bisa})</button>` : ''}
    <button class="mrp-btn" data-a="riw1">Riwayat santri</button><button class="mrp-btn" data-a="riwhk">Riwayat halaqah</button>
    <button class="mrp-btn" data-a="cek">Cek data</button>
    ${r.boleh_ubah !== false ? `<button class="mrp-btn" data-a="aicat">AI: catatan</button><button class="mrp-btn" data-a="airiw">AI: riwayat</button>` : ''}`;
}
function modal(judul: string, isi: string) {
  $('#mrp-modal')?.remove();
  const m = document.createElement('div'); m.id = 'mrp-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', judul);
  m.innerHTML = `<div class="mrp-modal-box"><header><b>${esc(judul)}</b><span class="mrp-grow"></span><button class="mrp-btn" data-a="modaltutup">${IC.x}Tutup</button></header><div class="mrp-modal-isi">${isi}</div></div>`;
  ($('#mrp') || document.body).append(m);
  m.addEventListener('click', (e) => { if (e.target === m) m.remove(); });
  return m;
}
async function verifikasi(ids: string[], batal: boolean) {
  if (!ids.length) return;
  await flush();
  const nama = ids.length === 1 ? byId(ids[0])?.santri.nama : `${ids.length} santri`;
  const teks = batal ? `Batalkan verifikasi rapor ${nama}?` : `Verifikasi rapor ${nama}?\n\nAngka total hafalan di rapor akan disimpan sebagai hafalan terverifikasi sampai bulan ini, sehingga Beranda, papan capaian & total hafalan mengikuti rapor. Catatan setoran pekanan tidak diubah. Rapor yang diubah sesudah diverifikasi perlu diverifikasi ulang.`;
  if (!confirm(teks)) return;
  try {
    const res = await rpc('verifikasiRapor', ids, st.ctx.ta, st.ctx.sem, batal);
    for (const h of res?.hasil || []) { const r = byId(h.id); if (r) r.verifikasi = h.verifikasi; }
    toast(batal ? 'Verifikasi dibatalkan.' : `${(res?.hasil || []).length} rapor terverifikasi.`); draw();
    st.verHalaqah && rpc('getHalaqahVerifikasi', st.ctx.ta, st.ctx.sem).then((d: any) => (st.verHalaqah = d?.halaqah || [])).catch(() => {});
  } catch (e: any) { toast(e.message, true); }
}
async function daftarVerifikasi() {
  const m = modal('Verifikasi rapor halaqah', '<div class="mrp-loading"><span></span>Memuat…</div>');
  try {
    const d = await rpc('getHalaqahVerifikasi', st.ctx.ta, st.ctx.sem); st.verHalaqah = d?.halaqah || [];
    const isi = st.verHalaqah.length ? `<ul class="mrp-riw">${st.verHalaqah.map((h: any) => `<li><button class="mrp-btn" data-a="verbuka" data-hk="${esc(h.key)}">Buka</button> <b>${esc(h.musyrif)}</b> · ${esc(h.unit)} · ${esc(h.label)} <small class="mrp-muted">${h.terverifikasi}/${h.jumlah} terverifikasi</small></li>`).join('')}</ul>` : '<p>Tidak ada halaqah lain dalam kewenangan verifikasi Anda.</p>';
    ($('.mrp-modal-isi', m) as HTMLElement).innerHTML = isi;
  } catch (e: any) { ($('.mrp-modal-isi', m) as HTMLElement).innerHTML = `<p>${esc(e.message)}</p>`; }
}
const nilaiRiw = (v: any): string => v == null || v === '' ? '—' : typeof v === 'string' ? v : Array.isArray(v) ? v.map((x: any) => (x && typeof x === 'object' ? [x.judul, x.isi].filter(Boolean).join(': ') : String(x))).join(' · ')
  : typeof v === 'object' ? (v.p !== undefined && v.k !== undefined ? [v.p, v.k].filter(Boolean).join(' — ') : Object.entries(v).filter(([, x]) => x !== '' && x != null).map(([k, x]) => `${k}: ${typeof x === 'object' ? JSON.stringify(x) : x}`).join(', ')) : String(v);
async function riwayat(sid: string) {
  const judul = sid ? `Riwayat pengisian · ${byId(sid)?.santri.nama || ''}` : 'Riwayat pengisian halaqah';
  const m = modal(judul, '<div class="mrp-loading"><span></span>Memuat…</div>');
  try {
    const d = await rpc('getRiwayatRapor', st.ctx.hk, sid || null, st.ctx.ta, st.ctx.sem);
    const aksi: Record<string, string> = { UPDATE: 'mengubah', VERIFIKASI: 'memverifikasi', BATAL_VERIFIKASI: 'membatalkan verifikasi', CREATE_UPDATE: 'mengisi' };
    const rows = (d?.riwayat || []).map((x: any) => `<li><div><b>${esc(x.nama)}</b> ${aksi[x.aksi] || esc(x.aksi.toLowerCase())}${sid ? '' : ` · <b>${esc(x.santri)}</b>`} <small class="mrp-muted">${esc(tglPendek(x.waktu))}</small></div>
      ${x.rinci.length ? `<table class="mrp-riw-t">${x.rinci.map((c: any) => `<tr><th>${esc(c.bagian)}</th><td><s>${esc(nilaiRiw(c.sebelum))}</s></td><td>→ ${esc(nilaiRiw(c.sesudah))}</td></tr>`).join('')}</table>` : x.bagian.length ? `<small class="mrp-muted">Bagian: ${esc(x.bagian.join(', '))} (rincian sebelum/sesudah tercatat mulai 17 Des 2026)</small>` : ''}</li>`).join('');
    ($('.mrp-modal-isi', m) as HTMLElement).innerHTML = rows ? `<ul class="mrp-riw">${rows}</ul>` : '<p>Belum ada riwayat pengisian.</p>';
  } catch (e: any) { ($('.mrp-modal-isi', m) as HTMLElement).innerHTML = `<p>${esc(e.message)}</p>`; }
}
const num = (v: any) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
function cekData() {
  const r = byId(st.current); if (!r) return;
  const out: { lv: string; t: string }[] = [], rk = r.rekap || {};
  const awal = num(rk.hafalan_awal), z = num(rk.ziyadah), tot = num(rk.total), tgt = num(rk.target_semester);
  if (Number.isFinite(awal) && Number.isFinite(z) && Number.isFinite(tot) && Math.abs(awal + z / 20 - tot) > 0.15) out.push({ lv: 'warn', t: `Total hafalan ${rk.total} juz ≠ hafalan awal ${rk.hafalan_awal} juz + ziyadah ${rk.ziyadah} hlm (= ${(awal + z / 20).toFixed(2).replace('.', ',')} juz).` });
  if (Number.isFinite(z) && z > 60) out.push({ lv: 'warn', t: `Ziyadah ${rk.ziyadah} halaman dalam satu semester tidak biasa — pastikan bukan total hafalan.` });
  if (Number.isFinite(tot) && Number.isFinite(awal) && tot < awal) out.push({ lv: 'err', t: 'Total hafalan lebih kecil dari hafalan awal.' });
  if (Number.isFinite(tgt) && tgt > 0 && Number.isFinite(z)) { const capai = z >= tgt * 20; if (rk.capaian && /^tercapai$/i.test(rk.capaian) !== capai) out.push({ lv: 'warn', t: `Status target "${rk.capaian}" tidak sesuai ziyadah ${rk.ziyadah} hlm (target ${tgt * 20} hlm).` }); }
  const m = String(r.catatan || '').match(/Hafalan bertambah ([0-9]+(?:[.,][0-9]+)?) halaman/);
  if (m && Number.isFinite(z) && Math.abs(num(m[1]) - z) > 0.05) out.push({ lv: 'warn', t: `Catatan pembinaan menyebut ${m[1]} halaman, ringkasan menyebut ${rk.ziyadah} halaman.` });
  const kosong = (r.aspek || []).filter((a: any) => !a.predikat).map((a: any) => a.label);
  if (kosong.length) out.push({ lv: 'info', t: `Nilai belum diisi: ${kosong.join(', ')}.` });
  const tanpa = (r.ziyadah_catatan || []).filter((c: any) => !c.teks && c.baris > 0);
  if (tanpa.length) out.push({ lv: 'info', t: `${tanpa.length} setoran ziyadah tanpa nama surat (${tanpa.map((c: any) => `${c.ym} p${c.pekan}`).join(', ')}) — angka ziyadah memakai jumlah halaman yang diisi.` });
  const zr = (r.riwayat || []).find((x: any) => /ziyadah/i.test(x.judul));
  const mh = zr && String(zr.isi).match(/\(([0-9]+(?:[.,][0-9]+)?)\s*hlm\)/);
  if (mh && Number.isFinite(z) && Math.abs(num(mh[1]) - z) > 0.05) out.push({ lv: 'warn', t: `Riwayat hafalan menyebut ${mh[1]} hlm, ringkasan menyebut ${rk.ziyadah} hlm.` });
  if (!r.catatan) out.push({ lv: 'info', t: 'Catatan pembinaan masih kosong.' });
  modal(`Cek data · ${r.santri.nama}`, out.length ? `<ul class="mrp-cek">${out.map((x) => `<li class="${x.lv}">${esc(x.t)}</li>`).join('')}</ul><p class="mrp-muted mrp-small">Pemeriksaan otomatis di perangkat ini; tidak mengubah data.</p>` : `<p>${IC.check} Tidak ditemukan kejanggalan.</p>`);
}
/* AI catatan (26 Des 2026): utama = AI bawaan Cloudflare (Workers AI) di server aplikasi ini (POST /ai/bantu), sehingga
   bisa dipakai di semua HP & komputer. Data yang dikirim hanya rapor santri yang sedang dibuka, TANPA nama santri;
   tidak ada layanan AI pihak ketiga. Cadangan = AI bawaan perangkat (Chrome, Gemini Nano) bila server AI tidak dapat dipakai. */
let aiSesi: any = null, aiHasil: Record<string, string> = {};
async function aiSiapkan(m: HTMLElement): Promise<any> {
  const LM = (globalThis as any).LanguageModel;
  const isi = $('.mrp-modal-isi', m) as HTMLElement;
  if (!LM) return null;
  if (aiSesi) return aiSesi;
  try {
    const ada = await LM.availability();
    if (ada === 'unavailable') return null;
    isi.innerHTML = `<p>${ada === 'available' ? 'Menyiapkan AI di perangkat…' : 'Mengunduh model AI ke perangkat (sekali saja)… <b id="mrp-ai-pr">0%</b>'}</p>`;
    aiSesi = await LM.create({
      initialPrompts: [{ role: 'system', content: 'Anda membantu musyrif/ah pesantren mengisi rapor Al-Qur\'an. Tulis dalam bahasa Indonesia yang santun dan ringkas. Gunakan HANYA data yang diberikan; jangan menambah fakta, nama, atau angka.' }],
      monitor(mon: any) { mon.addEventListener('downloadprogress', (e: any) => { const b = document.getElementById('mrp-ai-pr'); if (b) b.textContent = Math.round((e.loaded || 0) * 100) + '%'; }); },
    });
    return aiSesi;
  } catch { return null; }
}
function dataRingkas(r: any) {
  return { jalur: r.jalur, rekap: r.rekap, nilai: (r.aspek || []).map((a: any) => ({ aspek: a.label, predikat: a.predikat, catatan: a.keterangan })), ujian: r.ujian?.nilai ?? null, kkm_lulus: r.ujian?.lulus ?? null,
    tahsin: r.tahsin?.rata_teks || r.tahsin?.predikat || null, murajaah_rata: r.murajaah?.rata ?? null, ketidakhadiran: { sakit: r.absen?.sakit, izin: r.absen?.izin, alpa: r.absen?.alpa }, riwayat: r.riwayat };
}
async function aiServer(jenis: string, teks: string, konteks: any): Promise<{ ok: boolean; saran?: string; pesan?: string; sementara?: boolean }> {
  try {
    const res = await fetch('/ai/bantu', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (localStorage.getItem('mut_token') || '') }, body: JSON.stringify({ jenis, teks, konteks }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.ok && j.saran) return { ok: true, saran: String(j.saran) };
    return { ok: false, pesan: j.error?.message || 'Bantuan AI belum dapat dipakai.', sementara: res.status >= 500 || res.status === 429 || res.status === 404 || res.status === 405 };
  } catch { return { ok: false, pesan: 'Tidak tersambung ke server. Periksa internet, lalu coba lagi.', sementara: true }; }
}
async function aiJalankan(judul: string, kunci: string, jenis: string, teks: string, konteks: any, promptPerangkat: string) {
  const r = byId(st.current); if (!r) return;
  const m = modal(`${judul} · ${r.santri.nama}`, '<div class="mrp-loading"><span></span>AI sedang menulis…</div>');
  const isi = $('.mrp-modal-isi', m) as HTMLElement;
  let out = '', catatan = '';
  const hasil = await aiServer(jenis, teks, konteks);
  if (!m.isConnected) return;
  if (hasil.ok) out = hasil.saran!;
  else {
    // Cadangan: AI bawaan perangkat (bila ada) saat server AI sibuk/habis jatah atau tidak tersambung.
    const ses = hasil.sementara ? await aiSiapkan(m) : null;
    if (ses) {
      isi.innerHTML = '<div class="mrp-loading"><span></span>AI sedang menulis di perangkat ini…</div>';
      try { const sesi = await ses.clone(); out = String(await sesi.prompt(promptPerangkat)).trim(); sesi.destroy?.(); catatan = ' (ditulis oleh AI di perangkat ini)'; }
      catch (e: any) { isi.innerHTML = `<p>${esc(hasil.pesan || '')}</p><p class="mrp-muted">AI di perangkat juga gagal: ${esc(e.message || String(e))}</p>`; return; }
    } else { isi.innerHTML = `<p>${esc(hasil.pesan || 'Bantuan AI belum dapat dipakai.')}</p><div class="mrp-pop-act"><span class="mrp-grow"></span><button class="mrp-btn" data-a="modaltutup">Tutup</button><button class="mrp-btn" data-a="${kunci === 'catatan' ? 'aicat' : 'airiw'}">Coba lagi</button></div>`; return; }
  }
  if (!m.isConnected) return;
  aiHasil[kunci] = out;
  isi.innerHTML = `<p class="mrp-muted mrp-small">Usulan AI${catatan} — periksa dan ubah bila perlu sebelum dipakai.</p><textarea id="mrp-ai-out" rows="7" maxlength="${kunci === 'catatan' ? 1000 : 220}">${esc(out)}</textarea>
    <div class="mrp-pop-act"><button class="mrp-btn" data-a="${kunci === 'catatan' ? 'aicat' : 'airiw'}">Coba lagi</button><span class="mrp-grow"></span><button class="mrp-btn" data-a="modaltutup">Batal</button><button class="mrp-btn accent" data-a="aipakai" data-k="${kunci}">Pakai</button></div>`;
}
function aiCatatan() {
  const r = byId(st.current); if (!r) return;
  const data = dataRingkas(r);
  aiJalankan('AI: catatan pembinaan', 'catatan', 'catatan-tahfidz', String(r.catatan || '').slice(0, 1000), data,
    `Susun catatan pembinaan rapor Al-Qur'an (2–4 kalimat, maksimal 600 karakter) untuk santri dengan data berikut. Sebut capaian ziyadah (halaman) dan target, kekuatan, hal yang perlu ditingkatkan, dan motivasi singkat. Tanpa salam, tanpa nama santri.\nDATA: ${JSON.stringify(data)}`);
}
function aiRiwayat() {
  const r = byId(st.current); if (!r) return;
  const cat = (r.ziyadah_catatan || []).filter((c: any) => c.teks).map((c: any) => `${c.ym} pekan ${c.pekan}: ${c.teks}`).join('\n');
  if (!cat) { toast('Belum ada catatan surat ziyadah semester ini.', true); return; }
  aiJalankan('AI: ringkas riwayat hafalan', 'riwayat', 'riwayat-tahfidz', cat.slice(0, 1500), {},
    `Ringkas catatan setoran ziyadah berikut menjadi satu baris rentang hafalan baku, urut sesuai urutan hafalan, gabungkan rentang yang bersambung, format seperti "An-Naba' – An-Nas; Al-Mulk – Al-Haqqah 8". Jawab hanya baris rentangnya (maks. 160 karakter), tanpa penjelasan.\nCATATAN:\n${cat}`);
}
function aiPakai(k: string) {
  const r = byId(st.current); const v = ($('#mrp-ai-out') as HTMLTextAreaElement | null)?.value.trim(); if (!r || !v) return;
  const id = r.santri.id;
  if (k === 'catatan') { r.catatan = v; r.catatan_otomatis = false; queue(id, (x) => (x.catatan = r.catatan)); }
  else if (k === 'riwayat') {
    const rw = (r.riwayat || []).map((x: any) => ({ ...x })); const i = rw.findIndex((x: any) => /ziyadah/i.test(x.judul));
    const hlm = r.rekap?.ziyadah ? ` (${r.rekap.ziyadah} hlm)` : '';
    if (i >= 0) rw[i].isi = v.replace(/\s*\([^)]*hlm\)\s*$/, '') + hlm; else rw.push({ judul: 'Ziyadah', isi: v + hlm });
    r.riwayat = rw; r.riwayat_diubah = true; queue(id, (x) => (x.pelengkap.riwayat = rw));
  }
  $('#mrp-modal')?.remove(); draw(); toast('Usulan AI dipakai. Tersimpan otomatis.');
}
