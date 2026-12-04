// Mutabaah Yaumiyyah — input nilai semester: Kajian Kitab (hasil ujian semester kitab) & Pidato, 0–100.
// Disimpan ke Rapor Pesantren (rapor_pesantren.nilai, kelompok 'kitab' / 'pidato'): satu sumber nilai, langsung tampil di rapor.
// Akses: kamar ampuan + seluruh kamar di unit yang sama (penguji kitab sering musyrif lain), koordinator, pimpinan.
import { shell, $, $$, esc, icon, I, toast, apiOf, token, needLogin, loading, empty, sessionEnded, unitLabel } from '../../shared/ui';
import { itemsFor, Item } from '../../rapor-pesantren/src/kurikulum';
import { huruf } from '../../shared/skala';
import { APP, navGabungan, bottomOf, segmen } from './nav';

export type Cfg = { grup: 'kitab' | 'pidato'; view: string; judul: string; satuan: string; satuanPanjang: string; ikon: string; pilih: string; kosong: [string, string]; hero: string; tip: string };
// Satu pola input nilai semester untuk beberapa kelompok rapor (Kajian Kitab, Pidato). Tiap halaman punya keadaan sendiri.
function buatNilai(cfg: Cfg) {
  const api = apiOf('https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/');
  const app = document.getElementById('app')!;
  const now = new Date(Date.now() + 7 * 3600e3); // WIB
  const y0 = now.getUTCFullYear() - (now.getUTCMonth() < 6 ? 1 : 0);
  const st: any = { user: null, kamars: [], kur: {}, kamarId: '', students: [], ta: `${y0}/${y0 + 1}`, sem: now.getUTCMonth() >= 6 ? 1 : 2, loading: false, err: '', dirty: new Map<string, Record<string, number | null>>(), saving: false, santri: [], cari: '' };
  try { const k = sessionStorage.getItem('yk-kamar'); if (k) st.kamarId = k; } catch {}

  const mod = { views: [cfg.view], active: false, started: false, canLeave: () => { if (st.dirty.size) void simpan(); return true; }, show: async (_v: string) => {} };

  const peran = () => (st.user?.admin ? 'Pimpinan · semua kamar' : st.user?.koordinator?.length ? `Koordinator ${st.user.koordinator.map(unitLabel).join(', ')}` : 'Musyrif/ah');
  const kamar = () => st.kamars.find((k: any) => k.id === st.kamarId);
  function render() {
    if (!mod.active) return;
    app.innerHTML = shell({ app: APP, title: cfg.judul, nav: navGabungan(), bottom: bottomOf(cfg.view), active: cfg.view, top: segmen(cfg.view), user: st.user && { nama: st.user.nama, peran: peran() } }, body());
    saveBar();
  }
  function periode() {
    const ys = [y0 + 1, y0, y0 - 1].map((y) => `${y}/${y + 1}`);
    return `<div class="yk-periode"><label class="ns-field"><span>Tahun ajaran</span><select data-yk="ta">${ys.map((t) => `<option ${t === st.ta ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="ns-field"><span>Semester</span><select data-yk="sem"><option value="1" ${st.sem === 1 ? 'selected' : ''}>1 (ganjil)</option><option value="2" ${st.sem === 2 ? 'selected' : ''}>2 (genap)</option></select></label></div>`;
  }
  // ---- Pengelompokan per jenjang (unit · putra/putri · kelas) dengan progres per kajian (4 Des 2026) ----
  const jenjangKey = (k: any) => `${k.lingkungan}|${k.unit}|${k.tingkat}`;
  const jenjangLabel = (k: any) => `${k.unit} ${k.lingkungan === 'PUTRA' ? 'Putra' : 'Putri'} · Kelas ${k.tingkat}`;
  const isiSet = (x: any) => new Set<string>(x[cfg.grup + '_isi'] || []);
  const butir = (x: any) => itemsFor(cfg.grup, x, st.kur);
  const belumDari = (x: any) => { const isi = isiSet(x); return butir(x).filter((it) => !isi.has(it.k)); };
  type Stat = { n: number; lengkap: number; belum: number; kosong: number; per: Map<string, { it: Item; wajib: number; belum: number }> };
  const statBaru = (): Stat => ({ n: 0, lengkap: 0, belum: 0, kosong: 0, per: new Map() });
  function tambah(t: Stat, x: any) {
    const items = butir(x); if (!items.length) return;
    const isi = isiSet(x); const bel = items.filter((it) => !isi.has(it.k));
    t.n++; if (bel.length) t.belum++; else t.lengkap++; if (bel.length === items.length) t.kosong++;
    for (const it of items) { const e = t.per.get(it.k) || { it, wajib: 0, belum: 0 }; e.wajib++; if (!isi.has(it.k)) e.belum++; t.per.set(it.k, e); }
  }
  // Statistik dihitung dari daftar santri (st.santri) — ikut diperbarui setiap simpan.
  function statistik() {
    const perKamar = new Map<string, Stat>(), perJenjang = new Map<string, Stat>(), semua = statBaru();
    const kamarById = new Map(st.kamars.map((k: any) => [k.id, k]));
    for (const x of st.santri) {
      const k: any = kamarById.get(x.kamar_id); if (!k) continue;
      const sk = perKamar.get(k.id) || statBaru(); tambah(sk, x); perKamar.set(k.id, sk);
      const kj = jenjangKey(k); const sj = perJenjang.get(kj) || statBaru(); tambah(sj, x); perJenjang.set(kj, sj);
      tambah(semua, x);
    }
    return { perKamar, perJenjang, semua };
  }
  // Kelompok jenjang berurutan; jenjang yang memuat kamar ampuan didahulukan.
  function kelompok() {
    const m = new Map<string, { key: string; label: string; ampu: boolean; kamars: any[] }>();
    for (const k of st.kamars) { const key = jenjangKey(k); const g = m.get(key) || { key, label: jenjangLabel(k), ampu: false, kamars: [] }; g.kamars.push(k); g.ampu ||= !!k.ampu; m.set(key, g); }
    const gs = [...m.values()];
    return [...gs.filter((g) => g.ampu), ...gs.filter((g) => !g.ampu)];
  }
  const belumTeks = (t?: Stat) => !t || !t.n ? 'tidak dinilai' : t.belum ? `belum ${t.belum}` : 'lengkap ✓';
  function pilihKamar() {
    const S = statistik();
    const opt = (k: any) => { const t = S.perKamar.get(k.id); return `<option value="${esc(k.id)}" ${k.id === st.kamarId ? 'selected' : ''}>${esc(k.nama)}${k.ampu ? ' (ampuan)' : ''} · ${t ? `${t.lengkap}/${t.n} lengkap · ${belumTeks(t)}` : `${k.jumlah} santri`}</option>`; };
    const grup = kelompok().map((g) => `<optgroup label="${esc(g.label)} — ${esc(belumTeks(S.perJenjang.get(g.key)))}">${g.kamars.map(opt).join('')}</optgroup>`).join('');
    return `<label class="ns-field yk-kamar"><span>Kamar</span><select data-yk="kamar"><option value="">Pilih kamar…</option>${grup}</select></label>
      <label class="ns-field yk-cari"><span>Cari nama santri</span><span class="yk-cari-box">${icon(I.search, 16)}<input type="search" data-yk="cari" placeholder="Ketik nama santri…" value="${esc(st.cari)}" autocomplete="off" enterkeyhint="search"></span></label>
      <div class="yk-hasil" id="yk-hasil-${cfg.grup}" aria-live="polite">${hasil()}</div>`;
  }
  const meter = (t: Stat) => { const p = t.n ? Math.round((t.lengkap / t.n) * 100) : 0; return `<span class="yk-meter${p === 100 ? ' penuh' : ''}" aria-hidden="true"><i style="width:${p}%"></i></span>`; };
  const perKajian = (t: Stat) => [...t.per.values()].map((e) => `<span class="yk-kj${e.belum ? '' : ' ok'}" title="${esc(e.it.id)}: ${e.wajib - e.belum}/${e.wajib} terisi"><span>${esc(e.it.id)}</span><b>${e.belum ? `${e.belum} belum` : '✓'}</b></span>`).join('');
  // Panel progres: per jenjang → per kajian (berapa santri belum dinilai) → per kamar (tombol buka).
  function progres() {
    const S = statistik(); if (!S.semua.n) return '';
    const blok = kelompok().map((g) => {
      const t = S.perJenjang.get(g.key); if (!t || !t.n) return '';
      const kamars = g.kamars.map((k) => { const tk = S.perKamar.get(k.id); if (!tk || !tk.n) return ''; return `<button type="button" class="yk-km${k.id === st.kamarId ? ' on' : ''}${tk.belum ? '' : ' ok'}" data-yk="ke" data-kamar="${esc(k.id)}"><b>${esc(k.nama)}${k.ampu ? ' <em>ampuan</em>' : ''}</b><small>${tk.lengkap}/${tk.n} lengkap · ${belumTeks(tk)}</small>${meter(tk)}</button>`; }).join('');
      return `<section class="yk-jj"><header><h3>${esc(g.label)}</h3><span class="yk-jj-n${t.belum ? '' : ' ok'}">${t.belum ? `${t.belum} dari ${t.n} santri belum lengkap` : `${t.n} santri lengkap ✓`}</span></header>${meter(t)}
        <div class="yk-kjs" aria-label="Per kajian">${perKajian(t)}</div><div class="yk-kms">${kamars}</div></section>`;
    }).join('');
    const t = S.semua;
    return `<details class="ns-card yk-prog" data-yk="prog"${st.progBuka ?? !st.kamarId ? ' open' : ''}><summary><span><b>Progres pengisian per jenjang</b><small>${t.belum ? `${t.belum} dari ${t.n} santri belum lengkap · ${t.kosong} belum diisi sama sekali` : `Semua ${t.n} santri sudah lengkap ✓`}</small></span>${icon(I.chart, 18)}</summary>${blok}</details>`;
  }
  // Pencarian nama: baris di kamar aktif disaring; hasil semua kamar dikelompokkan per jenjang → kamar, lengkap dengan kajian yang belum.
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim();
  const cocok = (nama: string) => !st.cari.trim() || norm(nama).includes(norm(st.cari));
  function hasil() {
    const qq = norm(st.cari); if (qq.length < 2) return '';
    const kamarById = new Map(st.kamars.map((k: any) => [k.id, k]));
    const semua = st.santri.filter((x: any) => kamarById.has(x.kamar_id) && norm(x.nama).includes(qq));
    if (!semua.length) return '<p class="yk-hasil-ket">Nama tidak ditemukan di kamar yang dapat Anda akses.</p>';
    const MAKS = 30; const tampil = semua.slice(0, MAKS);
    const urutJ = kelompok().map((g) => g.key);
    const perJ = new Map<string, Map<string, any[]>>();
    for (const x of tampil) { const k: any = kamarById.get(x.kamar_id); const j = jenjangKey(k); const mj = perJ.get(j) || new Map(); (mj.get(k.id) || mj.set(k.id, []).get(k.id)).push(x); perJ.set(j, mj); }
    const diSini = st.kamarId ? st.students.filter((x: any) => cocok(x.nama)).length : 0;
    const head = `<p class="yk-hasil-ket">${semua.length} santri cocok${st.kamarId ? ` · ${diSini} di kamar ini (tabel disaring)` : ''}.</p>`;
    const isi = urutJ.filter((j) => perJ.has(j)).map((j) => {
      const mj = perJ.get(j)!; const k0: any = kamarById.get([...mj.keys()][0]);
      return `<div class="yk-hj"><h4>${esc(jenjangLabel(k0))}</h4>${[...mj.entries()].map(([kid, xs]) => { const k: any = kamarById.get(kid); return `<div class="yk-hk"><p>Kamar ${esc(k.nama)}${kid === st.kamarId ? ' · <b>kamar ini</b>' : ''}</p>${xs.map((x: any) => {
        const items = butir(x), bel = belumDari(x);
        const ket = !items.length ? 'tidak dinilai' : bel.length ? `belum: ${bel.map((it) => it.id).join(', ')}` : 'lengkap ✓';
        return `<button type="button" class="yk-hasil-btn${bel.length ? '' : ' ok'}" data-yk="ke" data-kamar="${esc(kid)}"><b>${esc(x.nama)}</b><small>Kelas ${esc(x.tingkat || k.tingkat)} · ${esc(ket)}</small></button>`; }).join('')}</div>`; }).join('')}</div>`;
    }).join('');
    return head + `<div class="yk-hasil-list">${isi}</div>${semua.length > MAKS ? `<p class="yk-hasil-ket">+${semua.length - MAKS} lainnya — ketik nama lebih lengkap.</p>` : ''}`;
  }
  function saring() {
    for (const tr of $$<HTMLTableRowElement>('.yk-grid tbody tr')) tr.hidden = !cocok(tr.dataset.nama || '');
    const h = $('#yk-hasil-' + cfg.grup); if (h) h.innerHTML = hasil();
  }
  // Salin butir terisi dari tabel kamar aktif ke daftar santri agar progres & pencarian selalu mutakhir.
  function sinkronIsi() {
    const m = new Map(st.students.map((s: any) => [s.id, s]));
    for (const x of st.santri) { const s: any = m.get(x.id); if (s) x[cfg.grup + '_isi'] = Object.keys(s.nilai || {}).filter((k) => s.nilai[k] != null); }
  }
  function kolom(): Item[] {
    const seen = new Map<string, Item>();
    for (const s of st.students) for (const it of itemsFor(cfg.grup, s, st.kur)) if (!seen.has(it.k)) seen.set(it.k, it);
    return [...seen.values()];
  }
  function tabel() {
    if (!st.kamarId) return st.santri.length ? '' : empty('Pilih kamar', cfg.pilih);
    if (st.loading) return loading();
    if (!st.students.length) return empty('Belum ada santri di kamar ini.');
    const cols = kolom();
    if (!cols.length) return empty(cfg.kosong[0], cfg.kosong[1]);
    const rows = st.students.map((s: any, r: number) => {
      const isi = cols.map((c, ci) => {
        if (!itemsFor(cfg.grup, s, st.kur).some((x) => x.k === c.k)) return '<td class="na" title="Tidak diujikan untuk kelas ini">—</td>';
        const v = s.nilai?.[c.k];
        return `<td><input class="yk-in" inputmode="decimal" data-s="${esc(s.id)}" data-k="${c.k}" data-r="${r}" data-c="${ci}" value="${esc(v ?? '')}" aria-label="${esc(c.id)} ${esc(s.nama)}" autocomplete="off"><small class="yk-h">${v != null && v !== '' ? huruf(Number(v)) : ''}</small></td>`;
      }).join('');
      const n = cols.filter((c) => s.nilai?.[c.k] != null).length, t = itemsFor(cfg.grup, s, st.kur).length;
      return `<tr data-nama="${esc(s.nama)}"${cocok(s.nama) ? '' : ' hidden'}><th scope="row"><span>${esc(s.nama)}</span><small>Kelas ${esc(s.tingkat)} · ${n}/${t} ${cfg.satuan}${st.dirty.has(s.id) ? ' · <b>belum disimpan</b>' : ''}</small></th>${isi}</tr>`;
    }).join('');
    const k = kamar();
    return `${k && !k.ampu && !st.user?.admin ? `<p class="yk-note">${icon(cfg.ikon, 16)}<span>Kamar ${esc(k.nama)} diampu ${esc(k.wali_nama || '–')}. Anda mengisi ${cfg.satuanPanjang} untuk kamar ini.</span></p>` : ''}
    <div class="ns-table-wrap yk-wrap"><table class="ns-table yk-grid"><thead><tr><th>Santri</th>${cols.map((c) => `<th><span>${esc(c.id)}</span><small lang="ar" dir="rtl">${esc(c.ar)}</small></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="ns-muted yk-tip">${cfg.tip}</p>`;
  }
  function body() {
    if (!st.user) return st.err ? empty('Gagal memuat.', st.err, '<button class="ns-btn" data-yk="ulang">Coba lagi</button>') : loading();
    if (!st.kamars.length) return empty('Belum ada kamar.', 'Akun ini belum memegang kamar atau unit. Hubungi pimpinan untuk penugasan kamar.');
    return `<section class="ns-hero anim-rise"><div><p class="ns-eyebrow">Semester ${st.sem} · ${esc(st.ta)}</p><h2>${cfg.judul}</h2><p>${cfg.hero}</p></div></section>
    <section class="ns-card yk-pilih">${periode()}${pilihKamar()}</section>${progres()}${tabel()}`;
  }
  function saveBar() {
    let bar = $('#yk-save-' + cfg.grup);
    if (!mod.active || (!st.dirty.size && !st.saving && !st.simpanTerakhir)) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'yk-save-' + cfg.grup; bar.className = 'yk-savebar'; bar.setAttribute('aria-live', 'polite'); document.body.append(bar); }
    bar.classList.toggle('dirty', !!st.dirty.size); bar.innerHTML = st.saving ? '<span>Menyimpan…</span>' : st.dirty.size ? `<span>${st.dirty.size} santri belum disimpan</span><button class="ns-btn primary" data-yk="simpan">Simpan</button>` : `<span>${icon(I.check, 16)} Nilai tersimpan</span>`;
  }
  // Perbarui panel progres & daftar kamar tanpa merender ulang tabel (fokus input tetap).
  function segarkanRingkas() {
    if (!mod.active) return;
    const p = $('.yk-prog'); if (p) { const tmp = document.createElement('div'); tmp.innerHTML = progres(); const baru = tmp.firstElementChild; if (baru) { (baru as HTMLDetailsElement).open = (p as HTMLDetailsElement).open; p.replaceWith(baru); } }
    const sel = $<HTMLSelectElement>('select[data-yk="kamar"]'); if (sel && document.activeElement !== sel) { const tmp = document.createElement('div'); tmp.innerHTML = pilihKamar(); const ns = tmp.querySelector('select'); if (ns) sel.innerHTML = ns.innerHTML; }
  }
  let timer = 0;
  function ubah(inp: HTMLInputElement) {
    const s = st.students.find((x: any) => x.id === inp.dataset.s); if (!s) return;
    const raw = inp.value.trim().replace(',', '.');
    const v = raw === '' ? null : Number(raw);
    if (v !== null && (!Number.isFinite(v) || v < 0 || v > 100)) { toast('Nilai harus 0–100.', 'err'); inp.value = s.nilai?.[inp.dataset.k!] ?? ''; return; }
    const lama = s.nilai?.[inp.dataset.k!] ?? null;
    if (lama === v) return;
    s.nilai = { ...(s.nilai || {}) }; if (v === null) delete s.nilai[inp.dataset.k!]; else s.nilai[inp.dataset.k!] = v;
    const d = st.dirty.get(s.id) || {}; d[inp.dataset.k!] = v; st.dirty.set(s.id, d);
    const h = inp.nextElementSibling; if (h) h.textContent = v == null ? '' : huruf(v);
    st.simpanTerakhir = false; saveBar(); clearTimeout(timer); timer = window.setTimeout(simpan, 1200);
  }
  async function simpan() {
    if (st.saving || !st.dirty.size) return;
    st.saving = true; saveBar();
    const batch = [...st.dirty]; st.dirty.clear();
    const { ta, sem } = st;
    try {
      for (let i = 0; i < batch.length; i += 60) await api(`yaum-${cfg.grup}-save`, { ta, sem, items: batch.slice(i, i + 60).map(([santri_id, kb]) => ({ santri_id, nilai: kb })) });
      st.simpanTerakhir = true; setTimeout(() => { st.simpanTerakhir = false; saveBar(); }, 2500);
      const k = kamar(); if (k && ta === st.ta && sem === st.sem) { k[cfg.grup + '_terisi'] = st.students.filter((s: any) => Object.keys(s.nilai || {}).length).length; sinkronIsi(); segarkanRingkas(); }
    } catch (e: any) {
      for (const [id, kb] of batch) st.dirty.set(id, { ...kb, ...(st.dirty.get(id) || {}) });
      if (e.status === 401) sessionEnded(); toast(e.message, 'err');
    } finally { st.saving = false; saveBar(); }
  }
  async function muatKamar() {
    if (!st.kamarId) { st.students = []; render(); return; }
    st.loading = true; render();
    try { st.students = (await api(`yaum-${cfg.grup}-load`, { ta: st.ta, sem: st.sem, kamar: st.kamarId })).students; sinkronIsi(); }
    catch (e: any) { st.students = []; toast(e.message, 'err'); if (e.status === 401) sessionEnded(); }
    finally { st.loading = false; render(); }
  }
  async function muatDaftar() {
    try {
      const r = await api(`yaum-${cfg.grup}-kamar`, { ta: st.ta, sem: st.sem });
      st.user = r.user; st.kamars = r.kamars; st.santri = r.santri || []; st.kur = r.kurikulum || {}; st.err = '';
      if (!kamar()) st.kamarId = (st.kamars.find((k: any) => k.ampu) || (st.kamars.length === 1 ? st.kamars[0] : null))?.id || '';
    } catch (e: any) { st.err = e.message; if (e.status === 401) sessionEnded(); }
  }
  mod.show = async () => {
    if (!token()) { app.innerHTML = shell({ app: APP, title: APP, nav: [], active: '' }, needLogin(APP)); return; }
    if (!mod.started || st.err) { mod.started = true; render(); await muatDaftar(); if (st.kamarId) return muatKamar(); }
    render(); ($('#main') as HTMLElement)?.focus();
  };
  async function gantiPeriode() { await simpan(); st.students = []; await muatDaftar(); await muatKamar(); }

  document.addEventListener('change', (e) => {
    if (!mod.active) return;
    const t = e.target as HTMLElement;
    if (t.matches('.yk-in')) return ubah(t as HTMLInputElement);
    const k = t.dataset?.yk;
    if (k === 'kamar') { void simpan().then(() => { st.kamarId = (t as HTMLSelectElement).value; try { sessionStorage.setItem('yk-kamar', st.kamarId); } catch {} void muatKamar(); }); }
    if (k === 'ta') { st.ta = (t as HTMLSelectElement).value; void gantiPeriode(); }
    if (k === 'sem') { st.sem = Number((t as HTMLSelectElement).value); void gantiPeriode(); }
  });
  document.addEventListener('toggle', (e) => {
    if (!mod.active) return;
    const d = e.target as HTMLDetailsElement; if (d?.dataset?.yk === 'prog') st.progBuka = d.open;
  }, true);
  document.addEventListener('input', (e) => {
    if (!mod.active) return;
    const t = e.target as HTMLInputElement; if (t.dataset?.yk !== 'cari') return;
    st.cari = t.value; saring();
  });
  document.addEventListener('click', (e) => {
    if (!mod.active) return;
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-yk]'); if (!b || b.tagName === 'SELECT') return;
    if (b.dataset.yk === 'simpan') void simpan();
    if (b.dataset.yk === 'ke' && b.dataset.kamar) { const id = b.dataset.kamar; st.progBuka = false; void simpan().then(() => { st.kamarId = id; try { sessionStorage.setItem('yk-kamar', id); } catch {} void muatKamar().then(() => $('.yk-wrap, .yk-note')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }); }
    if (b.dataset.yk === 'ulang') { st.err = ''; mod.started = false; void mod.show(cfg.view); }
  });
  // Enter/panah: pindah sel seperti lembar kerja.
  document.addEventListener('keydown', (e) => {
    if (!mod.active) return;
    const t = e.target as HTMLInputElement; if (!t.matches?.('.yk-in')) return;
    const r = Number(t.dataset.r), c = Number(t.dataset.c);
    const ke = e.key === 'Enter' || e.key === 'ArrowDown' ? [r + 1, c] : e.key === 'ArrowUp' ? [r - 1, c] : e.key === 'ArrowRight' && t.selectionStart === t.value.length ? [r, c + 1] : e.key === 'ArrowLeft' && t.selectionStart === 0 ? [r, c - 1] : null;
    if (!ke) return;
    let n = $<HTMLInputElement>(`.yk-in[data-r="${ke[0]}"][data-c="${ke[1]}"]`);
    const dr = ke[0] - r; // lompati baris yang tersembunyi oleh pencarian
    while (n && dr && n.closest('tr')?.hidden) { ke[0] += dr; n = $<HTMLInputElement>(`.yk-in[data-r="${ke[0]}"][data-c="${ke[1]}"]`); }
    if (!n) return;
    e.preventDefault(); ubah(t); n.focus(); n.select();
  });
  // Tempel blok dari Excel/Google Sheets mulai dari sel yang aktif.
  document.addEventListener('paste', (e) => {
    if (!mod.active) return;
    const t = e.target as HTMLInputElement; if (!t.matches?.('.yk-in')) return;
    const txt = e.clipboardData?.getData('text') || ''; if (!/[\t\n]/.test(txt.trim())) return;
    e.preventDefault();
    const r0 = Number(t.dataset.r), c0 = Number(t.dataset.c);
    txt.replace(/\r/g, '').split('\n').filter((l, i, a) => l !== '' || i < a.length - 1).forEach((line, i) => line.split('\t').forEach((v, j) => {
      const n = $<HTMLInputElement>(`.yk-in[data-r="${r0 + i}"][data-c="${c0 + j}"]`); if (n) { n.value = v.trim(); ubah(n); }
    }));
  });
  return mod;
}
const TIP_SKALA = 'predikat (A ≥90, B+ 80–89, B 70–79, C &lt;70) muncul otomatis. Tersimpan otomatis dan langsung masuk ke Rapor Pesantren';
export const kitab = buatNilai({ grup: 'kitab', view: 'kitab', judul: 'Nilai kajian kitab', satuan: 'kitab', satuanPanjang: 'nilai Kajian Kitab', ikon: I.book,
  pilih: 'Pilih kamar untuk mengisi nilai ujian semester kajian kitab.', kosong: ['Belum ada kitab yang diujikan untuk kelas ini.', 'Atur daftar kitab per kelas di Rapor Pesantren › Pengaturan rapor.'],
  hero: 'Isi nilai ujian semester kitab per santri. Kamar ampuan Anda di atas; kamar lain di unit yang sama juga dapat diisi.',
  tip: `Nilai 0–100 dari ujian semester kitab; ${TIP_SKALA} bagian C · Kajian Kitab. Tempel (Ctrl+V) dari Excel didukung; Enter/panah untuk pindah.` });
export const pidato = buatNilai({ grup: 'pidato', view: 'pidato', judul: 'Nilai pidato', satuan: 'nilai', satuanPanjang: 'nilai Pidato', ikon: I.mic,
  pilih: 'Pilih kamar untuk mengisi nilai pidato semester ini.', kosong: ['Tidak ada penilaian pidato untuk kelas ini.', 'Santriwati kelas 12 tidak mendapat penilaian pidato.'],
  hero: 'Isi satu nilai pidato (khithobah) per santri; khusus MA Putri kelas 10 & 11 dinilai Bahasa Arab & Bahasa Inggris. Kamar ampuan Anda di atas; kamar lain di unit yang sama juga dapat diisi.',
  tip: `Nilai 0–100; ${TIP_SKALA} bagian F · Pidato. Tempel (Ctrl+V) dari Excel didukung; Enter/panah untuk pindah.` });
