/* Nuris Shell — lapisan bersama semua aplikasi Kepesantrenan Nuris (24 Nov 2026).
   1) Warna khas tiap aplikasi: bagian atas logo & gelembung tab bar (bagian bawah logo tetap hijau).
   2) Logo pojok kiri atas = kembali ke Beranda Portal.
   3) Tombol "Aplikasi Nuris" di bilah atas dihapus; gantinya bagian "Pindah Aplikasi" di sidebar & laci menu,
      dari satu sumber (/apps.js) dan disaring sesuai hak akses akun.
   4) SIMKA Putra/Putri: sidebar hijau tua ala Mutabaah, lencana unit kontras, menu buntu dihapus, label ringkas.
   Hanya tampilan & navigasi: tidak mengubah sesi, data, atau API. */
(() => {
  if (window.__nurisShell) return; window.__nurisShell = 1;
  const API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/kepesantrenan/session';
  // Warna logo (bagian atas) sesuai logo per aplikasi; strong = tombol/aksen berteks putih (kontras ≥ 4.5:1),
  // soft = latar tipis, light = aksen di atas latar hijau tua. Putih dominan & hijau sekunder tetap.
  const PALET = {
    // Palet permata yang serasi dengan putih (dominan) & hijau pinus (sekunder); semua 'strong' ≥ 5:1 dengan teks putih.
    beranda: { logo: '#ee8a36' },
    mutabaah: { logo: '#1d5fa8', strong: '#1d5fa8', soft: '#e8f0fa', light: '#8fbaf0', ring: '#4a8fe0' }, // biru samudra
    yaumiyyah: { logo: '#0b7285', strong: '#0b7285', soft: '#e3f3f6', light: '#79c8d6', ring: '#1aa3b8' }, // toska petrol
    'rapor-pesantren': { logo: '#6f42a6', strong: '#6f42a6', soft: '#f1ebf8', light: '#c3a5ea', ring: '#9a6fd6' }, // ungu anggur
    simka: { logo: '#b3343a', strong: '#b3343a', soft: '#fbe9ea', light: '#f2a1a5', ring: '#e0565c' }, // merah marun
    infrastruktur: { logo: '#52606d', strong: '#52606d', soft: '#eef1f4', light: '#b9c3d0', ring: '#94a3b8' },
  };
  const WARNA = Object.fromEntries(Object.entries(PALET).map(([k, v]) => [k, v.logo]));
  const p = location.pathname;
  const APP = p.startsWith('/mutabaah') ? 'mutabaah' : p.startsWith('/yaumiyyah') || p.startsWith('/ujian-praktik') ? 'yaumiyyah'
    : p.startsWith('/rapor-pesantren') ? 'rapor-pesantren' : p.startsWith('/simka-putri') ? 'simka-putri' : p.startsWith('/simka') ? 'simka'
    : p.startsWith('/infrastruktur') ? 'infrastruktur' : 'beranda';
  const KUNCI = APP === 'simka-putri' ? 'simka' : APP; // SIMKA Putra & Putri = satu aplikasi, satu warna
  const root = document.documentElement;
  root.dataset.nurisApp = APP; root.dataset.nurisWarna = KUNCI;
  const W = PALET[KUNCI];
  root.style.setProperty('--nuris-accent', W.logo);
  if (W.strong) {
    const set = { '--nuris-accent-ring': W.ring, '--nuris-accent-strong': W.strong, '--nuris-accent-soft': W.soft, '--nuris-accent-light': W.light,
      '--nn-saffron': W.strong, '--nn-ink': '#ffffff',
      '--saffron': W.strong, '--saffron-ink': '#ffffff', '--saffron-soft': W.soft, '--saffron-light': W.light, '--saffron-text': W.strong, // kerangka bersama
      '--color-saffron': W.strong, '--color-saffron-soft': W.soft }; // Mutabaah (Tailwind)
    for (const [k, v] of Object.entries(set)) root.style.setProperty(k, v);
  }
  const framed = window.parent !== window;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Navigasi antaraplikasi (tanpa login ulang: token yang sama) ---------- */
  function buka(id) {
    if (framed) parent.postMessage({ type: 'nuris:navigate', app: id }, location.origin);
    else location.assign('/#' + id);
  }

  /* ---------- 1) Logo per aplikasi (hanya di bilah/menu, bukan di rapor/cetakan) ---------- */
  const LOGO = /\/(nuris-mark\.svg|logo\.svg|favicon\.svg|logo-nuris\.svg|logo-nuris\.png|logo-mark\.png)(\?.*)?$/;
  const CHROME = 'aside, header, .nuris-toolbar, .ns-head, .ns-side, .ns-drawer, .nuris-sidebar, .nps-logo';
  function logo(img) {
    if (APP === 'beranda' || img.dataset.nurisLogo) return;
    const src = img.getAttribute('src') || '';
    if (!LOGO.test(src) || !img.closest(CHROME) || img.closest('#preview, .rapor, .rp-page, [data-rapor]')) return;
    img.dataset.nurisLogo = '1'; img.onerror = null; img.src = '/logo-app/' + KUNCI + '.svg?v=20261124d';
  }
  function favicon() {
    if (APP === 'beranda') return;
    for (const l of document.querySelectorAll('link[rel~="icon"]')) if (!l.dataset.nurisLogo) { l.dataset.nurisLogo = '1'; l.href = '/logo-app/' + KUNCI + '.svg?v=20261124d'; l.type = 'image/svg+xml'; }
  }

  /* ---------- 2) Logo pojok kiri atas → Beranda Portal ---------- */
  const KE_PORTAL = [
    'aside.kufi-pattern > div:first-child', // Mutabaah: logo + nama di sidebar
    'header img.size-9', // Mutabaah: logo bilah atas (HP)
    '.nuris-sidebar > div:first-child > div:first-child', // SIMKA: logo + nama di sidebar/laci
    '.nuris-toolbar > div:first-child img', // SIMKA: logo bilah atas (HP)
    '.nps-logo',
  ].join(',');
  function tandaiLogo(el) {
    if (el.dataset.nurisPortal) return;
    el.dataset.nurisPortal = '1'; el.title = 'Kembali ke Beranda Portal'; el.setAttribute('role', 'link'); el.tabIndex = 0;
    el.setAttribute('aria-label', 'Kembali ke Beranda Portal');
  }
  document.addEventListener('click', (e) => {
    if (APP === 'beranda') return;
    const el = e.target.closest && e.target.closest(KE_PORTAL);
    if (!el) return;
    e.preventDefault(); e.stopPropagation(); buka('beranda');
  }, true);
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.nurisPortal) { e.preventDefault(); buka('beranda'); }
  }, true);

  /* ---------- 3) Pindah Aplikasi (satu sumber: /apps.js + hak akses akun) ---------- */
  let apps = null, akses = null, memuat = false;
  function muatApps() {
    if (window.NURIS_APPS) { apps = window.NURIS_APPS; return; }
    if (memuat) return; memuat = true;
    const s = document.createElement('script'); s.src = '/apps.js'; s.onload = () => { apps = window.NURIS_APPS || []; tempel(); }; document.head.append(s);
  }
  async function muatAkses() {
    try { const c = JSON.parse(sessionStorage.getItem('nuris_akses') || 'null'); if (c && Date.now() - c.t < 10 * 60 * 1000) { akses = c; return; } } catch {}
    let token = ''; try { token = localStorage.getItem('mut_token') || ''; } catch {}
    if (!token) { akses = { apps: {}, admin: false, anon: true }; return; }
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: '{}' }).then((x) => x.json());
      const role = String(r?.mutabaahUser?.role || '').toLowerCase();
      akses = { t: Date.now(), apps: r?.apps || {}, admin: role === 'pimpinan' || role === 'admin' };
      try { sessionStorage.setItem('nuris_akses', JSON.stringify(akses)); } catch {}
    } catch { akses = null; } // gagal: tampilkan semua aplikasi umum; portal tetap memeriksa akses saat dibuka
    tempel();
  }
  const SHEET = 'div.fixed.inset-0.z-40.md\\:hidden';
  // Sama dengan kartu Beranda Portal: aplikasi admin hanya untuk pimpinan; lainnya sesuai penugasan (requires = induk).
  // Bila akses belum/tidak dapat dibaca, tampilkan aplikasi umum; portal tetap memeriksa akses saat dibuka.
  function daftar() {
    return (apps || []).filter((a) => !a.alias).filter((a) => {
      if (a.id === KUNCI) return true;
      if (a.admin) return !!akses?.admin;
      if (!akses || akses.anon) return true;
      if (a.varian) return a.varian.some((v) => akses.apps[v.id]);
      return !!akses.apps[a.requires || a.id];
    });
  }
  function html(tema) {
    const items = daftar();
    const row = (id, name, color, cur) => `<a href="/#${esc(id)}" data-nuris-app-link="${esc(id)}" class="nps-item${cur ? ' is-cur' : ''}"${cur ? ' aria-current="true"' : ''} title="${esc(name)}"><i style="background:${color}"></i><span>${esc(name)}</span>${cur ? '<small>Aktif</small>' : ''}</a>`;
    return `<div class="nps nps-${tema}" data-nuris-pindah-list><p class="nps-title">Pindah Aplikasi</p>`
      + row('beranda', 'Beranda Portal', WARNA.beranda, false)
      + items.map((a) => row(a.id, a.name, WARNA[a.id] || WARNA.beranda, a.id === KUNCI)).join('') + '</div>';
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-nuris-app-link]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    const id = a.dataset.nurisAppLink;
    tutupLaci();
    if (id !== KUNCI) buka(id);
  }, true);
  function tutupLaci() {
    // Laci Mutabaah ("Lainnya") tertutup bila latarnya diketuk; laci SIMKA lewat tombol "Tutup Menu"; laci bersama lewat data-act.
    const sheet = document.querySelector(SHEET); if (sheet) sheet.click();
    const t = document.querySelector('.nuris-sidebar button[aria-label="Tutup Menu"]'); if (t && t.offsetParent) t.click();
    const d = document.querySelector('#ns-drawer:not([hidden]) [data-act=drawer-close]'); if (d) d.click();
  }
  function pasang(host, tema, posisi = 'append') {
    if (!host || !apps) return;
    let box = posisi === 'after' ? (host.nextElementSibling?.matches?.('[data-nuris-pindah-list]') ? host.nextElementSibling : null) : host.querySelector(':scope > [data-nuris-pindah-list]');
    const isi = html(tema);
    if (box && box.dataset.sig === isi) return;
    const tmp = document.createElement('div'); tmp.innerHTML = isi; const baru = tmp.firstElementChild; baru.dataset.sig = isi;
    if (box) box.replaceWith(baru); else if (posisi === 'after') host.after(baru); else host.append(baru);
  }
  function tempel() {
    if (APP === 'beranda' || !apps) return;
    for (const slot of document.querySelectorAll('[data-nuris-pindah]')) pasang(slot, slot.closest('.ns-side') ? 'gelap' : 'terang');
    if (APP === 'mutabaah') {
      pasang(document.querySelector('aside.kufi-pattern > nav'), 'gelap');
      // Laci "Lainnya" (HP): panel putih di bawah layar.
      pasang(document.querySelector(SHEET + ' > div.rounded-t-3xl'), 'terang');
      // Petak "Aplikasi" kini diwakili daftar Pindah Aplikasi di bawahnya.
      for (const t of document.querySelectorAll(SHEET + ' > div.rounded-t-3xl :is(button, a)')) {
        if (t.closest('[data-nuris-pindah-list]') || t.textContent.trim() !== 'Aplikasi' || t.style.display === 'none') continue;
        t.style.display = 'none'; t.setAttribute('aria-hidden', 'true'); t.tabIndex = -1;
      }
    }
    if (APP === 'simka' || APP === 'simka-putri') { pasang(document.querySelector('.nuris-sidebar > nav'), 'gelap'); varian(); }
  }

  /* ---------- SIMKA Putra & Putri dalam satu aplikasi: pilihan bagian di sidebar/laci ---------- */
  const VARIAN = [{ id: 'simka', nama: 'Putra', path: '/simka/' }, { id: 'simka-putri', nama: 'Putri', path: '/simka-putri/' }];
  function varian() {
    const head = document.querySelector('.nuris-sidebar > div:first-child'); if (!head) return;
    const boleh = VARIAN.filter((v) => v.id === APP || !akses || akses.anon || akses.admin || akses.apps[v.id]);
    const sig = boleh.map((v) => v.id).join(',');
    let box = head.nextElementSibling?.matches?.('.nps-varian') ? head.nextElementSibling : null;
    if (box && box.dataset.sig === sig) return;
    if (boleh.length < 2) { box?.remove(); return; }
    const el = document.createElement('div'); el.className = 'nps-varian'; el.dataset.sig = sig; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Bagian SIMKA');
    el.innerHTML = boleh.map((v) => `<button type="button" data-simka-varian="${v.id}" aria-pressed="${v.id === APP}">SIMKA ${v.nama}</button>`).join('');
    if (box) box.replaceWith(el); else head.after(el);
  }
  // Pilihan Putra | Putri juga di atas konten SIMKA (terlihat di HP tanpa membuka menu) — 30 Nov 2026.
  function varianAtas() {
    if (APP !== 'simka' && APP !== 'simka-putri') return;
    const main = document.querySelector('main.nuris-content'); if (!main) return;
    const boleh = VARIAN.filter((v) => v.id === APP || !akses || akses.anon || akses.admin || akses.apps[v.id]);
    const sig = boleh.map((v) => v.id).join(',');
    let box = main.firstElementChild?.matches?.('.nps-varian-atas') ? main.firstElementChild : null;
    if (box && box.dataset.sig === sig) return;
    box?.remove(); main.querySelectorAll(':scope > .nps-varian-atas').forEach((x) => x.remove());
    if (boleh.length < 2) return;
    const el = document.createElement('div'); el.className = 'nps-varian-atas'; el.dataset.sig = sig; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Pilih lingkungan SIMKA');
    el.innerHTML = `<span>Lingkungan</span><div>${boleh.map((v) => `<button type="button" data-simka-varian="${v.id}" aria-pressed="${v.id === APP}">${v.nama}</button>`).join('')}</div>`;
    main.prepend(el);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-simka-varian]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const v = VARIAN.find((x) => x.id === b.dataset.simkaVarian); if (!v || v.id === APP) return;
    try { localStorage.setItem('nuris_varian_simka', v.id); } catch {}
    location.assign(v.path); // di dalam bingkai portal: bingkai SIMKA berganti bagian, alamat portal tetap #simka
  }, true);
  if (APP === 'simka' || APP === 'simka-putri') try { localStorage.setItem('nuris_varian_simka', APP); } catch {}

  /* ---------- 4) SIMKA: label & copy ---------- */
  const PUTRI = APP === 'simka-putri';
  function simka() {
    if (APP !== 'simka' && !PUTRI) return;
    varianAtas();
    for (const b of document.querySelectorAll('.nuris-sidebar nav button')) {
      const label = b.querySelector('span.truncate'), t = label?.textContent || '';
      if (t === 'Mutabaah Tahfidz' && /Coming Soon/.test(b.textContent)) { if (b.style.display !== 'none') { b.style.display = 'none'; b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; } }
      else if (t === 'Data Pelanggaran (Master)') { label.textContent = 'Master Pelanggaran'; b.title = 'Data Pelanggaran (Master)'; }
    }
    for (const s of document.querySelectorAll('.nuris-sidebar button span')) if (s.textContent === 'Keluar Sistem') s.textContent = 'Keluar';
    if (PUTRI) {
      const SEL = '.nuris-dashboard-intro h2, .nuris-dashboard-intro p, .nuris-sidebar > div:first-child p, .nuris-toolbar p';
      for (const el of document.querySelectorAll(SEL)) {
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          const v = n.nodeValue.replace(/\b([Ss])antri(?!wati)\b/g, '$1antriwati').replace(/Santriwati Putra\b/g, 'Santriwati');
          if (v !== n.nodeValue) n.nodeValue = v;
        }
      }
    }
  }

  /* ---------- Jalankan & pantau perubahan DOM aplikasi ---------- */
  let antre = 0;
  /* ---------- Mutabaah Tahfidz › Ujian Semester: hapus nilai ujian yang sudah final (26 Nov 2026) ----------
     Hasil final terkunci di aplikasi Mutabaah; tombol ini memanggil API Rapor Pesantren (sesi yang sama) untuk
     mengembalikan santri ke "Belum diuji". Hak: penguji yang menginput, musyrif/ah satu unit, koordinator, pimpinan. */
  const UJ_API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/rapor-pesantren/';
  let ujFinal = null, ujMuat = 0;
  const ujToken = () => { try { return localStorage.getItem('mut_token') || ''; } catch { return ''; } };
  const ujPanggil = (rute, body) => fetch(UJ_API + rute, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + ujToken() }, body: JSON.stringify(body || {}) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j?.error?.message || 'Gagal menghubungi server.'); return j.data ?? j; });
  const angkaUj = (v) => (v == null ? '' : String(Number(v)).replace('.', ','));
  // Daftar hasil final dimuat saat panel dibuka dan DIMUAT ULANG bila ada santri "Selesai" yang belum dikenal
  // (mis. baru difinalkan setelah daftar dimuat) — paling sering tiap 8 detik.
  function ujDaftar(segarkan) {
    if (!ujToken() || (ujFinal && !segarkan) || Date.now() - ujMuat < (ujFinal ? 8000 : 30000)) return;
    ujMuat = Date.now();
    ujPanggil('tahfidz-final').then((r) => { ujFinal = r.rows || []; jadwal(); }).catch(() => { ujFinal = []; });
  }
  let ujTimer = 0;
  const ujNanti = () => { if (!ujTimer) ujTimer = setTimeout(() => { ujTimer = 0; jadwal(); }, 8100); };
  function ujCari(nama, info, nilai) {
    if (!ujFinal) return null;
    const n = nama.trim().toUpperCase();
    const c = ujFinal.filter((r) => String(r.nama).trim().toUpperCase() === n && (!info || info.includes(`Kelas ${r.tingkat}`)));
    return c.find((r) => nilai == null || angkaUj(r.nilai) === nilai) || c[0] || null;
  }
  const UJ_IKON = {
    hapus: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    buka: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  };
  function ujTombol(r, kecil, jenis) {
    const hapus = jenis === 'hapus', label = hapus ? 'Hapus nilai' : 'Perbaiki';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'nuris-uj-' + jenis + (kecil ? ' sm' : ''); b.dataset.ujId = r.id;
    b.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UJ_IKON[jenis]}</svg>${label}`;
    b.title = hapus ? 'Hapus nilai ujian ini agar santri dapat diuji ulang dari awal' : 'Buka kembali ujian ini sebagai draft (rincian tetap) untuk diperbaiki';
    b.addEventListener('click', async (e) => {
      e.preventDefault(); e.stopPropagation();
      const info = `${r.nama} (nilai ${angkaUj(r.nilai)}, ${r.tahun_ajaran} smt ${r.semester})`;
      const tanya = hapus
        ? `Hapus nilai ujian tahfidz ${info}?\n\nSantri kembali berstatus "Belum diuji" dan dapat diuji ulang dari awal. Nilai lama tetap tercatat di riwayat.`
        : `Perbaiki nilai ujian tahfidz ${info}?\n\nUjian dibuka kembali sebagai draft atas nama Anda dengan rincian penilaian tetap. Ketuk "Lanjutkan" pada santri ini, perbaiki, lalu selesaikan lagi.`;
      if (!confirm(tanya)) return;
      b.disabled = true; b.textContent = hapus ? 'Menghapus…' : 'Membuka…';
      try {
        await ujPanggil(hapus ? 'tahfidz-hapus' : 'tahfidz-buka', { id: r.id });
        alert(hapus ? 'Nilai ujian dihapus. Santri kembali berstatus Belum diuji.' : 'Ujian dibuka kembali sebagai draft. Ketuk "Lanjutkan" pada santri ini untuk memperbaiki.');
        location.reload();
      } catch (err) { alert(err.message); b.disabled = false; b.textContent = label; }
    });
    return b;
  }
  function ujian() {
    if (APP !== 'mutabaah') return;
    const lihat = [...document.querySelectorAll('main button, button')].filter((b) => b.textContent.trim() === 'Lihat' && !b.dataset.ujCek);
    const kartu = [...document.querySelectorAll('b')].filter((x) => x.textContent.trim() === 'Ujian sudah final' && !x.dataset.ujCek);
    if (!lihat.length && !kartu.length) return;
    if (!ujFinal) { ujDaftar(); return; }
    for (const b of lihat) {
      const grup = b.parentElement, baris = grup?.parentElement;
      if (!grup || !baris || ![...grup.children].some((x) => x.textContent.trim() === 'Selesai')) continue;
      const p = baris.querySelectorAll('p');
      const nilaiEl = [...grup.children].find((x) => x.tagName === 'SPAN' && /^[\d,]+$/.test(x.textContent.trim()));
      const r = ujCari(p[0]?.textContent || '', p[1]?.textContent || '', nilaiEl ? nilaiEl.textContent.trim() : null);
      if (r) { b.dataset.ujCek = '1'; grup.insertBefore(ujTombol(r, true, 'buka'), b); grup.insertBefore(ujTombol(r, true, 'hapus'), b); continue; }
      // Belum dikenal: coba muat ulang daftar (maks. 3 kali per baris), lalu berhenti (mis. di luar hak pengguna).
      const coba = Number(b.dataset.ujCoba || 0);
      if (coba >= 3) { b.dataset.ujCek = '1'; continue; }
      if (Date.now() - ujMuat >= 8000) { b.dataset.ujCoba = String(coba + 1); ujDaftar(true); } else ujNanti();
    }
    for (const x of kartu) {
      const nama = document.querySelector('main h2, h2')?.textContent || '';
      const m = /nilai\s+([\d,]+)/.exec(x.parentElement?.textContent || '');
      const r = ujCari(nama, '', m ? m[1] : null);
      if (!r) { const coba = Number(x.dataset.ujCoba || 0); if (coba >= 3) x.dataset.ujCek = '1'; else if (Date.now() - ujMuat >= 8000) { x.dataset.ujCoba = String(coba + 1); ujDaftar(true); } else ujNanti(); continue; }
      x.dataset.ujCek = '1';
      if (r) { const w = document.createElement('div'); w.className = 'nuris-uj-wrap'; w.append(ujTombol(r, false, 'buka'), ujTombol(r, false, 'hapus')); x.parentElement.append(w); }
    }
  }

  /* ---------- Mutabaah › Setor Hadis (Arbain): saring santri menurut KAMAR (27 Nov 2026) ----------
     Daftar asli hanya per halaqah. Pilihan kamar menyetel "Semua di unit" lalu menyembunyikan santri di luar kamar. */
  let kmData = null, kmMuat = 0;
  let kmPilih = (() => { try { return sessionStorage.getItem('nuris_kamar_hadis') || ''; } catch { return ''; } })();
  const kmKunci = (nama, unit, tingkat) => `${String(nama).trim().toUpperCase()}|${String(unit).trim()} ${String(tingkat).trim()}`;
  function kmSetel(sel, v) { // ubah <select> React dengan benar
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, v);
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function hadis() {
    if (APP !== 'mutabaah') return;
    const hero = [...document.querySelectorAll('p')].find((p) => p.textContent.includes('42 hadis pilihan Imam An-Nawawi'));
    if (!hero) return;
    const cari = document.querySelector('input[placeholder="Cari santri"]');
    const bar = cari?.closest('div.flex.flex-wrap'); if (!bar) return;
    if (!kmData) { if (Date.now() - kmMuat > 30000 && ujToken()) { kmMuat = Date.now(); ujPanggil('tahfidz-kamar').then((r) => { kmData = r.kamars || []; jadwal(); }).catch(() => { kmData = []; }); } return; }
    if (!kmData.length) return;
    let sel = bar.querySelector('select.nuris-kamar-sel');
    if (!sel) {
      sel = document.createElement('select'); sel.className = 'nuris-kamar-sel'; sel.setAttribute('aria-label', 'Pilih kamar');
      const opt = (k) => `<option value="${k.id}">${k.nama} · ${k.unit} ${k.lingkungan === 'PUTRA' ? 'Putra' : 'Putri'} ${k.tingkat} (${k.santri.length})</option>`;
      const amp = kmData.filter((k) => k.ampu), lain = kmData.filter((k) => !k.ampu);
      sel.innerHTML = '<option value="">Semua kamar</option>' + (amp.length && lain.length ? `<optgroup label="Kamar ampuan saya">${amp.map(opt).join('')}</optgroup><optgroup label="Kamar lain di unit">${lain.map(opt).join('')}</optgroup>` : kmData.map(opt).join(''));
      if (kmData.some((k) => k.id === kmPilih)) sel.value = kmPilih; else kmPilih = '';
      sel.addEventListener('change', () => {
        kmPilih = sel.value; try { sessionStorage.setItem('nuris_kamar_hadis', kmPilih); } catch {}
        const hq = bar.querySelector('select[aria-label="Pilih halaqah"]');
        if (kmPilih && hq && hq.value !== 'semua') kmSetel(hq, 'semua');
        jadwal();
      });
      const hq = bar.querySelector('select[aria-label="Pilih halaqah"]');
      (hq || bar.firstElementChild).after(sel);
      if (kmPilih && hq && hq.value !== 'semua') kmSetel(hq, 'semua');
    }
    const k = kmData.find((x) => x.id === kmPilih);
    const ada = k ? new Set(k.santri.map((x) => kmKunci(x.n, x.u, x.t))) : null;
    const root = hero.closest('section')?.parentElement || document;
    // Kartu "Isi hafalan" & baris "Rekap per santri": baris kedua = "unit tingkat · halaqah".
    const items = [...root.querySelectorAll('button.min-w-0, tbody tr')];
    let tampil = 0;
    for (const el of items) {
      const p = el.querySelectorAll('p'); if (p.length < 2) continue;
      const info = p[1].textContent.split('·')[0].trim();
      const sembunyi = !!ada && !ada.has(`${p[0].textContent.trim().toUpperCase()}|${info}`);
      el.classList.toggle('nuris-km-sembunyi', sembunyi); if (!sembunyi) tampil++;
    }
    let ket = bar.parentElement.querySelector('.nuris-km-ket');
    if (k) {
      if (!ket) { ket = document.createElement('p'); ket.className = 'nuris-km-ket'; bar.after(ket); }
      const t = `Kamar ${k.nama} · wali kamar ${k.wali || '–'} · ${tampil} dari ${k.santri.length} santri tampil${tampil < k.santri.length ? ' (sisanya di luar unit/halaqah yang dapat Anda buka)' : ''}.`;
      if (ket.textContent !== t) ket.textContent = t;
    } else ket?.remove();
  }

  /* ---------- Mutabaah › Ujian Semester: saringan Semua · Selesai · Lulus · Tidak lulus + jumlah (28 Nov 2026) ----------
     Saringan asli (Semua/Belum/Sedang/Selesai) disembunyikan dan dikunci di "Semua"; baris disaring di sini. KKM 75. */
  const KKM_UJ = 75;
  let ujfMode = (() => { try { return sessionStorage.getItem('nuris_ujian_saring') || 'semua'; } catch { return 'semua'; } })();
  let ujfUnit = (() => { try { return sessionStorage.getItem('nuris_ujian_unit') || ''; } catch { return ''; } })();
  const URUT_UNIT = (u) => { const [j = '', l = ''] = u.split(' '); return (['SMP', 'SMA', 'MA'].indexOf(j) + 1 || 9) * 10 + (l === 'Ikhwan' ? 0 : l === 'Akhwat' ? 1 : 5); };
  function ujianSaring() {
    if (APP !== 'mutabaah') return;
    const asli = [...document.querySelectorAll('[role="tablist"]')].find((t) => {
      const l = [...t.querySelectorAll('button')].map((b) => b.textContent.trim());
      return l.length === 4 && l[1] === 'Belum' && l[2] === 'Sedang' && l[3] === 'Selesai';
    });
    if (!asli) return;
    asli.classList.add('nuris-ujf-asli');
    const semuaAsli = asli.querySelector('button');
    if (semuaAsli && semuaAsli.getAttribute('aria-selected') !== 'true') { semuaAsli.click(); return; }
    let bar = asli.nextElementSibling?.classList.contains('nuris-ujf') ? asli.nextElementSibling : null;
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'nuris-ujf';
      bar.innerHTML = `<select class="nuris-ujf-unit" aria-label="Saring unit"></select><div class="nuris-ujf-tabs" role="tablist" aria-label="Saring hasil ujian">${[['semua', 'Semua'], ['belum', 'Belum'], ['selesai', 'Selesai'], ['lulus', 'Lulus'], ['tidak', 'Tidak lulus']]
        .map(([v, l]) => `<button type="button" role="tab" data-ujf="${v}"><span>${l}</span><b></b></button>`).join('')}</div><p class="nuris-ujf-ket"></p>`;
      bar.addEventListener('click', (e) => {
        const t = e.target.closest('[data-ujf]'); if (!t) return;
        ujfMode = t.dataset.ujf; try { sessionStorage.setItem('nuris_ujian_saring', ujfMode); } catch {}
        ujianSaring();
      });
      bar.addEventListener('change', (e) => {
        if (!e.target.matches('.nuris-ujf-unit')) return;
        ujfUnit = e.target.value; try { sessionStorage.setItem('nuris_ujian_unit', ujfUnit); } catch {}
        ujianSaring();
      });
      asli.after(bar);
    }
    // Baris santri: grup kanan berisi badge status; baris kedua kiri "Unit · Kelas · Halaqah".
    const kartu = asli.nextElementSibling?.nextElementSibling;
    const rows = kartu ? [...kartu.children].filter((r) => r.querySelector(':scope > div.shrink-0')) : [];
    const data = rows.map((r) => {
      const grup = r.querySelector(':scope > div.shrink-0');
      const status = [...grup.children].map((x) => x.textContent.trim()).find((t) => t === 'Selesai' || t === 'Belum diuji' || t === 'Sedang ujian') || '';
      const fin = status === 'Selesai';
      const nEl = fin ? [...grup.children].find((x) => x.tagName === 'SPAN' && /^[\d,]+$/.test(x.textContent.trim())) : null;
      const n = nEl ? Number(nEl.textContent.trim().replace(',', '.')) : null;
      const ok = fin && (nEl && /\bbg-leaf\b/.test(nEl.className) ? true : nEl && /\bbg-rose\b/.test(nEl.className) ? false : n != null && n >= KKM_UJ);
      const info = r.querySelector(':scope > div.min-w-0 > p:nth-of-type(2)')?.textContent || '';
      return { r, fin, ok, belum: status === 'Belum diuji', sedang: status === 'Sedang ujian', unit: info.split(' · ')[0].trim() };
    });
    // Pilihan unit (jumlah santri per unit mengikuti halaqah & pencarian Mutabaah).
    const perUnit = new Map(); for (const d of data) if (d.unit) perUnit.set(d.unit, (perUnit.get(d.unit) || 0) + 1);
    if (ujfUnit && !perUnit.has(ujfUnit)) perUnit.set(ujfUnit, 0);
    const units = [...perUnit.keys()].sort((a, b) => URUT_UNIT(a) - URUT_UNIT(b) || a.localeCompare(b));
    const sel = bar.querySelector('.nuris-ujf-unit');
    const opsi = `<option value="">Semua unit (${data.length})</option>` + units.map((u) => `<option value="${u.replace(/"/g, '&quot;')}">${u.replace(/</g, '&lt;')} (${perUnit.get(u)})</option>`).join('');
    if (sel.dataset.opsi !== opsi) { sel.innerHTML = opsi; sel.dataset.opsi = opsi; }
    if (sel.value !== ujfUnit) sel.value = ujfUnit;
    let semua = 0, belum = 0, sedang = 0, selesai = 0, lulus = 0, tidak = 0;
    for (const d of data) {
      const diUnit = !ujfUnit || d.unit === ujfUnit;
      if (diUnit) { semua++; if (d.belum) belum++; if (d.sedang) sedang++; if (d.fin) { selesai++; if (d.ok) lulus++; else tidak++; } }
      const tampil = diUnit && (ujfMode === 'semua' || (ujfMode === 'belum' && d.belum) || (ujfMode === 'selesai' && d.fin) || (ujfMode === 'lulus' && d.ok) || (ujfMode === 'tidak' && d.fin && !d.ok));
      d.r.classList.toggle('nuris-km-sembunyi', !tampil);
    }
    const jml = { semua, belum, selesai, lulus, tidak };
    for (const b of bar.querySelectorAll('[data-ujf]')) {
      const on = b.dataset.ujf === ujfMode; if (b.getAttribute('aria-selected') !== String(on)) b.setAttribute('aria-selected', String(on));
      const t = String(jml[b.dataset.ujf]); const el = b.querySelector('b'); if (el.textContent !== t) el.textContent = t;
    }
    const pct = (x) => (selesai ? Math.round((x / selesai) * 100) : 0);
    const ket = `${ujfUnit ? ujfUnit + ': ' : ''}${selesai} dari ${semua} santri selesai diuji · ${belum} belum diuji${sedang ? ` · ${sedang} sedang ujian` : ''} · ${lulus} lulus (${pct(lulus)}%) · ${tidak} tidak lulus (${pct(tidak)}%) · KKM ${KKM_UJ}`;
    const p = bar.querySelector('.nuris-ujf-ket'); if (p.textContent !== ket) p.textContent = ket;
  }

  function sapu() {
    antre = 0;
    favicon();
    for (const img of document.querySelectorAll('img')) logo(img);
    if (APP !== 'beranda') for (const el of document.querySelectorAll(KE_PORTAL)) tandaiLogo(el);
    tempel(); simka(); ujian(); hadis(); ujianSaring(); lonceng();
  }
  /* ---------- Beranda portal: lonceng pemberitahuan pembaruan aplikasi (30 Nov 2026) ----------
     Dibuat pimpinan di Infrastructure Manager; jumlah belum dibaca dihitung dari waktu baca terakhir di server. */
  const NAMA_APP = { beranda: 'Portal', mutabaah: 'Mutabaah Tahfidz', yaumiyyah: 'Mutabaah Yaumiyyah', 'rapor-pesantren': 'Rapor Pesantren', simka: 'SIMKA', infrastruktur: 'Infrastructure Manager' };
  let info = null, infoMuat = 0;
  const tglInfo = (t) => new Date(t).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
  function infoBelum() { if (!info) return 0; const t = info.terakhir_baca ? Date.parse(info.terakhir_baca) : 0; return info.items.filter((x) => Date.parse(x.dibuat_pada) > t).length; }
  function infoMuatUlang() {
    if (!ujToken() || Date.now() - infoMuat < 60000) return; infoMuat = Date.now();
    ujPanggil('info-list', {}).then((r) => { info = r; loncengSegar(); }).catch(() => {});
  }
  function loncengSegar() {
    const btn = document.querySelector('.nuris-bell'); if (!btn) return;
    const n = infoBelum(); const b = btn.querySelector('b'); const t = n ? String(n > 9 ? '9+' : n) : '';
    if (b.textContent !== t) b.textContent = t; b.hidden = !n;
    btn.setAttribute('aria-label', n ? `Pemberitahuan, ${n} belum dibaca` : 'Pemberitahuan');
    const panel = document.querySelector('.nuris-bell-panel'); if (panel && !panel.hidden) panel.innerHTML = infoIsi();
  }
  function infoIsi() {
    if (!info) return '<p class="nuris-bell-kosong">Memuat…</p>';
    const t = info.terakhir_baca ? Date.parse(info.terakhir_baca) : 0;
    const daftar = info.items.map((x) => `<article class="${Date.parse(x.dibuat_pada) > t ? 'baru' : ''}"><small>${esc(NAMA_APP[x.aplikasi] || 'Portal')} · ${tglInfo(x.dibuat_pada)}</small><h4>${esc(x.judul)}</h4>${x.isi ? `<p>${esc(x.isi).replace(/\n/g, '<br>')}</p>` : ''}${x.aplikasi && x.aplikasi !== 'beranda' ? `<a href="#${esc(x.aplikasi)}" data-bell-tutup>Buka ${esc(NAMA_APP[x.aplikasi] || '')} →</a>` : ''}</article>`).join('');
    return `<header><b>Pemberitahuan</b>${info.admin ? '<a href="#infrastruktur" data-bell-tutup>Kelola</a>' : ''}</header>${pushHtml()}${daftar || '<p class="nuris-bell-kosong">Belum ada pemberitahuan.</p>'}`;
  }
  // Notifikasi HP (Web Push). Di iPhone/iPad hanya tersedia bila portal dibuka dari ikon Layar Utama (iOS 16.4+).
  let pushSt = null, pushSinkron = false, pushPesan = '';
  const ub64 = (t) => { const x = t.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(x + '='.repeat((4 - (x.length % 4)) % 4)), (c) => c.charCodeAt(0)); };
  const kirimLangganan = (sub) => { const j = sub.toJSON(); return ujPanggil('info-push-daftar', { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }); };
  async function pushCek() {
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      pushSt = ios && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches ? 'ios' : 'tidak'; return;
    }
    if (Notification.permission === 'denied') { pushSt = 'blok'; return; }
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    pushSt = sub ? 'aktif' : 'mati';
    if (sub && !pushSinkron) { pushSinkron = true; kirimLangganan(sub).catch(() => {}); }
  }
  function pushHtml() {
    const msg = pushPesan ? `<small class="nuris-push-msg">${esc(pushPesan)}</small>` : '';
    if (pushSt === 'aktif') return `<div class="nuris-push on"><p><b>Notifikasi HP aktif</b> di perangkat ini.</p><span><button type="button" data-push="uji">Kirim uji</button><button type="button" data-push="mati">Matikan</button></span>${msg}</div>`;
    if (pushSt === 'mati') return `<div class="nuris-push"><p>Terima pemberitahuan langsung di notifikasi HP.</p><button type="button" class="pri" data-push="nyala">Aktifkan notifikasi HP</button>${msg}</div>`;
    if (pushSt === 'ios') return '<div class="nuris-push"><p><b>Notifikasi di iPhone/iPad:</b> ketuk tombol Bagikan lalu <b>Tambah ke Layar Utama</b>, buka Kepesantrenan dari ikon itu, lalu aktifkan notifikasi di sini.</p></div>';
    if (pushSt === 'blok') return '<div class="nuris-push"><p>Notifikasi untuk situs ini diblokir. Izinkan lewat pengaturan browser/HP, lalu muat ulang halaman.</p></div>';
    if (pushSt === 'tidak') return '<div class="nuris-push"><p>Browser ini belum mendukung notifikasi HP.</p></div>';
    return '';
  }
  async function pushAksi(a, ulang) {
    pushPesan = '';
    try {
      if (a === 'nyala') {
        const izin = await Notification.requestPermission();
        if (izin !== 'granted') { pushSt = izin === 'denied' ? 'blok' : 'mati'; pushPesan = izin === 'denied' ? '' : 'Izin notifikasi belum diberikan.'; return ulang(); }
        await navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
        const reg = await navigator.serviceWorker.ready;
        const { publicKey } = await ujPanggil('info-push-kunci', {});
        const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub64(publicKey) });
        await kirimLangganan(sub); pushSinkron = true; pushSt = 'aktif'; pushPesan = 'Aktif. Notifikasi uji sedang dikirim.';
        ulang(); ujPanggil('info-push-uji', {}).catch(() => {});
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration('/'); const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (a === 'mati') { if (sub) { await ujPanggil('info-push-hapus', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } pushSt = 'mati'; pushPesan = 'Notifikasi HP dimatikan di perangkat ini.'; }
      if (a === 'uji') { const r = await ujPanggil('info-push-uji', {}); pushPesan = r.push && r.push.terkirim ? 'Notifikasi uji dikirim. Periksa notifikasi HP.' : 'Belum terkirim. Coba matikan lalu aktifkan lagi.'; }
    } catch (e) { pushPesan = e && e.message ? e.message : 'Gagal mengatur notifikasi.'; }
    ulang();
  }
  function lonceng() {
    if (APP !== 'beranda' || framed) return;
    const prof = document.querySelector('#workspace:not([hidden]) .topbar .profile'); if (!prof || prof.querySelector('.nuris-bell')) { if (prof) infoMuatUlang(); return; }
    const wrap = document.createElement('div'); wrap.className = 'nuris-bell-wrap';
    wrap.innerHTML = '<button type="button" class="nuris-bell" aria-haspopup="true" aria-expanded="false" aria-label="Pemberitahuan"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg><b hidden></b></button><div class="nuris-bell-panel" role="dialog" aria-label="Pemberitahuan" hidden></div>';
    prof.prepend(wrap);
    const btn = wrap.querySelector('.nuris-bell'), panel = wrap.querySelector('.nuris-bell-panel');
    const tutup = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!panel.hidden) return tutup();
      panel.innerHTML = infoIsi(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true');
      if (infoBelum()) ujPanggil('info-baca', {}).then(() => { if (info) info.terakhir_baca = new Date().toISOString(); setTimeout(loncengSegar, 4000); }).catch(() => {});
      infoMuat = 0; infoMuatUlang();
    });
    panel.addEventListener('click', (e) => {
      const pb = e.target.closest('[data-push]');
      if (pb) { pb.disabled = true; pushAksi(pb.dataset.push, () => { if (!panel.hidden) panel.innerHTML = infoIsi(); }); }
      if (e.target.closest('[data-bell-tutup]')) tutup(); e.stopPropagation();
    });
    pushCek().then(() => { if (!panel.hidden) panel.innerHTML = infoIsi(); }).catch(() => {});
    document.addEventListener('click', () => { if (!panel.hidden) tutup(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { tutup(); btn.focus(); } });
    infoMuatUlang(); loncengSegar();
  }
  const jadwal = () => { if (!antre) antre = requestAnimationFrame(sapu); };
  function mulai() {
    muatApps(); if (APP !== 'beranda') muatAkses();
    sapu();
    new MutationObserver(jadwal).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) mulai(); else document.addEventListener('DOMContentLoaded', mulai, { once: true });
})();
