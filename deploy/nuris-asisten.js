// Asisten (1 Jan 2027; sejak 2 Jan 2027 tombolnya di samping lonceng pada Beranda dan bilah atas setiap aplikasi): musyrif/ah bertanya cara mengisi, mencari fitur, mencari santri, atau membetulkan data.
// - Pertanyaan "cara" dijawab AI bawaan Cloudflare (POST /ai/tanya) HANYA dari panduan aplikasi (ecosystem/cloudflare/panduan.mjs).
// - "Apa yang belum diisi", pencarian santri, dan rekap musyrif/ah dijawab langsung dari server (fungsi `tugas`), TANPA AI, jadi selalu tepat.
// - Nama santri yang dikenali diganti "santri ini" sebelum dikirim ke AI. Asisten tidak pernah menulis data: ia menunjukkan dan membuka tempatnya.
(function () {
  'use strict';
  if (window.NurisAsisten) return;
  const DATA = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/tugas/asisten', KUNCI = 'nuris_asisten';
  const d = document, $ = (s, r = d) => r.querySelector(s);
  const P = (isi) => '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">' + isi + '</svg>';
  // Phosphor Icons 2.1.1 (paket resmi @phosphor-icons/core, lisensi MIT)
  const IKON = {
    ai: P('<path d="M194.82,151.43l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0l-20.3-55.09-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3A7.92,7.92,0,0,1,194.82,151.43Z" opacity=".3"/><path d="M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z"/>'),
    kirim: P('<path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z"/>'),
    tutup: P('<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>'),
    panah: P('<path d="M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z"/>'),
  };
  const TUJUAN = { setor: 'mutabaah:setor', santri: 'mutabaah:santri', juz: 'mutabaah:santri', arbain: 'mutabaah:arbain', ujian: 'mutabaah:ujian', raport: 'mutabaah:raport', sertifikasi: 'mutabaah:sertifikasi', rekap: 'mutabaah:rekap', hm: 'mutabaah:hm', akun: 'mutabaah:akun', kelola: 'mutabaah:kelola',
    yaumiyyah: 'yaumiyyah:isian', 'yaum-rekap': 'yaumiyyah:rekap', akhlak: 'yaumiyyah:akhlak', kitab: 'yaumiyyah:kitab', pidato: 'yaumiyyah:pidato', praktik: 'yaumiyyah:peserta', 'bank-soal': 'yaumiyyah:bank-soal',
    'rapor-pesantren': 'rapor-pesantren', 'kelola-kamar': 'rapor-pesantren', simka: 'simka', absensi: 'absensi:isi', 'absensi-riwayat': 'absensi:riwayat', 'absensi-rekap': 'absensi:rekap', 'absensi-laporan': 'absensi:laporan', tasmi: 'tasmi-musyrif', monitoring: 'monitoring' };
  const TUGAS = { setoran: ['Setoran pekanan', 'setor'], yaumiyyah: ['Mutabaah Yaumiyyah', 'yaumiyyah'], akhlak: ['Penilaian akhlak', 'akhlak'], juz: ['Tanda juz', 'juz'] };

  let log = [], data = null, memuat = null, mode = '', sibuk = false, terbuka = false, dariSini = false, seq = 0, pemicu = null;
  try { log = JSON.parse(sessionStorage.getItem(KUNCI) || '[]'); if (!Array.isArray(log)) log = []; } catch (e) { log = []; }
  const simpan = () => { try { sessionStorage.setItem(KUNCI, JSON.stringify(log.slice(-24))); } catch (e) {} };
  const token = () => { try { return localStorage.getItem('mut_token') || ''; } catch (e) { return ''; } };
  const el = (t, c, x) => { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const tombol = (c, x, fn) => { const b = el('button', c, x); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const peran = () => data?.peran || (window.NurisTugas?.data?.()?.tim ? 'koordinator' : 'musyrif');
  const kanan = () => innerWidth >= 1100, samping = () => innerWidth >= 1424; // panel kanan; berdampingan hanya bila aplikasi tetap mendapat ≥1024px
  const diAplikasi = () => d.body.classList.contains('module-open');

  /* ---------- Data santri (hanya yang boleh dibuka akun ini) ---------- */
  function muatData(paksa) {
    if (data && !paksa && Date.now() - data.pada < 300000) return Promise.resolve(data);
    return memuat ??= fetch(DATA, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: '{}' })
      .then((r) => r.json()).then((j) => { if (!j || !j.ok) throw new Error('gagal'); j.pada = Date.now(); j.n = new Map(); j.kamar = new Set();
        for (const s of j.santri) { s.t = norm(s.nama); for (const w of new Set(s.t)) j.n.set(w, (j.n.get(w) || 0) + 1); norm(s.kamar).forEach((w) => j.kamar.add(w)); } return (data = j); })
      .catch(() => null).finally(() => { memuat = null; });
  }
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const santriId = (id) => data?.santri.find((s) => s.id === id);
  const ISYARAT = new Set(['santri', 'santriwati', 'ananda', 'anak', 'bernama', 'nama', 'namanya', 'si', 'cari', 'carikan', 'data', 'atas']);
  const PENGIRING = new Set('cari carikan santri santriwati data profil info informasi siapa dimana mana di halaqah kamar kelas wali walinya musyrif musyrifnya nama bernama namanya ananda anak yang apa itu lihat tampilkan tolong dong ya ada berapa unit dan atau ini nya punya dari ke untuk saya'.split(' '));
  // Kata yang bisa jadi nama orang, tetapi di sini lebih sering berarti surat/istilah; dan kata yang menandai nama sesudahnya bukan nama santri.
  const SURAT = new Set('yusuf yunus ibrahim maryam luqman lukman muhammad hud nuh taha thaha yasin rahman fajar insan ikhlas ahzab furqan isra kahfi anbiya hajj qasas sajdah fatir zumar ghafir fath hujurat qamar waqiah hadid mulk qalam haqqah naba abasa buruj tariq balad syams lail dhuha alaq qadr bayyinah adiyat quraisy maun kautsar kafirun nasr lahab falaq arbain nawawi bulan harian putra putri iman amin'.split(' '));
  const BUKAN = new Set(['ust', 'usth', 'ustz', 'ustadz', 'ustadzah', 'ustad', 'musyrif', 'musyrifah', 'kamar', 'halaqah', 'surat', 'surah', 'qs', 'juz', 'asrama']);
  const iring = (w) => PENGIRING.has(w) || PENGIRING.has(w.replace(/nya$/, ''));
  /** Santri yang disebut dalam pertanyaan. Satu kata saja dianggap nama bila didahului isyarat ("santri …") atau bila kata itu khas (dipakai ≤3 santri, bukan nama surat/kamar/ustadz). */
  function kenaliNama(teks) {
    if (!data) return { cocok: [], samar: teks, sisa: [] };
    const q = norm(teks), ada = new Set(q); let maks = 0, L = [];
    for (const s of data.santri) {
      const m = s.t.filter((w) => w.length > 1 && ada.has(w)); if (!m.length) continue;
      const huruf = m.reduce((n, w) => n + w.length, 0), isyarat = m.some((w) => w.length > 2 && q.some((x, i) => x === w && (ISYARAT.has(q[i - 1]) || (i > 1 && ISYARAT.has(q[i - 2]) && !iring(q[i - 1])))));
      const sendiri = q.every((x) => m.includes(x) || iring(x)) && huruf > 2;
      const khas = m.some((w) => w.length > 3 && data.n.get(w) <= 3 && !SURAT.has(w) && !data.kamar.has(w) && q.some((x, i) => x === w && !BUKAN.has(q[i - 1])));
      if (!(m.length >= 2 && huruf > 5) && !isyarat && !sendiri && !khas) continue;
      const n = m.length + (m.length === s.t.length ? .5 : 0);
      if (n > maks) { maks = n; L = []; } if (n === maks) L.push({ s, m });
    }
    if (!L.length) return { cocok: [], samar: teks, sisa: q };
    const buang = new Set(L.flatMap((x) => x.m));
    const samar = teks.replace(/[\p{L}\p{N}’'`]+/gu, (w) => (buang.has(norm(w).join('')) ? '\u0001' : w)).replace(/\u0001(?:[\s,]+\u0001)*/g, 'santri ini').replace(/\b(santri(?:wati)?|ananda|si)\s+santri ini/gi, 'santri ini');
    return { cocok: L.map((x) => x.s), samar, sisa: q.filter((w) => !buang.has(w) && !iring(w)) };
  }
  function cariNama(teks) {
    const q = norm(teks).filter((w) => !['cari', 'carikan', 'santri', 'nama', 'bernama'].includes(w)); if (!q.length || !data) return [];
    return data.santri.filter((s) => q.every((w) => s.t.some((x) => x.startsWith(w))));
  }

  /* ---------- Membuka aplikasi ---------- */
  function jalankan(id, s) {
    if (id === 'belum' || id === 'tim') { catat({ d: 'a', t: '', k: { j: id } }); return; }
    if (id === 'cari') { mulaiCari(); return; }
    const t = TUJUAN[id]; if (!t) return;
    try {
      if (id === 'juz') sessionStorage.setItem('nuris_mut_buka', 'juz');
      if (s && (id === 'santri' || id === 'setor')) sessionStorage.setItem('nuris_mut_cari', JSON.stringify({ n: s.nama, b: id, w: Date.now() }));
      if (s && id === 'yaumiyyah') sessionStorage.setItem('nuris_yaum_santri', s.id);
    } catch (e) {}
    let ke = t; if (id === 'rapor-pesantren' && s?.kamar_id) ke = 'rapor-pesantren:kamar=' + encodeURIComponent(s.kamar_id);
    dariSini = true;
    if (s && id === 'yaumiyyah') { const f = $('iframe[data-id="yaumiyyah"]'); location.hash = 'yaumiyyah'; if (f) f.contentWindow.postMessage({ type: 'nuris:santri' }, location.origin); }
    else if (window.NurisTugas?.buka) window.NurisTugas.buka(ke); else location.hash = ke.split(':')[0];
    if (!samping()) tutup(true);
    setTimeout(tata, 0);
  }
  function mulaiCari() {
    mode = 'cari'; void muatData(); catat({ d: 'a', t: 'Ketik nama santrinya, boleh sebagian.' });
    const i = $('#as-tulis'); if (i) { i.placeholder = 'Nama santri'; i.focus(); }
  }

  /* ---------- Bertanya ---------- */
  function catat(x) { log.push(x); if (log.length > 40) log = log.slice(-40); simpan(); gambar(true); }
  async function tanya(teks) {
    teks = String(teks || '').trim().slice(0, 400); if (!teks || sibuk) return;
    // Salam & ucapan terima kasih dijawab sendiri, tanpa AI. Salam di awal pertanyaan dilewati.
    const isi = teks.replace(/^\s*(assalamu\S*\s*'?alaikum|assalam\S*|aslm|salam)\b[\s.,!]*(wr\.?\s*wb\.?|warahmatullahi\s+wabarakatuh)?[\s.,!]*/i, ''), salam = isi !== teks;
    if (mode !== 'cari' && (!isi || /^(ustadz?|ustadzah|admin|min|kak|pak|bu)?[\s.,!]*$/i.test(isi))) { catat({ d: 's', t: teks }); catat({ d: 'a', t: 'Wa’alaikumussalam warahmatullahi wabarakatuh. Silakan tulis yang ingin ditanyakan.' }); return; }
    if (mode !== 'cari' && /^(ok(e|ay)?|baik|siap|sip)?[\s,]*(terima\s*kasih|makasih|trims|thanks|jazakumullahu?|jazakallahu?|syukron|suwun)\b[^?]{0,40}$/i.test(isi)) { catat({ d: 's', t: teks }); catat({ d: 'a', t: 'Wa iyyakum. Semoga Allah memudahkan amanah Anda.' }); return; }
    const iniCari = mode === 'cari', ke = ++seq; mode = ''; sibuk = true; catat({ d: 's', t: teks });
    const selesai = (x) => { if (ke !== seq) return; sibuk = false; catat({ d: 'a', ...x }); };
    await Promise.race([muatData(), new Promise((r) => setTimeout(r, 6000))]);
    if (ke !== seq) return;
    const k = ' ' + norm(teks).join(' ') + ' ', cara = /\b(cara|caranya|gimana|gmn|bagaimana|kenapa|mengapa|kok|kapan|boleh|bolehkah|bisa|bisakah|kalau|kalo|jika|bila)\b/.test(k);
    if (iniCari) {
      if (!data) return selesai({ t: 'Data santri belum dapat dimuat. Periksa internet, lalu coba lagi.' });
      const L = cariNama(teks); return selesai(hasilCari(L, teks));
    }
    if (!cara && /\b(belum|blm|tunggakan|menunggak|kurang)\b/.test(k) && /\b(apa|siapa|mana|berapa|daftar|lihat|cek|tugas)\b/.test(k)) {
      if (peran() !== 'musyrif' && /\b(musyrif|musyrifah|ustadz|ustadzah|ust|usth|pengampu|unit|tim)\b/.test(k)) return selesai({ t: '', k: { j: 'tim' } });
      if (!/\b(musyrif|musyrifah|ustadz|ustadzah)\b/.test(k)) return selesai({ t: '', k: { j: 'belum' } });
    }
    const n = kenaliNama(salam ? isi : teks);
    if (n.cocok.length && !n.sisa.length) return selesai(hasilCari(n.cocok, teks));
    const riwayat = []; for (let i = 0; i < log.length - 1; i++) if (log[i].d === 's' && log[i + 1].d === 'a' && log[i + 1].t) riwayat.push({ q: log[i].m || log[i].t, a: log[i + 1].t });
    log[log.length - 1].m = n.samar; simpan();
    const kartu = n.cocok.length ? { j: 'santri', id: n.cocok.slice(0, 5).map((s) => s.id) } : undefined;
    try {
      const r = await fetch('/ai/tanya', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: JSON.stringify({ tanya: n.samar, riwayat: riwayat.slice(-3), peran: peran() }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) return selesai({ t: j?.error?.message || 'Asisten sedang tidak dapat dihubungi. Coba lagi sebentar lagi.', gagal: true, k: kartu });
      const sudahAda = kartu ? ['cari'] : [];
      selesai({ t: j.jawab, aksi: (j.aksi || []).filter((a) => !sudahAda.includes(a.id)), k: kartu });
    } catch (e) { selesai({ t: 'Tidak tersambung ke server. Periksa internet, lalu coba lagi.', gagal: true, k: kartu }); }
  }
  function hasilCari(L, teks) {
    if (!L.length) return { t: 'Tidak ada santri dengan nama itu di halaqah, kamar, atau unit Anda. Periksa ejaannya, atau coba satu kata saja dari namanya.', aksi: [{ id: 'cari', label: 'Cari lagi' }] };
    if (L.length > 8) return { t: L.length + ' santri cocok. Tulis nama yang lebih lengkap.', aksi: [{ id: 'cari', label: 'Cari lagi' }], k: { j: 'santri', id: L.slice(0, 8).map((s) => s.id) } };
    return { t: '', k: { j: 'santri', id: L.map((s) => s.id) } };
  }

  /* ---------- Kartu data ---------- */
  function kurang(s) {
    const r = data?.rincian || {}, out = [], n = (r.setoran || []).filter((p) => p.id.includes(s.id)).length;
    if (n) out.push('setoran ' + n + ' pekan'); if ((r.yaumiyyah || []).some((x) => x.id === s.id)) out.push('Yaumiyyah'); if ((r.akhlak || []).includes(s.id)) out.push('akhlak'); if ((r.juz || []).includes(s.id)) out.push('tanda juz');
    return out;
  }
  const rapi = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  function rincianSantri(s) {
    const k = el('div', 'as-santri'), pim = peran() !== 'musyrif', dl = el('dl'), kr = kurang(s);
    const baris = (a, b) => { const w = el('div'); w.append(el('dt', '', a), el('dd', '', b)); dl.append(w); };
    k.append(el('b', '', s.nama), el('span', '', s.unit + ' · kelas ' + s.tingkat));
    baris('Halaqah', s.halaqah ? rapi(s.halaqah) + (s.musyrif ? ' · ' + rapi(s.musyrif) : '') : 'belum ada'); baris('Kamar', s.kamar ? s.kamar + (s.wali ? ' · ' + rapi(s.wali) : '') : 'belum ada'); if (kr.length) baris('Belum lengkap', kr.join(', '));
    k.append(dl);
    const a = el('div', 'as-aksi'), t = (x, id) => a.append(tombol('as-btn', x, () => jalankan(id, s)));
    if (s.h || pim) { t('Data & hafalan', 'santri'); t('Setoran', 'setor'); } if (s.k || pim) t('Yaumiyyah', 'yaumiyyah'); if (s.kamar_id) t('Rapor kamar', 'rapor-pesantren');
    k.append(a); return k;
  }
  function kartuSantri(ids) {
    const L = ids.map(santriId).filter(Boolean), w = el('div', 'as-kartu');
    if (!L.length) { w.append(el('p', 'as-ket', data ? 'Data santri ini sudah tidak tersedia.' : 'Memuat data santri…')); if (!data) void muatData().then((x) => x && gambar()); return w; }
    if (L.length === 1) { w.append(rincianSantri(L[0])); return w; }
    for (const s of L) { const e = el('details', 'as-lipat'), m = el('summary'); m.append(el('b', '', s.nama), el('span', '', s.unit + ' · kelas ' + s.tingkat + (s.kamar ? ' · ' + s.kamar : ''))); e.append(m); e.addEventListener('toggle', () => { if (e.open && !e.querySelector('.as-santri')) { const r = rincianSantri(s); r.querySelector('b').remove(); r.querySelector('span').remove(); e.append(r); } }); w.append(e); }
    return w;
  }
  function daftarNama(ids, tambahan) {
    const p = el('ul', 'as-nama'), L = ids.map((x) => [santriId(x)?.nama, x]).filter((x) => x[0]), isi = (n) => { p.replaceChildren(...L.slice(0, n).map(([nm, id]) => el('li', '', nm + (tambahan ? tambahan(id) : '')))); if (L.length > n) { const li = el('li'); li.append(tombol('as-lagi', 'Tampilkan ' + (L.length - n) + ' lainnya', () => isi(999))); p.append(li); } };
    isi(10); return p;
  }
  function kartuBelum() {
    const w = el('div', 'as-kartu'), tg = window.NurisTugas?.data?.();
    if (!data || !tg) { w.append(el('p', 'as-ket', 'Memuat data tugas…')); if (!data) void muatData().then((x) => { if (x) gambar(); else w.replaceChildren(el('p', 'as-ket', 'Data tugas belum dapat dimuat. Periksa internet, lalu buka lagi.')); }); else { window.NurisTugas?.muat?.(true); setTimeout(gambar, 2500); } return w; }
    if (!tg.tugas.length && tg.tim) return kartuTim();
    const r = data.rincian, bagian = (judul, ket, isi, id) => { const s = el('section', 'as-bagian'), h = el('header'), x = el('div'); x.append(el('b', '', judul), el('span', '', ket)); h.append(x, tombol('as-btn', 'Isi', () => jalankan(id))); s.append(h); if (isi) s.append(isi); w.append(s); };
    if (tg.tugas.some((t) => t.id === 'absensi')) bagian('Absensi hari ini', tg.tugas.find((t) => t.id === 'absensi').rincian, null, 'absensi');
    for (const p of r.setoran || []) bagian('Setoran pekan ' + p.pekan, p.id.length + ' santri belum terisi', daftarNama(p.id), 'setor');
    if (r.yaumiyyah) { const m = new Map(r.yaumiyyah.map((x) => [x.id, x.kurang])); bagian(TUGAS.yaumiyyah[0], r.yaumiyyah.length + ' santri belum cukup bulannya', daftarNama([...m.keys()], (id) => ' · kurang ' + m.get(id) + ' bulan'), 'yaumiyyah'); }
    if (r.akhlak) bagian(TUGAS.akhlak[0], r.akhlak.length + ' santri belum lengkap', daftarNama(r.akhlak), 'akhlak');
    if (r.juz) bagian(TUGAS.juz[0], r.juz.length + ' santri belum ditandai', daftarNama(r.juz), 'juz');
    if (!w.children.length) w.append(el('p', 'as-ket', 'Semua isian Anda sudah lengkap.'));
    return w;
  }
  function kartuTim() {
    const w = el('div', 'as-kartu'), tim = window.NurisTugas?.data?.()?.tim, N = { setoran: 'setoran', absensi: 'absensi', yaumiyyah: 'Yaumiyyah', akhlak: 'akhlak', juz: 'tanda juz' };
    if (!tim) { w.append(el('p', 'as-ket', 'Rekap musyrif/ah hanya tampil untuk koordinator dan pimpinan.')); return w; }
    const L = tim.musyrif.filter((m) => m.total), s = el('section', 'as-bagian'), h = el('header'), x = el('div'), ul = el('ul', 'as-nama');
    x.append(el('b', '', L.length + ' dari ' + tim.musyrif.length + ' musyrif/ah masih punya tugas'), el('span', '', tim.cakupan === 'semua' ? 'Semua unit' : tim.cakupan.join(', '))); h.append(x); s.append(h);
    const isi = (n) => { ul.replaceChildren(...L.slice(0, n).map((m) => el('li', '', m.nama + ' · ' + Object.keys(m.tugas).map((t) => N[t] + ' ' + m.tugas[t]).join(', ')))); if (L.length > n) { const li = el('li'); li.append(tombol('as-lagi', 'Tampilkan ' + (L.length - n) + ' lainnya', () => isi(999))); ul.append(li); } };
    isi(12); if (L.length) s.append(ul); w.append(s); return w;
  }

  /* ---------- Tampilan ---------- */
  function teksJawaban(t) {
    const f = d.createDocumentFragment(); let daftar = null, jenis = '';
    for (const b of String(t).split('\n')) {
      const x = b.trim(); if (!x) { continue; }
      const m = /^(\d+)[.)]\s+(.*)$/.exec(x), u = !m && /^[-•]\s+(.*)$/.exec(x), j = m ? 'ol' : u ? 'ul' : '';
      if (j) { if (jenis !== j) { daftar = el(j); jenis = j; f.append(daftar); } daftar.append(el('li', '', m ? m[2] : u[1])); } else { jenis = ''; f.append(el('p', '', x)); }
    }
    return f;
  }
  function contoh() {
    const L = [['Apa yang belum saya isi?', () => tanya('Apa yang belum saya isi?')], ['Cari santri', mulaiCari]];
    if (peran() !== 'musyrif') L.splice(1, 0, ['Musyrif/ah yang masih punya tugas', () => { catat({ d: 's', t: 'Musyrif/ah yang masih punya tugas' }); jalankan('tim'); }]);
    for (const t of ['Bagaimana cara mengisi setoran?', 'Nama santri salah tulis, bagaimana membetulkannya?', 'Cara mengisi Yaumiyyah satu kamar sekaligus']) L.push([t, () => tanya(t)]);
    const w = el('div', 'as-awal'); w.append(el('p', 'as-sapa', 'Tanyakan cara mengisi, letak fitur, atau data santri.'));
    const ul = el('ul'); for (const [t, fn] of L) { const li = el('li'), b = tombol('', '', fn); b.append(el('span', '', t)); b.insertAdjacentHTML('beforeend', IKON.panah); li.append(b); ul.append(li); }
    w.append(ul, el('p', 'as-catatan', 'Jawaban disusun AI dari panduan aplikasi ini. Nama santri yang dikenali disamarkan lebih dahulu.')); return w;
  }
  function gambar(gulir) {
    const isi = $('#nuris-asisten .as-isi'); if (!isi) return;
    isi.replaceChildren(); $('#as-baru').hidden = !log.length;
    if (!log.length) { isi.append(contoh()); return; }
    for (const x of log) {
      if (x.d === 's') { isi.append(el('p', 'as-saya', x.t)); continue; }
      const w = el('div', 'as-jawab' + (x.gagal ? ' gagal' : ''));
      if (x.t) w.append(teksJawaban(x.t));
      const satu = x.k?.j === 'santri' && x.k.id.length === 1 ? santriId(x.k.id[0]) : null;
      if (x.aksi?.length) { const a = el('div', 'as-aksi'); x.aksi.forEach((t, i) => a.append(tombol('as-btn' + (i ? '' : ' utama'), t.label, () => jalankan(t.id, satu)))); w.append(a); }
      if (x.k) w.append(x.k.j === 'santri' ? kartuSantri(x.k.id) : x.k.j === 'tim' ? kartuTim() : kartuBelum());
      isi.append(w);
    }
    if (sibuk) { const t = el('p', 'as-tunggu'); t.setAttribute('role', 'status'); t.setAttribute('aria-label', 'Menyiapkan jawaban'); t.append(el('i'), el('i'), el('i')); isi.append(t); }
    if (gulir) { const akhir = [...isi.querySelectorAll('.as-saya')].pop(); requestAnimationFrame(() => { const t = akhir && isi.lastElementChild !== akhir && !sibuk ? akhir.offsetTop - 12 : isi.scrollHeight; isi.scrollTo({ top: t }); }); }
  }
  function panel() {
    let p = $('#nuris-asisten'); if (p) return p;
    p = el('aside'); p.id = 'nuris-asisten'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-labelledby', 'as-judul');
    const h = el('header', 'as-kepala'), j = el('h2', '', 'Asisten'); j.id = 'as-judul';
    const baru = tombol('as-baru', 'Mulai baru', () => { seq++; log = []; sibuk = false; mode = ''; simpan(); $('#as-tulis').placeholder = 'Tulis pertanyaan'; gambar(); $('#as-tulis').focus(); }); baru.id = 'as-baru';
    const x = tombol('as-tutup', '', () => tutup()); x.innerHTML = IKON.tutup; x.setAttribute('aria-label', 'Tutup asisten'); h.append(j, baru, x);
    const isi = el('div', 'as-isi'); isi.setAttribute('role', 'log'); isi.setAttribute('aria-live', 'polite');
    const f = el('form', 'as-form'), i = el('textarea'); i.id = 'as-tulis'; i.rows = 1; i.maxLength = 400; i.placeholder = 'Tulis pertanyaan'; i.setAttribute('aria-label', 'Pertanyaan untuk asisten'); i.enterKeyHint = 'send';
    const k = el('button', 'as-kirim'); k.type = 'submit'; k.innerHTML = IKON.kirim; k.setAttribute('aria-label', 'Kirim pertanyaan');
    const tinggi = () => { i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight, 120) + 'px'; };
    i.addEventListener('input', tinggi); i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', (e) => { e.preventDefault(); if (sibuk || !i.value.trim()) return; const t = i.value; i.value = ''; i.placeholder = 'Tulis pertanyaan'; tinggi(); void tanya(t); });
    f.append(i, k); p.append(h, isi, f);
    const tirai = el('div'); tirai.id = 'as-tirai'; tirai.hidden = true; tirai.addEventListener('click', () => tutup());
    const pil = tombol('', '', () => buka()); pil.id = 'as-pil'; pil.hidden = true; pil.innerHTML = IKON.ai + '<span>Panduan</span>'; pil.setAttribute('aria-label', 'Buka lagi panduan dari asisten');
    d.body.append(tirai, p, pil); return p;
  }
  /** Letak panel: HP = lembar bawah; komputer = panel kanan. Saat aplikasi terbuka di layar lebar, panel berdampingan dengan aplikasinya. */
  function tata() {
    const p = $('#nuris-asisten'); if (!p) return; const app = diAplikasi();
    p.hidden = !terbuka; p.classList.toggle('ringkas', app); $('#as-tirai').hidden = !terbuka || app || kanan();
    p.setAttribute('aria-modal', String(!app && !kanan())); d.body.classList.toggle('as-samping', terbuka && app && samping()); d.body.classList.toggle('as-kunci', terbuka && !app && !kanan());
    const pil = $('#as-pil'), dulu = pil.hidden; pil.hidden = terbuka || !app || !dariSini || !log.length || adaTombol();
    nyalakan();
    // Cadangan bila bilah atas aplikasi tidak dikenali. Pil menyusut menjadi tab kecil di tepi layar supaya tidak menutupi isian.
    if (dulu && !pil.hidden) { pil.classList.remove('kecil'); clearTimeout(tata.t); tata.t = setTimeout(() => pil.classList.add('kecil'), 4000); }
  }
  function buka(apa, asal) {
    const p = panel(); if (!terbuka) pemicu = asal || d.activeElement; terbuka = true; tata(); void muatData();
    if (apa === 'belum') { catat({ d: 's', t: 'Apa yang belum saya isi?' }); jalankan('belum'); } else gambar(true);
    if (!apa && matchMedia('(hover: hover) and (pointer: fine)').matches) $('#as-tulis').focus({ preventScroll: true }); else p.querySelector('.as-tutup').focus({ preventScroll: true });
    papanKetik();
  }
  function tutup(pindah) { terbuka = false; tata(); if (!pindah && pemicu?.isConnected) pemicu.focus({ preventScroll: true }); }
  // HP: lembar mengikuti tinggi layar yang tersisa saat papan ketik muncul.
  function papanKetik() { const v = window.visualViewport, p = $('#nuris-asisten'); if (!v || !p) return; const bawah = Math.max(0, innerHeight - v.height - v.offsetTop); p.style.setProperty('--as-bawah', bawah + 'px'); p.style.setProperty('--as-tinggi', v.height + 'px'); }
  window.visualViewport?.addEventListener('resize', papanKetik); window.visualViewport?.addEventListener('scroll', papanKetik);
  addEventListener('resize', () => { if (terbuka) tata(); }); addEventListener('hashchange', () => setTimeout(() => { if (!diAplikasi()) dariSini = false; tata(); }, 0));
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && terbuka && $('#nuris-asisten')?.contains(d.activeElement)) { e.stopPropagation(); tutup(); } });

  /* ---------- Tombol asisten di samping lonceng ---------- */
  const GAYA_TOMBOL = '.nuris-ai-btn{position:relative;flex:none;display:inline-grid;place-items:center;box-sizing:border-box;width:40px;height:40px;margin:0;padding:0;border:1px solid #d5e5da;border-radius:12px;background:#e9f5ed;color:#0d5c30;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .15s ease}'
    + '.nuris-ai-btn svg{display:block;width:22px;height:22px}.nuris-ai-btn:hover{background:#d9eee0}.nuris-ai-btn[aria-expanded="true"]{border-color:#0d4a28;background:#0d4a28;color:#fff}'
    + '.nuris-ai-btn::after{content:"";position:absolute;inset:-4px}.nuris-ai-btn:focus-visible{outline:3px solid #17873f;outline-offset:2px}:is(.tm-bar,.nps-bar)>.nuris-ai-btn{margin-left:auto}@media(max-width:639px){header.sticky>div:has(>.nuris-ai-btn){gap:6px}header.sticky>div>.nuris-ai-btn{width:36px;height:36px}header.sticky>div:has(>.nuris-ai-btn)>h1{font-size:16px}}@media print{.nuris-ai-btn{display:none!important}}';
  /** Letak tombol pada bilah atas: [wadah, elemen sesudahnya]. Selalu tepat sebelum lonceng; aplikasi tanpa lonceng memakai ujung kanan bilah. */
  function tempat(doc) {
    const q = (s) => doc.querySelector(s);
    if (doc === d) { const p = q('#workspace:not([hidden]) .topbar .profile'); return p && [p, p.querySelector('.nuris-bell-wrap') || p.firstElementChild]; }
    let x = q('.nuris-topbar .nuris-toolbar-actions'); // SIMKA
    if (x) return [x, [...x.children].find((e) => e.querySelector('button[aria-label^="Notifikasi"]')) || null];
    x = q('header.sticky h1'); // Mutabaah: lonceng tepat sesudah judul
    if (x) return [x.parentElement, x.nextElementSibling];
    x = q('.ns-head .nuris-toolbar-actions') || q('.tm-bar') || q('.nps-bar'); // Yaumiyyah, Rapor, Absensi, Monitoring · Tasmi' · Infrastruktur
    return x && [x, null];
  }
  const semuaDok = () => [d, ...[...d.querySelectorAll('#frames iframe')].map((f) => { try { return f.contentDocument; } catch (e) { return null; } })].filter(Boolean);
  function pasangDi(doc) {
    const t = tempat(doc); let b = doc.nurisAiBtn;
    if (!t) return;
    if (!b) {
      const g = doc.createElement('style'); g.textContent = GAYA_TOMBOL; doc.head.append(g);
      b = doc.nurisAiBtn = doc.createElement('button'); b.type = 'button'; b.className = 'nuris-ai-btn'; b.innerHTML = IKON.ai; b.title = 'Tanya asisten AI';
      b.setAttribute('aria-label', 'Tanya asisten AI'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', String(terbuka));
      b.addEventListener('click', (e) => { e.stopPropagation(); if (terbuka) tutup(); else buka(undefined, b); });
    }
    const w = t[0], sesudah = t[1] === b ? b.nextElementSibling : t[1];
    if (b.parentElement !== w || (sesudah ? b.nextElementSibling !== sesudah : b !== w.lastElementChild)) w.insertBefore(b, sesudah);
  }
  // Bilah atas digambar ulang oleh aplikasinya sendiri (React atau innerHTML), jadi tombol dipasang lagi setiap kali hilang.
  function jaga(doc) {
    if (!doc?.body || doc.nurisAiJaga) return; doc.nurisAiJaga = true;
    const cek = () => { if (token()) pasangDi(doc); };
    new (doc.defaultView || window).MutationObserver(cek).observe(doc.body, { childList: true, subtree: true }); cek();
  }
  function jagaBingkai(f) {
    const mulai = () => { try { if (f.contentDocument?.URL !== 'about:blank') jaga(f.contentDocument); } catch (e) {} tata(); };
    f.addEventListener('load', mulai); mulai();
  }
  const adaTombol = () => { const f = $('#frames iframe:not([hidden])'); try { return !!f?.contentDocument?.nurisAiBtn?.isConnected; } catch (e) { return false; } };
  const nyalakan = () => { for (const x of semuaDok()) x.nurisAiBtn?.setAttribute('aria-expanded', String(terbuka)); };
  function pasang() {
    if (!token()) return;
    jaga(d); pasangDi(d);
    const w = $('#frames');
    if (w && !w.nurisAiJaga) { w.nurisAiJaga = true; [...w.children].forEach(jagaBingkai); new MutationObserver((L) => { for (const m of L) m.addedNodes.forEach((n) => { if (n.tagName === 'IFRAME') jagaBingkai(n); }); }).observe(w, { childList: true }); }
    window.NurisTugas?.gambar?.();
  }
  function hapus() { seq++; log = []; data = null; sibuk = false; mode = ''; terbuka = false; dariSini = false; try { sessionStorage.removeItem(KUNCI); } catch (e) {} for (const s of ['#nuris-asisten', '#as-tirai', '#as-pil']) $(s)?.remove(); d.nurisAiBtn?.remove(); d.body.classList.remove('as-samping', 'as-kunci'); }
  window.NurisAsisten = { pasang, buka, tutup, hapus, tanya };
  pasang();
})();
