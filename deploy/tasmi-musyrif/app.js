/* Tasmi' Musyrif/ah (18 Des 2026) — musyrif/ah saling menyimak 1,5 juz (Juz 30 + ½ Juz 29), dipasangkan acak per kelompok.
   Penyimak hanya mengirim potongan; nilai (skala 1–100) hanya tampil untuk pimpinan. Data lewat API Mutabaah. */
(function () {
  'use strict';
  const API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/api';
  const POT = [['khafi', 'Khafi', 0.5], ['jali', 'Jali', 1], ['lupa', 'Lupa', 3], ['tidak', 'Tidak lanjut', 10]];
  const app = document.getElementById('app');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => { try { return localStorage.getItem('mut_token') || ''; } catch { return ''; } };
  const tgl = (iso) => { if (!iso) return ''; try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const tanpaSebutan = (n) => String(n || '').replace(/^\s*(ustadzah|ustazah|ustadz|ustaz|usth|ust)\b\.?\s*/i, '');
  let st = { data: null, tab: 'putra', simak: null };

  async function rpc(fn, ...args) {
    const t = token(); if (!t) throw Object.assign(new Error('Silakan masuk melalui portal.'), { sesi: true });
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ fn, args }) });
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) { const e = new Error(j?.error || 'Server tidak dapat dihubungi.'); if (/Sesi berakhir/i.test(e.message)) e.sesi = true; throw e; }
    return j.data;
  }
  function toast(m, err) { const d = document.createElement('div'); d.className = 'tm-toast' + (err ? ' err' : ''); d.setAttribute('role', 'status'); d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 3600); }
  const chip = (r) => r.status === 'terkirim' ? `<span class="tm-chip ok">✓ Nilai terkirim${r.dikirim_pada ? ' · ' + esc(tgl(r.dikirim_pada)) : ''}</span>` : `<span class="tm-chip wait">Belum disimak</span>`;

  async function muat() {
    try { st.data = await rpc('getTasmi'); render(); }
    catch (e) {
      if (e.sesi) { try { parent !== window && parent.postMessage({ type: 'nuris:session-ended' }, location.origin); } catch {} app.innerHTML = `<div class="tm-card"><h2>Silakan masuk terlebih dahulu</h2><p class="tm-muted">Tasmi' Musyrif/ah memakai akun Mutabaah. Masuk melalui portal, lalu buka kembali.</p><a class="tm-btn primary" href="/" target="_top">Buka portal</a></div>`; return; }
      app.innerHTML = `<div class="tm-card"><h2>Gagal memuat</h2><p class="tm-muted">${esc(e.message)}</p><button class="tm-btn" data-a="muat">Coba lagi</button></div>`;
    }
  }

  function render() {
    const d = st.data, p = d.putaran;
    const head = `<header class="tm-head"><h1>Tasmi' Musyrif/ah</h1><p>${p ? esc(p.label) + ' · ' : ''}Bacaan 1,5 juz: Juz 30 dan setengah awal Juz 29 (Al-Mulk – Nuh). Musyrif menyimak musyrif, musyrifah menyimak musyrifah.</p></header>`;
    let html = head;
    if (!p) {
      html += d.pimpinan ? kartuBuat() : `<div class="tm-card"><h2>Belum ada jadwal tasmi'</h2><p class="tm-muted">Pasangan penyimak akan muncul di sini setelah pimpinan membuat putaran tasmi'.</p></div>`;
      app.innerHTML = html; return;
    }
    html += `<section class="tm-card" aria-labelledby="tm-tugas"><h2 id="tm-tugas">Tugas menyimak Anda</h2>${
      d.tugas.length ? d.tugas.map((r) => `<div class="tm-person"><div class="tm-grow"><b>${esc(tanpaSebutan(r.peserta_nama))}</b>${chip(r)}${r.jumlah_kirim > 1 ? ` <small class="tm-muted">dikirim ${r.jumlah_kirim}×</small>` : ''}</div>
        <button class="tm-btn ${r.status === 'terkirim' ? '' : 'primary'}" data-a="simak" data-id="${esc(r.id)}">${r.status === 'terkirim' ? 'Simak ulang' : 'Mulai simak'}</button></div>`).join('')
        : '<p class="tm-muted">Tidak ada peserta yang ditugaskan kepada Anda.</p>'}
      <p class="tm-muted tm-small">Nilai hanya dapat dilihat pimpinan. Setelah dikirim, status menjadi "Nilai terkirim". Bila diulang, nilai terkirim diganti dengan yang terbaru.</p></section>`;
    if (!d.pimpinan) html += `<section class="tm-card"><h2>Giliran Anda disimak</h2>${d.saya ? `<div class="tm-person"><div class="tm-grow"><span class="tm-muted tm-small">Penyimak</span><b>${esc(tanpaSebutan(d.saya.penyimak_nama) || 'Belum ditentukan')}</b></div>${chip(d.saya)}</div>` : '<p class="tm-muted">Anda belum terdaftar sebagai peserta putaran ini.</p>'}</section>`;
    if (d.pimpinan) html += kartuPimpinan();
    app.innerHTML = html;
    if (st.simak) bukaSimak(st.simak.id, true);
  }
  function kartuBuat() {
    return `<section class="tm-card"><h2>Buat putaran tasmi'</h2><p class="tm-muted">Semua musyrif/ah aktif akan dipasangkan secara acak (putra dengan putra, putri dengan putri). Setiap orang menyimak satu orang dan disimak satu orang.</p>
      <label class="tm-small tm-muted" for="tm-label">Nama putaran</label><input id="tm-label" class="tm-input" maxlength="120" value="Tasmi' Musyrif/ah ${esc(new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }))}">
      <div class="tm-row"><button class="tm-btn primary" data-a="buat">Buat & acak pasangan</button></div></section>`;
  }
  function kartuPimpinan() {
    const d = st.data, semua = d.semua || [], g = semua.filter((r) => r.kelompok === st.tab);
    const n = (k) => semua.filter((r) => r.kelompok === k), sel = (k) => n(k).filter((r) => r.status === 'terkirim');
    const rata = (a) => a.length ? (a.reduce((t, r) => t + (r.nilai || 0), 0) / a.length).toFixed(1).replace('.', ',') : '—';
    const opsi = (r) => `<select data-a="atur" data-id="${esc(r.id)}" aria-label="Penyimak ${esc(r.peserta_nama)}" ${r.status === 'terkirim' ? 'disabled' : ''}><option value="">— belum ditentukan —</option>${(d.musyrif || []).filter((m) => m.kelompok === r.kelompok && m.username !== r.peserta).map((m) => `<option value="${esc(m.username)}" ${m.username === r.penyimak ? 'selected' : ''}>${esc(tanpaSebutan(m.nama))}</option>`).join('')}</select>`;
    const det = (r) => r.rincian ? `<details class="tm-det"><summary>Rincian</summary><table class="tm-table"><tr><th>Bagian</th>${POT.map(([, l]) => `<th>${l}</th>`).join('')}</tr>${r.rincian.map((b) => `<tr><td>${esc(b.label)}</td>${POT.map(([k]) => `<td>${b[k] || 0}</td>`).join('')}</tr>`).join('')}</table>${r.catatan ? `<p class="tm-small">Catatan: ${esc(r.catatan)}</p>` : ''}<p class="tm-small tm-muted">Dikirim oleh ${esc(r.dikirim_oleh)} · ${esc(tgl(r.dikirim_pada))}${r.jumlah_kirim > 1 ? ` · ${r.jumlah_kirim}× (nilai terakhir dipakai)` : ''}</p></details>` : '';
    return `<section class="tm-card" aria-labelledby="tm-rekap"><div class="tm-row"><h2 id="tm-rekap" class="tm-grow">Rekap nilai (khusus pimpinan)</h2>
        <button class="tm-btn" data-a="csv">Unduh CSV</button><button class="tm-btn" data-a="acak">Acak ulang yang belum</button><button class="tm-btn ghost" data-a="baru">Putaran baru</button></div>
      <div class="tm-stat"><div><span class="tm-small tm-muted">Musyrif</span><b>${sel('putra').length}/${n('putra').length}</b><span class="tm-small tm-muted">rerata ${rata(sel('putra'))}</span></div><div><span class="tm-small tm-muted">Musyrifah</span><b>${sel('putri').length}/${n('putri').length}</b><span class="tm-small tm-muted">rerata ${rata(sel('putri'))}</span></div></div>
      <div class="tm-tabs" role="group" aria-label="Kelompok"><button data-a="tab" data-k="putra" aria-pressed="${st.tab === 'putra'}">Musyrif</button><button data-a="tab" data-k="putri" aria-pressed="${st.tab === 'putri'}">Musyrifah</button></div>
      <div class="tm-scroll"><table class="tm-table"><thead><tr><th>Peserta</th><th>Penyimak</th><th>Status</th><th>Nilai (1–100)</th><th></th></tr></thead><tbody>
      ${g.map((r) => `<tr><td><b>${esc(tanpaSebutan(r.peserta_nama))}</b>${det(r)}</td><td>${opsi(r)}</td><td>${chip(r)}</td><td><span class="tm-nilai">${r.nilai != null ? String(r.nilai).replace('.', ',') : '—'}</span>${r.skor != null ? `<br><small class="tm-muted">${String(r.skor).replace('.', ',')}/150</small>` : ''}</td><td><button class="tm-btn" data-a="simak" data-id="${esc(r.id)}">Simak</button></td></tr>`).join('') || '<tr><td colspan="5" class="tm-muted">Tidak ada peserta.</td></tr>'}
      </tbody></table></div>
      <p class="tm-muted tm-small">Skor awal 150 (Juz 30 = 100, ½ Juz 29 = 50) dikurangi khafi 0,5 · jali 1 · lupa 3 · tidak lanjut 10. Nilai = skor ÷ 1,5 (skala 1–100). Penyimak yang sudah mengirim nilai tidak dapat diganti.</p></section>`;
  }

  function bukaSimak(id, pulih) {
    const d = st.data, r = [...(d.tugas || []), ...(d.semua || [])].find((x) => x.id === id); if (!r) return;
    if (!pulih) st.simak = { id, items: d.bagian.map(() => ({ khafi: 0, jali: 0, lupa: 0, tidak: 0 })), catatan: '' };
    document.querySelector('.tm-sheet-root')?.remove();
    const root = document.createElement('div'); root.className = 'tm-sheet-root';
    root.innerHTML = `<div class="tm-scrim" data-a="tutup"></div><section class="tm-sheet" role="dialog" aria-modal="true" aria-labelledby="tm-sh"><header><h2 id="tm-sh">Simak · ${esc(tanpaSebutan(r.peserta_nama))}</h2><p class="tm-muted tm-small">Ketuk + setiap kali ada kesalahan. ${r.status === 'terkirim' ? '<b>Nilai yang sudah terkirim akan diganti dengan hasil simak ini.</b>' : ''}</p></header>
      <div class="tm-body">${d.bagian.map((b, i) => `<div class="tm-bag ${b.juz === 29 ? 'j29' : 'j30'}"><h3>${esc(b.label)}</h3><div class="tm-pots">${POT.map(([k, l, p]) => `<div class="tm-step"><span>${l} <small>(−${String(p).replace('.', ',')})</small></span><div><button type="button" data-a="min" data-i="${i}" data-k="${k}" aria-label="Kurangi ${l} ${esc(b.label)}">−</button><output id="o-${i}-${k}">${st.simak.items[i][k]}</output><button type="button" data-a="plus" data-i="${i}" data-k="${k}" aria-label="Tambah ${l} ${esc(b.label)}">+</button></div></div>`).join('')}</div></div>`).join('')}
        <label class="tm-small tm-muted" for="tm-cat">Catatan (opsional)</label><textarea id="tm-cat" class="tm-input" rows="3" maxlength="600">${esc(st.simak.catatan)}</textarea></div>
      <footer><button class="tm-btn ghost" data-a="tutup">Batal</button><span class="tm-grow"></span><button class="tm-btn primary" data-a="kirim" data-id="${esc(id)}">${r.status === 'terkirim' ? 'Kirim ulang nilai' : 'Kirim nilai'}</button></footer></section>`;
    document.body.append(root);
    root.querySelector('#tm-cat').addEventListener('input', (e) => (st.simak.catatan = e.target.value));
    root.querySelector('[data-a=kirim]').focus();
  }
  async function kirim(btn) {
    const id = btn.dataset.id, d = st.data, r = [...(d.tugas || []), ...(d.semua || [])].find((x) => x.id === id);
    const total = st.simak.items.reduce((t, it) => t + POT.reduce((x, [k]) => x + it[k], 0), 0);
    if (!confirm(`${r.status === 'terkirim' ? 'Kirim ulang' : 'Kirim'} hasil simak ${tanpaSebutan(r.peserta_nama)}? (${total} catatan kesalahan)${r.status === 'terkirim' ? '\nNilai yang sudah terkirim akan diganti.' : ''}`)) return;
    btn.disabled = true;
    try {
      await rpc('kirimTasmi', id, { items: st.simak.items, catatan: st.simak.catatan });
      st.simak = null; document.querySelector('.tm-sheet-root')?.remove();
      toast('Nilai terkirim.'); await muat();
    } catch (e) { btn.disabled = false; toast(e.message, true); }
  }
  function csv() {
    const rows = [['Kelompok', 'Peserta', 'Penyimak', 'Status', 'Skor (/150)', 'Nilai (1-100)', 'Dikirim', 'Jumlah kirim', 'Catatan']];
    for (const r of st.data.semua || []) rows.push([r.kelompok === 'putri' ? 'Musyrifah' : 'Musyrif', r.peserta_nama, r.penyimak_nama, r.status, r.skor ?? '', r.nilai ?? '', r.dikirim_pada ? tgl(r.dikirim_pada) : '', r.jumlah_kirim, r.catatan || '']);
    const t = '\uFEFF' + rows.map((x) => x.map((v) => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = `tasmi-musyrif-${(st.data.putaran?.label || 'rekap').replace(/[^\w-]+/g, '-')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-a]'); if (!t || t.tagName === 'SELECT') return;
    const a = t.dataset.a;
    if (a === 'muat') muat();
    else if (a === 'tab') { st.tab = t.dataset.k; render(); }
    else if (a === 'simak') bukaSimak(t.dataset.id);
    else if (a === 'tutup') { if (st.simak && st.simak.items.some((it) => POT.some(([k]) => it[k])) && !confirm('Tutup tanpa mengirim? Catatan kesalahan akan hilang.')) return; st.simak = null; document.querySelector('.tm-sheet-root')?.remove(); }
    else if (a === 'plus' || a === 'min') { const it = st.simak.items[+t.dataset.i], k = t.dataset.k; it[k] = Math.max(0, Math.min(99, it[k] + (a === 'plus' ? 1 : -1))); document.getElementById(`o-${t.dataset.i}-${k}`).textContent = it[k]; }
    else if (a === 'kirim') kirim(t);
    else if (a === 'csv') csv();
    else if (a === 'buat' || a === 'baru') {
      if (a === 'baru') { if (!confirm('Buat putaran baru? Putaran sekarang ditutup (nilainya tetap tersimpan) dan semua musyrif/ah dipasangkan ulang secara acak.')) return; st.data.putaran = null; render(); return; }
      t.disabled = true;
      try { st.data = await rpc('buatPutaranTasmi', document.getElementById('tm-label')?.value || ''); toast('Putaran dibuat dan pasangan diacak.'); render(); } catch (er) { t.disabled = false; toast(er.message, true); }
    } else if (a === 'acak') {
      if (!confirm('Acak ulang penyimak untuk peserta yang nilainya belum terkirim?')) return;
      t.disabled = true;
      try { st.data = await rpc('acakUlangTasmi'); toast('Pasangan yang belum terkirim diacak ulang.'); render(); } catch (er) { t.disabled = false; toast(er.message, true); }
    }
  });
  document.addEventListener('change', async (e) => {
    const s = e.target.closest('select[data-a=atur]'); if (!s) return;
    s.disabled = true;
    try { st.data = await rpc('aturPenyimakTasmi', s.dataset.id, s.value); toast('Penyimak diperbarui.'); render(); } catch (er) { toast(er.message, true); await muat(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.tm-sheet-root')) document.querySelector('[data-a=tutup].tm-btn')?.click(); });
  muat();
})();
