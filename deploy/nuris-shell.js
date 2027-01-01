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
    absensi: { logo: '#9a5b13', strong: '#9a5b13', soft: '#fbf1e4', light: '#f0c68e', ring: '#c98a3c' }, // perunggu (12 Des 2026)
    monitoring: { logo: '#3b4a8c', strong: '#3b4a8c', soft: '#eceffa', light: '#a9b6ee', ring: '#6676c4' }, // nila
    'tasmi-musyrif': { logo: '#0d4a28' }, // hijau pinus (halamannya sendiri tidak memuat berkas ini)
  };
  // Dasar netral yang SAMA untuk semua aplikasi (29 Des 2026, permintaan pengguna: palet turunan 28 Des membuat mata lelah).
  // Warna khas hanya dipakai sebagai pembeda kecil yang kontras: logo, tab/menu aktif, tombol utama, pilihan aktif, tautan, batang progres.
  // Jangan mewarnai latar, garis, teks, sidebar, atau kartu pembuka dengan turunan warna khas.
  const DASAR = { tua: '#1d242c', dalam: '#26303a', kanvas: '#f4f5f7', lapis: '#f9fafb', garis: '#e1e5e9', tinta: '#171c22', redup: '#59636e', tipis: '#eef0f3' };
  const WARNA = Object.fromEntries(Object.entries(PALET).map(([k, v]) => [k, v.logo]));
  const p = location.pathname;
  const APP = p.startsWith('/mutabaah') ? 'mutabaah' : p.startsWith('/yaumiyyah') || p.startsWith('/ujian-praktik') ? 'yaumiyyah'
    : p.startsWith('/rapor-pesantren') ? 'rapor-pesantren' : p.startsWith('/simka-putri') ? 'simka-putri' : p.startsWith('/simka') ? 'simka'
    : p.startsWith('/infrastruktur') ? 'infrastruktur' : p.startsWith('/absensi') ? 'absensi' : p.startsWith('/monitoring') ? 'monitoring' : 'beranda';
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
    const t = DASAR;
    Object.assign(set, {
      '--nuris-tua': t.tua, '--nuris-dalam': t.dalam, '--nuris-kanvas': t.kanvas, '--nuris-garis': t.garis, '--nuris-tipis': t.tipis,
      '--nn-bar': '#ffffff', '--nn-item': t.redup, '--nn-on': W.strong, '--nn-shadow': '#171c2238', '--nuris-glass-text': t.tua });
    // Kerangka bersama (Yaumiyyah, Rapor, Absensi, Monitoring, Infrastruktur) dan Mutabaah (Tailwind). `--color-leaf` Mutabaah tetap hijau: warna Ziyadah, lulus, hadir.
    const dasar = { pine: t.tua, 'leaf-deep': t.dalam, mist: t.kanvas, line: t.garis, ink: t.tinta, muted: t.redup };
    for (const [k, v] of Object.entries(dasar)) { set['--' + k] = v; set['--color-' + k] = v; }
    Object.assign(set, { '--leaf': W.strong, '--leaf-soft': W.soft, '--soft': t.tipis, '--soft-2': t.lapis, '--canvas': t.kanvas });
    if (KUNCI === 'mutabaah') Object.assign(set, { '--color-amber': '#935f0e', '--color-rose': '#b83232', '--color-sky': '#2459bd' }); // Sakit/Alfa/Izin: teks kecil ≥ 4.5:1
    if (KUNCI === 'simka') { // SIMKA memakai skala emerald/teal/slate Tailwind: aksen = marun, sisanya netral
      const skala = { 50: '#f3f4f6', 100: '#e9ecef', 200: '#d8dde2', 300: '#b7bfc8', 400: W.strong, 500: W.strong, 600: W.strong, 700: t.dalam, 800: t.dalam, 900: t.tua, 950: t.tinta };
      for (const [n, v] of Object.entries(skala)) { set['--color-emerald-' + n] = v; set['--color-teal-' + n] = v; }
      Object.assign(set, { '--color-slate-50': t.kanvas, '--color-slate-100': t.kanvas, '--color-slate-200': t.garis, '--color-slate-400': '#646d78', '--color-slate-500': t.redup, '--color-slate-900': t.tinta, '--color-slate-950': t.tua,
        '--bg-app': t.kanvas, '--bg-header': t.kanvas, '--bg-sidebar': '#082e1a', '--border-color': t.garis, '--text-primary': t.tinta, '--text-secondary': t.redup, '--primary-color': W.strong });
    }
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
      if (a.hanya) { try { return a.hanya.includes(JSON.parse(localStorage.getItem('mut_user') || '{}').username); } catch { return false; } } // aplikasi khusus akun tertentu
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
    tempel(); simka(); ujian(); hadis(); ujianSaring(); lonceng(); setorPilih(); tajwidPindah(); pekanSenin(); nshMenu(); nmfNav(); verifHafalan(); setorHarian(); cariTitipan(); kelolaNama(); namaHalaqah(); unitSemua(); nilaiHadis();
  }
  /* ---------- Beranda portal: lonceng pemberitahuan pembaruan aplikasi (30 Nov 2026) ----------
     Dibuat pimpinan di Infrastructure Manager; jumlah belum dibaca dihitung dari waktu baca terakhir di server. */
  const NAMA_APP = { beranda: 'Portal', mutabaah: 'Mutabaah Tahfidz', yaumiyyah: 'Mutabaah Yaumiyyah', 'rapor-pesantren': 'Rapor Pesantren', simka: 'SIMKA', infrastruktur: 'Infrastructure Manager', absensi: 'Absensi Musyrif/ah', monitoring: 'Monitoring Kinerja', 'tasmi-musyrif': 'Tasmi\' Musyrif/ah' };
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
    const daftar = info.items.map((x) => `<article data-info="${esc(x.id)}" class="${Date.parse(x.dibuat_pada) > t ? 'baru' : 'dibaca'}">${Date.parse(x.dibuat_pada) > t ? '' : `<button type="button" class="nuris-info-x" data-buang="${esc(x.id)}" aria-label="Buang pemberitahuan ${esc(x.judul)}">×</button>`}<small>${esc(NAMA_APP[x.aplikasi] || 'Portal')} · ${tglInfo(x.dibuat_pada)}</small><h4>${esc(x.judul)}</h4>${x.isi ? `<p>${esc(x.isi).replace(/\n/g, '<br>')}</p>` : ''}${x.aplikasi && x.aplikasi !== 'beranda' ? `<a href="#${esc(x.aplikasi)}" data-bell-tutup>Buka ${esc(NAMA_APP[x.aplikasi] || '')} →</a>` : ''}</article>`).join('');
    const adaDibaca = info.items.some((x) => Date.parse(x.dibuat_pada) <= t);
    return `<header><b>Pemberitahuan</b>${info.admin ? '<a href="#infrastruktur" data-bell-tutup>Kelola</a>' : ''}</header>${pushHtml()}${daftar || '<p class="nuris-bell-kosong">Belum ada pemberitahuan.</p>'}${adaDibaca ? '<p class="nuris-bell-tip">Geser pemberitahuan yang sudah dibaca ke kiri/kanan untuk membuangnya.</p>' : ''}`;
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
  // Notifikasi otomatis: izin sudah diberikan → langsung berlangganan tanpa ditanya; belum pernah ditanya → kartu ajakan
  // (peramban tidak mengizinkan izin notifikasi tanpa ketukan pengguna). "Nanti" menunda 3 hari; iPhone: petunjuk 7 hari.
  function pushOtomatis() {
    const nanti = (() => { try { return Number(localStorage.getItem('nuris_push_nanti') || 0); } catch { return 0; } })();
    if (pushSt === 'mati' && Notification.permission === 'granted') { pushAksi('nyala', loncengSegar); return; }
    if (!((pushSt === 'mati' && Notification.permission === 'default') || pushSt === 'ios') || Date.now() < nanti || document.querySelector('.nuris-push-ajak')) return;
    const ios = pushSt === 'ios';
    const el = document.createElement('div'); el.className = 'nuris-push-ajak'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Aktifkan notifikasi HP');
    el.innerHTML = `<div><b>Aktifkan notifikasi HP</b><p>${ios ? 'Agar pemberitahuan pembaruan aplikasi muncul di iPhone: ketuk <b>Bagikan</b> lalu <b>Tambah ke Layar Utama</b>, buka Kepesantrenan dari ikon itu, lalu aktifkan di sini.' : 'Terima pemberitahuan pembaruan aplikasi langsung di notifikasi HP.'}</p></div>
      <span>${ios ? '' : '<button type="button" class="pri" data-ajak="ya">Aktifkan</button>'}<button type="button" data-ajak="nanti">${ios ? 'Mengerti' : 'Nanti'}</button></span>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ajak]'); if (!b) return;
      if (b.dataset.ajak === 'ya') { b.disabled = true; pushAksi('nyala', () => { el.remove(); loncengSegar(); }); return; }
      try { localStorage.setItem('nuris_push_nanti', String(Date.now() + (ios ? 7 : 3) * 864e5)); } catch {}
      el.remove();
    });
    document.body.append(el);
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
    pushCek().then(() => { if (!panel.hidden) panel.innerHTML = infoIsi(); pushOtomatis(); }).catch(() => {});
    // Geser untuk membuang (hanya yang sudah dibaca); tombol × untuk mouse/keyboard.
    const buang = (art) => {
      const id = art.dataset.info; art.classList.add('pergi');
      setTimeout(() => { if (info) info.items = info.items.filter((x) => x.id !== id); if (!panel.hidden) panel.innerHTML = infoIsi(); }, 220);
      ujPanggil('info-buang', { id }).catch(() => { infoMuat = 0; infoMuatUlang(); });
    };
    panel.addEventListener('click', (e) => { const b = e.target.closest('[data-buang]'); if (b) { e.stopPropagation(); buang(b.closest('article')); } }, true);
    let geser = null;
    panel.addEventListener('pointerdown', (e) => { const art = e.target.closest('article.dibaca'); if (!art || e.target.closest('a,button')) return; geser = { art, x: e.clientX, y: e.clientY, dx: 0, aktif: false, id: e.pointerId }; });
    panel.addEventListener('pointermove', (e) => {
      if (!geser || e.pointerId !== geser.id) return;
      const dx = e.clientX - geser.x, dy = e.clientY - geser.y;
      if (!geser.aktif) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { geser.aktif = true; try { geser.art.setPointerCapture(e.pointerId); } catch {} } else if (Math.abs(dy) > 10) { geser = null; return; } else return; }
      geser.dx = dx; geser.art.style.transform = `translateX(${dx}px)`; geser.art.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 220));
    });
    const lepas = () => {
      if (!geser) return; const { art, dx, aktif } = geser; geser = null; if (!aktif) return;
      if (Math.abs(dx) > 90) { art.style.transform = `translateX(${dx > 0 ? 120 : -120}%)`; buang(art); }
      else { art.style.transform = ''; art.style.opacity = ''; }
    };
    panel.addEventListener('pointerup', lepas); panel.addEventListener('pointercancel', lepas);
    document.addEventListener('click', () => { if (!panel.hidden) tutup(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { tutup(); btn.focus(); } });
    infoMuatUlang(); loncengSegar();
  }
  /* ---------- Mutabaah › Setor: pemilih surat/ayat untuk Tahsin, Ziyadah, Murajaah (1 Des 2026) ----------
     Stepper halaman/baris & kolom teks asli disembunyikan (tetap ada) dan diisi lewat pemilih; halaman & baris dihitung
     dari Mushaf Madinah 15 baris. Teks tetap format lama, mis. "An-Naba' 31–40; An-Nazi'at 1–12". */
  const SURAT = [["Al-Fatihah",7],["Al-Baqarah",286],["Ali 'Imran",200],["An-Nisa'",176],["Al-Ma'idah",120],["Al-An'am",165],["Al-A'raf",206],["Al-Anfal",75],["At-Taubah",129],["Yunus",109],["Hud",123],["Yusuf",111],["Ar-Ra'd",43],["Ibrahim",52],["Al-Hijr",99],["An-Nahl",128],["Al-Isra'",111],["Al-Kahf",110],["Maryam",98],["Taha",135],["Al-Anbiya'",112],["Al-Hajj",78],["Al-Mu'minun",118],["An-Nur",64],["Al-Furqan",77],["Asy-Syu'ara'",227],["An-Naml",93],["Al-Qasas",88],["Al-'Ankabut",69],["Ar-Rum",60],["Luqman",34],["As-Sajdah",30],["Al-Ahzab",73],["Saba'",54],["Fatir",45],["Yasin",83],["As-Saffat",182],["Sad",88],["Az-Zumar",75],["Gafir",85],["Fussilat",54],["Asy-Syura",53],["Az-Zukhruf",89],["Ad-Dukhan",59],["Al-Jasiyah",37],["Al-Ahqaf",35],["Muhammad",38],["Al-Fath",29],["Al-Hujurat",18],["Qaf",45],["Az-Zariyat",60],["At-Tur",49],["An-Najm",62],["Al-Qamar",55],["Ar-Rahman",78],["Al-Waqi'ah",96],["Al-Hadid",29],["Al-Mujadalah",22],["Al-Hasyr",24],["Al-Mumtahanah",13],["As-Saff",14],["Al-Jumu'ah",11],["Al-Munafiqun",11],["At-Tagabun",18],["At-Talaq",12],["At-Tahrim",12],["Al-Mulk",30],["Al-Qalam",52],["Al-Haqqah",52],["Al-Ma'arij",44],["Nuh",28],["Al-Jinn",28],["Al-Muzzammil",20],["Al-Muddassir",56],["Al-Qiyamah",40],["Al-Insan",31],["Al-Mursalat",50],["An-Naba'",40],["An-Nazi'at",46],["'Abasa",42],["At-Takwir",29],["Al-Infitar",19],["Al-Mutaffifin",36],["Al-Insyiqaq",25],["Al-Buruj",22],["At-Tariq",17],["Al-A'la",19],["Al-Gasyiyah",26],["Al-Fajr",30],["Al-Balad",20],["Asy-Syams",15],["Al-Lail",21],["Ad-Duha",11],["Asy-Syarh",8],["At-Tin",8],["Al-'Alaq",19],["Al-Qadr",5],["Al-Bayyinah",8],["Az-Zalzalah",8],["Al-'Adiyat",11],["Al-Qari'ah",11],["At-Takasur",8],["Al-'Asr",3],["Al-Humazah",9],["Al-Fil",5],["Quraisy",4],["Al-Ma'un",7],["Al-Kausar",3],["Al-Kafirun",6],["An-Nasr",3],["Al-Lahab",5],["Al-Ikhlas",4],["Al-Falaq",5],["An-Nas",6]];
  const AWAL_JUZ = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
  const URUT_JUZ = [30, 29, ...Array.from({ length: 28 }, (_, i) => i + 1)]; // urutan hafalan pesantren: 30, 29, 1, 2, … 28
  const rankJuz = (j) => URUT_JUZ.indexOf(j);
  const juzAyat = (n, a) => { let j = 1; for (let i = 0; i < 30; i++) { const [js, ja] = AWAL_JUZ[i]; if (n > js || (n === js && a >= ja)) j = i + 1; } return j; };
  const juzSurat = (n) => { const a = juzAyat(n, 1), b = juzAyat(n, SURAT[n - 1][1]); return Array.from({ length: b - a + 1 }, (_, i) => a + i); };
  const urutSurat = Array.from({ length: 114 }, (_, i) => i + 1).sort((x, y) => rankJuz(juzSurat(x)[0]) - rankJuz(juzSurat(y)[0]) || x - y);
  const normNm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
  const akhirS = (g) => g.m || g.n;
  const labelSeg = (g) => {
    const [nm, mx] = SURAT[g.n - 1], m = akhirS(g);
    if (m !== g.n) { const [nm2, mx2] = SURAT[m - 1]; return `${nm}${g.a > 1 ? ' ' + g.a : ''} s.d. ${nm2}${g.b < mx2 ? ' ' + g.b : ''}`; }
    return g.a === 1 && g.b === mx ? `${nm} (penuh)` : `${nm} ${g.a}${g.b !== g.a ? '–' + g.b : ''}`;
  };
  // Teks ringkas: bagian yang bersambung (akhir satu bagian tepat sebelum awal bagian berikutnya) digabung jadi satu rentang,
  // mis. Az-Zalzalah (penuh); …; An-Nas (penuh) → "Az-Zalzalah s.d. An-Nas".
  function gabungSeg(l) {
    const out = [];
    for (const g of l) {
      const p = out[out.length - 1];
      if (p && idxAyat(akhirS(p), p.b) + 1 === idxAyat(g.n, g.a)) { p.m = akhirS(g); p.b = g.b; continue; }
      out.push({ n: g.n, a: g.a, m: akhirS(g), b: g.b });
    }
    return out;
  }
  const teksSeg = (l) => gabungSeg(l).map(labelSeg).join('; ');
  function parseSeg(t) { // baca kembali teks hasil pemilih; teks bebas lama → null
    if (!t || !t.trim()) return [];
    const out = [];
    for (const part of t.split(';').map((x) => x.trim()).filter(Boolean)) {
      const r = part.match(/^(.*?)(?:\s+(\d+))?\s+s\.d\.\s+(.*?)(?:\s+(\d+))?$/);
      if (r) {
        const n = SURAT.findIndex(([nm]) => normNm(nm) === normNm(r[1])) + 1, m2 = SURAT.findIndex(([nm]) => normNm(nm) === normNm(r[3])) + 1;
        if (!n || !m2 || m2 <= n) return null;
        const a = r[2] ? +r[2] : 1, b = r[4] ? +r[4] : SURAT[m2 - 1][1];
        if (a < 1 || a > SURAT[n - 1][1] || b < 1 || b > SURAT[m2 - 1][1]) return null; out.push({ n, a, m: m2, b }); continue;
      }
      const m = part.match(/^(.*?)\s+(?:\(penuh\)|(\d+)(?:\s*[–-]\s*(\d+))?)$/); if (!m) return null;
      const n = SURAT.findIndex(([nm]) => normNm(nm) === normNm(m[1])) + 1; if (!n) return null;
      const mx = SURAT[n - 1][1]; const a = m[2] ? +m[2] : 1; const b = m[2] ? +(m[3] || m[2]) : mx;
      if (a < 1 || b > mx || a > b) return null; out.push({ n, a, m: n, b });
    }
    return out;
  }
  function parseJuz(t) { if (!t || !t.trim()) return []; const m = t.split(',').map((x) => x.trim().match(/^Juz\s+(\d{1,2})$/i)); return m.every((x) => x && +x[1] >= 1 && +x[1] <= 30) ? m.map((x) => +x[1]) : null; }
  const setInput = (inp, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, v); inp.dispatchEvent(new Event('input', { bubbles: true })); };

  // Mushaf Madinah 15 baris (604 halaman): baris awal (indeks global = (hal-1)*15 + baris-1) & panjang baris tiap ayat.
  // Dimuat sekali dari server (portal.mushaf_ayat) dan disimpan di perangkat. Judul surat & basmalah tidak dihitung.
  let MUSHAF = null, mushafMuat = null;
  const KUM = [0]; for (const [, n] of SURAT) KUM.push(KUM[KUM.length - 1] + n);
  const idxAyat = (n, a) => KUM[n - 1] + a - 1;
  /* Lanjutkan isian sebelumnya (15 Des 2026; Ziyadah, lalu Tahsin & Murajaah): dari 2 isian terakhir (server: *_lalu)
     tentukan lanjutan. Ayat: arah maju (Al-Baqarah → An-Nas) atau mundur per surat (Juz 30) dibaca dari dua isian itu.
     Iqro': halaman berikutnya. Murajaah per juz: juz berikutnya menurut urutan hafalan, kembali ke awal setelah juz terakhir. */
  function lanjutAyat(list) {
    const g0 = parseSeg(list[0] || ''); if (!g0 || !g0.length) return null;
    const g1 = parseSeg(list[1] || '') || [];
    const awal = (g) => Math.min(...g.map((x) => idxAyat(x.n, x.a)));
    // Arah: dibanding isian sebelumnya; bila hanya satu isian, dari urutan bagiannya; ujung An-Nas → pasti mundur (Juz 30).
    const ujung = g0.some((x) => akhirS(x) === 114 && x.b === SURAT[113][1]);
    const mundur = g1.length ? awal(g0) < awal(g1) : g0.length > 1 ? g0[g0.length - 1].n < g0[0].n : ujung;
    let n, a;
    if (mundur) { // surat terkecil yang terakhir dibaca; lanjut ayatnya, atau surat sebelumnya bila sudah tuntas
      const s = g0.reduce((p, x) => (x.n < p.n ? x : p)), m = akhirS(s);
      if (m === s.n && s.b < SURAT[s.n - 1][1]) { n = s.n; a = s.b + 1; } else { n = s.n - 1; a = 1; }
    } else {
      const s = g0.reduce((p, x) => (idxAyat(akhirS(x), x.b) > idxAyat(akhirS(p), p.b) ? x : p)), m = akhirS(s);
      if (s.b < SURAT[m - 1][1]) { n = m; a = s.b + 1; } else { n = m + 1; a = 1; }
    }
    if (!(n >= 1 && n <= 114)) return null;
    return { jenis: 'ayat', n, a, label: `${SURAT[n - 1][0]} ayat ${a}`, dari: list[0], mundur };
  }
  function lanjutIsian(kartu, mode) {
    const id = rowKartu(kartu)?.santri_id, list = (id && window.__nspLalu?.[mode]?.[id]) || [];
    if (!list.length) return null;
    if (mode === 't') {
      const iq = [...String(list[0]).matchAll(/Iqro' (\d) hal (\d+)(?:–(\d+))?/g)].map((m) => ({ j: +m[1], b: +(m[3] || m[2]) }));
      if (iq.length) { const t = iq.reduce((p, x) => (x.j > p.j || (x.j === p.j && x.b > p.b) ? x : p)); let j = t.j, a = t.b + 1; if (a > IQRO_MAKS) { j += 1; a = 1; } if (j > 6) return null; return { jenis: 'iqro', j, a, label: `Iqro' ${j} hal ${a}`, dari: list[0] }; }
    }
    if (mode === 'm') {
      const jz = parseJuz(list[0]);
      if (jz && jz.length) {
        const r0 = Math.max(...jz.map(rankJuz));
        const N = parseInt(String(rowKartu(kartu)?.hafalan || '').match(/(\d+)\s*juz/i)?.[1] || '0', 10); // juz hafalan selesai
        let rk = r0 + 1; if (rk >= 30 || (N > 0 && rk >= N)) rk = 0;
        return { jenis: 'juz', juz: URUT_JUZ[rk], label: `Juz ${URUT_JUZ[rk]}`, dari: list[0] };
      }
    }
    return lanjutAyat(list);
  }
  function muatMushaf() {
    if (MUSHAF || mushafMuat) return mushafMuat;
    try { const c = JSON.parse(localStorage.getItem('nuris_mushaf_v1') || 'null'); if (c && c.mulai && c.mulai.length === 6236) { MUSHAF = c; return null; } } catch {}
    mushafMuat = ujPanggil('mushaf', {}).then((r) => {
      MUSHAF = { mulai: r.mulai.split(',').map(Number), pjg: r.pjg };
      try { localStorage.setItem('nuris_mushaf_v1', JSON.stringify(MUSHAF)); } catch {}
      mushafMuat = null; if (sp) spRender();
    }).catch(() => { mushafMuat = null; });
    return mushafMuat;
  }
  // Jumlah baris dari daftar rentang indeks ayat [i0, i1] (gabungan, tanpa ganda), dihitung per baris halaman mushaf:
  // - ayat pertama sebuah surat ikut membawa baris judul surat & basmalah di atasnya, jadi judul/basmalah tidak mengurangi hitungan;
  // - setiap juz yang tercakup penuh dihitung tepat 1 juz = 20 halaman = 300 baris (mis. Juz 30 yang 23 halaman tetap 1 juz).
  const AWAL_SURAT = new Set(KUM.slice(0, 114));
  const akhirAyat = (i) => MUSHAF.mulai[i] + parseInt(MUSHAF.pjg[i], 36) - 1;
  const awalAyat = (i) => (!AWAL_SURAT.has(i) ? MUSHAF.mulai[i] : i === 0 ? 0 : akhirAyat(i - 1) + 1);
  function barisDari(rentang) {
    if (!MUSHAF) return null;
    const pilih = new Uint8Array(6236), tanda = new Uint8Array(604 * 15);
    for (const [i0, i1] of rentang) for (let i = i0; i <= i1; i++) pilih[i] = 1;
    for (let i = 0; i < 6236; i++) if (pilih[i]) for (let l = awalAyat(i); l <= akhirAyat(i); l++) tanda[l] = 1;
    let penuh = 0;
    for (let j = 1; j <= 30; j++) {
      const [a, b] = rentangJuz(j); let ok = true;
      for (let i = a; i <= b; i++) if (!pilih[i]) { ok = false; break; }
      if (ok) { penuh++; for (let l = awalAyat(a); l <= akhirAyat(b); l++) tanda[l] = 0; }
    }
    let tot = 0; for (let l = 0; l < tanda.length; l++) tot += tanda[l];
    return tot + penuh * 300;
  }
  const rentangSeg = (segs) => segs.map((g) => [idxAyat(g.n, g.a), idxAyat(akhirS(g), g.b)]);
  const rentangJuz = (j) => { const [n, a] = AWAL_JUZ[j - 1]; const akhir = j < 30 ? idxAyat(...AWAL_JUZ[j]) - 1 : 6235; return [idxAyat(n, a), akhir]; };
  const halBaris = (L) => ({ hal: Math.floor(L / 15), baris: L % 15 });
  const teksHB = (L) => { const { hal, baris } = halBaris(L); return ([hal ? hal + ' hal' : '', baris ? baris + ' baris' : ''].filter(Boolean).join(' ') || '0 baris') + (L && L % 300 === 0 ? ` (${L / 300} juz)` : ''); };
  const IQRO_MAKS = 60;

  const LABEL = { t: 'Tahsin', z: 'Ziyadah', m: 'Murajaah' };
  let sp = null; // status pemilih yang terbuka
  function spTutup() { ikutiLepas(); document.querySelector('.nsp-root')?.remove(); document.documentElement.classList.remove('nsp-kunci'); sp = null; }
  /* ---------- Beta "Ikuti Bacaan" (4 Des 2026) ----------
     Izin diputuskan server (fungsi ikuti-bacaan) dari sesi Mutabaah; shell tidak menyimpan atau menebak izin.
     Akun yang ditolak hanya mendapat satu jawaban 401/403 per halaman (saat pertama membuka pemilih) dan tidak memuat modul apa pun. */
  const IKUTI_API = `https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/${/^nuris-pratinjau-/.test(location.hostname) ? 'ikuti-bacaan-pratinjau' : 'ikuti-bacaan'}/`;
  let ikuti = { token: '', tolak: false, janji: null, modul: null };
  const ikutiAmbil = (jalur) => (window.__nspFetchAsli || window.fetch)(IKUTI_API + jalur, { method: 'POST', headers: { Authorization: 'Bearer ' + ujToken() } });
  function ikutiSiapkan() {
    const token = ujToken(); if (!token) return Promise.resolve(null);
    if (ikuti.token !== token) ikuti = { token, tolak: false, janji: null, modul: null };
    if (ikuti.tolak) return Promise.resolve(null);
    return ikuti.janji ??= (async () => {
      const r = await ikutiAmbil('modul');
      if (r.status === 401 || r.status === 403) { ikuti.tolak = true; return null; }
      if (!r.ok) throw new Error('modul');
      const url = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
      try { ikuti.modul = await import(url); } finally { URL.revokeObjectURL(url); }
      return ikuti.modul;
    })().catch(() => { ikuti.janji = null; return null; });
  }
  function ikutiPasang(root) {
    if (!sp || !['t', 'z', 'm'].includes(sp.mode)) return;
    ikutiSiapkan().then((m) => {
      if (!m || !sp || document.querySelector('.nsp-root') !== root) return;
      m.pasang(root, {
        SURAT, ambil: ikutiAmbil,
        mode: () => (sp ? sp.mode : null),
        halaman: (n, a) => (MUSHAF ? Math.floor(MUSHAF.mulai[idxAyat(n, a)] / 15) + 1 : null),
        segsKini: () => (sp && sp.tab === 'surat' ? sp.segs : []),
        terapkan: (segs) => { if (!sp) return; sp.tab = 'surat'; sp.lama = ''; sp.segs = segs; sp.pick = !segs.length; sp.rgMulai = 0; spRender(); },
        nilai: (h) => { if (!sp || !NILAI_H.includes(h)) return; sp.nilai = h; spRender(); },
      });
    });
  }
  function ikutiLepas() { try { ikuti.modul?.lepas(); } catch {} }
  function spCek(g, i) {
    const mx = SURAT[g.n - 1][1], m = akhirS(g), mx2 = SURAT[m - 1][1];
    if (!(g.a >= 1 && g.a <= mx)) return `Ayat awal harus 1–${mx}.`;
    if (!(g.b >= 1 && g.b <= mx2)) return `Ayat akhir harus 1–${mx2}.`;
    if (m === g.n && g.a > g.b) return 'Ayat awal lebih besar dari ayat akhir.';
    const [x0, x1] = [idxAyat(g.n, g.a), idxAyat(m, g.b)];
    return sp.segs.some((t, j) => j !== i && !(idxAyat(akhirS(t), t.b) < x0 || idxAyat(t.n, t.a) > x1)) ? 'Tumpang-tindih dengan bagian lain.' : '';
  }
  function spHitung() { // { baris quran, hal iqro, teks }
    if (sp.tab === 'juz') { const l = [...sp.juz].sort((a, b) => rankJuz(a) - rankJuz(b)); return { L: barisDari(l.map(rentangJuz)), iq: 0, teks: l.map((j) => 'Juz ' + j).join(', '), ada: l.length > 0 }; }
    if (sp.tab === 'iqro') { const iq = sp.iqro.reduce((t, r) => t + Math.max(0, r.b - r.a + 1), 0); return { L: 0, iq, teks: sp.iqro.map((r) => `Iqro' ${r.j} hal ${r.a}${r.b !== r.a ? '–' + r.b : ''}`).join('; '), ada: sp.iqro.length > 0 }; }
    return { L: barisDari(rentangSeg(sp.segs)), iq: 0, teks: teksSeg(sp.segs), ada: sp.segs.length > 0 };
  }
  function spRender() {
    const root = document.querySelector('.nsp-root'); if (!root || !sp) return;
    const body = root.querySelector('.nsp-body');
    const segHtml = sp.segs.map((g, i) => {
      const [nm, mx] = SURAT[g.n - 1]; const e = spCek(g, i); const m = akhirS(g), rg = m !== g.n;
      const jml = Math.max(0, idxAyat(m, g.b) - idxAyat(g.n, g.a) + 1);
      const Lg = !e ? barisDari([[idxAyat(g.n, g.a), idxAyat(m, g.b)]]) : null;
      const num = (k, v) => `<span class="nsp-num"><button type="button" data-st="-1" data-i="${i}" data-k="${k}" aria-label="Kurangi">−</button><input inputmode="numeric" data-i="${i}" data-k="${k}" value="${v}" aria-label="${k === 'a' ? 'Ayat awal' : 'Ayat akhir'}"><button type="button" data-st="1" data-i="${i}" data-k="${k}" aria-label="Tambah">+</button></span>`;
      if (rg) {
        const [nm2] = SURAT[m - 1], juz = [...new Set([...juzSurat(g.n), ...juzSurat(m)])].sort((x, y) => x - y);
        return `<div class="nsp-seg${e ? ' err' : ''}"><div class="nsp-seg-top"><span class="nsp-no">${i + 1}</span><div><b>${esc(nm)} s.d. ${esc(nm2)}</b> <small>· ${m - g.n + 1} surat · Juz ${juz[0]}${juz.length > 1 ? '–' + juz[juz.length - 1] : ''}</small></div><button type="button" class="nsp-x" data-del="${i}" aria-label="Hapus bagian">×</button></div>
        <div class="nsp-range"><span>dari ${esc(nm)} ayat</span>${num('a', g.a)}</div>
        <div class="nsp-range"><span>sampai ${esc(nm2)} ayat</span>${num('b', g.b)}<span>${jml} ayat${Lg != null ? ' · <b>' + teksHB(Lg) + '</b>' : ''}</span></div>
        <div class="nsp-quick"><button type="button" data-q="awal" data-i="${i}">Mulai ayat 1</button><button type="button" data-q="akhir" data-i="${i}">s.d. akhir ${esc(nm2)}</button><button type="button" data-q="pecah" data-i="${i}">Rincikan per surat</button></div>${e ? `<p class="nsp-warn">${e}</p>` : ''}</div>`;
      }
      return `<div class="nsp-seg${e ? ' err' : ''}"><div class="nsp-seg-top"><span class="nsp-no">${i + 1}</span><div><b>${esc(nm)}</b> <small>· ${mx} ayat · Juz ${juzSurat(g.n).join('/')}</small></div><button type="button" class="nsp-x" data-del="${i}" aria-label="Hapus bagian">×</button></div>
        <div class="nsp-range"><span>ayat</span>${num('a', g.a)}<span>s.d.</span>${num('b', g.b)}<span>${jml} ayat${Lg != null ? ' · <b>' + teksHB(Lg) + '</b>' : ''}</span></div>
        <div class="nsp-bar"><i style="left:${((g.a - 1) / mx) * 100}%;width:${(jml / mx) * 100}%"></i></div>
        <div class="nsp-quick"><button type="button" data-q="awal" data-i="${i}">Mulai ayat 1</button><button type="button" data-q="akhir" data-i="${i}">s.d. akhir surat</button><button type="button" data-q="penuh" data-i="${i}">Satu surat penuh</button></div>${e ? `<p class="nsp-warn">${e}</p>` : ''}</div>`;
    }).join('');
    const last = sp.segs[sp.segs.length - 1];
    const lm = last ? akhirS(last) : 0;
    const add = last ? `<div class="nsp-add"><button type="button" data-add="prev"${last.n < 2 ? ' disabled' : ''}>+ Sebelumnya<small>${last.n > 1 ? esc(SURAT[last.n - 2][0]) : '—'}</small></button><button type="button" data-add="next"${lm > 113 ? ' disabled' : ''}>+ Sesudahnya<small>${lm < 114 ? esc(SURAT[lm][0]) : '—'}</small></button><button type="button" data-add="lain">+ Surat lain<small>cari surat</small></button></div>` : '';
    const q = normNm(sp.q);
    let daftar = urutSurat;
    if (q) daftar = Array.from({ length: 114 }, (_, i) => i + 1).filter((n) => String(n) === q || normNm(SURAT[n - 1][0]).includes(q));
    else if (sp.jf !== 'semua') daftar = daftar.filter((n) => juzSurat(n).includes(sp.jf));
    const dipakai = new Set(sp.segs.flatMap((g) => Array.from({ length: akhirS(g) - g.n + 1 }, (_, k) => g.n + k)));
    const modeRg = `<div class="nsp-rgmode" role="radiogroup" aria-label="Cara memilih"><button type="button" data-rg="0" aria-pressed="${!sp.rg}">Satu surat</button><button type="button" data-rg="1" aria-pressed="${!!sp.rg}">Rentang surat</button></div>`
      + (sp.rg ? `<p class="nsp-rghint">${sp.rgMulai ? `Mulai <b>${esc(SURAT[sp.rgMulai - 1][0])}</b> — ketuk surat <b>terakhir</b> (ketuk lagi surat yang sama untuk batal).` : 'Ketuk surat <b>pertama</b>, lalu surat <b>terakhir</b>. Semua surat di antaranya ikut terpilih penuh.'}</p>` : '');
    const pick = sp.pick ? `${modeRg}<input class="nsp-cari" type="search" placeholder="Cari surat… (mis. naba, mulk, 67)" value="${esc(sp.q)}">
      <div class="nsp-juzf">${[...URUT_JUZ.map((j) => [j, 'Juz ' + j]), ['semua', 'Semua']].map(([v, l]) => `<button type="button" class="nsp-chip" data-jf="${v}" aria-pressed="${String(v) === String(sp.jf)}">${l}</button>`).join('')}</div>
      <div class="nsp-list">${daftar.map((n) => `<button type="button" class="nsp-sr${dipakai.has(n) ? ' on' : ''}${sp.rg && sp.rgMulai === n ? ' mulai' : ''}" data-n="${n}"><i>${n}</i><span><b>${esc(SURAT[n - 1][0])}</b><small>${SURAT[n - 1][1]} ayat · Juz ${juzSurat(n).join('/')}</small></span></button>`).join('') || '<p class="nsp-ket">Surat tidak ditemukan.</p>'}</div>` : '';
    const lama = sp.lama ? `<p class="nsp-lama">Isian lama: <b>${esc(sp.lama)}</b> — akan diganti bila Anda menyimpan dari pemilih ini.</p>` : '';
    const juzChips = `<div class="nsp-chips">${URUT_JUZ.map((j) => `<button type="button" class="nsp-chip" data-mj="${j}" aria-pressed="${sp.juz.has(j)}">Juz ${j}</button>`).join('')}</div><p class="nsp-ket">Pilih satu atau beberapa juz.</p>`;
    const iqroHtml = sp.iqro.map((r, i) => `<div class="nsp-seg"><div class="nsp-seg-top"><span class="nsp-no">${i + 1}</span><div><b>Iqro'</b></div><button type="button" class="nsp-x" data-idel="${i}" aria-label="Hapus">×</button></div>
        <div class="nsp-range"><span>jilid</span><span class="nsp-jilid">${[1, 2, 3, 4, 5, 6].map((j) => `<button type="button" data-ij="${j}" data-i="${i}" aria-pressed="${r.j === j}">${j}</button>`).join('')}</span></div>
        <div class="nsp-range"><span>hal</span><span class="nsp-num"><button type="button" data-ist="-1" data-i="${i}" data-k="a">−</button><input inputmode="numeric" data-ii="${i}" data-k="a" value="${r.a}"><button type="button" data-ist="1" data-i="${i}" data-k="a">+</button></span><span>s.d.</span><span class="nsp-num"><button type="button" data-ist="-1" data-i="${i}" data-k="b">−</button><input inputmode="numeric" data-ii="${i}" data-k="b" value="${r.b}"><button type="button" data-ist="1" data-i="${i}" data-k="b">+</button></span><span><b>${Math.max(0, r.b - r.a + 1)} hal</b></span></div></div>`).join('')
      + `<div class="nsp-add one"><button type="button" data-iadd="1">+ Tambah jilid/halaman</button></div><p class="nsp-ket">Iqro' dihitung per halaman buku.</p>`;
    const tabs = sp.mode === 'm' ? [['juz', 'Per juz'], ['surat', 'Per surat/ayat']] : sp.mode === 't' ? [['surat', "Al-Qur'an"], ['iqro', "Iqro'"]] : [];
    const tabHtml = tabs.length ? `<div class="nsp-tabs" role="tablist">${tabs.map(([v, l]) => `<button type="button" role="tab" data-tab="${v}" aria-selected="${sp.tab === v}">${l}</button>`).join('')}</div>` : '';
    const fokus = document.activeElement && body.contains(document.activeElement) && document.activeElement.classList.contains('nsp-cari');
    const LJ = sp.lanjut, kata = { z: 'Lanjutkan hafalan', t: 'Lanjutkan bacaan', m: 'Lanjutkan murajaah' }[sp.mode];
    const ljBtn = () => `<button type="button" class="nsp-lanjut" data-lanjut><span class="nsp-lanjut-ic">→</span><span><b>${kata}: ${esc(LJ.label)}</b><small>Terakhir: ${esc(LJ.dari)}</small></span></button>`;
    const ljS = LJ && LJ.jenis === 'ayat' && !sp.segs.length ? ljBtn() : '';
    const ljJ = LJ && LJ.jenis === 'juz' && !sp.juz.size ? ljBtn() : '';
    const ljI = LJ && LJ.jenis === 'iqro' && !sp.iqro.some((x) => x.j === LJ.j && x.a <= LJ.a && x.b >= LJ.a) ? ljBtn() : '';
    body.innerHTML = tabHtml + lama + (sp.tab === 'juz' ? ljJ + juzChips : sp.tab === 'iqro' ? ljI + iqroHtml : ljS + segHtml + add + pick);
    if (fokus) { const c = body.querySelector('.nsp-cari'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }
    const h = spHitung();
    const maksTeks = sp.mode === 'm' ? 200 : sp.mode === 'z' ? 300 : Infinity, kepanjangan = h.teks.length > maksTeks;
    const valid = !kepanjangan && (sp.tab === 'surat' ? sp.segs.every((g, i) => !spCek(g, i)) : sp.tab === 'iqro' ? sp.iqro.every((r) => r.a >= 1 && r.b >= r.a && r.b <= IQRO_MAKS) : true);
    const hitung = h.L == null ? '<span class="nsp-ket">menghitung halaman…</span>' : sp.tab === 'iqro' ? `<b>${h.iq} hal</b> Iqro'` : `<b>${teksHB(h.L)}</b>`;
    root.querySelector('.nsp-sum').innerHTML = h.ada ? `<b>${esc(h.teks)}</b><br>= ${hitung}${sp.tab === 'iqro' ? '' : ' <small>(Mushaf Madinah)</small>'}${kepanjangan ? `<br><span class="nsp-warn">Teks ${h.teks.length} karakter, maksimal ${maksTeks}. Gabungkan bagian yang bersambung atau pilih per juz.</span>` : ''}` : 'Belum ada yang dipilih.';
    if (sp.rg && sp.rgMulai && sp.tab === 'surat') root.querySelector('.nsp-sum').insertAdjacentHTML('afterbegin', `<span class="nsp-rgnow">Rentang mulai <b>${esc(SURAT[sp.rgMulai - 1][0])}</b> — ketuk surat terakhir.</span><br>`);
    root.querySelectorAll('[data-nilai]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.nilai === sp.nilai)));
    root.querySelectorAll('[data-mk]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mk === sp.mk)));
    root.querySelectorAll('[data-tj]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tj === sp.tj)));
    root.querySelectorAll('[data-desk]').forEach((p) => { const k = p.dataset.desk, h = k === 'mk' ? sp.mk : k === 'tj' ? sp.tj : sp.nilai; const t = (h && DESK[k]?.[h]) || ''; if (p.textContent !== t) p.textContent = t; p.hidden = !t; });
    const nilaiBerubah = sp.nilai !== sp.nilaiAwal || (sp.mode === 't' && (sp.mk !== sp.mkAwal || sp.tj !== sp.tjAwal));
    root.querySelector('[data-ok]').disabled = !((h.ada && valid && h.L != null) || (!h.ada && nilaiBerubah));
  }
  // Nilai A/B+/B/C tiap aspek kini dipilih di lembar pemilih masing-masing (Tahsin/Ziyadah/Murajaah).
  // Tombol nilai asli (React, di bagian yang dulu "Nilai, surat, dan catatan") disembunyikan dan diklik dari sini,
  // sehingga catatan otomatis dari nilai tetap berjalan seperti biasa.
  const NILAI_H = ['A', 'B+', 'B', 'C'];
  /* Makhraj & tajwid dinilai di lembar Tahsin (12 Des 2026), menggantikan "Penilaian makhraj & tajwid" di menu Santri.
     Rerata nilai pekanan sebulan dihitung server → penilaian bulanan (dashboard, kartu santri, ujian semester, rapor).
     Deskripsi tiap huruf tampil kecil di bawah tombol begitu huruf dipilih. */
  const DESK = {
    t: { A: 'Bacaan tartil; makhraj dan hukum tajwid sudah tepat.', 'B+': 'Bacaan baik; sesekali makhraj atau tajwid kurang tepat.', B: 'Bacaan cukup; masih ada kesalahan makhraj/tajwid yang perlu dibenahi.', C: 'Bacaan perlu bimbingan intensif pada makhraj dan tajwid.' },
    z: { A: 'Hafalan baru sangat lancar tanpa kesalahan.', 'B+': 'Hafalan baru lancar, sedikit tersendat.', B: 'Hafalan baru cukup lancar, beberapa kali lupa/tersendat.', C: 'Hafalan baru belum lancar; perlu diulang sebelum menambah.' },
    m: { A: 'Murajaah sangat lancar, hafalan lama terjaga.', 'B+': 'Murajaah lancar, sesekali perlu dituntun.', B: 'Murajaah cukup; beberapa bagian mulai lupa.', C: 'Murajaah lemah; hafalan lama perlu dikuatkan.' },
    mk: { A: 'Semua huruf keluar dari makhraj yang tepat dan tepat membedakan huruf yang serupa.', 'B+': 'Hampir semua huruf tepat; beberapa huruf kurang jelas dan makhraj serupa kadang tertukar, namun tidak mengganggu bacaan.', B: 'Mayoritas huruf tepat, namun kesalahan masih terlihat dan makhraj huruf serupa sering tertukar. Perlu penguatan dasar makhraj.', C: 'Banyak huruf keluar dari makhraj yang kurang tepat sehingga bunyi berubah. Perlu bimbingan khusus.' },
    tj: { A: 'Menerapkan hukum tajwid dengan benar dan konsisten; panjang pendek mad sangat terkontrol.', 'B+': "Menerapkan tajwid dengan kesalahan minor sesekali (ikhfa'/idgham kurang sempurna, mad kurang pas).", B: 'Menerapkan banyak hukum tajwid, tetapi kesalahan cukup sering (mad tidak stabil, dengung kadang hilang). Perlu latihan penguatan.', C: 'Hukum tajwid belum diterapkan. Perlu pembinaan dasar dari awal.' },
  };
  const hcls = (h) => 'h-' + (h === 'B+' ? 'bp' : h.toLowerCase());
  const nilaiBaris = (key, label, attr) => `<div class="nsp-nilai" role="group" aria-label="Nilai ${label}"><span>${label}</span>${NILAI_H.map((h) => `<button type="button" ${attr}="${h}" class="${hcls(h)}">${h}</button>`).join('')}</div><p class="nsp-desk" data-desk="${key}" aria-live="polite"></p>`;
  const mtChip = (mt) => (mt && (mt.mk || mt.tj) ? `<span class="nsp-mtc">${mt.mk ? `<i class="${hcls(mt.mk)}" title="Makhraj">Makhraj ${esc(mt.mk)}</i>` : ''}${mt.tj ? `<i class="${hcls(mt.tj)}" title="Tajwid">Tajwid ${esc(mt.tj)}</i>` : ''}</span>` : '');
  const hurufAngka = (v) => { if (v === '' || v == null || isNaN(Number(v))) return ''; const n = Number(v); return n >= 90 ? 'A' : n >= 80 ? 'B+' : n >= 70 ? 'B' : 'C'; };
  const mtPeta = () => (window.__nspMT = window.__nspMT || {});
  function mtKini(kartu) {
    if (kartu._nsh) return kartu._nsh.mt();
    const id = rowKartu(kartu)?.santri_id; const v = id && mtPeta()[id];
    return { mk: v?.mk || '', tj: v?.tj || '' };
  }
  function mtTulis(kartu, v) {
    if (kartu._nsh) return kartu._nsh.setMt(v);
    const id = rowKartu(kartu)?.santri_id; if (!id) return;
    mtPeta()[id] = { mk: v.mk || '', tj: v.tj || '' };
    (window.__nspMTUbah = window.__nspMTUbah || {})[id] = JSON.stringify(window.__nspSetorArgs || []);
    // Tandai kartu React "berubah" agar ikut terkirim saat Simpan (nilai makhraj/tajwid disisipkan penyadap fetch).
    // Tombol +/− stepper baris Tahsin diklik bergantian (nilai kembali sama), cukup untuk menandai kartu berubah.
    // Elemen tombol bisa diganti React setelah klik pertama, jadi tombol kedua dicari ulang.
    const tombol = (arah) => stepper(kartu, 't', 'baris')?.parentElement?.querySelector(`button[aria-label^="${arah}"]`);
    const naik = (Number(stepper(kartu, 't', 'baris')?.value) || 0) < 14, x = tombol(naik ? 'Tambah' : 'Kurangi');
    if (x) { x.click(); setTimeout(() => tombol(naik ? 'Kurangi' : 'Tambah')?.click(), 30); }
  }
  const togelBagian = (kartu) => [...kartu.querySelectorAll('button[aria-expanded]')].find((x) => /Nilai, surat|^\s*Catatan/.test(x.textContent || ''));
  function bukaBagian(kartu) {
    const tg = togelBagian(kartu); if (!tg || tg.getAttribute('aria-expanded') === 'true') return;
    if (kartu._nspBuka && Date.now() - kartu._nspBuka < 1500) return; // klik sebelumnya belum dirender
    kartu._nspBuka = Date.now(); tg.click();
  }
  function nilaiKini(kartu, mode) {
    if (kartu._nsh) return kartu._nsh.nilai(mode);
    const l = LABEL[mode], g = kartu.querySelector(`[role="group"][aria-label="Nilai ${l}"]`);
    if (g) return g.querySelector('button[aria-pressed="true"]')?.textContent.trim() || '';
    const b = togelBagian(kartu)?.querySelector(`span[title="${l}"]`);
    return b ? b.textContent.trim().replace(/^\S+\s+/, '') : '';
  }
  function nilaiTulis(kartu, mode, h) {
    if (kartu._nsh) return kartu._nsh.setNilai(mode, h);
    let n = 0;
    const coba = () => {
      const g = kartu.querySelector(`[role="group"][aria-label="Nilai ${LABEL[mode]}"]`);
      if (!g) { bukaBagian(kartu); if (++n < 25) setTimeout(coba, 60); return; }
      const kini = g.querySelector('button[aria-pressed="true"]');
      if ((kini?.textContent.trim() || '') === h) return;
      (h ? [...g.querySelectorAll('button')].find((x) => x.textContent.trim() === h) : kini)?.click();
    };
    coba();
  }
  const kartuDari = (el) => el.closest('[class*="radius-card"]') || el.closest('.rounded-2xl, .rounded-3xl');
  const stepper = (kartu, mode, jenis) => kartu.querySelector(`input[aria-label="${LABEL[mode]} ${jenis}"]`);
  const teksInput = (kartu, mode) => kartu.querySelector(mode === 'z' ? 'input[placeholder^="Surat/ayat ziyadah"]' : 'input[placeholder^="Juz murajaah"]');
  /** Data baris santri (state React) — kolom teks surat/juz hanya ada di DOM saat bagian bawah kartu terbuka,
   *  jadi teks tersimpan dibaca dari props komponen kartu. Antara fiber dan alternatenya dipilih yang halaman/barisnya
   *  sama dengan stepper yang tampil (paling mutakhir). */
  function rowKartu(kartu) {
    if (kartu._nsh) return kartu._nsh.row();
    const el = kartu.querySelector('input[aria-label$=" halaman"]') || kartu.querySelector('input, button'); if (!el) return null;
    const cocok = (v) => ['tahsin', 'ziyadah', 'murajaah'].every((k) => { const h = kartu.querySelector(`input[aria-label="${LABEL[k[0]]} halaman"]`); return !h || String(v[k + '_hal'] ?? '') === h.value || (Number(v[k + '_hal']) || 0) === (Number(h.value) || 0); });
    let cadangan = null;
    for (let f = fiberDari(el); f; f = f.return) {
      for (const ff of [f, f.alternate]) {
        const p = ff?.memoizedProps; if (!p || typeof p !== 'object') continue;
        for (const v of Object.values(p)) if (v && typeof v === 'object' && !Array.isArray(v) && 'ziyadah_surat' in v && 'murajaah_juz' in v) { if (cocok(v)) return v; cadangan = cadangan || v; }
      }
    }
    return cadangan;
  }
  /* Teks Tahsin (surat/ayat atau Iqro') tidak punya kolom di formulir asli: disimpan di kolom setoran.tahsin_teks.
   * fetch Mutabaah disadap: getSetoranFormData → simpan tahsin_teks per santri; saveSetoranBatch → sisipkan tahsin_teks. */
  // Peta santri_id → tahsin_teks diisi penyadap fetch di nuris-glass.js (dipasang lebih awal).
  const tahsinTeks = (window.__nspTahsin = window.__nspTahsin || {});
  addEventListener('nsp-tahsin', () => jadwal());
  /* Cadangan: bila respons pertama terlewat (penyadap terpasang setelah aplikasi memuat), ambil sendiri sekali per periode
   * dengan sesi Mutabaah yang sama, lalu isi hanya santri yang belum ada di peta (isian yang belum disimpan tidak ditimpa). */
  const tahsinDiminta = new Set();
  function tahsinCadangan(H, kartuList) {
    if (!H) return;
    const ids = kartuList.map((k) => rowKartu(k)?.santri_id).filter(Boolean), kurang = ids.filter((id) => !(id in tahsinTeks));
    if (!kurang.length) return;
    const kunci = `${H.t}-${H.b}-${H.p}|${kurang.slice(0, 3).join(',')}`; if (tahsinDiminta.has(kunci)) return; tahsinDiminta.add(kunci);
    let token = ''; try { token = localStorage.getItem('mut_token') || ''; } catch {}
    if (!token) return;
    const f = window.__nspFetchAsli || window.fetch;
    f('https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/api', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'x-region': 'ap-southeast-1' }, body: JSON.stringify({ fn: 'getSetoranFormData', args: [H.t, H.b, H.p] }) })
      .then((r) => r.json()).then((j) => { (j?.data?.rows || []).forEach((r) => { if (r?.santri_id && !(r.santri_id in tahsinTeks) && 'tahsin_teks' in r) tahsinTeks[r.santri_id] = r.tahsin_teks || ''; if (r?.santri_id && 'nilai_makhraj' in r && !(r.santri_id in mtPeta())) mtPeta()[r.santri_id] = { mk: hurufAngka(r.nilai_makhraj), tj: hurufAngka(r.nilai_tajwid) }; }); jadwal(); }).catch(() => {});
  }
  /** Teks surat/juz tersimpan untuk kartu ini (kolom asli bila terbuka, selain itu dari state React). */
  function teksKartu(kartu, mode) {
    if (kartu._nsh) return kartu._nsh.teks(mode);
    if (mode === 't') { const r = rowKartu(kartu); return r && r.santri_id in tahsinTeks ? tahsinTeks[r.santri_id] : (kartu.dataset.nspt || ''); }
    const inp = teksInput(kartu, mode); if (inp) return inp.value;
    const r = rowKartu(kartu); if (r) return String(r[mode === 'z' ? 'ziyadah_surat' : 'murajaah_juz'] ?? '');
    return kartu.dataset['nsp' + mode] || '';
  }
  function spBuka(kartu, mode) {
    muatMushaf();
    const nama = kartu.querySelector('p.font-bold, p')?.textContent?.trim() || '';
    const v = teksKartu(kartu, mode);
    sp = { kartu, mode, q: '', jf: 30, pick: true, segs: [], juz: new Set(), iqro: [], tab: mode === 'm' ? 'juz' : 'surat', lama: '', rg: mode !== 't', rgMulai: 0 };
    sp.nilai = sp.nilaiAwal = nilaiKini(kartu, mode);
    if (mode === 't') { const v = mtKini(kartu); sp.mk = sp.mkAwal = v.mk; sp.tj = sp.tjAwal = v.tj; }
    if (mode === 'z') { const g = parseSeg(v); if (g) sp.segs = g; else sp.lama = v; }
    else if (mode === 'm') { const j = parseJuz(v); if (j) sp.juz = new Set(j); else { const g = parseSeg(v); if (g) { sp.segs = g; sp.tab = 'surat'; } else sp.lama = v; } }
    else { const t = v; const iq = [...t.matchAll(/Iqro' (\d) hal (\d+)(?:–(\d+))?/g)].map((m) => ({ j: +m[1], a: +m[2], b: +(m[3] || m[2]) })); if (iq.length) { sp.iqro = iq; sp.tab = 'iqro'; } else { const g = parseSeg(t); if (g && g.length) sp.segs = g; } }
    sp.pick = !sp.segs.length;
    sp.lanjut = lanjutIsian(kartu, mode);
    if (!String(v || '').trim() && sp.lanjut) { // isian kosong: buka tab yang sesuai dengan lanjutan
      if (mode === 't') sp.tab = sp.lanjut.jenis === 'iqro' ? 'iqro' : 'surat';
      if (mode === 'm') sp.tab = sp.lanjut.jenis === 'juz' ? 'juz' : 'surat';
    }
    const root = document.createElement('div'); root.className = 'nsp-root';
    const judul = { z: 'Setoran ziyadah', m: 'Murajaah', t: 'Tahsin' }[mode];
    root.innerHTML = `<div class="nsp-scrim" data-tutup></div><section class="nsp-sheet" role="dialog" aria-modal="true" aria-label="${judul}">
      <header class="nsp-head"><div class="nsp-grip"></div><h2>${judul}</h2><p>${esc(nama)}${nama ? ' · ' : ''}halaman & baris dihitung otomatis (Mushaf Madinah 15 baris)</p></header>
      <div class="nsp-body"></div>
      <footer class="nsp-foot${mode === 't' ? ' nsp-foot-t' : ''}"><div class="nsp-nilai-area">${mode === 't' ? nilaiBaris('mk', 'Makhraj', 'data-mk') + nilaiBaris('tj', 'Tajwid', 'data-tj') : ''}${nilaiBaris(mode, 'Nilai', 'data-nilai').replace('aria-label="Nilai Nilai"', `aria-label="Nilai ${judul}"`)}</div><div class="nsp-sum"></div><div class="nsp-btns"><button type="button" data-kosong>Kosongkan</button><button type="button" data-tutup>Batal</button><button type="button" class="pri" data-ok>Simpan</button></div></footer></section>`;
    document.body.append(root); document.documentElement.classList.add('nsp-kunci');
    spRender(); ikutiPasang(root);
  }
  // Tulis hasil ke kartu Setor: halaman & baris (stepper asli) + teks surat/juz (kolom asli di "Nilai, surat, dan catatan").
  function spTulis(kartu, mode, teks, hal, baris) {
    if (kartu._nsh) return kartu._nsh.tulis(mode, teks, hal, baris);
    const h = stepper(kartu, mode, 'halaman'), b = stepper(kartu, mode, 'baris');
    if (h) setInput(h, String(hal)); if (b) setInput(b, String(baris));
    kartu.dataset['nsp' + mode] = teks;
    if (mode === 't') {
      const r = rowKartu(kartu);
      if (r?.santri_id) { tahsinTeks[r.santri_id] = teks; (window.__nspTahsinUbahTeks = window.__nspTahsinUbahTeks || {})[r.santri_id] = teks; (window.__nspTahsinUbah = window.__nspTahsinUbah || {})[r.santri_id] = JSON.stringify(window.__nspSetorArgs || []); }
      return;
    }
    const tulisTeks = () => { const inp = teksInput(kartu, mode); if (inp) { setInput(inp, teks); return true; } return false; };
    if (!tulisTeks()) {
      bukaBagian(kartu);
      let n = 0; const coba = () => { if (!tulisTeks() && ++n < 20) setTimeout(coba, 60); }; setTimeout(coba, 60);
    }
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('button');
    const bukaBtn = e.target.closest && e.target.closest('[data-nsp-buka]');
    if (bukaBtn) { const k = kartuDari(bukaBtn); if (k) spBuka(k, bukaBtn.dataset.nspBuka); return; }
    if (!sp || !e.target.closest('.nsp-root')) return;
    if (e.target.closest('[data-tutup]')) return spTutup();
    if (!t) return;
    const d = t.dataset, i = +d.i;
    if (d.nilai) { sp.nilai = sp.nilai === d.nilai ? '' : d.nilai; spRender(); return; }
    if (d.mk) { sp.mk = sp.mk === d.mk ? '' : d.mk; spRender(); return; }
    if (d.tj) { sp.tj = sp.tj === d.tj ? '' : d.tj; spRender(); return; }
    if (d.ok !== undefined) {
      const h = spHitung();
      if (h.ada) {
        if (h.L == null) return;
        const tot = h.iq * 15 + h.L; // Iqro': 1 halaman buku = 1 halaman
        const { hal, baris } = halBaris(tot);
        spTulis(sp.kartu, sp.mode, h.teks, hal, baris);
      }
      if (sp.nilai !== sp.nilaiAwal) nilaiTulis(sp.kartu, sp.mode, sp.nilai);
      if (sp.mode === 't' && (sp.mk !== sp.mkAwal || sp.tj !== sp.tjAwal)) mtTulis(sp.kartu, { mk: sp.mk, tj: sp.tj });
      spTutup(); return;
    }
    if (d.kosong !== undefined) { spTulis(sp.kartu, sp.mode, '', 0, 0); spTutup(); return; }
    if (d.lanjut !== undefined && sp.lanjut) {
      const L = sp.lanjut; sp.lama = '';
      if (L.jenis === 'juz') { sp.tab = 'juz'; sp.juz.add(L.juz); }
      else if (L.jenis === 'iqro') { sp.tab = 'iqro'; const kosong = sp.iqro.length === 1 && sp.iqro[0].j === 1 && sp.iqro[0].a === 1 && sp.iqro[0].b === 1; if (kosong) sp.iqro = []; sp.iqro.push({ j: L.j, a: L.a, b: L.a }); }
      else { sp.tab = 'surat'; sp.segs.push({ n: L.n, a: L.a, m: L.n, b: L.a }); sp.pick = false; sp.q = ''; }
      spRender(); return;
    }
    if (d.tab) { sp.tab = d.tab; sp.lama = ''; if (d.tab === 'iqro' && !sp.iqro.length) sp.iqro.push({ j: 1, a: 1, b: 1 }); }
    else if (d.mj) { const j = +d.mj; sp.juz.has(j) ? sp.juz.delete(j) : sp.juz.add(j); }
    else if (d.jf) sp.jf = d.jf === 'semua' ? 'semua' : +d.jf;
    else if (d.rg) { sp.rg = d.rg === '1'; sp.rgMulai = 0; }
    else if (d.n) {
      const n = +d.n;
      if (sp.rg) {
        if (!sp.rgMulai) { sp.rgMulai = n; spRender(); return; }
        if (sp.rgMulai === n) { sp.rgMulai = 0; spRender(); return; }
        const a0 = Math.min(sp.rgMulai, n), m0 = Math.max(sp.rgMulai, n); sp.rgMulai = 0;
        sp.segs.push({ n: a0, a: 1, m: m0, b: SURAT[m0 - 1][1] });
      } else sp.segs.push({ n, a: 1, m: n, b: SURAT[n - 1][1] });
      sp.pick = false; sp.q = '';
    }
    else if (d.del !== undefined) { sp.segs.splice(+d.del, 1); if (!sp.segs.length) sp.pick = true; }
    else if (d.st) {
      const g = sp.segs[i], tunggal = akhirS(g) === g.n, mx = SURAT[(d.k === 'a' ? g.n : akhirS(g)) - 1][1];
      g[d.k] = Math.min(mx, Math.max(1, g[d.k] + +d.st)); if (tunggal && d.k === 'a' && g.a > g.b) g.b = g.a; if (tunggal && d.k === 'b' && g.b < g.a) g.a = g.b;
    }
    else if (d.q) {
      const g = sp.segs[i], mx = SURAT[g.n - 1][1], mx2 = SURAT[akhirS(g) - 1][1];
      if (d.q === 'awal') g.a = 1; if (d.q === 'akhir') g.b = mx2; if (d.q === 'penuh') { g.a = 1; g.b = mx; }
      if (d.q === 'pecah') { const m = akhirS(g), bag = []; for (let k = g.n; k <= m; k++) bag.push({ n: k, a: k === g.n ? g.a : 1, m: k, b: k === m ? g.b : SURAT[k - 1][1] }); sp.segs.splice(i, 1, ...bag); }
    }
    else if (d.add) {
      const last = sp.segs[sp.segs.length - 1];
      if (d.add === 'lain') { sp.pick = true; spRender(); document.querySelector('.nsp-cari')?.focus(); return; }
      const n = d.add === 'next' ? akhirS(last) + 1 : last.n - 1; if (n < 1 || n > 114) return;
      if (d.add === 'next') last.b = SURAT[akhirS(last) - 1][1];
      sp.segs.push({ n, a: 1, m: n, b: Math.min(10, SURAT[n - 1][1]) }); sp.pick = false;
    }
    else if (d.iadd) { const l = sp.iqro[sp.iqro.length - 1]; sp.iqro.push(l ? { j: l.j, a: l.b + 1, b: l.b + 1 } : { j: 1, a: 1, b: 1 }); }
    else if (d.idel !== undefined) sp.iqro.splice(+d.idel, 1);
    else if (d.ij) sp.iqro[i].j = +d.ij;
    else if (d.ist) { const r = sp.iqro[i]; r[d.k] = Math.min(IQRO_MAKS, Math.max(1, r[d.k] + +d.ist)); if (d.k === 'a' && r.a > r.b) r.b = r.a; if (d.k === 'b' && r.b < r.a) r.a = r.b; }
    else return;
    spRender();
  });
  document.addEventListener('input', (e) => { if (sp && e.target.classList?.contains('nsp-cari')) { sp.q = e.target.value; spRender(); } });
  document.addEventListener('change', (e) => {
    if (!sp || !e.target.closest?.('.nsp-root')) return;
    const v = parseInt(e.target.value, 10); if (isNaN(v)) return spRender();
    if (e.target.dataset.ii !== undefined) sp.iqro[+e.target.dataset.ii][e.target.dataset.k] = v;
    else if (e.target.dataset.k) { const g = sp.segs[+e.target.dataset.i]; g[e.target.dataset.k] = v; }
    spRender();
  });
  document.addEventListener('keydown', (e) => { if (sp && e.key === 'Escape') spTutup(); });
  function setorPilih() {
    if (APP !== 'mutabaah') return;
    // 1) Stepper halaman/baris Tahsin, Ziyadah, Murajaah → tombol pemilih (halaman & baris terhitung otomatis).
    for (const h of document.querySelectorAll('input[aria-label$=" halaman"]')) {
      const mode = { Tahsin: 't', Ziyadah: 'z', Murajaah: 'm' }[h.getAttribute('aria-label').replace(/ halaman$/, '')]; if (!mode) continue;
      const kartu = kartuDari(h); if (!kartu) continue;
      const grid = h.closest('.grid'); if (!grid || !grid.contains(stepper(kartu, mode, 'baris'))) continue;
      let btn = grid.nextElementSibling?.matches?.('[data-nsp-buka]') ? grid.nextElementSibling : null;
      if (!btn) { grid.classList.add('nsp-asli'); btn = document.createElement('button'); btn.type = 'button'; btn.className = 'nsp-pick nsp-pick-' + mode; btn.dataset.nspBuka = mode; grid.after(btn); }
      const hal = Number(h.value) || 0, baris = Number(stepper(kartu, mode, 'baris')?.value) || 0;
      const teks = teksKartu(kartu, mode);
      const isi = hal || baris ? `${teksHB(hal * 15 + baris)}${teks ? ' · ' + teks : ''}` : teks;
      const nl = nilaiKini(kartu, mode), mt = mode === 't' ? mtKini(kartu) : null;
      const sig = isi + '|' + mode + '|' + nl + (mt ? '|' + mt.mk + '|' + mt.tj : '');
      if (btn.dataset.sig !== sig) { btn.dataset.sig = sig; btn.innerHTML = `<span class="nsp-ic">${mode === 'z' ? '+' : mode === 'm' ? '↺' : 'ت'}</span><span class="nsp-val"><small>${mode === 't' ? "Al-Qur'an / Iqro'" : mode === 'z' ? 'Surat/ayat' : 'Juz atau surat'}</small><span>${isi ? esc(isi) : '<em>Ketuk untuk memilih</em>'}</span>${mtChip(mt)}</span>${nl ? `<span class="nsp-nl h-${nl === 'B+' ? 'bp' : nl.toLowerCase()}" title="Nilai ${LABEL[mode]}">${esc(nl)}</span>` : ''}<span class="nsp-go">›</span>`; }
      if (mode === 'm') nujPasang(btn, kartu);
    }
    // 2) Kolom teks surat/juz di "Nilai, surat, dan catatan" disembunyikan (sudah diisi lewat pemilih di atas).
    for (const inp of document.querySelectorAll('input[placeholder^="Surat/ayat ziyadah"], input[placeholder^="Juz murajaah"]')) {
      if (!inp.classList.contains('nsp-asli')) { inp.classList.add('nsp-asli'); inp.parentElement?.classList.add('nsp-sembunyi-kosong'); }
      const k = kartuDari(inp); if (k) k.dataset[inp.placeholder.startsWith('Surat') ? 'nspz' : 'nspm'] = inp.value;
    }
    // 3) Tombol nilai asli disembunyikan (dipilih di lembar masing-masing); bagian itu kini hanya "Catatan".
    for (const g of document.querySelectorAll('[role="group"][aria-label^="Nilai "]:not(.nsp-nilai)')) {
      const w = g.parentElement?.parentElement; if (w && !w.classList.contains('nsp-asli') && w.querySelectorAll('[role="group"]').length >= 3) w.classList.add('nsp-asli');
    }
    for (const tg of document.querySelectorAll('button[aria-expanded]')) {
      const t = tg.firstChild; if (t && t.nodeType === 3 && /Nilai, surat, dan catatan/.test(t.nodeValue)) t.nodeValue = 'Catatan';
    }
    if (document.querySelector('[data-nsp-buka]')) muatMushaf();
  }

  /* ---------- Mutabaah › Setor: Ujian tahfidz kenaikan juz (7 Des 2026) ----------
     Di bawah Murajaah tiap kartu santri. Juz yang selesai dihafal diuji dengan 5 pertanyaan atau dibaca per 5 halaman;
     nilai = 100 − potongan (khafi 0,5 · jali 1 · lupa 3 · tidak lanjut 10), lulus bila ≥ KKM 75. Hasil langsung tersimpan
     di server (riwayat ujian) dan juz ditandai selesai + sudah diuji pada peta "Tandai juz selesai". */
  const POT_UJ = [['khafi', 'Khafi', 0.5], ['jali', 'Jali', 1], ['lupa', 'Lupa', 3], ['tidak', 'Tidak lanjut', 10]];
  let nuj = null;
  async function mutApi(fn, args) {
    const token = ujToken(); if (!token) throw new Error('Sesi berakhir. Silakan masuk kembali.');
    const f = window.__nspFetchAsli || window.fetch;
    const r = await f('https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/api', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'x-region': 'ap-southeast-1' }, body: JSON.stringify({ fn, args }) });
    const j = await r.json().catch(() => null);
    if (!j || !j.ok) throw new Error(j?.error || 'Server tidak dapat dihubungi.');
    juzKabar(j.data?.juz_baru);
    return j.data;
  }
  /* Juz yang baru tuntas ditandai otomatis oleh server setelah simpan setoran/verifikasi (1 Jan 2027): kabarkan singkat ke musyrif/ah.
     Simpan lewat tombol asli Mutabaah disadap di nuris-glass.js (peristiwa nuris-juz-baru). */
  function juzKabar(daftar) {
    const L = (Array.isArray(daftar) ? daftar : []).filter((x) => x?.nama && x.juz?.length); if (!L.length) return;
    document.querySelector('.njb')?.remove();
    const el = document.createElement('button'); el.type = 'button'; el.className = 'njb'; el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<i aria-hidden="true"></i><span><b>${L.length === 1 ? `Juz ${esc(L[0].juz.join(', '))} selesai dihafal` : 'Tanda juz terisi otomatis'}</b>${L.length === 1
      ? `<small>${esc(L[0].nama)}. Berikutnya: ujian kenaikan juz.</small>`
      : L.slice(0, 4).map((x) => `<small>${esc(x.nama)} · Juz ${esc(x.juz.join(', '))}</small>`).join('') + (L.length > 4 ? `<small>dan ${L.length - 4} santri lain</small>` : '')}</span>`;
    el.onclick = () => el.remove(); document.body.append(el); setTimeout(() => el.remove(), 10000);
  }
  addEventListener('nuris-juz-baru', (e) => juzKabar(e.detail));
  const halAyat = (n, a) => (MUSHAF ? Math.floor(MUSHAF.mulai[idxAyat(n, a)] / 15) + 1 : null);
  function halJuz(j) {
    const [s, a] = AWAL_JUZ[j - 1], awal = halAyat(s, a);
    let akhir = null; if (j === 30) akhir = 604; else { const [s2, a2] = AWAL_JUZ[j]; const g = idxAyat(s2, a2) - 1; let n = 114; while (n > 1 && idxAyat(n, 1) > g) n--; akhir = halAyat(n, g - idxAyat(n, 1) + 1); }
    if (awal == null || akhir == null) { const p0 = j === 1 ? 1 : (j - 1) * 20 + 2; return [p0, j === 30 ? 604 : p0 + 19]; }
    return [awal, akhir];
  }
  function itemsBaru(metode, juz) {
    if (metode === 'soal') return Array.from({ length: 5 }, (_, i) => ({ label: `Soal ${i + 1}`, khafi: 0, jali: 0, lupa: 0, tidak: 0 }));
    const [a, b] = halJuz(juz), out = [];
    for (let p = a; p <= b; p += 5) out.push({ label: `Hal. ${p}–${Math.min(p + 4, b)}`, khafi: 0, jali: 0, lupa: 0, tidak: 0 });
    return out.slice(0, 8);
  }
  const nilaiUj = (items) => Math.max(0, Math.round((100 - items.reduce((t, it) => t + POT_UJ.reduce((x, [k, , p]) => x + (it[k] || 0) * p, 0), 0)) * 10) / 10);
  const tglHariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  function nujBuka(kartu) {
    const r = rowKartu(kartu); if (!r?.santri_id) return;
    const nama = kartu.querySelector('p.font-bold, p')?.textContent?.trim() || r.santri_nama || '';
    muatMushaf();
    nuj = { kartu, sid: r.santri_id, nama, info: null, juz: null, metode: 'soal', items: itemsBaru('soal', 30), catatan: '', tanggal: tglHariIni(), simpan: false, pesan: '', hasil: null };
    const root = document.createElement('div'); root.className = 'nuj-root nsp-root';
    root.innerHTML = `<div class="nsp-scrim" data-nuj="tutup"></div><section class="nsp-sheet" role="dialog" aria-modal="true" aria-label="Ujian kenaikan juz">
      <header class="nsp-head"><div class="nsp-grip"></div><h2>Ujian kenaikan juz</h2><p>${esc(nama)} · 5 pertanyaan atau baca per 5 halaman</p></header>
      <div class="nsp-body nuj-body"></div>
      <footer class="nsp-foot nuj-foot"></footer></section>`;
    document.body.append(root); document.documentElement.classList.add('nsp-kunci');
    nujRender();
    mutApi('getUjianJuz', [nuj.sid]).then((info) => {
      if (!nuj || nuj.sid !== info.santri.id) return;
      nuj.info = info;
      const urut = URUT_JUZ.filter((j) => (info.juz_selesai.includes(j) || info.juz_ziyadah.includes(j)) && !info.juz_diuji.includes(j));
      nuj.juz = urut[0] || URUT_JUZ.find((j) => !info.juz_selesai.includes(j)) || 30;
      nuj.items = itemsBaru(nuj.metode, nuj.juz); nujRender();
    }).catch((e) => { if (nuj) { nuj.pesan = e.message; nujRender(); } });
  }
  function nujTutup() { document.querySelector('.nuj-root')?.remove(); if (!document.querySelector('.nsp-root')) document.documentElement.classList.remove('nsp-kunci'); nuj = null; }
  function nujRender() {
    const body = document.querySelector('.nuj-body'), foot = document.querySelector('.nuj-foot'); if (!body || !nuj) return;
    const i = nuj.info;
    if (!i) { body.innerHTML = nuj.pesan ? `<p class="nsp-warn">${esc(nuj.pesan)}</p>` : '<p class="nsp-ket">Memuat data hafalan…</p>'; foot.innerHTML = '<div class="nuj-aksi"><button type="button" class="nuj-batal" data-nuj="tutup">Tutup</button></div>'; return; }
    const sel = new Set([...i.juz_selesai, ...i.juz_ziyadah]), uji = new Set(i.juz_diuji);
    const peta = URUT_JUZ.map((j) => `<button type="button" class="nuj-juz${uji.has(j) ? ' uji' : sel.has(j) ? ' sel' : ''}${nuj.juz === j ? ' on' : ''}" data-nuj="juz" data-j="${j}" aria-pressed="${nuj.juz === j}" title="Juz ${j}${uji.has(j) ? ' · sudah diuji' : sel.has(j) ? ' · selesai dihafal' : ''}">${j}</button>`).join('');
    const n = nilaiUj(nuj.items), lulus = n >= (i.kkm || 75);
    const baris = nuj.items.map((it, x) => `<div class="nuj-item"><b>${esc(it.label)}</b><div class="nuj-pots">${POT_UJ.map(([k, l, p]) => `<div class="nuj-pot"><small>${l} <i>−${String(p).replace('.', ',')}</i></small><span><button type="button" data-nuj="kurang" data-i="${x}" data-k="${k}" aria-label="Kurangi ${l} ${esc(it.label)}">−</button><output>${it[k]}</output><button type="button" data-nuj="tambah" data-i="${x}" data-k="${k}" aria-label="Tambah ${l} ${esc(it.label)}">+</button></span></div>`).join('')}</div></div>`).join('');
    const riwayat = (i.riwayat || []).slice(0, 8).map((r) => `<li><div class="nuj-riw-isi"><b>Juz ${r.juz}</b> · ${r.metode === 'soal' ? '5 pertanyaan' : 'per 5 halaman'} · ${String(r.nilai).replace('.', ',')} <span class="${r.lulus ? 'ok' : 'ulang'}">${r.lulus ? 'Lulus' : 'Mengulang'}</span><small>${esc(r.tanggal)} · ${esc(r.penguji)}</small></div><button type="button" class="nuj-hapus" data-nuj="hapus" data-id="${esc(r.id)}" data-juz="${r.juz}" data-tgl="${esc(r.tanggal)}" data-nilai="${esc(String(r.nilai).replace('.', ','))}" ${nuj.hapus ? 'disabled' : ''} aria-label="Hapus ujian Juz ${r.juz} tanggal ${esc(r.tanggal)}">${nuj.hapus === r.id ? 'Menghapus…' : 'Hapus'}</button></li>`).join('');
    body.innerHTML = `${nuj.dihapus ? `<p class="nuj-hasil ok" role="status">${esc(nuj.dihapus)}</p>` : ''}${nuj.hasil ? `<p class="nuj-hasil ${nuj.hasil.lulus ? 'ok' : 'ulang'}" role="status">Tersimpan: Juz ${nuj.hasil.juz} · nilai ${String(nuj.hasil.nilai).replace('.', ',')} · ${nuj.hasil.lulus ? 'Lulus, tandanya menjadi biru' : 'Mengulang, tandanya tetap hijau'}.</p>` : ''}
      <p class="nuj-lbl">Pilih juz <small>hijau = selesai dihafal · biru = lulus ujian</small></p><div class="nuj-peta">${peta}</div>
      <div class="nsp-tabs" role="tablist" aria-label="Metode ujian"><button type="button" role="tab" data-nuj="metode" data-m="soal" aria-selected="${nuj.metode === 'soal'}">5 pertanyaan</button><button type="button" role="tab" data-nuj="metode" data-m="halaman" aria-selected="${nuj.metode === 'halaman'}">Baca per 5 halaman</button></div>
      <p class="nsp-ket">Juz ${nuj.juz} · ${nuj.metode === 'soal' ? 'penguji memberi 5 pertanyaan sambung ayat' : `halaman ${halJuz(nuj.juz).join('–')} dibaca per 5 halaman`}. Catat kesalahan tiap bagian.</p>
      <div class="nuj-items">${baris}</div>
      <div class="nuj-rekap ${lulus ? 'ok' : 'ulang'}"><span>Nilai</span><b>${String(n).replace('.', ',')}</b><em>${lulus ? 'Lulus' : 'Mengulang'} (KKM ${i.kkm || 75})</em></div>
      <label class="nuj-f"><span>Tanggal ujian</span><input type="date" data-nuj="tanggal" value="${esc(nuj.tanggal)}" max="${tglHariIni()}"></label>
      <label class="nuj-f"><span>Catatan (opsional)</span><textarea data-nuj="catatan" rows="2" maxlength="600" placeholder="mis. lancar, perlu perbaikan di halaman 590">${esc(nuj.catatan)}</textarea></label>
      ${riwayat ? `<p class="nuj-lbl">Riwayat ujian kenaikan juz</p><ul class="nuj-riwayat">${riwayat}</ul>` : ''}
      ${nuj.pesan ? `<p class="nsp-warn" role="alert">${esc(nuj.pesan)}</p>` : ''}`;
    foot.innerHTML = `<div class="nuj-aksi"><button type="button" class="nuj-batal" data-nuj="tutup">Tutup</button><button type="button" class="nuj-simpan" data-nuj="simpan" ${nuj.simpan ? 'disabled' : ''}>${nuj.simpan ? 'Menyimpan…' : `Simpan ujian Juz ${nuj.juz}`}</button></div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-nuj]');
    const buka = e.target.closest?.('.nuj-buka');
    if (buka) { const k = kartuDari(buka); if (k) nujBuka(k); return; }
    if (!b || !nuj || !b.closest('.nuj-root')) return;
    const a = b.dataset.nuj;
    if (a === 'tutup') return nujTutup();
    if (a === 'juz') { nuj.juz = +b.dataset.j; nuj.items = itemsBaru(nuj.metode, nuj.juz); nuj.hasil = null; }
    else if (a === 'metode') { nuj.metode = b.dataset.m; nuj.items = itemsBaru(nuj.metode, nuj.juz); }
    else if (a === 'tambah' || a === 'kurang') { const it = nuj.items[+b.dataset.i]; it[b.dataset.k] = Math.max(0, Math.min(99, (it[b.dataset.k] || 0) + (a === 'tambah' ? 1 : -1))); }
    else if (a === 'hapus') {
      // Hapus hasil ujian yang salah isi (10 Des 2026). Server mencabut tanda juz hanya bila ditambahkan oleh ujian ini.
      if (nuj.hapus) return;
      const id = b.dataset.id, sid = nuj.sid, jz = b.dataset.juz;
      if (!confirm(`Hapus hasil ujian Juz ${jz} tanggal ${b.dataset.tgl} (nilai ${b.dataset.nilai})?\n\nData ujian ini dihapus permanen. Tanda "selesai"/"sudah diuji" Juz ${jz} ikut dicabut bila ditandai oleh ujian ini saja.`)) return;
      nuj.hapus = id; nuj.pesan = ''; nuj.hasil = null; nuj.dihapus = ''; nujRender();
      mutApi('hapusUjianJuz', [sid, id]).then((h) => mutApi('getUjianJuz', [sid]).then((info) => {
        if (!nuj || nuj.sid !== sid) return;
        nuj.info = info; nuj.hapus = null;
        nuj.dihapus = `Ujian Juz ${h.juz} dihapus.` + (h.dicabut_selesai ? ` Juz ${h.juz} tidak lagi ditandai selesai.` : h.dicabut_diuji ? ` Juz ${h.juz} tidak lagi ditandai sudah diuji.` : '');
        nujRender();
      })).catch((err) => { if (nuj) { nuj.hapus = null; nuj.pesan = err.message; nujRender(); } });
      return;
    }
    else if (a === 'simpan') {
      if (nuj.simpan) return;
      nuj.simpan = true; nuj.pesan = ''; nuj.dihapus = ''; nujRender();
      const kirim = { juz: nuj.juz, metode: nuj.metode, items: nuj.items, catatan: nuj.catatan, tanggal: nuj.tanggal }, sid = nuj.sid;
      mutApi('saveUjianJuz', [sid, kirim]).then((h) => mutApi('getUjianJuz', [sid]).then((info) => {
        if (!nuj || nuj.sid !== sid) return;
        nuj.info = info; nuj.hasil = h; nuj.simpan = false; nuj.catatan = ''; nuj.items = itemsBaru(nuj.metode, nuj.juz); nujRender();
        document.querySelector('.nuj-body')?.scrollTo({ top: 0, behavior: 'smooth' });
      })).catch((err) => { if (nuj) { nuj.simpan = false; nuj.pesan = err.message; nujRender(); } });
      return;
    }
    else return;
    nujRender();
  });
  document.addEventListener('input', (e) => {
    if (!nuj || !e.target.closest?.('.nuj-root')) return;
    if (e.target.dataset.nuj === 'catatan') nuj.catatan = e.target.value;
    if (e.target.dataset.nuj === 'tanggal') nuj.tanggal = e.target.value;
  });
  document.addEventListener('keydown', (e) => { if (nuj && e.key === 'Escape') nujTutup(); });
  function nujPasang(btnM, kartu) {
    if (btnM.nextElementSibling?.classList?.contains('nuj-buka')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nsp-pick nuj-buka';
    b.innerHTML = '<span class="nsp-ic nuj-ic" aria-hidden="true">✓</span><span class="nsp-val"><small>Ujian kenaikan juz</small><span>Uji juz yang selesai dihafal</span></span><span class="nsp-go" aria-hidden="true">›</span>';
    btnM.after(b);
  }

  /* ---- Pekan setoran Senin–Ahad (Mutabaah) ----
   * Mulai Desember 2026: pekan = Senin–Ahad, milik bulan tempat Seninnya jatuh (4 atau 5 pekan); November 2026: pekan 5 = 1–6 Des.
   * Logika sama dengan backend (lib/util.ts). Tombol Pekan 5, label tanggal, dan periode awal Setor diatur di sini karena
   * frontend Mutabaah sudah terbangun; state React dibaca/diubah lewat antrean hook (queue.lastRenderedState / dispatch). */
  const BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tglU = (t, b, h) => new Date(Date.UTC(t, b - 1, h));
  const seninI = (t, b) => 1 + ((8 - tglU(t, b, 1).getUTCDay()) % 7);
  function jpJs(t, b) { const k = t * 100 + b; if (k < 202611) return 4; if (k === 202611) return 5; return Math.floor((new Date(Date.UTC(t, b, 0)).getUTCDate() - seninI(t, b)) / 7) + 1; }
  function rgJs(t, b, p) {
    const k = t * 100 + b; let a, z;
    if (k < 202611 || (k === 202611 && p <= 4)) { a = tglU(t, b, (p - 1) * 7 + 1); z = tglU(t, b, p < 4 ? p * 7 : new Date(Date.UTC(t, b, 0)).getUTCDate()); }
    else if (k === 202611) { a = tglU(2026, 12, 1); z = tglU(2026, 12, 6); }
    else { a = tglU(t, b, seninI(t, b) + (p - 1) * 7); z = new Date(a.getTime() + 6 * 864e5); }
    return [a, z];
  }
  function lblJs(t, b, p) {
    const [a, z] = rgJs(t, b, p), am = a.getUTCMonth(), zm = z.getUTCMonth(), ay = a.getUTCFullYear(), zy = z.getUTCFullYear();
    if (am === zm) return `${a.getUTCDate()}–${z.getUTCDate()} ${BULAN_P[zm]}`;
    return `${a.getUTCDate()} ${BULAN_P[am]}${ay !== zy ? ' ' + ay : ''}–${z.getUTCDate()} ${BULAN_P[zm]}${ay !== zy ? ' ' + zy : ''}`;
  }
  /** Label ringkas tombol: "7–13" atau "28 Des–3 Jan". */
  function lblPendek(t, b, p) { const [a, z] = rgJs(t, b, p); return a.getUTCMonth() === z.getUTCMonth() ? `${a.getUTCDate()}–${z.getUTCDate()}` : `${a.getUTCDate()} ${BULAN_P[a.getUTCMonth()].slice(0, 3)}–${z.getUTCDate()} ${BULAN_P[z.getUTCMonth()].slice(0, 3)}`; }
  function periodeJs(d = new Date()) {
    const t = d.getFullYear(), b = d.getMonth() + 1, h = d.getDate();
    if (t * 10000 + b * 100 + h < 20261201) return { tahun: t, bulan: b, pekan: h <= 7 ? 1 : h <= 14 ? 2 : h <= 21 ? 3 : 4 };
    const u = tglU(t, b, h), sn = new Date(u.getTime() - ((u.getUTCDay() + 6) % 7) * 864e5);
    if (sn < tglU(2026, 12, 1)) return { tahun: 2026, bulan: 11, pekan: 5 };
    return { tahun: sn.getUTCFullYear(), bulan: sn.getUTCMonth() + 1, pekan: Math.ceil(sn.getUTCDate() / 7) };
  }
  const fiberDari = (el) => { const k = el && Object.keys(el).find((x) => x.startsWith('__reactFiber$')); return k ? el[k] : null; };
  const st = (h) => h?.queue ? h.queue.lastRenderedState : undefined;
  function hookSetor(el) {
    for (let f = fiberDari(el); f; f = f.return) {
      if (typeof f.type !== 'function') continue;
      const h0 = f.memoizedState, h1 = h0?.next, h2 = h1?.next;
      if (!h2?.queue?.dispatch || !h1.queue?.dispatch || !h0.queue?.dispatch) continue;
      const t = st(h0), b = st(h1), p = st(h2);
      if (!(typeof t === 'number' && t > 2000 && typeof b === 'number' && b >= 1 && b <= 12 && typeof p === 'number' && p >= 1 && p <= 5)) continue;
      let data = null; for (let h = h2.next; h; h = h.next) { const v = st(h); if (v && typeof v === 'object' && Array.isArray(v.rows) && v.pekan && typeof v.pekan === 'object') { data = v; break; } }
      return { h0, h1, h2, t, b, p, data };
    }
    return null;
  }
  const setorAwal = new WeakSet(), setorAmat = new WeakSet();
  /** Tampilkan teks pengganti tanpa menyentuh node teks milik React: elemen asli disembunyikan, salinan di sebelahnya. */
  /* Menu ⋯ kartu Santri: "Penilaian makhraj & tajwid" dihapus (dinilai di Setor › Tahsin sejak 12 Des 2026). */
  function tajwidPindah() {
    if (APP !== 'mutabaah') return;
    for (const b of document.querySelectorAll('button.block.w-full')) if (b.textContent.trim() === 'Penilaian makhraj & tajwid' && b.style.display !== 'none') b.style.display = 'none';
    for (const el of document.querySelectorAll('p, span')) {
      if (el.dataset.npSalin || el.children.length > 3) continue;
      const t = el.textContent.trim();
      if (t === 'Dari penilaian makhraj & tajwid di menu Santri') salinTeks(el, 'Rerata nilai makhraj & tajwid pekanan (Setor › Tahsin)');
      else if (/^Belum dinilai semester ini\. Isi di menu Santri/.test(t)) salinTeks(el, 'Belum dinilai semester ini. Nilai makhraj & tajwid diisi di Setor → Tahsin; rerata bulanannya terisi otomatis.');
    }
  }
  function salinTeks(el, teks) {
    let c = el.nextElementSibling?.dataset?.npSalin ? el.nextElementSibling : null;
    if (teks == null || teks === el.textContent) { if (c) { c.remove(); el.style.display = ''; } return; }
    if (!c) { c = document.createElement(el.tagName); c.className = el.className; c.dataset.npSalin = '1'; el.after(c); }
    el.style.display = 'none';
    if (c.textContent !== teks) c.textContent = teks;
  }
  const kelasAktif = ['border-pine', 'bg-pine', 'text-white'], kelasPasif = ['border-line', 'bg-white', 'hover:border-leaf'];
  function setorPekan() {
    const sel = document.querySelector('select[aria-label="Tahun"]'); if (!sel) return;
    const wrap = sel.closest('.grid'); if (!wrap) return;
    const grup = [...wrap.children].find((d) => d.tagName === 'DIV' && d.querySelector(':scope > button') && /^Pekan 1/.test(d.firstElementChild?.textContent || '')); if (!grup) return;
    const asli = [...grup.querySelectorAll(':scope > button:not([data-np5])')]; if (asli.length !== 4) return;
    const H = hookSetor(asli[0]); if (!H) return;
    // Perubahan state React di kartu ini hanya mengubah atribut/teks (tanpa childList) → amati juga.
    const card = wrap.parentElement;
    if (card && !setorAmat.has(card)) { setorAmat.add(card); new MutationObserver(jadwal).observe(card, { subtree: true, attributes: true, characterData: true, childList: true }); }
    const { t, b, p } = H, jp = jpJs(t, b);
    // Periode awal: saat Setor baru dibuka dengan bawaan lama (bulan kalender + pekan tgl), pindah ke periode Senin–Ahad yang berjalan.
    if (!setorAwal.has(H.h0.queue)) {
      setorAwal.add(H.h0.queue);
      const n = new Date(), awal = t === n.getFullYear() && b === n.getMonth() + 1 && p === Math.min(4, Math.ceil(n.getDate() / 7)), ps = periodeJs(n);
      if (awal && (ps.tahun !== t || ps.bulan !== b || ps.pekan !== p)) { H.h0.queue.dispatch(ps.tahun); H.h1.queue.dispatch(ps.bulan); H.h2.queue.dispatch(ps.pekan); return; }
    }
    if (p > jp) { H.h2.queue.dispatch(jp); return; }
    tahsinCadangan(H, [...document.querySelectorAll('[data-nsp-buka="t"]')].map((b) => kartuDari(b)).filter(Boolean));
    const d = H.data && H.data.pekan?.[1]?.dari?.startsWith(`${t}-${String(b).padStart(2, '0')}`) ? H.data : null;
    // Label tanggal tombol 1–4 bila status belum termuat.
    // (React hanya menulis label "a–b" lama bila status belum termuat; angka "terisi/total" dibiarkan.)
    asli.forEach((btn, i) => { const sub = btn.children[1], l = lblPendek(t, b, i + 1); if (sub && /^\d+–\d+$/.test(sub.textContent) && sub.textContent !== l) sub.textContent = l; });
    let b5 = grup.querySelector(':scope > [data-np5]');
    if (jp < 5) { if (b5) { b5.remove(); grup.style.gridTemplateColumns = ''; } }
    else {
      if (!b5) {
        b5 = document.createElement('button'); b5.type = 'button'; b5.dataset.np5 = '1'; grup.append(b5);
        b5.addEventListener('click', () => {
          if ([...document.querySelectorAll('b')].some((x) => /santri berubah, belum disimpan/.test(x.parentElement?.textContent || '')) && !confirm('Ada isian yang belum disimpan. Pindah periode dan buang perubahan?')) return;
          const h = hookSetor(b5.parentElement?.querySelector(':scope > button:not([data-np5])')); if (h) h.h2.queue.dispatch(5);
        });
      }
      grup.style.gridTemplateColumns = 'repeat(5,minmax(0,1fr))';
      const s = d?.pekan?.[5], aktif = p === 5, dis = !!(s && s.dapat_diisi === false);
      const sig = [aktif, dis, s ? `${s.terisi}/${s.total}/${s.lengkap}` : lblPendek(t, b, 5)].join('|');
      if (b5.dataset.sig !== sig) {
        b5.dataset.sig = sig;
        const base = asli[3].className.split(/\s+/).filter((c) => c && !kelasAktif.includes(c) && !kelasPasif.includes(c));
        b5.className = base.concat(aktif ? kelasAktif : kelasPasif).join(' '); b5.disabled = dis;
        const belum = s && !s.lengkap && s.dapat_diisi !== false && s.total > 0 ? s.total - s.terisi : 0;
        b5.innerHTML = `<span class="block text-[13px] font-bold">Pekan 5</span><span class="block text-[11px] tabular ${aktif ? 'text-white/70' : 'text-muted'}">${s ? `${s.terisi}/${s.total}` : esc(lblPendek(t, b, 5))}</span>`
          + (s && s.lengkap ? '<span class="absolute right-2 top-2 size-2 rounded-full bg-leaf"></span>' : '')
          + (belum ? `<span title="${belum} santri belum diisi" class="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-[10px] font-extrabold text-white ring-2 ring-mist">${belum}</span>` : '');
      }
    }
    // Judul "Pekan n, tanggal …": span React disembunyikan (teksnya tetap dikelola React), salinan berlabel Senin–Ahad ditampilkan.
    for (const sp of card ? card.querySelectorAll('span.font-semibold:not([data-np-salin])') : []) {
      if (/^Pekan \d, tanggal /.test(sp.textContent || '')) salinTeks(sp, `Pekan ${p}, tanggal ${lblJs(t, b, p)}`);
    }
  }
  /** Kartu pekan beranda: "Tanggal x–y Bulan Tahun" mengikuti rentang Senin–Ahad (bisa lintas bulan). */
  function carouselPekan() {
    for (const el of document.querySelectorAll('h2 + p:not([data-np-salin])')) {
      const m = /^Tanggal \d+–\d+ (\S+) (\d{4})(.*)$/.exec(el.textContent || ''); if (!m) continue;
      const h = /Pekan (\d) · (\S+)/.exec(el.previousElementSibling?.textContent || ''); if (!h) continue;
      const b = BULAN_P.indexOf(h[2]) + 1, t = Number(m[2]); if (!b) continue;
      const [, z] = rgJs(t, b, Number(h[1]));
      salinTeks(el, `Tanggal ${lblJs(t, b, Number(h[1]))}${z.getUTCFullYear() === t ? ' ' + t : ''}${m[3]}`);
    }
  }
  /** Monitor pekanan: kolom P5 untuk bulan yang punya 5 pekan. */
  function monitorPekan() {
    for (const th of document.querySelectorAll('thead th')) {
      if (th.textContent !== 'P4' || th.dataset.np5) continue;
      const tabel = th.closest('table'); let d = null;
      for (let f = fiberDari(tabel); f && !d; f = f.return) if (typeof f.type === 'function') for (let h = f.memoizedState; h; h = h.next) { const v = st(h); if (v && typeof v === 'object' && Array.isArray(v.halaqah) && v.pekan_total) { d = v; break; } }
      if (!d) continue;
      const kartu = tabel.closest('.scroll-thin')?.parentElement;
      if (kartu && !setorAmat.has(kartu)) { setorAmat.add(kartu); new MutationObserver(jadwal).observe(kartu, { subtree: true, characterData: true, childList: true }); }
      let ket = tabel.closest('.scroll-thin')?.previousElementSibling; if (ket?.dataset.npSalin) ket = ket.previousElementSibling;
      if (ket && /dari \d/.test(ket.textContent)) salinTeks(ket, ket.textContent.replace(/dari \d/, 'dari ' + d.pekan_total));
      let th5 = th.nextElementSibling?.dataset.np5 ? th.nextElementSibling : null;
      if (d.pekan_total < 5) { if (th5) { th5.remove(); tabel.querySelectorAll('td[data-np5]').forEach((x) => x.remove()); } continue; }
      if (!th5) { th5 = th.cloneNode(false); th5.dataset.np5 = '1'; th5.textContent = 'P5'; th.after(th5); }
      for (const tr of tabel.querySelectorAll('tbody tr')) {
        if (tr.children.length < 6) continue;
        const key = fiberDari(tr)?.key, x = d.halaqah.find((h) => h.key === key), pk = x?.pekan?.[5];
        let td = tr.querySelector('td[data-np5]');
        if (!pk) { td?.remove(); continue; }
        let txt = '·', cls = 'text-[#c3cdc7]';
        if (pk.wajib) { txt = `${pk.terisi}/${x.jumlah}`; cls = pk.terisi >= x.jumlah && x.jumlah ? 'bg-leaf-soft text-leaf-deep' : pk.terisi ? 'bg-amber-soft text-amber' : 'bg-rose-soft text-rose'; }
        else if (pk.berjalan) { txt = `${pk.terisi}/${x.jumlah}`; cls = 'bg-sky-soft text-sky'; }
        const html = `<div title="${pk.terakhir ? 'Terakhir: ' + esc(pk.terakhir) : ''}" class="rounded-lg py-2 text-center text-xs font-bold tabular ${cls}">${txt}</div>`;
        if (!td) { td = document.createElement('td'); td.dataset.np5 = '1'; td.className = 'px-1.5 py-1.5'; tr.children[4].after(td); }
        if (td.innerHTML !== html) td.innerHTML = html;
      }
    }
  }
  /* ---------- Mutabaah › Setor: penulisan HARIAN atau PEKANAN (7 Des 2026) ----------
     Pilihan cara menulis ada di menu (laci "Lainnya" di HP, menu samping di komputer) dan disimpan per perangkat.
     Mode harian: formulir pekanan asli disembunyikan; tiap hari disimpan lewat RPC saveSetoranHarian, lalu server
     menghitung ulang catatan pekanan dari semua hari di pekan itu (rekap, rapor, dan spreadsheet tetap memakai catatan pekanan). */
  const NSH_KUNCI = 'nuris-setor-mode';
  const nshMode = () => { try { return localStorage.getItem(NSH_KUNCI) === 'harian' ? 'harian' : 'pekanan'; } catch { return 'pekanan'; } };
  const HARI_P = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  let nsh = null; // { tanggal, data, rows: Map, dirty: Set, muat, simpan, pesan, sig }
  function nshSetMode(m) {
    if (m === nshMode()) return;
    if (m === 'pekanan' && nsh?.dirty.size && !confirm('Ada isian harian yang belum disimpan. Pindah ke penulisan pekanan dan buang perubahan?')) return;
    try { localStorage.setItem(NSH_KUNCI, m); } catch {}
    if (m === 'pekanan') { document.querySelector('.nsh-root')?.remove(); document.querySelector('.nsh-asli')?.classList.remove('nsh-asli'); nsh = null; }
    window.__nspSetorUlang?.(); // muat ulang data pekanan agar hasil rekap harian terbaru tampil
    jadwal();
  }
  /** Muat ulang formulir pekanan React (pekan diganti lalu dikembalikan) agar tidak menyimpan data lama di atas rekap harian. */
  window.__nspSetorUlang = () => {
    const sel = document.querySelector('select[aria-label="Tahun"]'); const H = sel && hookSetor(sel); if (!H) return;
    const p = H.p; H.h2.queue.dispatch(p === 1 ? 2 : 1); setTimeout(() => H.h2.queue.dispatch(p), 30);
  };
  function nshMenu() {
    if (APP !== 'mutabaah') return;
    const m = nshMode();
    const isi = (tema) => `<div class="nsh-menu nsh-menu-${tema}" data-nsh-menu><p class="nsh-menu-t">Cara isi setoran</p><div class="nsh-seg" role="radiogroup" aria-label="Cara isi setoran">`
      + [['pekanan', 'Pekanan'], ['harian', 'Harian']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${m === v}" data-nsh-set="${v}">${l}</button>`).join('')
      + `</div><p class="nsh-menu-k">${m === 'harian' ? 'Setoran ditulis per hari; rekap pekanan dihitung otomatis.' : 'Setoran ditulis sekali per pekan.'}</p></div>`;
    const taruh = (host, tema) => {
      if (!host) return;
      let box = host.querySelector(':scope > [data-nsh-menu]'); const h = isi(tema);
      if (box && box.dataset.sig === h) return;
      const t = document.createElement('div'); t.innerHTML = h; const baru = t.firstElementChild; baru.dataset.sig = h;
      const ref = host.querySelector(':scope > [data-nuris-pindah-list]');
      if (box) box.replaceWith(baru); else if (ref) ref.before(baru); else host.append(baru);
    };
    taruh(document.querySelector('aside.kufi-pattern > nav'), 'gelap');
    taruh(document.querySelector(SHEET + ' > div.rounded-t-3xl'), 'terang');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-nsh-set]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const m = b.dataset.nshSet; nshSetMode(m);
    if (m === 'harian') { // langsung ke halaman Setor
      tutupLaci();
      const ke = [...document.querySelectorAll('nav button, aside button')].find((x) => /Isi setoran|^\s*Setor\s*$/.test(x.textContent || ''));
      if (ke && !document.querySelector('select[aria-label="Tahun"]')) setTimeout(() => ke.click(), 50);
    }
    jadwal();
  }, true);

  const nshTgl = (iso) => { const [t, b, h] = iso.split('-').map(Number); return new Date(Date.UTC(t, b - 1, h)); };
  const nshIso = (d) => d.toISOString().slice(0, 10);
  const nshGeser = (iso, n) => nshIso(new Date(nshTgl(iso).getTime() + n * 864e5));
  const nshLabel = (iso) => { const d = nshTgl(iso); return `${HARI_P[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN_P[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  function nshForm(r) {
    const v = (x) => (x === '' || x == null ? '' : String(x));
    return { id: r.santri_id, nama: r.nama, meta: [r.unit, r.tingkat ? 'tingkat ' + r.tingkat : '', r.program].filter(Boolean).join(' · '), pertemuan: r.pertemuan, ada: r.ada,
      hadir: v(r.hadir), sakit: v(r.sakit), izin: v(r.izin), alfa: v(r.alfa),
      t: { teks: r.tahsin_teks || '', L: r.tahsin.baris_total }, z: { teks: r.ziyadah_surat || '', L: r.ziyadah.baris_total }, m: { teks: r.murajaah_juz || '', L: r.murajaah.baris_total },
      nilai: { t: r.nilai_tahsin || '', z: r.nilai_ziyadah || '', m: r.nilai_murajaah || '' }, mk: r.nilai_makhraj || '', tj: r.nilai_tajwid || '', catatan: r.catatan || '', hari: r.hari_terisi || [], manual: r.pekan_manual, kosong: false };
  }
  function nshHk() { const a = window.__nspSetorArgs; return a ? a[3] : undefined; }
  async function nshMuat(tgl) {
    const hk = nshHk();
    nsh.muat = true; nsh.pesan = ''; nshRender();
    try {
      const d = await mutApi('getSetoranHarian', hk ? [tgl, hk] : [tgl]);
      if (!nsh || nsh.tanggal !== tgl) return;
      if (d.perlu_halaqah) { nsh.perluHq = true; nsh.hk = hk; nsh.data = null; nsh.rows = new Map(); }
      else { nsh.perluHq = false; nsh.data = d; nsh.rows = new Map(d.rows.map((r) => [r.santri_id, nshForm(r)])); nsh.dirty = new Set(); nsh.hk = hk; const L = (window.__nspLalu = window.__nspLalu || { z: {}, t: {}, m: {} }); d.rows.forEach((r) => { if (Array.isArray(r.ziyadah_lalu)) L.z[r.santri_id] = r.ziyadah_lalu; if (Array.isArray(r.tahsin_lalu)) L.t[r.santri_id] = r.tahsin_lalu; if (Array.isArray(r.murajaah_lalu)) L.m[r.santri_id] = r.murajaah_lalu; }); }
    } catch (err) { if (nsh) nsh.pesan = err.message; }
    if (nsh) { nsh.muat = false; nsh.sig = ''; nshRender(); }
  }
  function nshAdapter(id) {
    const r = () => nsh?.rows.get(id), ubah = () => { nsh.dirty.add(id); const x = r(); if (x) x.kosong = false; nshRender(); };
    return {
      row: () => ({ santri_id: id, santri_nama: r()?.nama || '' }),
      nilai: (mode) => r()?.nilai[mode] || '',
      setNilai: (mode, h) => { const x = r(); if (!x) return; x.nilai[mode] = h || ''; ubah(); },
      mt: () => ({ mk: r()?.mk || '', tj: r()?.tj || '' }),
      setMt: (v) => { const x = r(); if (!x) return; x.mk = v.mk || ''; x.tj = v.tj || ''; ubah(); },
      teks: (mode) => r()?.[mode].teks || '',
      tulis: (mode, teks, hal, baris) => { const x = r(); if (!x) return; x[mode] = { teks, L: hal * 15 + baris }; ubah(); },
    };
  }
  function nshPick(mode, x) {
    const L = x[mode].L, teks = x[mode].teks, nl = x.nilai[mode];
    const isi = L ? `${teksHB(L)}${teks ? ' · ' + teks : ''}` : teks;
    return `<button type="button" class="nsp-pick nsp-pick-${mode}" data-nsp-buka="${mode}"><span class="nsp-ic">${mode === 'z' ? '+' : mode === 'm' ? '↺' : 'ت'}</span><span class="nsp-val"><small>${LABEL[mode]} · ${mode === 't' ? "Al-Qur'an / Iqro'" : mode === 'z' ? 'Surat/ayat' : 'Juz atau surat'}</small><span>${isi ? esc(isi) : '<em>Ketuk untuk memilih</em>'}</span>${mode === 't' ? mtChip({ mk: x.mk, tj: x.tj }) : ''}</span>${nl ? `<span class="nsp-nl h-${nl === 'B+' ? 'bp' : nl.toLowerCase()}" title="Nilai ${LABEL[mode]}">${esc(nl)}</span>` : ''}<span class="nsp-go">›</span></button>`;
  }
  function nshKartu(x) {
    const d = nsh.data, senin = nshTgl(d.dari), ubah = nsh.dirty.has(x.id);
    const hari = Array.from({ length: 7 }, (_, i) => { const iso = nshIso(new Date(senin.getTime() + i * 864e5)); return `<i class="${x.hari.includes(iso) ? 'on' : ''}${iso === nsh.tanggal ? ' kini' : ''}" title="${nshLabel(iso)}">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Ahd'][i]}</i>`; }).join('');
    const ab = [['hadir', 'Hadir'], ['sakit', 'Sakit'], ['izin', 'Izin'], ['alfa', 'Alfa']].map(([k, l]) => `<label class="nsh-ab nsh-ab-${k}"><span>${l}</span><span class="nsh-num"><button type="button" data-nsh-st="-1" data-k="${k}" aria-label="Kurangi ${l}">−</button><input inputmode="numeric" data-nsh-in="${k}" value="${esc(x[k])}" placeholder="0" aria-label="${l}"><button type="button" data-nsh-st="1" data-k="${k}" aria-label="Tambah ${l}">+</button></span></label>`).join('');
    const status = x.kosong ? '<span class="nsh-st del">Akan dikosongkan</span>' : ubah ? '<span class="nsh-st ubah">Belum disimpan</span>' : x.ada ? '<span class="nsh-st ok">Tersimpan</span>' : '<span class="nsh-st">Belum diisi</span>';
    return `<div class="nsh-kartu rounded-2xl" data-nsh-sid="${esc(x.id)}"><div class="nsh-top"><div class="nsh-nm"><p class="font-bold">${esc(x.nama)}</p><small>${esc(x.meta)}</small></div>${status}</div>
      <div class="nsh-hari" aria-label="Hari yang sudah diisi pekan ini">${hari}</div>
      ${x.manual ? '<p class="nsh-warn">Pekan ini sudah ditulis lewat mode pekanan. Menyimpan hari ini akan mengganti catatan pekanan dengan rekap harian.</p>' : ''}
      <div class="nsh-absen">${ab}</div>
      <div class="nsh-picks">${nshPick('t', x)}${nshPick('z', x)}${nshPick('m', x)}</div>
      <label class="nsh-cat"><span>Catatan</span><textarea rows="1" data-nsh-in="catatan" maxlength="1000" placeholder="Catatan hari ini (opsional)">${esc(x.catatan)}</textarea></label>
      ${x.ada && !x.kosong ? '<button type="button" class="nsh-hapus" data-nsh="kosong">Kosongkan hari ini</button>' : ''}</div>`;
  }
  function nshRender() {
    const root = document.querySelector('.nsh-root'); if (!root || !nsh) return;
    const d = nsh.data, hariIni = tglHariIni(), q = normNm(nsh.q || '');
    const rows = d ? [...nsh.rows.values()].filter((x) => !q || normNm(x.nama).includes(q)) : [];
    const terisi = d ? [...nsh.rows.values()].filter((x) => x.ada).length : 0, total = nsh.rows?.size || 0;
    const kepala = `<div class="nsh-kepala"><div class="nsh-tgl"><button type="button" data-nsh="mundur" aria-label="Hari sebelumnya">‹</button>
        <label><span>${nshLabel(nsh.tanggal)}</span><input type="date" data-nsh-in="tanggal" value="${nsh.tanggal}" max="${hariIni}" aria-label="Tanggal setoran"></label>
        <button type="button" data-nsh="maju" aria-label="Hari berikutnya"${nsh.tanggal >= hariIni ? ' disabled' : ''}>›</button>${nsh.tanggal !== hariIni ? '<button type="button" class="nsh-kini" data-nsh="hariini">Hari ini</button>' : ''}</div>
        ${d ? `<p class="nsh-pk">Masuk rekap <b>Pekan ${d.periode.pekan} ${BULAN_P[d.periode.bulan - 1]}</b> (${esc(d.rentang)}) · ${terisi} dari ${total} santri sudah diisi hari ini</p><div class="nsh-bar"><i style="width:${total ? (terisi / total) * 100 : 0}%"></i></div>` : ''}
        <p class="nsh-ket">Mode <b>harian</b>: rekap pekanan dihitung otomatis dari semua hari dalam pekan. Ganti cara isi di menu <b>Lainnya</b>.</p></div>`;
    let isi;
    if (nsh.perluHq) isi = '<p class="nsh-info">Pilih halaqah terlebih dahulu (pilihan halaqah di bagian atas halaman).</p>';
    else if (nsh.muat && !d) isi = '<p class="nsh-info">Memuat…</p>';
    else if (nsh.pesan && !d) isi = `<p class="nsh-info err">${esc(nsh.pesan)} <button type="button" data-nsh="ulang">Coba lagi</button></p>`;
    else if (!total) isi = '<p class="nsh-info">Belum ada santri binaan.</p>';
    else isi = `${total > 6 ? `<input class="nsh-cari" type="search" data-nsh-in="cari" placeholder="Cari santri…" value="${esc(nsh.q || '')}">` : ''}<div class="nsh-list">${rows.map(nshKartu).join('') || '<p class="nsh-info">Santri tidak ditemukan.</p>'}</div>`;
    const n = nsh.dirty.size, belum = d ? [...nsh.rows.values()].filter((x) => !x.ada && !nsh.dirty.has(x.id)).length : 0;
    const bar = d && total ? `<div class="nsh-simpan" data-nuris-simpan-bar><div class="nsh-simpan-in"><span>${nsh.pesan && d ? `<b class="err">${esc(nsh.pesan)}</b>` : n ? `<b>${n}</b> santri berubah${belum ? ` · ${belum} belum diisi (tersimpan hadir)` : ''}` : belum ? `${belum} santri belum diisi hari ini` : 'Tidak ada perubahan'}</span>
      <button type="button" data-nsh="simpan"${nsh.simpan || (!n && !belum) ? ' disabled' : ''}>${nsh.simpan ? 'Menyimpan…' : 'Simpan ' + HARI_P[nshTgl(nsh.tanggal).getUTCDay()]}</button></div></div>` : '';
    const sig = kepala + isi + bar; if (sig === nsh.sig) return; nsh.sig = sig;
    const fokus = document.activeElement && root.contains(document.activeElement) ? { sel: document.activeElement.closest('[data-nsh-sid]')?.dataset.nshSid, k: document.activeElement.dataset.nshIn, a: document.activeElement.selectionStart } : null;
    root.innerHTML = kepala + isi + bar;
    for (const k of root.querySelectorAll('[data-nsh-sid]')) k._nsh = nshAdapter(k.dataset.nshSid);
    for (const m of root.querySelectorAll('[data-nsp-buka="m"]')) nujPasang(m, kartuDari(m));
    if (fokus?.k) { const el = root.querySelector(`${fokus.sel ? `[data-nsh-sid="${CSS.escape(fokus.sel)}"] ` : ''}[data-nsh-in="${fokus.k}"]`); if (el) { el.focus(); try { if (fokus.a != null) el.setSelectionRange(fokus.a, fokus.a); } catch {} } }
    if (root.querySelector('[data-nsp-buka]')) muatMushaf();
  }
  async function nshSimpan(timpa) {
    if (!nsh?.data || nsh.simpan) return;
    const items = [];
    for (const x of nsh.rows.values()) {
      if (!nsh.dirty.has(x.id) && x.ada) continue;
      if (x.kosong) { items.push({ santri_id: x.id, kosong: true }); continue; }
      const hb = (m) => ({ [`${m}_hal`]: Math.floor(x[m[0]].L / 15), [`${m}_baris`]: x[m[0]].L % 15 });
      items.push({ santri_id: x.id, hadir: x.hadir, sakit: x.sakit, izin: x.izin, alfa: x.alfa, ...hb('tahsin'), ...hb('ziyadah'), ...hb('murajaah'),
        nilai_tahsin: x.nilai.t, nilai_ziyadah: x.nilai.z, nilai_murajaah: x.nilai.m, nilai_makhraj: x.mk, nilai_tajwid: x.tj, tahsin_teks: x.t.teks, ziyadah_surat: x.z.teks, murajaah_juz: x.m.teks, catatan: x.catatan });
    }
    if (!items.length) return;
    nsh.simpan = true; nsh.pesan = ''; nshRender();
    const tgl = nsh.tanggal;
    try {
      const h = await mutApi('saveSetoranHarian', [tgl, items, timpa ? { timpa: true } : {}]);
      if (!nsh || nsh.tanggal !== tgl) return;
      nsh.simpan = false;
      if (h && h.offline) { // tidak ada sinyal: tersimpan di antrean HP (nuris-offline.js), dikirim otomatis saat online
        for (const it of items) { const x = nsh.rows.get(it.santri_id); if (x) x.ada = !it.kosong; }
        nsh.dirty = new Set(); nsh.pesan = ''; nshRender();
        nshToast(`Tidak ada sinyal · setoran ${nshLabel(tgl)} disimpan di HP ini dan terkirim otomatis saat ada sinyal`); return;
      }
      if (h && h.perlu_konfirmasi) {
        const nm = h.perlu_konfirmasi;
        if (confirm(`Catatan pekan ini untuk ${nm.slice(0, 5).join(', ')}${nm.length > 5 ? ` dan ${nm.length - 5} santri lain` : ''} sudah ditulis lewat mode pekanan.\n\nJika dilanjutkan, catatan pekanan mereka diganti dengan rekap dari setoran harian. Lanjutkan?`)) return nshSimpan(true);
        nshRender(); return;
      }
      nsh.dirty = new Set(); window.__nspSetorUlang?.();
      await nshMuat(tgl);
      nsh.pesan = ''; nshToast(`Setoran ${nshLabel(tgl)} tersimpan · rekap Pekan ${h.periode.pekan} (${h.rentang}) diperbarui`);
    } catch (err) { if (nsh) { nsh.simpan = false; nsh.pesan = err.message; nshRender(); } }
  }
  // Antrean offline terkirim (nuris-offline.js): segarkan formulir harian bila tidak sedang diedit.
  addEventListener('nuris-offline-terkirim', () => { if (nsh && nsh.data && !nsh.dirty.size && !nsh.simpan) { window.__nspSetorUlang?.(); nshMuat(nsh.tanggal); } });
  function nshToast(t) {
    document.querySelector('.nsh-toast')?.remove();
    const el = document.createElement('div'); el.className = 'nsh-toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.append(el);
    setTimeout(() => el.remove(), 4000);
  }
  function nshGanti(tgl) {
    const hariIni = tglHariIni(); if (!tgl || tgl > hariIni) tgl = hariIni;
    if (tgl === nsh.tanggal) return;
    if (nsh.dirty.size && !confirm('Ada isian yang belum disimpan. Pindah tanggal dan buang perubahan?')) { nsh.sig = ''; nshRender(); return; }
    nsh.tanggal = tgl; nsh.data = null; nsh.rows = new Map(); nsh.dirty = new Set(); nshMuat(tgl);
  }
  document.addEventListener('click', (e) => {
    const root = e.target.closest?.('.nsh-root'); if (!root || !nsh) return;
    const b = e.target.closest('button'); if (!b) return;
    const kartu = b.closest('[data-nsh-sid]'), x = kartu && nsh.rows.get(kartu.dataset.nshSid);
    if (b.dataset.nshSt && x) {
      const k = b.dataset.k, v = Math.max(0, Math.min(20, (Number(x[k]) || 0) + Number(b.dataset.nshSt)));
      x[k] = String(v); x.kosong = false;
      // Sakit/izin/alfa bertambah → hadir berkurang agar jumlahnya tetap sama dengan pertemuan hari itu.
      if (k !== 'hadir' && +b.dataset.nshSt > 0) { const tot = ['hadir', 'sakit', 'izin', 'alfa'].reduce((t, q) => t + (Number(x[q]) || 0), 0); if (tot > x.pertemuan && Number(x.hadir) > 0) x.hadir = String(Number(x.hadir) - 1); }
      nsh.dirty.add(x.id); nshRender(); return;
    }
    const a = b.dataset.nsh;
    if (a === 'kosong' && x) { x.kosong = true; nsh.dirty.add(x.id); nshRender(); }
    else if (a === 'mundur') nshGanti(nshGeser(nsh.tanggal, -1));
    else if (a === 'maju') nshGanti(nshGeser(nsh.tanggal, 1));
    else if (a === 'hariini') nshGanti(tglHariIni());
    else if (a === 'ulang') nshMuat(nsh.tanggal);
    else if (a === 'simpan') nshSimpan(false);
  });
  document.addEventListener('input', (e) => {
    const el = e.target; if (!nsh || !el.closest?.('.nsh-root') || !el.dataset.nshIn) return;
    const k = el.dataset.nshIn;
    if (k === 'cari') { nsh.q = el.value; nshRender(); return; }
    if (k === 'tanggal') return;
    const kartu = el.closest('[data-nsh-sid]'), x = kartu && nsh.rows.get(kartu.dataset.nshSid); if (!x) return;
    x[k] = k === 'catatan' ? el.value : el.value.replace(/\D/g, '').slice(0, 2); x.kosong = false; nsh.dirty.add(x.id); nshRender();
  });
  document.addEventListener('change', (e) => { if (nsh && e.target.dataset?.nshIn === 'tanggal' && e.target.closest('.nsh-root')) nshGanti(e.target.value); });
  addEventListener('beforeunload', (e) => { if (nshMode() === 'harian' && nsh?.dirty.size) { e.preventDefault(); e.returnValue = ''; } });
  /** Halaman Setor dalam mode harian: sembunyikan formulir pekanan React, tampilkan formulir harian. */
  function setorHarian() {
    if (APP !== 'mutabaah') return;
    // Halaman Setor dikenali dari pemilih "Tahun" (hanya ada di Setor; "Bulan" juga ada di Santri & Halaqah musyrif).
    const sel = document.querySelector('select[aria-label="Tahun"]');
    const panel = sel?.closest('.space-y-4');
    for (const h of document.querySelectorAll('h1')) {
      if (h.dataset.npSalin) continue;
      const salinan = h.nextElementSibling?.dataset?.npSalin ? h.nextElementSibling : null;
      if (h.textContent.trim() === 'Setoran pekanan') salinTeks(h, nshMode() === 'harian' && panel ? 'Setoran harian' : null);
      else if (salinan && salinan.textContent === 'Setoran harian') salinTeks(h, null); // pindah halaman → judul asli kembali
    }
    if (nshMode() !== 'harian' || !panel) {
      const r = document.querySelector('.nsh-root');
      if (r && (!panel || nshMode() !== 'harian')) { r.remove(); document.querySelector('.nsh-asli')?.classList.remove('nsh-asli'); if (!panel) nsh = null; }
      return;
    }
    panel.classList.add('nsh-asli');
    let root = panel.previousElementSibling?.classList?.contains('nsh-root') ? panel.previousElementSibling : null;
    if (!root) { root = document.createElement('div'); root.className = 'nsh-root'; panel.before(root); if (nsh) nsh.sig = ''; }
    if (!nsh) { nsh = { tanggal: tglHariIni(), data: null, rows: new Map(), dirty: new Set(), muat: false, simpan: false, pesan: '', sig: '', q: '', mulai: Date.now() }; setTimeout(jadwal, 1600); }
    // Pimpinan/koordinator: santri mengikuti halaqah yang dipilih (argumen getSetoranFormData terakhir dari formulir pekanan).
    const hk = nshHk();
    if (!nsh.muat && !nsh.pesan && ((!nsh.data && !nsh.perluHq) || nsh.hk !== hk) && (window.__nspSetorArgs || Date.now() - nsh.mulai > 1500)) nshMuat(nsh.tanggal);
    else nshRender();
  }
  /* ---------- Mutabaah › Kelola: ubah nama musyrif/ah (7 Des 2026) ----------
     Tombol "Ubah nama" di samping "Hapus" pada daftar Musyrif/ah (khusus pimpinan; server tetap memeriksa peran).
     Nama di akun, halaqah, santri binaan, dan riwayat ikut diganti oleh server dalam satu transaksi. */
  function kelolaNama() {
    if (APP !== 'mutabaah') return;
    for (const b of document.querySelectorAll('button')) {
      if (b.dataset.knSkip || (b.textContent || '').trim() !== 'Hapus') continue;
      const row = b.parentElement, info = row?.querySelector('p.truncate.text-\\[12px\\]'), nm = row?.querySelector('p.truncate.font-semibold');
      const m = /^@(\S+) · \d+ halaqah · \d+ santri/.exec(info?.textContent || '');
      if (!m || !nm) { b.dataset.knSkip = '1'; continue; }
      if (b.previousElementSibling?.dataset?.knUbah) { b.previousElementSibling.dataset.knUbah = m[1]; b.previousElementSibling.dataset.knNama = nm.textContent.trim(); continue; }
      const u = document.createElement('button'); u.type = 'button'; u.className = 'kn-ubah'; u.dataset.knUbah = m[1]; u.dataset.knNama = nm.textContent.trim();
      u.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg><span>Ubah nama</span>';
      b.before(u);
    }
  }
  let kn = null;
  function knTutup() { document.querySelector('.kn-root')?.remove(); document.documentElement.classList.remove('nsp-kunci'); kn = null; }
  function knRender() {
    const root = document.querySelector('.kn-root'); if (!root || !kn) return;
    const foot = root.querySelector('.nsp-foot'), body = root.querySelector('.nsp-body');
    if (kn.hasil) {
      const h = kn.hasil, n = (k) => Number(h[k]) || 0;
      body.innerHTML = `<p class="kn-ok">Nama berhasil diganti:<br><b>${esc(h.lama)}</b> → <b>${esc(h.baru)}</b></p><ul class="kn-ringkas"><li>${n('santri')} santri binaan · ${n('halaqah')} halaqah</li><li>${n('setoran')} setoran · ${n('histori')} riwayat keanggotaan</li><li>${n('ujian_semester')} ujian · ${n('sertifikasi')} sertifikasi · ${n('arbain')} hadis arbain · ${n('tajwid')} penilaian tajwid</li></ul><p class="kn-ket">Musyrif/ah yang sedang login tetap bisa bekerja; namanya diperbarui dalam ±1 menit.</p>`;
      foot.innerHTML = '<div class="nsp-btns"><button type="button" class="pri" data-kn="tutup">Selesai</button></div>';
      return;
    }
    const sama = kn.baru.replace(/\s+/g, ' ').trim() === kn.lama, pendek = kn.baru.replace(/\s+/g, ' ').trim().length < 4;
    body.innerHTML = `<label class="kn-f"><span>Nama baru</span><input type="text" data-kn="baru" maxlength="120" autocomplete="off" value="${esc(kn.baru)}" placeholder="mis. Ust. Ahmad Fauzi, Lc."></label>
      <p class="kn-ket">Nama ikut diganti di akun, daftar halaqah, santri binaan, dan seluruh riwayat (setoran, ujian, sertifikasi, hadis arbain, penilaian tajwid, halaqah musyrif, wali kamar rapor). Username dan password tidak berubah.</p>${kn.pesan ? `<p class="nsp-warn">${esc(kn.pesan)}</p>` : ''}`;
    foot.innerHTML = `<div class="nsp-btns"><button type="button" data-kn="tutup">Batal</button><button type="button" class="pri" data-kn="simpan"${kn.simpan || sama || pendek ? ' disabled' : ''}>${kn.simpan ? 'Menyimpan…' : 'Simpan nama'}</button></div>`;
    const inp = body.querySelector('input'); if (inp && !kn.fokus) { kn.fokus = true; inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }
  function knPerbaruiReact(btn, username, baru) {
    // Perbarui daftar di halaman Kelola tanpa memuat ulang (state React {musyrif: [...]}).
    for (let f = fiberDari(btn.closest('.divide-y') || btn); f; f = f.return) {
      if (typeof f.type !== 'function') continue;
      for (let h = f.memoizedState; h; h = h.next) {
        const v = st(h);
        if (v && typeof v === 'object' && Array.isArray(v.musyrif) && Array.isArray(v.menunggu) && h.queue?.dispatch) {
          h.queue.dispatch({ ...v, musyrif: v.musyrif.map((m) => (m.username === username ? { ...m, nama: baru, musyrif_master: baru } : m)) }); return;
        }
      }
    }
  }
  document.addEventListener('click', (e) => {
    const ub = e.target.closest?.('[data-kn-ubah]');
    if (ub) {
      kn = { username: ub.dataset.knUbah, lama: ub.dataset.knNama, baru: ub.dataset.knNama, simpan: false, pesan: '', hasil: null, btn: ub };
      const root = document.createElement('div'); root.className = 'kn-root nsp-root';
      root.innerHTML = `<div class="nsp-scrim" data-kn="tutup"></div><section class="nsp-sheet kn-sheet" role="dialog" aria-modal="true" aria-label="Ubah nama musyrif/ah"><header class="nsp-head"><div class="nsp-grip"></div><h2>Ubah nama musyrif/ah</h2><p>${esc(kn.lama)} · @${esc(kn.username)}</p></header><div class="nsp-body"></div><footer class="nsp-foot"></footer></section>`;
      document.body.append(root); document.documentElement.classList.add('nsp-kunci'); knRender(); return;
    }
    const b = e.target.closest?.('[data-kn]'); if (!b || !kn || !b.closest('.kn-root')) return;
    if (b.dataset.kn === 'tutup') return knTutup();
    if (b.dataset.kn === 'simpan' && !kn.simpan) {
      const baru = kn.baru.replace(/\s+/g, ' ').trim(), un = kn.username, btn = kn.btn;
      kn.simpan = true; kn.pesan = ''; knRender();
      mutApi('ubahNamaMusyrif', [un, baru]).then((h) => {
        knPerbaruiReact(btn, un, h.baru || baru);
        if (kn && kn.username === un) { kn.simpan = false; kn.hasil = h; knRender(); }
      }).catch((err) => { if (kn) { kn.simpan = false; kn.pesan = err.message; knRender(); } });
    }
  });
  document.addEventListener('input', (e) => { if (kn && e.target.dataset?.kn === 'baru') { kn.baru = e.target.value; const s = document.querySelector('.kn-root [data-kn="simpan"]'); if (s) { const v = kn.baru.replace(/\s+/g, ' ').trim(); s.disabled = kn.simpan || v === kn.lama || v.length < 4; } } });
  document.addEventListener('keydown', (e) => {
    if (!kn) return;
    if (e.key === 'Escape') knTutup();
    if (e.key === 'Enter' && e.target.dataset?.kn === 'baru') document.querySelector('.kn-root [data-kn="simpan"]:not(:disabled)')?.click();
  });
  /* ---------- Nama halaqah ringkas di tampilan (7 Des 2026) ----------
     Halaqah SMP Ikhwan kelas 7 masih bernama panjang ("HALAQAH • Grade B • Iqra 5–6"). Di layar cukup "HALAQAH n";
     data asli (nama & kunci halaqah di database) tidak diubah. Urutan nomor mengikuti urutan daftar halaqah. */
  const HQ_RINGKAS = [
    ['HALAQAH • Al Fatih 5 & 6', 'HALAQAH 1'],
    ['HALAQAH • Al Fatih 7 & *', 'HALAQAH 2'],
    ['HALAQAH • Grade A • Tahsin • Al Fatih 11', 'HALAQAH 3'],
    ['HALAQAH • Grade B • Iqra 5–6', 'HALAQAH 4'],
    ['HALAQAH • Grade C • Iqra 1–4', 'HALAQAH 5'],
  ];
  const HQ_NORM = (t) => t.replace(/[\u2013\u2014-]/g, '-').replace(/\s+/g, ' ').toLowerCase();
  const HQ_RE = new RegExp(HQ_RINGKAS.map(([a]) => HQ_NORM(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/-/g, '[\\u2013\\u2014-]').replace(/ /g, '\\s+')).join('|'), 'gi');
  const HQ_MAP = new Map(HQ_RINGKAS.map(([a, b]) => [HQ_NORM(a), b]));
  const hqRingkas = (t) => t.replace(HQ_RE, (m) => HQ_MAP.get(HQ_NORM(m)) || m);
  function namaHalaqah() {
    if (!document.body) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue && n.nodeValue.indexOf('•') >= 0 && /halaqah/i.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
    const ubah = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) { const b = hqRingkas(n.nodeValue); if (b !== n.nodeValue) ubah.push([n, b]); }
    for (const [n, b] of ubah) n.nodeValue = b;
    for (const el of document.querySelectorAll('[title*="•"]')) { const b = hqRingkas(el.title); if (b !== el.title) el.title = b; }
  }
  /* ---------- Pilihan unit: SMP Ikhwan/Akhwat (semua) di atas pemisah Reguler/Tahfidz (7 Des 2026) ----------
     Server memisah unit SMP yang punya kelas tahfidz menjadi "… Reguler" & "… Tahfidz" di daftar halaqah; opsi "(semua)"
     memakai cakupan "g:<unit>" (unit mengandung teks itu) sehingga mencakup keduanya. */
  function unitSemua() {
    if (APP !== 'mutabaah') return;
    for (const sel of document.querySelectorAll('select[aria-label="Unit"]')) {
      const grp = [...sel.querySelectorAll('optgroup')].find((g) => g.label === 'Per unit'); if (!grp) continue;
      for (const o of [...grp.querySelectorAll('option')]) {
        const m = /^(.+?) (Reguler|Tahfidz)$/.exec(o.value); if (!m || o.dataset.nuSemua) continue;
        const v = 'g:' + m[1];
        if (sel.querySelector(`option[value="${CSS.escape(v)}"]`)) continue;
        const n = document.createElement('option'); n.value = v; n.textContent = m[1] + ' (semua)'; n.dataset.nuSemua = '1';
        o.before(n);
      }
    }
  }
  /* ---------- Mutabaah › Setor pekanan: santri yang belum diisi tidak lagi tertinggal diam-diam (8 Des 2026) ----------
     Formulir asli hanya menyimpan kartu yang diubah; santri yang tidak disentuh (mis. hadir penuh tanpa setoran) tidak
     tersimpan sehingga kehadirannya hilang. Saat "Simpan pekan" ditekan dan masih ada santri kosong, pengampu diminta
     memilih: simpan semua (yang kosong = hadir penuh), simpan yang terisi saja, atau kembali mengisi. Juga: peringatan
     bila halaman ditutup padahal ada isian yang belum disimpan. */
  const SV_FIELDS = ['hadir', 'sakit', 'izin', 'alfa', 'tahsin_hal', 'tahsin_baris', 'ziyadah_hal', 'ziyadah_baris', 'murajaah_hal', 'murajaah_baris', 'nilai_tahsin', 'nilai_ziyadah', 'nilai_murajaah', 'ziyadah_surat', 'murajaah_juz', 'catatan'];
  function setorRows(el) {
    for (let f = fiberDari(el); f; f = f.return) {
      if (typeof f.type !== 'function') continue;
      let rowsH = null, data = null;
      for (let h = f.memoizedState; h; h = h.next) {
        const v = st(h);
        if (!rowsH && Array.isArray(v) && v.length && v[0] && 'santri_id' in v[0] && '_dirty' in v[0] && h.queue?.dispatch) rowsH = h;
        if (!data && v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.rows) && 'hari_pekan' in v) data = v;
      }
      if (rowsH) return { h: rowsH, rows: st(rowsH), hari: data?.hari_pekan || 7 };
    }
    return null;
  }
  const svKosong = (r) => !r.ada && !r._dirty && SV_FIELDS.every((k) => !String(r[k] ?? '').trim());
  let svLewat = false;
  document.addEventListener('click', (e) => {
    if (APP !== 'mutabaah' || svLewat) return;
    const b = e.target.closest?.('button'); if (!b || !/^\s*Simpan pekan \d/.test(b.textContent || '') || b.disabled) return;
    const S = setorRows(b); if (!S) return;
    const kosong = S.rows.filter(svKosong); if (!kosong.length) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    svDialog(b, S, kosong);
  }, true);
  function svKlik(b) { svLewat = true; try { b.click(); } finally { svLewat = false; } }
  function svDialog(btn, S, kosong) {
    document.querySelector('.sv-root')?.remove();
    const nama = kosong.map((r) => r.nama), daftar = nama.slice(0, 8).map((n) => `<li>${esc(n)}</li>`).join('') + (nama.length > 8 ? `<li>dan ${nama.length - 8} santri lain</li>` : '');
    const root = document.createElement('div'); root.className = 'sv-root nsp-root';
    root.innerHTML = `<div class="nsp-scrim" data-sv="batal"></div><section class="nsp-sheet sv-sheet" role="dialog" aria-modal="true" aria-label="Santri belum diisi">
      <header class="nsp-head"><div class="nsp-grip"></div><h2>${kosong.length} santri belum diisi</h2><p>Kartu ini belum diubah, sehingga tidak ikut tersimpan bila dibiarkan.</p></header>
      <div class="nsp-body"><ul class="sv-list">${daftar}</ul><p class="kn-ket">Pilih <b>Simpan semua</b> bila mereka hadir penuh pekan ini (hadir ${S.hari} pertemuan, setoran 0). Kehadiran tetap bisa diubah lalu disimpan lagi.</p></div>
      <footer class="nsp-foot"><div class="sv-btns"><button type="button" class="pri" data-sv="semua">Simpan semua (hadir ${S.hari})</button><button type="button" data-sv="terisi">Simpan yang terisi saja</button><button type="button" data-sv="batal">Kembali mengisi</button></div></footer></section>`;
    document.body.append(root); document.documentElement.classList.add('nsp-kunci');
    const tutup = () => { root.remove(); document.documentElement.classList.remove('nsp-kunci'); };
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-sv]')?.dataset.sv; if (!a) return;
      tutup();
      if (a === 'batal') { const k = [...document.querySelectorAll('p.font-bold, p.font-semibold')].find((p) => p.textContent.trim() === kosong[0].nama); k?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (a === 'terisi') return svKlik(btn);
      const ids = new Set(kosong.map((r) => r.santri_id));
      S.h.queue.dispatch((rs) => rs.map((r) => (ids.has(r.santri_id) && svKosong(r) ? { ...r, hadir: String(S.hari), _dirty: true } : r)));
      setTimeout(() => { const b2 = [...document.querySelectorAll('button')].find((x) => /^\s*Simpan pekan \d/.test(x.textContent || '')); if (b2) svKlik(b2); }, 120);
    });
  }
  addEventListener('beforeunload', (e) => {
    if (APP !== 'mutabaah') return;
    const b = [...document.querySelectorAll('button')].find((x) => /^\s*Simpan pekan \d/.test(x.textContent || ''));
    const S = b && setorRows(b);
    if (S && S.rows.some((r) => r._dirty)) { e.preventDefault(); e.returnValue = ''; }
  });
  /* ---------- Mutabaah › Hadis Arbain: jangan buang hafalan yang belum disimpan (14 Des 2026) ----------
     Dialog "Isi hafalan" dulu bisa tertutup tanpa peringatan (ketuk area gelap, X, Esc) dan semua hadis yang sudah ditandai
     hilang (kasus Ust. Hisom). Sekarang: bila ada "N hadis berubah", menutup dialog = Simpan otomatis; tombol Batal bertanya dulu. */
  const hadisDlg = () => {
    if (APP !== 'mutabaah') return null;
    for (const d of document.querySelectorAll('[role="dialog"]')) {
      const m = /(\d+)\s+hadis berubah/.exec(d.textContent || '');
      if (!m || !Number(m[1])) continue;
      const simpan = [...d.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Simpan' && !b.disabled);
      if (simpan) return { d, simpan, n: Number(m[1]) };
    }
    return null;
  };
  const kabar = (t) => {
    let el = document.getElementById('nsh-kabar');
    if (!el) { el = document.createElement('div'); el.id = 'nsh-kabar'; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translateX(-50%);z-index:2147483000;background:#0d4a28;color:#fff;padding:10px 16px;border-radius:14px;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:88vw;text-align:center'; document.body.append(el); }
    el.textContent = t; el.hidden = false; clearTimeout(kabar.t); kabar.t = setTimeout(() => (el.hidden = true), 3200);
  };
  const simpanHadisOtomatis = (h, ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); h.simpan.click(); kabar(`${h.n} hadis berubah — disimpan otomatis.`); };
  window.addEventListener('pointerdown', (ev) => { const h = hadisDlg(); if (h && !h.d.contains(ev.target)) simpanHadisOtomatis(h, ev); }, true);
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { const h = hadisDlg(); if (h) simpanHadisOtomatis(h, ev); } }, true);
  window.addEventListener('click', (ev) => {
    const h = hadisDlg(), b = ev.target.closest && ev.target.closest('button'); if (!h || !b || !h.d.contains(b)) return;
    if (b.getAttribute('aria-label') === 'Tutup') simpanHadisOtomatis(h, ev);
    else if (b.textContent.trim() === 'Batal' && !confirm(`${h.n} hadis sudah ditandai tetapi belum disimpan. Buang perubahan ini?\n\nOK = buang, Batal = simpan.`)) simpanHadisOtomatis(h, ev);
  }, true);

  /* ---------- Mutabaah › Hadis Arbain: nilai per hadis A/B+/B/C (8 Des 2026) ----------
     Setelah nomor hadis diketuk di dialog "Isi hafalan", muncul pilihan nilai untuk hadis itu. Hadis yang sudah tersimpan
     langsung disimpan nilainya; hadis yang baru ditandai ikut terkirim saat "Simpan" (lewat penyadap fetch di nuris-glass).
     Hadis hafal tanpa nilai = B+ (standar server). Rapor Pesantren memakai rata-rata nilai ini. */
  const NH_HURUF = ['A', 'B+', 'B', 'C'];
  const nhHuruf = (v) => { if (v == null || v === '') return ''; const n = Number(v); return n >= 90 ? 'A' : n >= 80 ? 'B+' : n >= 70 ? 'B' : 'C'; };
  window.__nhNilai = window.__nhNilai || {};
  function nhSantri(el) {
    for (let f = fiberDari(el); f; f = f.return) { const p = f.memoizedProps; if (p && p.santri && p.santri.hadis && p.santri.id) return p.santri; }
    return null;
  }
  function nilaiHadis() {
    if (APP !== 'mutabaah') return;
    const ket = [...document.querySelectorAll('p')].find((p) => p.textContent.startsWith('Ketuk nomor untuk mengubah'));
    const grid = ket?.nextElementSibling, info = grid?.nextElementSibling;
    if (!grid || !info) return;
    const s = nhSantri(grid.querySelector('button') || grid); if (!s) return;
    const m = /^Hadis (\d+) ·/.exec(info.textContent.trim());
    let box = info.nextElementSibling?.classList?.contains('nh-nilai') ? info.nextElementSibling : null;
    if (!m) { box?.remove(); return; }
    const n = Number(m[1]), stat = /— hafal$/.test(info.textContent.trim()) ? 'hafal' : /perlu diulang$/.test(info.textContent.trim()) ? 'mengulang' : '';
    const pend = window.__nhNilai[s.id]?.[n], tersimpan = s.hadis[n] || null;
    const kini = pend || nhHuruf(tersimpan?.nilai) || (stat === 'hafal' ? 'B+' : '');
    const sig = [s.id, n, stat, kini, pend ? 1 : 0, nhSimpan ? 1 : 0].join('|');
    if (box && box.dataset.sig === sig) return;
    if (!box) { box = document.createElement('div'); box.className = 'nh-nilai'; info.after(box); }
    box.dataset.sig = sig; box.dataset.n = n; box.dataset.s = s.id;
    box.innerHTML = stat === 'hafal'
      ? `<span>Nilai hadis ${n}</span><div class="nh-pil" role="radiogroup" aria-label="Nilai hadis ${n}">${NH_HURUF.map((h) => `<button type="button" role="radio" aria-checked="${kini === h}" data-nh="${h}">${h}</button>`).join('')}</div>${nhSimpan ? '<small>Menyimpan…</small>' : pend ? '<small>Ikut tersimpan saat menekan Simpan</small>' : !nhHuruf(tersimpan?.nilai) ? '<small>Belum dinilai: dipakai B+</small>' : ''}`
      : `<span class="nh-redup">Nilai dapat dipilih setelah hadis ${n} ditandai hafal.</span>`;
  }
  let nhSimpan = false;
  // Teks info React berubah tanpa menambah elemen (MutationObserver tidak terpicu) → periksa ulang setelah ketukan.
  document.addEventListener('click', () => { if (APP === 'mutabaah') setTimeout(nilaiHadis, 40); }, true);
  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-nh]'); if (!b) return;
    const box = b.closest('.nh-nilai'); const n = Number(box.dataset.n), sid = box.dataset.s, h = b.dataset.nh;
    const s = nhSantri(box.previousElementSibling?.previousElementSibling?.querySelector('button') || box); if (!s || s.id !== sid) return;
    const tersimpan = s.hadis[n];
    if (tersimpan && tersimpan.status === 'hafal') {
      // Hadis sudah tersimpan sebagai hafal → nilai langsung disimpan.
      if (nhSimpan) return; nhSimpan = true; jadwal();
      try {
        await mutApi('saveArbain', [sid, [{ nomor: n, status: 'hafal', tanggal: tersimpan.tanggal || tglHariIni(), nilai: h, catatan: tersimpan.catatan || '' }]]);
        tersimpan.nilai = { A: 95, 'B+': 85, B: 75, C: 65 }[h];
        if (window.__nhNilai[sid]) delete window.__nhNilai[sid][n];
        nshToast(`Nilai hadis ${n}: ${h} tersimpan`);
      } catch (err) { nshToast('Gagal menyimpan nilai: ' + err.message); }
      nhSimpan = false; jadwal(); return;
    }
    (window.__nhNilai[sid] ||= {})[n] = h; jadwal();
  });
  /* ---------- Mutabaah › Mushaf (19 Des 2026) ----------
     Tab bawah "Ujian" diganti "Mushaf" (modul /mutabaah/nuris-mushaf.js, dimuat saat pertama dibuka); "Ujian" pindah ke
     laci Lainnya (memanggil tombol Ujian asli yang disembunyikan, jadi rute & hitungannya tetap). Di komputer, Mushaf
     ditambahkan di menu samping. Pengaturan Analisis tajwid (HisnLabs) pindah ke laci Lainnya; bawaannya MATI sehingga
     Ikuti Bacaan hanya mengikuti bacaan (tilawah). */
  const NMF_V = '20261219a';
  const NMF_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-[22px]"><path d="M12 6.5C10.3 5 7.9 4.4 4 4.5v13c3.9-.1 6.3.5 8 2 1.7-1.5 4.1-2.1 8-2v-13c-3.9-.1-6.3.5-8 2Z"/><path d="M12 6.5v13"/></svg>';
  const NMF_UJ = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 12l2 2 4-4"/></svg>';
  if (APP === 'mutabaah') {
    try { if (!localStorage.getItem('nik-tajwid-v2')) { localStorage.removeItem('nik-tajwid'); localStorage.setItem('nik-tajwid-v2', '1'); } } catch {}
    const g = document.createElement('style'); g.id = 'nmf-shell';
    g.textContent = `.nik .nik-baris:has(>[data-nik="tj-on"]),.nik .nik-baris:has(>[data-nik="tj-on"])+.nik-ket,.nik [data-nik="tj-off"]{display:none!important}
div.rounded-t-3xl > [data-nmf-laci]{margin-top:12px}[data-nmf-laci]{margin:0 0 12px;display:grid;gap:8px}[data-nmf-laci] .nmf-l-b{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border-radius:14px;border:1px solid #e3e9e5;background:#fff;color:#14261c;font:inherit;font-weight:700;text-align:left;cursor:pointer}
[data-nmf-laci] .nmf-l-b small{display:block;font-weight:500;color:#5d6f64;font-size:12px}[data-nmf-laci] .nmf-l-b .t{flex:1}
[data-nmf-laci] .nmf-sw{width:42px;height:24px;border-radius:999px;background:#c9d3cd;position:relative;flex:none;transition:background .2s}[data-nmf-laci] .nmf-sw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}
[data-nmf-laci] [aria-checked=true] .nmf-sw{background:#158743}[data-nmf-laci] [aria-checked=true] .nmf-sw::after{transform:translateX(18px)}
[data-nmf-laci].gelap .nmf-l-b{background:#ffffff10;border-color:#ffffff22;color:#e6efe9}[data-nmf-laci].gelap .nmf-l-b small{color:#a9cbb4}
html.dark [data-nmf-laci] .nmf-l-b,html[data-nuris-theme=dark] [data-nmf-laci] .nmf-l-b{background:#16241c;border-color:#2b3a31;color:#e6efe9}
div.fixed.inset-0.z-40 > div.rounded-t-3xl{box-sizing:border-box;max-height:calc(100dvh - env(safe-area-inset-top,0px) - 10px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.nuj-peta .nuj-juz.uji{background:#e3edf9;border-color:#8fb4e3;color:#1d5fa8}
.vh-list{list-style:none;margin:10px 0 0;padding:0}.vh-list li{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eef2ef;flex-wrap:wrap}
.vh-list li>label{flex:1;min-width:0;display:flex;align-items:center;gap:10px;cursor:pointer}.vh-list input[type=checkbox]{width:22px;height:22px;accent-color:#1d5fa8;flex:none}
.vh-list b{display:block;font-size:14px;line-height:1.3}.vh-list small{color:#5d6b63;font-size:12.5px}
.vh-list li>button{min-height:40px;padding:0 14px;border:1px solid #dfe7e2;border-radius:12px;background:#fff;color:#1d5fa8;font:inherit;font-weight:700}
.vh-list small{display:block}.vh-list small.vh-kurang{color:#b45309;font-weight:600}
.vh-juz{order:3;width:100%;padding:4px 0 6px}.vh-juz p{margin:0 0 8px;font-size:12.5px;color:#5d6b63}.vh-juz p .s{display:inline;font-size:inherit;color:#158743}.vh-juz p .u{display:inline;font-size:inherit;color:#1d5fa8}.vh-juz>div{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.vh-juz>div button{min-height:40px;border:1px solid #dfe7e2;border-radius:10px;background:#fff;color:#14261c;font:inherit;font-weight:700}.vh-juz>div button.s{background:#158743;border-color:#158743;color:#fff}.vh-juz>div button.u{background:#1d5fa8;border-color:#1d5fa8;color:#fff}
.vh-juz-simpan{width:100%;min-height:44px;margin-top:10px;border:0;border-radius:12px;background:#1d5fa8;color:#fff;font:inherit;font-weight:700}
.vh-isi{order:2;display:flex;gap:8px;width:100%;padding-left:32px}.vh-isi{box-sizing:border-box}.vh-isi label{flex:1;min-width:0;font-size:12px;color:#5d6b63}.vh-isi input{box-sizing:border-box;width:100%;min-height:42px;border:1px solid #cfdad3;border-radius:10px;padding:0 10px;font-size:16px;color:#14261c;background:#fff}
.vh-root .kn-f select{width:100%;min-height:44px;border:1px solid #cfdad3;border-radius:12px;padding:0 10px;font-size:16px;background:#fff;color:#14261c}`;
    document.head.append(g);
  }
  let nmfJanji = null, nmfTerbuka = false, nmfCurrent = null;
  function nmfMuat() {
    return nmfJanji ??= new Promise((ok, no) => {
      if (window.NurisMushaf) return ok(window.NurisMushaf);
      const s = document.createElement('script'); s.src = '/mutabaah/nuris-mushaf.js?v=' + NMF_V;
      s.onload = () => (window.NurisMushaf ? ok(window.NurisMushaf) : no(new Error('Mushaf gagal dimuat')));
      s.onerror = () => { nmfJanji = null; no(new Error('Mushaf gagal dimuat. Periksa koneksi lalu coba lagi.')); };
      document.head.append(s);
    });
  }
  const nmfApi = () => ({ SURAT, AWAL_JUZ, NILAI_H, idxAyat, juzAyat, parseSeg, teksSeg, barisDari, rentangSeg, teksHB, lanjutAyat, tglHariIni, mutApi,
    mushaf: () => MUSHAF, muatMushaf, ikutiSiapkan, ikutiAmbil });
  function nmfTandaiTab(on) {
    const tabs = [...document.querySelectorAll('[data-nmf-tab]')];
    if (on) {
      const asli = [...document.querySelectorAll('nav button[aria-current="page"], aside button[aria-current="page"]')].filter((b) => !b.hasAttribute('data-nmf-tab'));
      if (asli.length) nmfCurrent = asli;
      for (const b of asli) b.removeAttribute('aria-current');
      tabs.forEach((b) => b.setAttribute('aria-current', 'page'));
    } else {
      tabs.forEach((b) => b.removeAttribute('aria-current'));
      (nmfCurrent || []).forEach((b) => { if (b.isConnected && !document.querySelector('nav button[aria-current="page"]:not([data-nmf-tab])')) b.setAttribute('aria-current', 'page'); });
      nmfCurrent = null;
    }
  }
  async function nmfBuka() {
    tutupLaci();
    try { const M = await nmfMuat(); await M.buka(nmfApi()); nmfTerbuka = true; document.documentElement.dataset.nmfBuka = ''; nmfTandaiTab(true); }
    catch (e) { nshToast(e.message || 'Mushaf gagal dimuat.'); }
  }
  function nmfTutup() { if (!nmfTerbuka) return; window.NurisMushaf?.tutup(); nmfTerbuka = false; delete document.documentElement.dataset.nmfBuka; nmfTandaiTab(false); }
  const nmfTombolUjian = () => [...document.querySelectorAll('nav button')].find((b) => !b.hasAttribute('data-nmf-tab') && (b.dataset.nmfAsli === 'ujian' || /(^|\d)\s*Ujian\s*$/.test(b.textContent || '')) && b.closest('nav')?.matches('.fixed.bottom-0, [data-nuris-glass="mobile"]'));
  function nmfNav() {
    if (APP !== 'mutabaah') return;
    // Tab bawah (HP)
    const uj = nmfTombolUjian();
    if (uj) {
      if (uj.dataset.nmfAsli !== 'ujian') { uj.dataset.nmfAsli = 'ujian'; uj.style.display = 'none'; uj.setAttribute('aria-hidden', 'true'); uj.tabIndex = -1; }
      if (uj.style.display !== 'none') uj.style.display = 'none';
      let t = uj.parentElement.querySelector(':scope > [data-nmf-tab]');
      if (!t) {
        t = document.createElement('button'); t.type = 'button'; t.dataset.nmfTab = 'bawah';
        t.innerHTML = `<span class="relative">${NMF_IC}</span>Mushaf`; uj.before(t);
      }
      const kls = String(uj.className).replace(/\btext-leaf-deep\b/, 'text-muted');
      if (t.className !== kls) t.className = kls;
      if (nmfTerbuka && t.getAttribute('aria-current') !== 'page') nmfTandaiTab(true);
    }
    // Menu samping (komputer): Mushaf di atas Ujian
    const ujS = [...document.querySelectorAll('aside.kufi-pattern nav button')].find((b) => !b.hasAttribute('data-nmf-tab') && /Ujian/.test(b.textContent || '') && !b.closest('[data-nuris-pindah-list], [data-nsh-menu], [data-nmf-laci]'));
    if (ujS && !ujS.parentElement.querySelector(':scope > [data-nmf-tab="samping"]')) {
      const t = document.createElement('button'); t.type = 'button'; t.dataset.nmfTab = 'samping'; t.className = String(ujS.className).replace(/\bbg-white\b|\btext-pine\b/g, '');
      t.innerHTML = `${NMF_IC}<span>Mushaf</span>`; ujS.before(t);
    }
    // Laci "Lainnya" (HP): Ujian + saklar Analisis tajwid. Menu samping: saklar saja.
    const isi = (tema, denganUjian) => {
      let aktif = false; try { aktif = localStorage.getItem('nik-tajwid') === '1'; } catch {}
      return `<div data-nmf-laci class="${tema}">${denganUjian ? `<button type="button" class="nmf-l-b" data-nmf-ujian>${NMF_UJ}<span class="t">Ujian<small>Ujian semester tahfidz</small></span></button>` : ''}
        <button type="button" class="nmf-l-b" role="switch" aria-checked="${aktif}" data-nmf-tajwid><span class="t">Analisis tajwid (HisnLabs)<small>${aktif ? 'Nyala: perkiraan kesalahan tajwid + saran nilai saat Ikuti Bacaan (unduhan ± 60 MB).' : 'Mati: Ikuti Bacaan hanya mengikuti bacaan (tilawah).'}</small></span><span class="nmf-sw" aria-hidden="true"></span></button></div>`;
    };
    const taruh = (host, tema, uj) => {
      if (!host) return;
      const h = isi(tema, uj); let box = host.querySelector(':scope > [data-nmf-laci]');
      if (box && box.dataset.sig === h) return;
      const tmp = document.createElement('div'); tmp.innerHTML = h; const baru = tmp.firstElementChild; baru.dataset.sig = h;
      const ref = host.querySelector(':scope > [data-nsh-menu]') || host.querySelector(':scope > [data-nuris-pindah-list]');
      if (box) box.replaceWith(baru); else if (ref) ref.before(baru); else host.append(baru);
    };
    const laci = document.querySelector(SHEET + ' > div.rounded-t-3xl');
    taruh(laci, 'terang', !ubinUjian(laci));
    taruh(document.querySelector('aside.kufi-pattern > nav'), 'gelap', false);
  }
  /** Ubin "Ujian" di laci Lainnya, salinan bentuk ubin lain (mis. Akun) supaya kotaknya sama. Mengembalikan true bila terpasang. */
  function ubinUjian(host) {
    if (!host) return false;
    if (host.querySelector('[data-nmf-ubin]')) return true;
    const ubin = [...host.querySelectorAll('button, a')].filter((b) => !b.closest('[data-nmf-laci], [data-nsh-menu], [data-nuris-pindah-list]') && b.querySelector('svg') && (b.textContent || '').trim().length < 30);
    const biasa = ubin.filter((b) => b.getAttribute('aria-current') !== 'page' && !/Keluar/.test(b.textContent || ''));
    const contoh = biasa.find((b) => /^\s*Akun\s*$/.test(b.textContent || '')) || biasa[0];
    if (!contoh) return false;
    const t = contoh.cloneNode(true);
    t.removeAttribute('href'); t.removeAttribute('aria-current'); t.dataset.nmfUjian = ''; t.dataset.nmfUbin = '';
    const svg = t.querySelector('svg'); if (svg) { const w = document.createElement('span'); w.innerHTML = NMF_UJ; const n = w.firstElementChild; n.setAttribute('class', svg.getAttribute('class') || ''); n.setAttribute('width', '24'); n.setAttribute('height', '24'); svg.replaceWith(n); }
    // Label ubin bisa berupa teks langsung di dalam tombol (bukan elemen): ganti teks pertama, kosongkan sisanya.
    const teks = []; const w2 = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); while (w2.nextNode()) if (w2.currentNode.nodeValue.trim()) teks.push(w2.currentNode);
    teks.forEach((n, i) => { n.nodeValue = i ? '' : 'Ujian'; }); if (!teks.length) t.append('Ujian');
    t.setAttribute('aria-label', 'Ujian semester tahfidz');
    const keluar = ubin.find((b) => /Keluar/.test(b.textContent || '') && b.parentElement === contoh.parentElement);
    if (keluar) keluar.before(t); else contoh.after(t);
    return true;
  }
  document.addEventListener('click', (e) => {
    if (APP !== 'mutabaah') return;
    const t = e.target.closest?.('[data-nmf-tab], [data-nmf-ujian], [data-nmf-tajwid]');
    if (t) {
      e.preventDefault(); e.stopPropagation();
      if (t.hasAttribute('data-nmf-tab')) { if (!nmfTerbuka) nmfBuka(); return; }
      if (t.hasAttribute('data-nmf-ujian')) { nmfTutup(); tutupLaci(); const uj = nmfTombolUjian(); if (uj) setTimeout(() => uj.click(), 60); return; }
      if (t.hasAttribute('data-nmf-tajwid')) {
        let on = false; try { on = localStorage.getItem('nik-tajwid') === '1'; } catch {}
        if (!on && !confirm('Aktifkan analisis tajwid (HisnLabs)?\n\nSaat Ikuti Bacaan dipakai di Setor, HP akan mengunduh model ± 60 MB (sebaiknya Wi-Fi) dan menampilkan perkiraan kesalahan tajwid + saran nilai. Bila mati, Ikuti Bacaan hanya mengikuti bacaan (tilawah).')) return;
        try { if (on) localStorage.removeItem('nik-tajwid'); else localStorage.setItem('nik-tajwid', '1'); } catch {}
        nshToast(on ? 'Analisis tajwid dimatikan · Ikuti Bacaan hanya mengikuti bacaan' : 'Analisis tajwid dinyalakan');
        jadwal(); return;
      }
    }
    // Tab/menu lain diketuk saat Mushaf terbuka → Mushaf ditutup (halaman tujuan tampil).
    if (nmfTerbuka && e.target.closest?.('nav button, aside button, aside a') && !e.target.closest('[data-nuris-pindah-list], [data-nsh-menu], [data-nmf-laci]')) {
      if (window.NurisMushaf?.sibuk() && !confirm('Simakan di Mushaf belum disimpan. Tinggalkan Mushaf?')) { e.preventDefault(); e.stopPropagation(); return; }
      const lainnya = /Lainnya\s*$/.test(e.target.closest('button')?.textContent || '');
      if (!lainnya) nmfTutup();
    }
  }, true);
  /* ---------- Verifikasi hafalan ringkas (22 Des 2026) ----------
     Cukup sekali per semester: tombol di halaman Santri → daftar satu halaqah → "Sesuai" untuk semua sekaligus, atau ubah angkanya. */
  let vh = null;
  const VH_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>';
  function verifHafalan() {
    if (APP !== 'mutabaah') return;
    const tb = [...document.querySelectorAll('main button, button')].find((b) => (b.textContent || '').trim() === 'Tambah santri' && !b.closest('[role="dialog"]'));
    if (tb && !tb.parentElement.querySelector(':scope > [data-vh-buka]')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = tb.className; b.dataset.vhBuka = ''; b.innerHTML = VH_IC + 'Verifikasi hafalan'; tb.before(b);
    }
    // Peta juz: hijau = selesai dihafal, biru = sudah lulus ujian. Tulisan bawaan masih menyebut oranye.
    for (const p of document.querySelectorAll('main p, [role="dialog"] p')) {
      const t = p.textContent || ''; if (p.children.length || !t.includes('oranye') || !/juz/i.test(t)) continue;
      p.textContent = t.replace('sudah diujikan (oranye)', 'sudah lulus ujian (biru)').replace('oranye = sudah diuji', 'biru = sudah lulus ujian').replace('oranye = juz sudah diujikan', 'biru = sudah lulus ujian').replace('ditandai oranye (sudah diuji)', 'ditandai biru (sudah lulus ujian)');
    }
    for (const i of document.querySelectorAll('span.size-2\\.5.rotate-45')) { const n = i.nextSibling; if (n?.nodeType !== 3) continue; if (n.data === 'Selesai, belum diuji') n.data = 'Selesai dihafal'; else if (n.data === 'Sudah diuji') n.data = 'Lulus ujian'; }
    // Dialog verifikasi per santri: tidak perlu memilih bulan (berlaku sampai hari ini).
    for (const l of document.querySelectorAll('[role="dialog"] label, [role="dialog"] span, [role="dialog"] p')) {
      if (l.children.length || (l.textContent || '').trim() !== 'Terverifikasi sampai akhir bulan') continue;
      let k = l; while (k && !k.querySelector('select')) k = k.parentElement;
      const sel = k?.querySelector('select'); if (!sel || k.dataset.vhBulan) continue;
      k.dataset.vhBulan = '1'; const kini = sel.options[0]?.value; if (kini && sel.value !== kini) kmSetel(sel, kini);
      k.style.display = 'none';
      const ket = document.createElement('p'); ket.className = 'kn-ket'; ket.textContent = 'Berlaku sampai hari ini. Cukup sekali dalam satu semester; ziyadah sesudahnya ditambahkan otomatis.'; k.after(ket);
    }
  }
  /** hanyaJuz = dibuka dari tugas "Tanda juz hafalan" di Beranda: langsung daftar santri yang tandanya kurang, peta juz santri pertama terbuka. */
  function vhBuka(hanyaJuz = false) {
    vhTutup(); vh = { muat: true, hk: '', pilih: new Set(), ubah: {}, pesan: '', simpan: false, hanyaJuz };
    const root = document.createElement('div'); root.className = 'vh-root nsp-root';
    root.innerHTML = `<div class="nsp-scrim" data-vh="tutup"></div><section class="nsp-sheet" role="dialog" aria-modal="true" aria-label="${hanyaJuz ? 'Tanda juz hafalan' : 'Verifikasi hafalan'}"><header class="nsp-head"><div class="nsp-grip"></div><h2>${hanyaJuz ? 'Tanda juz hafalan' : 'Verifikasi hafalan'}</h2><p>${hanyaJuz ? 'Santri yang juznya belum ditandai' : 'Cukup sekali dalam satu semester'}</p></header><div class="nsp-body"></div><footer class="nsp-foot"></footer></section>`;
    document.body.append(root); document.documentElement.classList.add('nsp-kunci'); vhRender(); vhMuat();
  }
  // Penanda dari kartu tugas Beranda (sessionStorage dipakai bersama bingkai portal). Dibaca sekali.
  function vhDariTugas() {
    if (APP !== 'mutabaah') return;
    try { if (sessionStorage.getItem('nuris_mut_buka') !== 'juz') return; sessionStorage.removeItem('nuris_mut_buka'); } catch { return; }
    vhBuka(true);
  }
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data?.type === 'nuris:tool') { setTimeout(vhDariTugas, 60); setTimeout(cariTitipan, 120); } });
  /* Dari asisten Beranda (1 Jan 2027): kotak "Cari santri" di menu Santri/Setor langsung terisi nama yang dituju. Titipan berlaku 30 detik, dibaca sekali. */
  function cariTitipan() {
    if (APP !== 'mutabaah') return;
    let t; try { t = JSON.parse(sessionStorage.getItem('nuris_mut_cari') || 'null'); } catch { t = null; }
    if (!t) return;
    if (Date.now() - t.w > 30000) { sessionStorage.removeItem('nuris_mut_cari'); return; }
    const k = t.b === 'setor' ? (nshMode() === 'harian' ? document.querySelector('.nsh-root [data-nsh-in="cari"]') : document.querySelector('select[aria-label="Tahun"]') && document.querySelector('input[placeholder="Cari santri"]')) : document.querySelector('input[placeholder="Cari nama santri"]');
    if (!k) return;
    sessionStorage.removeItem('nuris_mut_cari');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(k, t.n); k.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const vhJuzBuka = (s) => { vh.juz = s ? { id: s.id, sel: new Set(s.juz_selesai || []), uji: new Set(s.juz_diuji || []) } : null; };
  // Koordinator/pimpinan melihat banyak halaqah: dahulukan halaqahnya sendiri (tugas di Beranda juga hanya menghitung itu).
  function vhKurangSemua() {
    const L = (vh?.data?.santri || []).filter(vhKurang); let m = ''; try { m = String(JSON.parse(localStorage.getItem('mut_user') || '{}').musyrif_master || '').trim().toLowerCase(); } catch {}
    const milik = m ? L.filter((s) => String(s.musyrif || '').trim().toLowerCase() === m) : []; return milik.length ? milik : L;
  }
  function vhTutup() { document.querySelector('.vh-root')?.remove(); document.documentElement.classList.remove('nsp-kunci'); vh = null; }
  const vhList = () => (vh?.data?.santri || []).filter((s) => s.halaqah_key === vh.hk);
  async function vhMuat() {
    try { const d = await mutApi('getVerifikasiHafalan', []); if (!vh) return; vh.data = d;
      const h = new Map(); for (const s of d.santri) { const x = h.get(s.halaqah_key) || { k: s.halaqah_key, n: `${s.unit} ${s.tingkat} · ${hqRingkas(s.halaqah)}`, m: s.musyrif, j: 0, v: 0 }; x.j++; if (s.sudah) x.v++; h.set(s.halaqah_key, x); }
      vh.hal = [...h.values()]; if (!h.has(vh.hk)) vh.hk = (vh.hal.find((x) => x.v < x.j) || vh.hal[0])?.k || '';
      vhPilihBelum(); if (vh.hanyaJuz) vhJuzBuka(vhKurangSemua()[0]);
    } catch (e) { if (vh) vh.pesan = e.message; }
    if (vh) { vh.muat = false; vhRender(); }
  }
  function vhPilihBelum() { vh.juz = null; vh.pilih = new Set(vhList().filter((s) => !s.sudah).map((s) => s.id)); vh.ubah = {}; }
  function vhRender() {
    const root = document.querySelector('.vh-root'); if (!root || !vh) return;
    if (vh.hanyaJuz) {
      const body = root.querySelector('.nsp-body'), foot = root.querySelector('.nsp-foot'), y = body.scrollTop, L = vhKurangSemua(), banyakHq = new Set(L.map((s) => s.halaqah_key)).size > 1;
      body.innerHTML = vh.muat ? '<p class="kn-ket">Memuat data hafalan…</p>' : `${vh.pesan ? `<p class="nsp-warn" role="alert">${esc(vh.pesan)}</p>` : ''}${L.length ? `<ul class="vh-list">${L.map((s) => { const buka = vh.juz?.id === s.id; return `<li><label style="cursor:default"><span><b>${esc(s.nama)}</b><small>${esc(s.total?.teks || '0')}${banyakHq ? ` · ${esc(hqRingkas(s.halaqah))}` : ''}</small><small class="vh-kurang">${(s.juz_selesai || []).length} juz ditandai, seharusnya ${Math.floor((s.total?.baris_total || 0) / 300)}</small></span></label><button type="button" data-vh="juz" data-id="${esc(s.id)}" aria-expanded="${buka}">${buka ? 'Tutup' : 'Tandai'}</button>${buka ? vhJuzPeta() : ''}</li>`; }).join('')}</ul>` : vh.pesan ? '' : '<p class="kn-ok" style="margin-top:12px">Semua juz sudah ditandai.</p>'}`;
      foot.innerHTML = '<div class="nsp-btns"><button type="button" data-vh="tutup">Tutup</button></div>'; body.scrollTop = y; return;
    }
    const body = root.querySelector('.nsp-body'), foot = root.querySelector('.nsp-foot'), y = body.scrollTop, L = vhList(), n = L.filter((s) => vh.pilih?.has(s.id)).length;
    body.innerHTML = vh.muat ? '<p class="kn-ket">Memuat data hafalan…</p>' : `${vh.hal?.length > 1 ? `<label class="kn-f"><span>Halaqah</span><select data-vh="hk">${vh.hal.map((h) => `<option value="${esc(h.k)}"${h.k === vh.hk ? ' selected' : ''}>${esc(h.n)} · ${esc(h.m || '')} (${h.v}/${h.j})</option>`).join('')}</select></label>` : ''}
      <p class="kn-ket">Centang santri yang total hafalannya sudah benar, lalu simpan. Bila berbeda, ketuk <b>Ubah</b>.</p>${vh.pesan ? `<p class="nsp-warn" role="alert">${esc(vh.pesan)}</p>` : ''}
      <ul class="vh-list">${L.map((s) => { const u = vh.ubah?.[s.id], t = s.total || {}; return `<li><label><input type="checkbox" data-vh="pilih" data-id="${esc(s.id)}"${vh.pilih.has(s.id) ? ' checked' : ''}><span><b>${esc(s.nama)}</b><small>${esc(t.teks || '0')}${s.sudah ? ' · sudah diverifikasi' : ''}</small><small${vhKurang(s) ? ' class="vh-kurang"' : ''}>${(s.juz_selesai || []).length} juz ditandai${vhKurang(s) ? `, seharusnya ${Math.floor((t.baris_total || 0) / 300)}` : ''}</small></span></label>
        ${u ? `<div class="vh-isi">${[['juz', 'Juz', 30], ['hal', 'Hlm', 19], ['baris', 'Baris', 14]].map(([k, l, m]) => `<label>${l}<input type="number" inputmode="numeric" min="0" max="${m}" data-vh="angka" data-k="${k}" data-id="${esc(s.id)}" value="${esc(String(u[k]))}"></label>`).join('')}</div>` : `<button type="button" data-vh="ubah" data-id="${esc(s.id)}">Ubah</button>`}<button type="button" data-vh="juz" data-id="${esc(s.id)}" aria-expanded="${vh.juz?.id === s.id}">Juz</button>${vh.juz?.id === s.id ? vhJuzPeta() : ''}</li>`; }).join('')}</ul>`;
    foot.innerHTML = `<div class="nsp-btns"><button type="button" data-vh="tutup">Tutup</button><button type="button" class="pri" data-vh="simpan"${vh.simpan || vh.muat || !n ? ' disabled' : ''}>${vh.simpan ? 'Menyimpan…' : n ? `Simpan ${n} santri` : 'Semua sudah'}</button></div>`;
    body.scrollTop = y;
  }
  /** Tanda juz kurang dari total hafalan (juz penuh) → diingatkan untuk ditandai. */
  const vhKurang = (s) => Math.floor((s.total?.baris_total || 0) / 300) > (s.juz_selesai || []).length;
  function vhJuzPeta() {
    const J = vh.juz;
    return `<div class="vh-juz"><p>Ketuk: <b class="s">hijau</b> selesai dihafal, ketuk lagi: <b class="u">biru</b> sudah lulus ujian, ketuk lagi: kosong.</p><div>${Array.from({ length: 30 }, (_, i) => i + 1).map((j) => { const k = J.uji.has(j) ? 'u' : J.sel.has(j) ? 's' : ''; return `<button type="button" class="${k}" data-vh="j" data-j="${j}" aria-label="Juz ${j}, ${k === 'u' ? 'sudah diuji' : k === 's' ? 'selesai' : 'belum'}">${j}</button>`; }).join('')}</div>
      <button type="button" class="vh-juz-simpan" data-vh="juz-simpan"${J.simpan ? ' disabled' : ''}>${J.simpan ? 'Menyimpan…' : `Simpan tanda juz (${J.sel.size})`}</button></div>`;
  }
  async function vhJuzSimpan() {
    const J = vh.juz, urut = (x) => [...x].sort((a, b) => a - b); J.simpan = true; vh.pesan = ''; vhRender();
    try {
      const h = await mutApi('saveJuzHafalan', [J.id, urut(J.sel), urut(J.uji)]);
      if (!vh) return; const s = vh.data.santri.find((x) => x.id === J.id); if (s) { s.juz_selesai = h.juz_selesai; s.juz_diuji = h.juz_diuji || urut(J.uji); }
      vh.juz = null; if (vh.hanyaJuz) { const sisa = vhKurangSemua(); if (sisa.some((x) => x.id === J.id)) vh.pesan = `${s?.nama || 'Santri ini'} masih kurang ${Math.floor((s?.total?.baris_total || 0) / 300) - (s?.juz_selesai || []).length} tanda juz.`; vhJuzBuka(sisa.find((x) => x.id !== J.id) || sisa[0]); }
      nshToast('Tanda juz tersimpan');
    } catch (e) { if (vh) { J.simpan = false; vh.pesan = e.message; } }
    vhRender();
  }
  async function vhSimpan() {
    const L = vhList().filter((s) => vh.pilih.has(s.id));
    const items = L.map((s) => (vh.ubah[s.id] ? { id: s.id, juz: Number(vh.ubah[s.id].juz) || 0, hal: Number(vh.ubah[s.id].hal) || 0, baris: Number(vh.ubah[s.id].baris) || 0 } : { id: s.id }));
    vh.simpan = true; vh.pesan = ''; vhRender();
    try {
      for (let i = 0; i < items.length; i += 60) await mutApi('verifikasiHafalanBanyak', [items.slice(i, i + 60)]);
      nshToast(`Hafalan ${items.length} santri terverifikasi`);
      if (vh) { vh.simpan = false; vh.muat = true; vhRender(); await vhMuat(); }
    } catch (e) { if (vh) { vh.simpan = false; vh.pesan = e.message; vhRender(); } }
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-vh-buka]')) { e.preventDefault(); vhBuka(); return; }
    const b = e.target.closest?.('.vh-root [data-vh]'); if (!b || !vh) return;
    if (b.dataset.vh === 'tutup') { if (!vh.simpan) vhTutup(); }
    else if (b.dataset.vh === 'ubah') { const t = vhList().find((s) => s.id === b.dataset.id)?.total || {}; vh.ubah[b.dataset.id] = { juz: t.juz || 0, hal: t.hal || 0, baris: t.baris || 0 }; vh.pilih.add(b.dataset.id); vhRender(); }
    else if (b.dataset.vh === 'juz') { const s = (vh.data?.santri || []).find((x) => x.id === b.dataset.id); vhJuzBuka(vh.juz?.id === b.dataset.id ? null : s); vhRender(); }
    else if (b.dataset.vh === 'j' && vh.juz && !vh.juz.simpan) { const J = vh.juz, j = Number(b.dataset.j); if (J.uji.has(j)) { J.uji.delete(j); J.sel.delete(j); } else if (J.sel.has(j)) J.uji.add(j); else J.sel.add(j); vhRender(); }
    else if (b.dataset.vh === 'juz-simpan' && vh.juz && !vh.juz.simpan) vhJuzSimpan();
    else if (b.dataset.vh === 'simpan' && !vh.simpan) vhSimpan();
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!vh || !t.closest?.('.vh-root')) return;
    if (t.dataset.vh === 'hk') { vh.hk = t.value; vh.pesan = ''; vhPilihBelum(); vhRender(); }
    else if (t.dataset.vh === 'pilih') { if (t.checked) vh.pilih.add(t.dataset.id); else vh.pilih.delete(t.dataset.id); vhRender(); }
  });
  document.addEventListener('input', (e) => { const t = e.target; if (vh && t.dataset?.vh === 'angka' && vh.ubah[t.dataset.id]) vh.ubah[t.dataset.id][t.dataset.k] = t.value; });
  document.addEventListener('keydown', (e) => { if (vh && !vh.simpan && e.key === 'Escape') vhTutup(); });
  function pekanSenin() { if (APP !== 'mutabaah') return; setorPekan(); carouselPekan(); monitorPekan(); }
  const jadwal = () => { if (!antre) antre = requestAnimationFrame(sapu); };
  // Isi kartu Setor berganti tanpa mutasi DOM (mis. pindah pekan/halaqah hanya mengubah value input): segarkan berkala.
  setInterval(() => { if (APP === 'mutabaah' && !document.hidden && document.querySelector('[data-nsp-buka]')) jadwal(); }, 1200);
  function mulai() {
    muatApps(); if (APP !== 'beranda') muatAkses();
    sapu(); vhDariTugas();
    new MutationObserver(jadwal).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) mulai(); else document.addEventListener('DOMContentLoaded', mulai, { once: true });
})();
