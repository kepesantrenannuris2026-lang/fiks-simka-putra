/* Nuris — Bantuan AI pengisian (26 Des 2026; 26 Des b: tombol selalu tampil).
   AI bawaan Cloudflare (Workers AI) lewat POST /ai/bantu di worker ini; tidak ada layanan AI pihak ketiga.
   AI hanya MENYARANKAN. Teks baru masuk ke kolom setelah pengguna menekan "Pakai", dan tetap harus disimpan sendiri.
   Kolom yang dibantu:
   - textarea[data-ai="catatan-rapor"] (Rapor Pesantren › Catatan wali kamar). Konteks dari window.NurisAIKonteks.
   - SIMKA › Catat Pelanggaran › Catatan Tambahan (dikenali dari placeholder-nya), jenis "rapikan-pelanggaran". */
(() => {
  if (window.NurisAI) return;
  const d = document, PATH = location.pathname;
  const WARNA = PATH.startsWith('/simka') ? ['#b3343a', '#fbe9ea'] : PATH.startsWith('/rapor-pesantren') ? ['#6f42a6', '#f1ebf8'] : ['#17873f', '#e3f2e8'];
  const css = `
.nai-chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;border:1px solid color-mix(in srgb,var(--nai-a) 28%,transparent);
  background:var(--nai-s);color:var(--nai-a);font:600 12.5px/1 var(--nai-font);cursor:pointer;white-space:nowrap;box-shadow:0 1px 2px #082e1a14;-webkit-tap-highlight-color:transparent}
.nai-chip:hover{background:color-mix(in srgb,var(--nai-a) 14%,#fff)}.nai-chip:focus-visible,.nai-btn:focus-visible{outline:2px solid var(--nai-a);outline-offset:2px}
.nai-chip svg{width:14px;height:14px;flex:none}
.nai-chip.nai-kecil{height:26px;padding:0 9px;font-size:11.5px;gap:4px}
.nai-float{position:fixed;z-index:2147483000}
.nai-inline{display:flex;justify-content:flex-end;margin-top:6px}
.nai-panel{box-sizing:border-box;border-radius:16px;border:1px solid #082e1a1f;background:#fff;color:#082e1a;padding:12px 12px 10px;
  box-shadow:0 12px 32px -12px #082e1a59,0 2px 6px #082e1a14;font:400 14px/1.55 var(--nai-font);text-align:left}
.nai-panel.nai-float{width:min(520px,calc(100vw - 16px))}
.nai-panel.nai-inline{display:block;margin-top:8px}
.nai-head{display:flex;align-items:center;gap:8px;margin-bottom:8px;font:600 12px/1.2 var(--nai-font);color:var(--nai-a)}
.nai-head span{flex:1}.nai-head small{font-weight:500;color:#4b5f54}
.nai-text{white-space:pre-wrap;background:#f6f8f6;border-radius:12px;padding:10px 12px;max-height:240px;overflow:auto;min-height:44px}
.nai-text.nai-muat{color:#4b5f54}.nai-text.nai-salah{background:#fff4e5;color:#7a3e00}
.nai-dots::after{content:'';display:inline-block;width:1.2em;text-align:left;animation:nai-d 1.2s steps(4) infinite}
@keyframes nai-d{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}
.nai-row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}
.nai-btn{height:34px;padding:0 14px;border-radius:10px;border:1px solid #082e1a26;background:#fff;color:#082e1a;font:600 13px/1 var(--nai-font);cursor:pointer}
.nai-btn.nai-utama{background:var(--nai-a);border-color:var(--nai-a);color:#fff}
.nai-btn[disabled]{opacity:.45;cursor:default}
:is(.dark,[data-nuris-theme=dark]) .nai-panel{background:#13231a;color:#eef3ef;border-color:#ffffff1f}
:is(.dark,[data-nuris-theme=dark]) .nai-text{background:#0c1912}:is(.dark,[data-nuris-theme=dark]) .nai-head small{color:#a9bcb0}
:is(.dark,[data-nuris-theme=dark]) .nai-text.nai-salah{background:#3a2610;color:#ffd9a8}
:is(.dark,[data-nuris-theme=dark]) .nai-btn{background:#1a2d22;color:#eef3ef;border-color:#ffffff26}
:is(.dark,[data-nuris-theme=dark]) .nai-btn.nai-utama{background:var(--nai-a);color:#fff}
:is(.dark,[data-nuris-theme=dark]) .nai-chip{background:#1a2d22;color:#f2f6f3;border-color:#ffffff2e}
@media (prefers-reduced-motion:reduce){.nai-dots::after{animation:none;content:'...'}}
@media print{.nai-chip,.nai-panel,.nai-inline{display:none!important}}`;
  const gaya = d.createElement('style'); gaya.textContent = css; d.head.append(gaya);
  d.documentElement.style.setProperty('--nai-a', `var(--nuris-accent-strong, ${WARNA[0]})`);
  d.documentElement.style.setProperty('--nai-s', `var(--nuris-accent-soft, ${WARNA[1]})`);
  d.documentElement.style.setProperty('--nai-font', `'NurisJakarta','Plus Jakarta Sans',system-ui,sans-serif`);
  const IKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9.4l-4.7 1.8L12 16l-1.8-4.8L5.5 9.4l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';

  const jenisDari = (el) => {
    if (!(el instanceof HTMLTextAreaElement) || el.readOnly || el.disabled) return '';
    if (el.dataset.ai) return el.dataset.ai;
    if (/^jelaskan detail kejadian/i.test(el.placeholder || '')) return 'rapikan-pelanggaran';
    return '';
  };
  const label = (jenis, el) => jenis === 'catatan-rapor' && !el.value.trim() ? 'Bantu tulis' : 'Rapikan dengan AI';
  const sebaris = (el) => el.dataset.aiTempat === 'sebaris';
  const ringkas = (el) => !!el.closest('td'); // di tabel: tombol kecil agar baris tidak melebar
  // Tombol selalu tampil di bawah/di pojok setiap kolom yang dibantu (26 Des b: sebelumnya hanya muncul saat kolom disentuh).
  const chips = new Map(); // textarea → { chip, tempat }
  let panel = null, sasaran = null, aktif = null;
  // Klik/tombol di dalam elemen AI tidak boleh memicu penyimpanan/penutupan milik aplikasi (mis. jendela kecil pratinjau rapor).
  const lindungi = (n) => { for (const ev of ['keydown', 'pointerdown', 'mousedown', 'click']) n.addEventListener(ev, (e) => e.stopPropagation()); };

  function perbaruiLabel(el) {
    const c = chips.get(el); if (!c) return;
    const t = ringkas(el) ? 'AI' : label(jenisDari(el) || el.dataset.ai || '', el);
    if (c.chip.lastChild.textContent !== t) c.chip.lastChild.textContent = t;
    c.chip.title = (ringkas(el) ? label(jenisDari(el) || '', el) + '. ' : '') + 'Saran tulisan dari AI. Anda tetap memeriksa dan menyimpan sendiri.';
  }
  function letakkanChip(el, c) {
    const r = el.getBoundingClientRect();
    let tampak = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden';
    if (tampak && d.elementFromPoint) { // jangan muncul di atas jendela/lapisan lain yang menutupi kolom
      const atas = d.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.right - 12)), Math.min(innerHeight - 2, Math.max(1, r.bottom - 12)));
      if (atas && atas !== el && !el.contains(atas) && !atas.closest('[data-nai]')) tampak = false;
    }
    c.chip.style.display = tampak ? '' : 'none';
    if (!tampak) return;
    const w = c.chip.offsetWidth || 120, h = c.chip.offsetHeight || 30;
    c.chip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w - 6)) + 'px';
    c.chip.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.bottom - h - 6)) + 'px';
  }
  function posisikan() {
    for (const [el, c] of chips) if (!sebaris(el)) letakkanChip(el, c);
    if (!panel || !sasaran) return;
    if (!sasaran.isConnected) return tutupPanel();
    if (panel.classList.contains('nai-float')) {
      const r = sasaran.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight;
      panel.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
      const bawah = r.bottom + 8, atas = r.top - h - 8;
      panel.style.top = (bawah + h <= innerHeight - 8 || atas < 8 ? Math.max(8, Math.min(bawah, innerHeight - h - 8)) : atas) + 'px';
    }
  }
  function tutupPanel() { panel?.remove(); panel = null; aktif?.abort(); aktif = null; sasaran = null; }
  function lepas(el) { const c = chips.get(el); if (!c) return; c.chip.remove(); c.tempat?.remove(); chips.delete(el); }
  function tutupSemua() { tutupPanel(); }

  function pasangChip(el) {
    const jenis = jenisDari(el); if (!jenis) return;
    const ada = chips.get(el);
    if (ada) { if (ada.tempat && !ada.tempat.isConnected) lepas(el); else return; }
    const chip = d.createElement('button'); chip.type = 'button'; chip.className = 'nai-chip' + (ringkas(el) ? ' nai-kecil' : ''); chip.setAttribute('data-nai', 'chip');
    chip.innerHTML = IKON + '<span></span>';
    lindungi(chip);
    chip.addEventListener('pointerdown', (e) => e.preventDefault()); // fokus tetap di kolom
    chip.addEventListener('click', () => minta(el, jenisDari(el)));
    let tempat = null;
    if (sebaris(el)) { tempat = d.createElement('div'); tempat.className = 'nai-inline'; tempat.setAttribute('data-nai', 'tempat'); tempat.append(chip); el.after(tempat); }
    else { chip.classList.add('nai-float'); d.body.append(chip); }
    chips.set(el, { chip, tempat });
    perbaruiLabel(el);
    if (!sebaris(el)) letakkanChip(el, chips.get(el));
  }
  let jadwal = 0;
  function pindai() {
    jadwal = 0;
    for (const el of [...chips.keys()]) if (!el.isConnected || !jenisDari(el)) { if (el === sasaran) tutupPanel(); lepas(el); }
    for (const el of d.querySelectorAll('textarea')) if (jenisDari(el)) pasangChip(el);
  }
  const nanti = () => { if (!jadwal) jadwal = requestAnimationFrame(pindai); };

  async function minta(el, jenis) {
    if (!jenis) return;
    tutupPanel(); sasaran = el;
    panel = d.createElement('div'); panel.className = 'nai-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Saran AI'); panel.setAttribute('data-nai', 'panel');
    panel.innerHTML = `<div class="nai-head">${IKON}<span>Saran AI</span><small>periksa dulu sebelum menyimpan</small></div><div class="nai-text nai-muat" aria-live="polite"><span class="nai-dots">Menyusun saran</span></div>
      <div class="nai-row"><button type="button" class="nai-btn" data-nai="tutup">Tutup</button><button type="button" class="nai-btn" data-nai="ulang" disabled>Coba lagi</button><button type="button" class="nai-btn nai-utama" data-nai="pakai" disabled>Pakai</button></div>`;
    lindungi(panel);
    const tempat = chips.get(el)?.tempat;
    if (sebaris(el) && !ringkas(el)) { panel.classList.add('nai-inline'); (tempat || el).after(panel); }
    else { panel.classList.add('nai-float'); d.body.append(panel); posisikan(); }
    const kotak = panel.querySelector('.nai-text'), pakai = panel.querySelector('[data-nai=pakai]'), ulang = panel.querySelector('[data-nai=ulang]');
    panel.querySelector('[data-nai=tutup]').addEventListener('click', () => { tutupPanel(); el.focus(); });
    ulang.addEventListener('click', () => minta(el, jenis));
    let saran = '';
    pakai.addEventListener('click', () => {
      if (!saran) return;
      const max = el.maxLength > 0 ? el.maxLength : 100000;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, saran.slice(0, max)); // ikut terbaca oleh React
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      tutupPanel(); el.focus(); el.setSelectionRange(el.value.length, el.value.length); perbaruiLabel(el);
    });
    let konteks = {};
    try { konteks = (window.NurisAIKonteks?.[jenis]?.(el)) || {}; } catch { konteks = {}; }
    const ctl = new AbortController(); aktif = ctl;
    const salah = (m) => { kotak.className = 'nai-text nai-salah'; kotak.textContent = m; ulang.disabled = false; posisikan(); };
    if (jenis === 'rapikan-pelanggaran' && el.value.trim().length < 8) return salah('Tulis dulu catatan kejadiannya, lalu ketuk Rapikan dengan AI.');
    let token = ''; try { token = localStorage.getItem('mut_token') || ''; } catch {}
    if (!token) return salah('Silakan masuk terlebih dahulu untuk memakai bantuan AI.');
    try {
      const r = await fetch('/ai/bantu', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ jenis, teks: el.value.slice(0, 1500), konteks }) });
      const j = await r.json().catch(() => ({}));
      if (!panel || aktif !== ctl) return;
      if (!r.ok || !j.ok) return salah(j.error?.message || 'Bantuan AI belum dapat dipakai. Silakan tulis manual dulu.');
      saran = String(j.saran || '');
      kotak.className = 'nai-text'; kotak.textContent = saran; pakai.disabled = false; ulang.disabled = false; pakai.focus(); posisikan();
    } catch (e) { if (e?.name !== 'AbortError' && panel) salah('Tidak tersambung ke server. Periksa internet, lalu coba lagi.'); }
  }

  d.addEventListener('input', (e) => { if (chips.has(e.target)) perbaruiLabel(e.target); });
  d.addEventListener('focusin', (e) => { if (jenisDari(e.target) && !chips.has(e.target)) pasangChip(e.target); });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel) { e.stopPropagation(); const s = sasaran; tutupPanel(); s?.focus(); } }, true);
  d.addEventListener('pointerdown', (e) => {
    if (!panel || panel.contains(e.target) || e.target === sasaran) return;
    for (const c of chips.values()) if (c.chip.contains(e.target)) return;
    tutupPanel();
  }, true);
  addEventListener('scroll', posisikan, true); addEventListener('resize', posisikan);
  new MutationObserver((ms) => { for (const m of ms) for (const n of [...m.addedNodes, ...m.removedNodes]) if (n.nodeType === 1 && !n.closest?.('[data-nai]') && !(n.matches?.('[data-nai]'))) return nanti(); })
    .observe(d.documentElement, { childList: true, subtree: true });
  setInterval(() => { pindai(); posisikan(); }, 1000);
  pindai();
  window.NurisAI = { versi: '20261226b', tutup: tutupSemua };
})();
