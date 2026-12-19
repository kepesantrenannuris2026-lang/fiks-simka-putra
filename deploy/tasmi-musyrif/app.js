/* Tasmi' Musyrif/ah (18 Des 2026) — musyrif/ah saling menyimak 1,5 juz (Juz 30 + ½ Juz 29); penyimak memilih sendiri rekan sekelompok.
   Penyimak memilih sendiri rekan sekelompok yang disimak, lalu mengirim potongan; nilai (skala 1–100) hanya tampil untuk pimpinan. Data lewat API Mutabaah. */
(function () {
  'use strict';
  const API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/api';
  const POT = [['khafi', 'Khafi', 0.5], ['jali', 'Jali', 1], ['lupa', 'Lupa', 3]];
  const app = document.getElementById('app');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => { try { return localStorage.getItem('mut_token') || ''; } catch { return ''; } };
  const tgl = (iso) => { if (!iso) return ''; try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const tanpaSebutan = (n) => String(n || '').replace(/^\s*(ustadzah|ustazah|ustadz|ustaz|usth|ust)\b\.?\s*/i, '');
  let st = { data: null, tab: 'putra', simak: null, cari: '' };

  async function rpc(fn, ...args) {
    const t = token(); if (!t) throw Object.assign(new Error('Silakan masuk melalui portal.'), { sesi: true });
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ fn, args }) });
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) { const e = new Error(j?.error || 'Server tidak dapat dihubungi.'); if (/Sesi berakhir/i.test(e.message)) e.sesi = true; throw e; }
    return j.data;
  }
  function toast(m, err) { const d = document.createElement('div'); d.className = 'tm-toast' + (err ? ' err' : ''); d.setAttribute('role', 'status'); d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 3600); }
  const chip = (r) => r.status === 'terkirim' ? `<span class="tm-chip ok">✓ Nilai terkirim${r.dikirim_pada ? ' · ' + esc(tgl(r.dikirim_pada)) : ''}</span>`
    : r.status === 'draf' ? `<span class="tm-chip draf">✎ Sedang disimak${r.disimpan_pada ? ' · ' + esc(tgl(r.disimpan_pada)) : ''}</span>` : `<span class="tm-chip wait">Belum disimak</span>`;
  const tombol = (r) => r.status === 'terkirim' ? (r.isian ? ['Edit nilai', ''] : ['Simak ulang', '']) : r.status === 'draf' && r.isian ? ['Lanjutkan', 'primary'] : ['Simak', 'primary'];

  async function muat() {
    try { st.data = await rpc('getTasmi'); render(); }
    catch (e) {
      if (e.sesi) { try { parent !== window && parent.postMessage({ type: 'nuris:session-ended' }, location.origin); } catch {} app.innerHTML = `<div class="tm-card"><h2>Silakan masuk terlebih dahulu</h2><p class="tm-muted">Tasmi' Musyrif/ah memakai akun Mutabaah. Masuk melalui portal, lalu buka kembali.</p><a class="tm-btn primary" href="/" target="_top">Buka portal</a></div>`; return; }
      app.innerHTML = `<div class="tm-card"><h2>Gagal memuat</h2><p class="tm-muted">${esc(e.message)}</p><button class="tm-btn" data-a="muat">Coba lagi</button></div>`;
    }
  }

  function render() {
    const d = st.data, p = d.putaran;
    let html = `<header class="tm-head"><p>${esc(p.label)} · Bacaan 1,5 juz: Juz 30 dan setengah awal Juz 29 (Al-Mulk – Nuh). Musyrif menyimak musyrif, musyrifah menyimak musyrifah.</p></header>`;
    if (d.pimpinan) html += kartuPimpinan();
    if (!d.pimpinan && d.saya) html += `<section class="tm-card"><h2>Status Anda</h2><div class="tm-person"><div class="tm-grow"><span class="tm-muted tm-small">Tasmi' Anda</span><b>${d.saya.status === 'terkirim' ? 'Sudah disimak' + (d.saya.penyimak_nama ? ' oleh ' + esc(tanpaSebutan(d.saya.penyimak_nama)) : '') : d.saya.status === 'draf' ? 'Sedang disimak' + (d.saya.penyimak_nama ? ' oleh ' + esc(tanpaSebutan(d.saya.penyimak_nama)) : '') : 'Belum disimak'}</b></div>${chip(d.saya)}</div></section>`;
    html += kartuDaftar();
    app.innerHTML = html;
    const cari = document.getElementById('tm-cari');
    if (cari) { cari.value = st.cari || ''; cari.addEventListener('input', () => { st.cari = cari.value; saring(); }); saring(); }
    if (st.simak) bukaSimak(st.simak.id, true);
  }
  function saring() {
    const t = (st.cari || '').toLowerCase().trim();
    document.querySelectorAll('[data-nama]').forEach((el) => { el.hidden = !!t && !el.dataset.nama.includes(t); });
  }
  function kartuDaftar() {
    const d = st.data;
    const g = d.pimpinan ? d.peserta.filter((r) => r.kelompok === st.tab) : d.peserta;
    const sel = g.filter((r) => r.status === 'terkirim').length;
    return `<section class="tm-card" aria-labelledby="tm-pilih"><div class="tm-row"><h2 id="tm-pilih" class="tm-grow">Pilih yang disimak</h2><span class="tm-chip">${sel}/${g.length} terkirim</span></div>
      ${d.pimpinan ? `<div class="tm-tabs" role="group" aria-label="Kelompok"><button data-a="tab" data-k="putra" aria-pressed="${st.tab === 'putra'}">Musyrif</button><button data-a="tab" data-k="putri" aria-pressed="${st.tab === 'putri'}">Musyrifah</button></div>` : ''}
      <input id="tm-cari" class="tm-input" type="search" placeholder="Cari nama…" aria-label="Cari nama">
      ${g.map((r) => `<div class="tm-person" data-nama="${esc(String(r.peserta_nama).toLowerCase())}"><div class="tm-grow"><b>${esc(tanpaSebutan(r.peserta_nama))}</b>${chip(r)}${r.status !== 'belum' && r.penyimak_nama ? ` <small class="tm-muted">oleh ${r.oleh_saya ? 'Anda' : esc(tanpaSebutan(r.penyimak_nama))}</small>` : ''}</div>
        <button class="tm-btn ${tombol(r)[1]}" data-a="simak" data-id="${esc(r.peserta)}">${tombol(r)[0]}</button></div>`).join('') || '<p class="tm-muted">Tidak ada musyrif/ah lain di kelompok ini.</p>'}
      <p class="tm-muted tm-small">Nilai hanya dapat dilihat pimpinan. Setelah dikirim, status menjadi "Nilai terkirim". Bila disimak ulang, nilai terkirim diganti dengan yang terbaru.</p></section>`;
  }
  function kartuPimpinan() {
    const d = st.data, semua = d.peserta || [], g = semua.filter((r) => r.kelompok === st.tab && r.status === 'terkirim');
    const n = (k) => semua.filter((r) => r.kelompok === k), sel = (k) => n(k).filter((r) => r.status === 'terkirim');
    const rata = (a) => a.length ? (a.reduce((t, r) => t + (r.nilai || 0), 0) / a.length).toFixed(1).replace('.', ',') : '—';
    const det = (r) => r.rincian ? `<details class="tm-det"><summary>Rincian</summary><table class="tm-table"><tr><th>Bagian</th>${POT.map(([, l]) => `<th>${l}</th>`).join('')}</tr>${r.rincian.map((b) => `<tr><td>${esc(b.label)}</td>${POT.map(([k]) => `<td>${b[k] || 0}</td>`).join('')}</tr>`).join('')}</table>${r.catatan ? `<p class="tm-small">Catatan: ${esc(r.catatan)}</p>` : ''}<p class="tm-small tm-muted">Disimak ${esc(tanpaSebutan(r.penyimak_nama))} · ${esc(tgl(r.dikirim_pada))}${r.jumlah_kirim > 1 ? ` · dikirim ${r.jumlah_kirim}× (nilai terakhir dipakai)` : ''}</p></details>` : '';
    return `<section class="tm-card" aria-labelledby="tm-rekap"><div class="tm-row"><h2 id="tm-rekap" class="tm-grow">Rekap nilai (khusus pimpinan)</h2>
        <button class="tm-btn" data-a="csv">Unduh CSV</button><button class="tm-btn ghost" data-a="baru">Putaran baru</button></div>
      ${semua.some((r) => r.status === 'draf') ? `<p class="tm-small tm-muted">${semua.filter((r) => r.status === 'draf').length} penilaian masih disimpan sementara (belum terkirim, belum masuk rekap).</p>` : ''}<div class="tm-stat"><div><span class="tm-small tm-muted">Musyrif</span><b>${sel('putra').length}/${n('putra').length}</b><span class="tm-small tm-muted">rerata ${rata(sel('putra'))}</span></div><div><span class="tm-small tm-muted">Musyrifah</span><b>${sel('putri').length}/${n('putri').length}</b><span class="tm-small tm-muted">rerata ${rata(sel('putri'))}</span></div></div>
      <div class="tm-scroll"><table class="tm-table"><thead><tr><th>${st.tab === 'putri' ? 'Musyrifah' : 'Musyrif'}</th><th>Penyimak</th><th>Nilai (1–100)</th></tr></thead><tbody>
      ${g.map((r) => `<tr><td><b>${esc(tanpaSebutan(r.peserta_nama))}</b>${det(r)}</td><td>${esc(tanpaSebutan(r.penyimak_nama))}</td><td><span class="tm-nilai">${r.nilai != null ? String(r.nilai).replace('.', ',') : '—'}</span>${r.skor != null ? `<br><small class="tm-muted">${String(r.skor).replace('.', ',')}/150</small>` : ''}</td></tr>`).join('') || '<tr><td colspan="3" class="tm-muted">Belum ada nilai terkirim.</td></tr>'}
      </tbody></table></div>
      <p class="tm-muted tm-small">Skor awal 150 (tiap setengah juz = 50) dikurangi khafi 0,5 · jali 1 · lupa 3. Nilai = skor ÷ 1,5 (skala 1–100). "Putaran baru" dipakai untuk ujian berikutnya: nilai lama tetap tersimpan.</p></section>`;
  }

  function bukaSimak(id, pulih) {
    const d = st.data, r = d.peserta.find((x) => x.peserta === id); if (!r) return;
    if (!pulih) {
      const isi = Array.isArray(r.isian) && r.isian.length === d.bagian.length;
      st.simak = { id, items: d.bagian.map((_, i) => ({ khafi: isi ? r.isian[i].khafi : 0, jali: isi ? r.isian[i].jali : 0, lupa: isi ? r.isian[i].lupa : 0 })), catatan: isi ? (r.isian_catatan || '') : '', dariIsian: isi };
      st.simak.awal = JSON.stringify([st.simak.items, st.simak.catatan]);
    }
    const edit = r.status === 'terkirim', lanjut = st.simak.dariIsian && r.status === 'draf';
    const ket = edit ? (st.simak.dariIsian ? '<b>Mengedit isian yang sudah terkirim.</b> Simpan perubahan akan mengganti nilai sebelumnya.' : '<b>Nilai yang sudah terkirim akan diganti dengan hasil simak ini.</b>')
      : lanjut ? '<b>Melanjutkan isian yang disimpan sementara.</b>' : r.status === 'draf' ? `Sedang disimak oleh ${esc(tanpaSebutan(r.penyimak_nama))}; isian Anda akan menggantikannya.` : '';
    document.querySelector('.tm-sheet-root')?.remove();
    const root = document.createElement('div'); root.className = 'tm-sheet-root';
    root.innerHTML = `<div class="tm-scrim" data-a="tutup"></div><section class="tm-sheet" role="dialog" aria-modal="true" aria-labelledby="tm-sh"><header><h2 id="tm-sh">Simak · ${esc(tanpaSebutan(r.peserta_nama))}</h2><p class="tm-muted tm-small">Ketuk + setiap kali ada kesalahan. Belum selesai? Ketuk "Simpan sementara" lalu lanjutkan kapan saja. ${ket}</p></header>
      <div class="tm-body">${d.bagian.map((b, i) => `<div class="tm-bag ${b.juz === 29 ? 'j29' : 'j30'}"><h3>${esc(b.label)}</h3><div class="tm-pots">${POT.map(([k, l, p]) => `<div class="tm-step"><span>${l} <small>(−${String(p).replace('.', ',')})</small></span><div><button type="button" data-a="min" data-i="${i}" data-k="${k}" aria-label="Kurangi ${l} ${esc(b.label)}">−</button><output id="o-${i}-${k}">${st.simak.items[i][k]}</output><button type="button" data-a="plus" data-i="${i}" data-k="${k}" aria-label="Tambah ${l} ${esc(b.label)}">+</button></div></div>`).join('')}</div></div>`).join('')}
        <label class="tm-small tm-muted" for="tm-cat">Catatan (opsional)</label><textarea id="tm-cat" class="tm-input" rows="3" maxlength="600">${esc(st.simak.catatan)}</textarea></div>
      <footer><button class="tm-btn ghost" data-a="tutup">Batal</button><span class="tm-grow"></span>${edit ? '' : `<button class="tm-btn" data-a="draf" data-id="${esc(id)}">Simpan sementara</button>`}<button class="tm-btn primary" data-a="kirim" data-id="${esc(id)}">${edit ? 'Simpan perubahan' : 'Kirim nilai'}</button></footer></section>`;
    document.body.append(root);
    root.querySelector('#tm-cat').addEventListener('input', (e) => (st.simak.catatan = e.target.value));
    root.querySelector('[data-a=kirim]').focus();
  }
  async function kirim(btn) {
    const id = btn.dataset.id, d = st.data, r = d.peserta.find((x) => x.peserta === id);
    const total = st.simak.items.reduce((t, it) => t + POT.reduce((x, [k]) => x + it[k], 0), 0);
    if (!confirm(`${r.status === 'terkirim' ? 'Simpan perubahan' : 'Kirim'} hasil simak ${tanpaSebutan(r.peserta_nama)}? (${total} catatan kesalahan)${r.status === 'terkirim' ? '\nNilai yang sudah terkirim akan diganti.' : ''}`)) return;
    btn.disabled = true;
    try {
      await rpc('kirimTasmi', id, { items: st.simak.items, catatan: st.simak.catatan });
      st.simak = null; document.querySelector('.tm-sheet-root')?.remove();
      toast(r.status === 'terkirim' ? 'Perubahan tersimpan. Nilai diperbarui.' : 'Nilai terkirim.'); await muat();
    } catch (e) { btn.disabled = false; toast(e.message, true); }
  }
  async function simpanDraf(btn) {
    const id = btn.dataset.id;
    btn.disabled = true;
    try {
      await rpc('kirimTasmi', id, { items: st.simak.items, catatan: st.simak.catatan, draf: true });
      st.simak = null; document.querySelector('.tm-sheet-root')?.remove();
      toast('Disimpan sementara. Ketuk "Lanjutkan" untuk meneruskan.'); await muat();
    } catch (e) { btn.disabled = false; toast(e.message, true); }
  }
  function csv() {
    const rows = [['Kelompok', 'Peserta', 'Penyimak', 'Status', 'Skor (/150)', 'Nilai (1-100)', 'Dikirim', 'Jumlah kirim', 'Catatan']];
    for (const r of st.data.peserta || []) rows.push([r.kelompok === 'putri' ? 'Musyrifah' : 'Musyrif', r.peserta_nama, r.penyimak_nama, r.status, r.skor ?? '', r.nilai ?? '', r.dikirim_pada ? tgl(r.dikirim_pada) : '', r.jumlah_kirim, r.catatan || '']);
    const t = '\uFEFF' + rows.map((x) => x.map((v) => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = `tasmi-musyrif-${(st.data.putaran?.label || 'rekap').replace(/[^\w-]+/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-a]'); if (!t || t.tagName === 'SELECT') return;
    const a = t.dataset.a;
    if (a === 'muat') muat();
    else if (a === 'tab') { st.tab = t.dataset.k; render(); }
    else if (a === 'simak') bukaSimak(t.dataset.id);
    else if (a === 'tutup') { if (st.simak && JSON.stringify([st.simak.items, st.simak.catatan]) !== st.simak.awal && !confirm('Tutup tanpa menyimpan? Perubahan isian akan hilang. (Gunakan "Simpan sementara" untuk melanjutkan nanti.)')) return; st.simak = null; document.querySelector('.tm-sheet-root')?.remove(); }
    else if (a === 'plus' || a === 'min') { const it = st.simak.items[+t.dataset.i], k = t.dataset.k; it[k] = Math.max(0, Math.min(99, it[k] + (a === 'plus' ? 1 : -1))); document.getElementById(`o-${t.dataset.i}-${k}`).textContent = it[k]; }
    else if (a === 'kirim') kirim(t);
    else if (a === 'draf') simpanDraf(t);
    else if (a === 'csv') csv();
    else if (a === 'baru') {
      const lb = prompt('Nama putaran baru (nilai putaran sekarang tetap tersimpan, status semua kembali "belum"):', '');
      if (lb === null) return;
      t.disabled = true;
      try { st.data = await rpc('buatPutaranTasmi', lb); toast('Putaran baru dimulai.'); render(); } catch (er) { t.disabled = false; toast(er.message, true); }
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('a[data-portal]') && window.parent !== window) { e.preventDefault(); parent.postMessage({ type: 'nuris:navigate', app: 'beranda' }, location.origin); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.tm-sheet-root')) document.querySelector('[data-a=tutup].tm-btn')?.click(); });
  muat();
})();
