/* Mutabaah › Mushaf (19 Des 2026)
 * Mushaf Madinah (pembagian halaman 604 hal. / 15 baris dari portal.mushaf_ayat) untuk menyimak bacaan santri langsung:
 *  - pilih santri → tombol mikrofon bulat → Tahsin / Ziyadah / Murajaah → kata yang sedang dibaca disorot (Ikuti Bacaan:
 *    Tilawa Lite di perangkat; audio tidak dikirim/disimpan) → Berhenti → rekap bacaan + nilai → tersimpan ke setoran
 *    HARI INI santri itu (digabung dengan isian yang sudah ada, sama seperti Setor).
 *  - Tanpa mikrofon: "Tandai manual" (ketuk nomor ayat awal lalu ayat akhir).
 *  - Ketuk kata untuk menandai kesalahan (khafi → jali → lupa → hapus); nilai disarankan, musyrif yang memutuskan.
 *  - Ukuran huruf bisa diperbesar/diperkecil (disimpan per perangkat). Teks Utsmani Tanzil, huruf Amiri Quran.
 * Dimuat oleh nuris-shell.js; semua data & penyimpanan lewat API Mutabaah yang sama (antrean offline ikut berlaku).
 * Analisis tajwid (HisnLabs) tidak dipakai di Mushaf. */
(function () {
  'use strict';
  if (window.NurisMushaf) return;
  const GABUNG = { '2:181': 3, '8:6': 4, '13:37': 8 };
  const idxTampil = (s, a, w) => { const m = GABUNG[`${s}:${a}`]; return m !== undefined && w > m ? w - 2 : w - 1; };
  const WAQF = /^[\u06D6-\u06DC\u06E9]{1,2}$/;
  const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const POT = { khafi: 0.5, jali: 1, lupa: 3 };
  const KELAS = { wrong_word: 'jali', added_word: 'jali', omitted_word: 'lupa', skipped_passage: 'lupa' };
  const LBL = { t: 'Tahsin', z: 'Ziyadah', m: 'Murajaah' }, KOL = { t: 'tahsin', z: 'ziyadah', m: 'murajaah' };
  const TEKS_KOL = { t: 'tahsin_teks', z: 'ziyadah_surat', m: 'murajaah_juz' };
  const CONSTRAINTS = { audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const ICON = {
    mic: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
    kiri: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    kanan: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    cari: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    orang: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    tangan: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 13V5a2 2 0 0 1 4 0v6m0-1V4a2 2 0 0 1 4 0v7m0-3a2 2 0 0 1 4 0v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L4 14.5a2 2 0 0 1 3-2.6L8 13"/></svg>',
  };
  const CSS = `
@font-face{font-family:"Nuris Mushaf";font-display:swap;src:url("https://static.qurancdn.com/fonts/quran/hafs/uthmanic_hafs/UthmanicHafs1Ver18.woff2") format("woff2"),url("https://cdn.jsdelivr.net/gh/mustafa0x/qpc-fonts/various-woff2/UthmanicHafs1%20Ver09.woff2") format("woff2"),url("https://raw.githubusercontent.com/mustafa0x/qpc-fonts/f93bf5f3/various-woff2/UthmanicHafs1%20Ver09.woff2") format("woff2")}
@font-face{font-family:"Nuris Mushaf Cadangan";font-display:swap;src:url(https://cdnjs.cloudflare.com/ajax/libs/fontsource-amiri-quran/5.3.0/files/amiri-quran-arabic-400-normal.woff2) format("woff2"),url(/fonts/nuris-amiri-400.woff2) format("woff2")}
.nmf,.nmf-luar{--nmf-bg:#f4f1e8;--nmf-page:#ffffff;--nmf-ink:#14261c;--nmf-muted:#6b7a71;--nmf-line:#e6dfcc;--nmf-card:#fff;--nmf-pine:#0d4a28;--nmf-leaf:#158743;--nmf-gold:#b8860b;--nmf-kini:#f8dcae;--nmf-baca:#e3f2e8;--nmf-blue:#2b7bd6;font:15px/1.45 "Plus Jakarta Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.nmf{position:fixed;top:0;bottom:0;left:var(--nmf-left,0);right:0;z-index:25;background:var(--nmf-bg);color:var(--nmf-ink);display:flex;flex-direction:column}
html.dark :is(.nmf,.nmf-luar),html[data-nuris-theme=dark] :is(.nmf,.nmf-luar){--nmf-bg:#0c1611;--nmf-page:#13201a;--nmf-ink:#ebf1ec;--nmf-muted:#9fb3a7;--nmf-line:#26362d;--nmf-card:#16241c;--nmf-kini:#6b4f17;--nmf-baca:#173a26}
.nmf *,.nmf-luar,.nmf-luar *{box-sizing:border-box}
.nmf-top{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;border-bottom:1px solid var(--nmf-line);background:var(--nmf-page);flex-wrap:nowrap}
.nmf-btn{flex:none;appearance:none;border:1px solid var(--nmf-line);background:var(--nmf-card);color:var(--nmf-ink);border-radius:12px;min-height:40px;padding:6px 12px;font:inherit;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.nmf-btn:focus-visible,.nmf-k:focus-visible,.nmf-no:focus-visible,.nmf-fab:focus-visible,.nmf-info:focus-visible{outline:3px solid #2f9e62;outline-offset:2px}
.nmf-btn.pri{background:var(--nmf-leaf);border-color:var(--nmf-leaf);color:#fff}.nmf-btn.ghost{background:transparent}.nmf-btn:disabled{opacity:.5}
.nmf-btn.ikon{width:40px;padding:0;justify-content:center;border-color:transparent;background:transparent}
.nmf-btn-santri{max-width:34vw}.nmf-santri{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-block;min-width:0}
.nmf-info{flex:1;min-width:0;border:0;background:none;color:var(--nmf-ink);font:inherit;text-align:center;cursor:pointer;padding:2px 4px;border-radius:10px;line-height:1.25}
.nmf-info b{display:block;font-size:16px;font-weight:800;color:var(--nmf-pine);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.dark .nmf-info b,html[data-nuris-theme=dark] .nmf-info b{color:#bfe6cc}
.nmf-info b span{font-size:12px;color:var(--nmf-muted)}.nmf-info small{display:block;color:var(--nmf-muted);font-size:12.5px}
.nmf-status{display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--nmf-pine);color:#fff;font-size:13px}.nmf-status b{font-weight:800}.nmf-status .nmf-lv{flex:0 0 70px;height:6px;border-radius:9px;background:#ffffff33;overflow:hidden}.nmf-status .nmf-lv i{display:block;height:100%;background:#7be3a0;width:0}
.nmf-status.tandai{background:#7a5a10}
.nmf-rec{width:9px;height:9px;border-radius:50%;background:#ff6b5b;animation:nmfkedip 1.1s infinite}@keyframes nmfkedip{50%{opacity:.25}}
.nmf-scroll{flex:1;overflow:auto;background:var(--nmf-page);-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding:0 0 calc(170px + env(safe-area-inset-bottom))}
.nmf-lembar{max-width:780px;margin:0 auto;background:var(--nmf-page);border-left:1px solid var(--nmf-line);border-right:1px solid var(--nmf-line);min-height:100%}
.nmf-hal{padding:14px 20px 6px}
.nmf-pisah{display:flex;align-items:center;gap:12px;padding:6px 20px 14px;color:var(--nmf-muted);font-size:13px;font-variant-numeric:tabular-nums}
.nmf-pisah::before,.nmf-pisah::after{content:"";flex:1;height:1px;background:var(--nmf-line)}
.nmf-surat{margin:6px 0 4px;border:1.5px solid var(--nmf-gold);border-radius:14px;padding:6px 12px;text-align:center;color:var(--nmf-pine);background:color-mix(in srgb,var(--nmf-gold) 8%,transparent);display:flex;justify-content:space-between;align-items:center;gap:8px}
.nmf-surat b{font-size:16px}.nmf-surat-no{font-size:12px;color:var(--nmf-muted);font-weight:600}
html.dark .nmf-surat,html[data-nuris-theme=dark] .nmf-surat{color:#e9d9a8}
.nmf-basmalah{text-align:center;font-family:"Nuris Mushaf","Nuris Mushaf Cadangan","KFGQPC Uthmanic Script HAFS",serif;font-size:calc(var(--nmf-fs,26px) * .95);line-height:1.9;margin:2px 0 0}
.nmf-teks{font-family:"Nuris Mushaf","Nuris Mushaf Cadangan","KFGQPC Uthmanic Script HAFS","Scheherazade New",serif;font-size:var(--nmf-fs,26px);line-height:1.95;text-align:justify;margin:0;direction:rtl;color:var(--nmf-ink)}
.nmf-k{border-radius:8px;cursor:pointer;transition:background .15s,box-shadow .15s}
.nmf-k.baca{background:color-mix(in srgb,var(--nmf-baca) 75%,transparent)}
.nmf-k.kini{background:var(--nmf-kini);box-shadow:0 0 0 .14em var(--nmf-kini)}
html.dark .nmf-k.kini,html[data-nuris-theme=dark] .nmf-k.kini{color:#fff}
.nmf-k.e-khafi{text-decoration:underline 2px #c98a12;text-underline-offset:.4em;color:#8a5a00}
.nmf-k.e-jali{text-decoration:underline wavy #c0392b;text-underline-offset:.4em;color:#b3261e}
.nmf-k.e-lupa{background:#fde2df;color:#9b1c14;text-decoration:line-through #c0392b 2px}
html.dark .nmf-k.e-lupa,html[data-nuris-theme=dark] .nmf-k.e-lupa{background:#4a1d19;color:#ffb4ab}
.nmf-no{display:inline-grid;place-items:center;width:1.12em;height:1.12em;vertical-align:-.12em;margin:0 .06em;padding:0;border:0;border-radius:50%;cursor:pointer;color:var(--nmf-pine);font:700 calc(var(--nmf-fs,26px) * .4)/1 "Nuris Mushaf Cadangan","Plus Jakarta Sans",sans-serif;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cg fill='none' stroke='%23b8860b'%3E%3Ccircle cx='20' cy='20' r='16.5' stroke-width='1.4'/%3E%3Ccircle cx='20' cy='20' r='13' stroke-width='.8'/%3E%3C/g%3E%3Cg fill='%23158743'%3E%3Ccircle cx='20' cy='1.8' r='1.6'/%3E%3Ccircle cx='20' cy='38.2' r='1.6'/%3E%3Ccircle cx='1.8' cy='20' r='1.6'/%3E%3Ccircle cx='38.2' cy='20' r='1.6'/%3E%3Ccircle cx='7.1' cy='7.1' r='1.2'/%3E%3Ccircle cx='32.9' cy='7.1' r='1.2'/%3E%3Ccircle cx='7.1' cy='32.9' r='1.2'/%3E%3Ccircle cx='32.9' cy='32.9' r='1.2'/%3E%3C/g%3E%3C/svg%3E") center/contain no-repeat}
html.dark .nmf-no,html[data-nuris-theme=dark] .nmf-no{color:#bfe6cc}
.nmf-no.baca{background-color:var(--nmf-baca)}.nmf-no.jangkar{box-shadow:0 0 0 3px var(--nmf-gold)}
.nmf-fab{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(98px + env(safe-area-inset-bottom));z-index:26;width:64px;height:64px;border-radius:50%;border:0;display:grid;place-items:center;background:var(--nmf-blue);color:#fff;box-shadow:0 10px 26px #2b7bd666;cursor:pointer}
@media (min-width:768px){.nmf-fab{bottom:28px}.nmf-scroll{padding-bottom:120px}}
.nmf-fab.on{box-shadow:0 0 0 6px #2b7bd633,0 10px 26px #2b7bd666;animation:nmfdenyut 1.6s infinite}
@keyframes nmfdenyut{50%{box-shadow:0 0 0 14px #2b7bd61a,0 10px 26px #2b7bd666}}
@media (prefers-reduced-motion:reduce){.nmf-fab.on,.nmf-rec{animation:none}}
.nmf-menu{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(172px + env(safe-area-inset-bottom));z-index:32;background:var(--nmf-card);color:var(--nmf-ink);border:1px solid var(--nmf-line);border-radius:18px;box-shadow:0 18px 40px #0003;padding:8px;display:flex;flex-direction:column;gap:6px;min-width:220px}
@media (min-width:768px){.nmf-menu{bottom:104px}}
.nmf-menu button{border:0;background:transparent;color:var(--nmf-ink);font:inherit;font-weight:700;text-align:left;padding:11px 12px;border-radius:12px;display:flex;align-items:center;gap:10px;cursor:pointer}.nmf-menu button:hover,.nmf-menu button:focus-visible{background:var(--nmf-baca)}
.nmf-menu .bul{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;color:#fff}.nmf-menu small{display:block;font-weight:500;color:var(--nmf-muted);font-size:12px}
.nmf-scrim{position:fixed;inset:0;z-index:33;background:#06180e8c}
.nmf-sheet{position:fixed;left:0;right:0;bottom:0;z-index:34;max-width:760px;margin:0 auto;max-height:92dvh;background:var(--nmf-card);color:var(--nmf-ink);border-radius:22px 22px 0 0;display:flex;flex-direction:column;box-shadow:0 -14px 40px #0004}
.nmf-sheet header{padding:14px 16px 10px;border-bottom:1px solid var(--nmf-line)}.nmf-sheet h2{margin:0;font-size:17px}.nmf-sheet header p{margin:4px 0 0;color:var(--nmf-muted);font-size:13px}
.nmf-body{overflow:auto;padding:12px 16px;display:flex;flex-direction:column;gap:10px}
.nmf-sheet footer{display:flex;gap:8px;flex-wrap:wrap;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--nmf-line)}
.nmf-input{width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--nmf-line);background:var(--nmf-card);color:var(--nmf-ink);font:inherit}
.nmf-list{display:flex;flex-direction:column;gap:6px}
.nmf-item{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--nmf-line);border-radius:14px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;width:100%}
.nmf-item:hover,.nmf-item[aria-pressed=true]{border-color:var(--nmf-leaf);background:var(--nmf-baca)}
.nmf-item b{display:block}.nmf-item small{display:block;color:var(--nmf-muted);font-size:12px}
.nmf-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.nmf-chip{font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--nmf-baca);color:var(--nmf-pine)}
html.dark .nmf-chip,html[data-nuris-theme=dark] .nmf-chip{color:#bfe6cc}
.nmf-kotak{border:1px solid var(--nmf-line);border-radius:14px;padding:10px 12px}.nmf-kotak h3{margin:0 0 4px;font-size:13px;color:var(--nmf-muted)}
.nmf-nilai{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.nmf-nilai button{min-height:46px;border-radius:12px;border:1px solid var(--nmf-line);background:var(--nmf-card);color:var(--nmf-ink);font:inherit;font-weight:800;font-size:17px;cursor:pointer}
.nmf-nilai button[aria-pressed=true]{background:var(--nmf-leaf);border-color:var(--nmf-leaf);color:#fff}
.nmf-muted{color:var(--nmf-muted);font-size:12.5px;margin:0}
.nmf-galat{color:#b3261e;font-weight:700;margin:0}
.nmf-toast{position:fixed;left:50%;bottom:calc(170px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:36;background:#0d4a28;color:#fff;padding:10px 16px;border-radius:12px;font-weight:700;max-width:92vw;font-size:13.5px}
.nmf-toast.err{background:#b3261e}
.nmf-juz{display:flex;flex-wrap:wrap;gap:6px}.nmf-juz button{min-width:44px;min-height:38px;border-radius:10px;border:1px solid var(--nmf-line);background:var(--nmf-card);color:var(--nmf-ink);font:inherit;font-weight:700;cursor:pointer}

.nmf-hal.nmf-qcf{font-size:var(--nmf-fs,26px);direction:rtl;color:var(--nmf-ink);padding:10px 20px 4px}
.nmf-qcf .nmf-baris{display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap;gap:0 .06em;line-height:1.95}
.nmf-qcf .nmf-baris.tengah{justify-content:center;gap:0 .22em}
.nmf-lembar.ukur .nmf-qcf .nmf-baris{display:inline-flex!important;justify-content:flex-start!important;gap:0 .06em!important;width:auto!important}
.nmf-qcf .nmf-bsm{font-family:"Nuris Mushaf","Nuris Mushaf Cadangan",serif;font-size:.92em}
.nmf-qcf .nmf-surat{font-size:15px;margin:4px 0 2px}.nmf-qcf .nmf-surat b{font-family:"Nuris Mushaf","Nuris Mushaf Cadangan",serif;font-size:calc(var(--nmf-fs,26px) * .8);font-weight:400}
.nmf-no.nmf-no-qcf{width:auto;height:auto;background:none;font:inherit;font-family:inherit;color:var(--nmf-pine);border-radius:50%;padding:0;vertical-align:baseline;margin:0}
html.dark .nmf-no.nmf-no-qcf,html[data-nuris-theme=dark] .nmf-no.nmf-no-qcf{color:#9fd8b3}
.nmf-lembar.alir .nmf-qcf{text-align:justify;line-height:2}
.nmf-lembar.alir .nmf-qcf .nmf-baris:not(.nmf-bsm){display:inline;white-space:normal}
.nmf-hal.nmf-tunggu{min-height:calc(var(--nmf-fs,26px) * 30);display:grid;place-items:center}
.nmf-putar{width:22px;height:22px;border-radius:50%;border:3px solid var(--nmf-line);border-top-color:var(--nmf-leaf);animation:nmfputar .8s linear infinite}@keyframes nmfputar{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.nmf-putar{animation:none}}
`;

  let A = null, root = null;
  const S = {
    hal: 1, fs: Math.max(16, Math.min(60, +ls.get('nmf-font', 26) || 26)), teks: null, pages: null,
    santri: null, rows: null, tanggal: '', jenis: null, fase: 'diam', progres: '', ikut: true,
    pel: null, sesi: null, siap: null, cek: new Map(), tandaManual: new Map(), ayatManual: new Map(), jangkar: -1, kini: null, sel: null,
    nilai: '', catatan: '', menu: false, sheet: null, cari: '', simpan: false,
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let KUM = null;
  const dariIdx = (g) => { let s = 1; while (s < 114 && KUM[s] <= g) s++; return { n: s, a: g - KUM[s - 1] + 1 }; };
  const halAyat = (i) => Math.floor(A.mushaf().mulai[i] / 15) + 1;

  function toast(t, err) { document.querySelector('.nmf-toast')?.remove(); const d = document.createElement('div'); d.className = 'nmf-toast nmf-luar' + (err ? ' err' : ''); d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 4200); }

  // ---------- data ----------
  async function muatTeks() {
    if (S.teks) return;
    const url = '/ikuti-bacaan/quran-uthmani.json?v=1';
    let r;
    try { const c = await caches.open('nuris-ikuti-v1'); r = await c.match(url); if (!r) { r = await fetch(url); if (r.ok) await c.put(url, r.clone()); } } catch { r = await fetch(url); }
    if (!r || !r.ok) throw new Error('Teks mushaf belum tersedia. Periksa koneksi lalu buka lagi.');
    S.teks = (await r.json()).ayat;
  }
  async function siapkanData() {
    const j = A.muatMushaf(); if (j) await j;
    if (!A.mushaf()) throw new Error('Data halaman mushaf belum tersedia. Periksa koneksi lalu buka lagi.');
    await muatTeks();
    if (!S.pages) { S.pages = Array.from({ length: 605 }, () => []); for (let i = 0; i < 6236; i++) { const p = halAyat(i); if (p >= 1 && p <= 604) S.pages[p].push(i); } }
  }
  async function muatSantri() {
    S.tanggal = A.tglHariIni();
    const d = await A.mutApi('getSetoranHarian', [S.tanggal]);
    S.rows = new Map((d.rows || []).map((r) => [r.santri_id, r]));
    if (S.santri && S.rows.has(S.santri.santri_id)) S.santri = S.rows.get(S.santri.santri_id);
  }

  // ---------- tampilan halaman ----------
  // Teks Tanzil → konvensi Mushaf Madinah (QPC) untuk tampilan saja (indeks kata Ikuti Bacaan tidak berubah):
  //  tanwin tatabu' (idgham/ikhfa'): fathatan/dammatan + mim kecil bawah, kasratan + mim kecil atas → tanwin terbuka (U+08F0–08F2);
  //  iqlab: tanwin + mim kecil → harakat tunggal + mim kecil (seperti cetakan Madinah).
  const madinah = (t) => t.replace(/\u064B\u06ED/g, '\u08F0').replace(/\u064C\u06ED/g, '\u08F1').replace(/\u064D\u06E2/g, '\u08F2')
    .replace(/\u064B\u06E2/g, '\u064E\u06E2').replace(/\u064C\u06E2/g, '\u064F\u06E2').replace(/\u064D\u06ED/g, '\u0650\u06ED');
  function kataAyat(i) {
    return madinah(S.teks[i]).split(' ').reduce((acc, w) => { if (WAQF.test(w) && acc.length) acc[acc.length - 1] += ' ' + w; else acc.push(w); return acc; }, []);
  }
  function setBaca() { // ayat (indeks global) yang dihitung dibaca: hasil Ikuti Bacaan ∪ tandai manual
    const set = new Set();
    if (S.pel) for (const g of S.pel.usulan()) for (let i = A.idxAyat(g.n, g.a); i <= A.idxAyat(g.m, g.b); i++) set.add(i);
    for (const [g, on] of S.ayatManual) { if (on) set.add(g); else set.delete(g); }
    return set;
  }
  function kesalahan() { // Map 'g:w' → jenis (khafi|jali|lupa); tanda manual mengalahkan mesin
    const m = new Map();
    for (const c of S.cek.values()) {
      const j = KELAS[c.errorClass]; if (!j || !(c.state === 'confirmed' || (c.state === 'suspected' && c.due))) continue;
      const g = A.idxAyat(c.location.surah, c.location.ayah), w = idxTampil(c.location.surah, c.location.ayah, c.location.word);
      m.set(`${g}:${w}`, j);
    }
    for (const [k, j] of S.tandaManual) { if (j) m.set(k, j); else m.delete(k); }
    return m;
  }
  function juzHal(p) { const i = S.pages[p][0]; if (i == null) return ''; const { n, a } = dariIdx(i); return A.juzAyat(n, a); }
  // ---- Halaman bersambung (gulir vertikal seperti mushaf digital): hanya beberapa halaman di sekitar posisi yang dirender ----
  const JENDELA = 3; // halaman di atas & di bawah halaman aktif yang dipertahankan di DOM
  // ---- Tata letak Mushaf Madinah per baris (15 baris, sama dengan cetakan) ----
  // Data per halaman: zonetecde/mushaf-layout (baris, judul surat, basmalah, kata + lokasi s:a:k + glif QPC V2).
  // Huruf per halaman: QPC V2 (KFGQPC 1421H, CDN quran.com) — setiap kata satu glif, jadi bentuk & pemenggalan baris
  // sama dengan cetakan. Disimpan di Cache API agar halaman yang pernah dibuka tetap tampil saat offline.
  // Bila data/huruf gagal dimuat, halaman itu memakai teks Tanzil yang mengalir (cadangan).
  const DATA_URL = (p) => `https://cdn.jsdelivr.net/gh/zonetecde/mushaf-layout@main/mushaf/page-${String(p).padStart(3, '0')}.json`;
  const FONT_URL = (p) => [`https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${p}.woff2`, `https://cdn.jsdelivr.net/gh/mustafa0x/qpc-fonts/mushaf-v2/QCF2${String(p).padStart(3, '0')}.woff2`];
  const CACHE_TL = 'nuris-mushaf-v2';
  S.lay = new Map(); S.janjiHal = new Map();
  async function ambilCache(url, jenis) {
    let r;
    try { const c = await caches.open(CACHE_TL); r = await c.match(url); if (!r) { r = await fetch(url, { mode: 'cors' }); if (r.ok) await c.put(url, r.clone()); } }
    catch { r = await fetch(url, { mode: 'cors' }); }
    if (!r || !r.ok) throw new Error('gagal ' + url);
    return jenis === 'json' ? r.json() : r.arrayBuffer();
  }
  function muatHal(p) {
    if (S.lay.has(p)) return Promise.resolve(S.lay.get(p));
    if (!S.janjiHal.has(p)) S.janjiHal.set(p, (async () => {
      const data = await ambilCache(DATA_URL(p), 'json');
      let buf = null;
      for (const u of FONT_URL(p)) { try { buf = await ambilCache(u, 'buf'); break; } catch {} }
      if (!buf) throw new Error('huruf');
      const ff = new FontFace(`nmfp${p}`, buf); await ff.load(); document.fonts.add(ff);
      S.lay.set(p, data); return data;
    })().catch(() => { S.lay.set(p, null); return null; }).finally(() => S.janjiHal.delete(p)));
    return S.janjiHal.get(p);
  }
  function isiTataLetak(p, data) {
    const baca = setBaca(), salah = kesalahan();
    let html = '';
    for (const l of data.lines || []) {
      if (l.type === 'surah-header') {
        const n = +l.surah; html += `<div class="nmf-surat nmf-surat-qcf"><span class="nmf-surat-no">${n}</span><b lang="ar" dir="rtl">${esc(l.text || '')}</b><span class="nmf-surat-no">${esc(A.SURAT[n - 1]?.[0] || '')}</span></div>`;
      } else if (l.type === 'basmala') {
        html += `<div class="nmf-baris nmf-bsm tengah" lang="ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div> `;
      } else {
        const ws = (l.words || []).map((w) => {
          const [s, a, k] = String(w.location).split(':').map(Number), g = A.idxAyat(s, a), kk = k - 1;
          const [gl, nomor] = String(w.qpcV2 || '').split(' ');
          const b = baca.has(g), e = salah.get(`${g}:${kk}`);
          return `<span class="nmf-k${b ? ' baca' : ''}${e ? ' e-' + e : ''}" data-g="${g}" data-w="${kk}">${esc(gl)}</span>`
            + (nomor ? ` <button type="button" class="nmf-no nmf-no-qcf${b ? ' baca' : ''}${S.jangkar === g ? ' jangkar' : ''}" data-no="${g}" aria-label="Ayat ${a} ${esc(A.SURAT[s - 1][0])}">${esc(nomor)}</button>` : '');
        }).join(' ');
        html += `<div class="nmf-baris" lang="ar">${ws}</div> `;
      }
    }
    return `<article class="nmf-hal nmf-qcf" data-hal="${p}" style="font-family:nmfp${p},'Nuris Mushaf','Nuris Mushaf Cadangan',serif" aria-label="Halaman ${p}">${html}</article>`;
  }
  /** Ukuran huruf "pas satu halaman": baris penuh tepat selebar kolom. Juga menandai baris pendek (rata tengah). */
  function hitungFit() {
    const box = root?.querySelector('.nmf-scroll'), lb = box?.querySelector('.nmf-lembar'); if (!lb) return;
    const art = lb.querySelector('.nmf-hal.nmf-qcf'); if (!art) return;
    const lebar = art.clientWidth - parseFloat(getComputedStyle(art).paddingLeft) - parseFloat(getComputedStyle(art).paddingRight);
    lb.classList.add('ukur');
    const ws = [...art.querySelectorAll('.nmf-baris:not(.nmf-bsm)')].map((b) => b.scrollWidth).filter(Boolean).sort((a, b) => b - a);
    lb.classList.remove('ukur');
    if (!ws.length || !lebar) return;
    const acuan = ws[0]; // baris terlebar: tidak ada baris yang melewati kolom
    const fsKini = parseFloat(getComputedStyle(art).fontSize) || S.fs;
    const fit = Math.max(12, Math.floor((fsKini * lebar / acuan) * 0.985 * 10) / 10);
    if (!S.fit || Math.abs(fit - S.fit) > 0.3) { const z = S.fit ? S.fs / S.fit : Math.max(1, +ls.get('nmf-zoom', 1) || 1); S.fit = fit; S.fs = Math.max(fit, Math.min(fit * ZOOM_MAKS, fit * z)); aturFs(); }
    tandaiTengah();
  }
  /** Seperti cetakan Madinah: semua baris rata kanan-kiri; hanya basmalah dan halaman 1–2 yang rata tengah. */
  function tandaiTengah() {
    const lb = root?.querySelector('.nmf-lembar'); if (!lb || lb.classList.contains('alir')) return;
    for (const art of lb.querySelectorAll('.nmf-hal.nmf-qcf')) { const awal = +art.dataset.hal <= 2; for (const b of art.querySelectorAll('.nmf-baris')) b.classList.toggle('tengah', b.classList.contains('nmf-bsm') || awal); }
  }
  function htmlTanzil(p) {
    const list = S.pages[p] || [];
    const baca = setBaca(), salah = kesalahan();
    let html = '', para = '';
    const tutupPara = () => { if (para) { html += `<p class="nmf-teks" lang="ar">${para}</p>`; para = ''; } };
    for (const i of list) {
      const { n, a } = dariIdx(i);
      if (a === 1) {
        tutupPara();
        html += `<div class="nmf-surat"><span class="nmf-surat-no">${n}</span><b>${esc(A.SURAT[n - 1][0])}</b><span class="nmf-surat-no">${A.SURAT[n - 1][1]} ayat</span></div>`;
        if (n !== 1 && n !== 9) html += `<p class="nmf-basmalah" lang="ar">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>`;
      }
      const b = baca.has(i);
      para += kataAyat(i).map((w, k) => { const e = salah.get(`${i}:${k}`); return `<span class="nmf-k${b ? ' baca' : ''}${e ? ' e-' + e : ''}" data-g="${i}" data-w="${k}">${esc(w)}</span>`; }).join(' ')
        + ` <button type="button" class="nmf-no${b ? ' baca' : ''}${S.jangkar === i ? ' jangkar' : ''}" data-no="${i}" aria-label="Ayat ${a} ${esc(A.SURAT[n - 1][0])}">${AR(a)}</button> `;
    }
    tutupPara();
    return `<article class="nmf-hal" data-hal="${p}" aria-label="Halaman ${p}">${html}</article>`;
  }
  function htmlHal(p) {
    const pisah = `<div class="nmf-pisah" data-pisah="${p}"><span>${p}</span></div>`;
    if (S.lay.has(p)) { const d = S.lay.get(p); return (d ? isiTataLetak(p, d) : htmlTanzil(p)) + pisah; }
    muatHal(p).then(() => gantiHal(p));
    return `<article class="nmf-hal nmf-tunggu" data-hal="${p}" aria-label="Memuat halaman ${p}" aria-busy="true"><span class="nmf-putar" aria-hidden="true"></span></article>` + pisah;
  }
  /** Halaman selesai dimuat: ganti kerangka; bila berada di atas layar, posisi gulir dijaga. */
  function gantiHal(p) {
    const box = root?.querySelector('.nmf-scroll'), lama = box?.querySelector(`.nmf-hal[data-hal="${p}"]`); if (!lama || !lama.classList.contains('nmf-tunggu')) return;
    const t = document.createElement('div'); t.innerHTML = S.lay.get(p) ? isiTataLetak(p, S.lay.get(p)) : htmlTanzil(p);
    const baru = t.firstElementChild, atas = lama.getBoundingClientRect().bottom <= box.getBoundingClientRect().top + 4, h0 = box.scrollHeight;
    lama.replaceWith(baru);
    if (atas) box.scrollTop += box.scrollHeight - h0;
    if (!S.fit && S.lay.get(p)) hitungFit(); else tandaiTengah();
    if (S.tujuan && S.tujuan.p === p) { const el = box.querySelector(S.tujuan.sel); if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - (S.tujuan.tengah ? box.clientHeight * 0.35 : 4); S.tujuan = null; }
    S.sel = null; sorotKini(false);
  }
  function elHal(p) { const t = document.createElement('div'); t.innerHTML = htmlHal(p); return [...t.children]; }
  /** Render ulang jendela halaman di sekitar p dan gulir ke awal halaman p (atau ke elemen tertentu). */
  function renderHal(target) {
    const box = root.querySelector('.nmf-scroll'); if (!box || !S.pages) return;
    const p = S.hal;
    S.r0 = Math.max(1, p - 1); S.r1 = Math.min(604, p + 2);
    let html = ''; for (let q = S.r0; q <= S.r1; q++) html += htmlHal(q);
    box.innerHTML = `<div class="nmf-lembar">${html}</div>`;
    S.sel = null;
    const el = target ? box.querySelector(target) : box.querySelector(`.nmf-hal[data-hal="${p}"]`);
    if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - (target ? box.clientHeight * 0.35 : 4);
    S.tujuan = box.querySelector(`.nmf-hal[data-hal="${p}"]`)?.classList.contains('nmf-tunggu') ? { p, sel: target || `.nmf-hal[data-hal="${p}"]`, tengah: !!target } : null;
    if (!S.tujuan && target && !box.querySelector(target)) S.tujuan = null;
    terapkanMode(); if (S.fit) tandaiTengah();
    sorotKini(false); renderInfo();
  }
  function perluasJendela() {
    const box = root.querySelector('.nmf-scroll'), lb = box?.querySelector('.nmf-lembar'); if (!lb) return;
    // tambah di bawah
    while (S.r1 < 604 && box.scrollHeight - box.scrollTop - box.clientHeight < box.clientHeight * 1.5) { S.r1++; lb.append(...elHal(S.r1)); }
    // tambah di atas (posisi gulir dipertahankan)
    while (S.r0 > 1 && box.scrollTop < box.clientHeight * 1.2) {
      const h0 = box.scrollHeight; S.r0--; lb.prepend(...elHal(S.r0)); box.scrollTop += box.scrollHeight - h0;
    }
    // buang halaman yang jauh
    while (S.r1 - S.hal > JENDELA + 2) { lb.querySelector(`[data-pisah="${S.r1}"]`)?.remove(); lb.querySelector(`.nmf-hal[data-hal="${S.r1}"]`)?.remove(); S.r1--; }
    while (S.hal - S.r0 > JENDELA + 2) { const a = lb.querySelector(`.nmf-hal[data-hal="${S.r0}"]`), b = lb.querySelector(`[data-pisah="${S.r0}"]`); const h0 = box.scrollHeight; a?.remove(); b?.remove(); box.scrollTop -= h0 - box.scrollHeight; S.r0++; }
  }
  function halTerlihat() {
    const box = root.querySelector('.nmf-scroll'); const y = box.getBoundingClientRect().top + box.clientHeight * 0.12;
    for (const a of box.querySelectorAll('.nmf-hal')) { const r = a.getBoundingClientRect(); if (r.bottom >= y) return +a.dataset.hal; }
    return S.hal;
  }
  let antreGulir = 0;
  function diGulir() {
    if (antreGulir) return;
    antreGulir = requestAnimationFrame(() => {
      antreGulir = 0; if (!root || S.pinch) return;
      const p = halTerlihat(); if (p !== S.hal) { S.hal = p; ls.set('nmf-hal', String(p)); renderInfo(); }
      perluasJendela();
    });
  }
  function renderInfo() {
    const i = root.querySelector('.nmf-info'); if (!i || !S.pages) return;
    const list = S.pages[S.hal]; const f = list.length ? dariIdx(list[0]) : null;
    i.innerHTML = `<b>${f ? `${f.n}. ${esc(A.SURAT[f.n - 1][0])}` : ''} <span aria-hidden="true">⌄</span></b><small>Juz ${juzHal(S.hal)} · hlm ${S.hal}</small>`;
  }
  function sorotKini(gulir) {
    const k = S.kini; if (!k) { S.sel?.classList.remove('kini'); S.sel = null; return; }
    let el = root.querySelector(`.nmf-k[data-g="${k.g}"][data-w="${k.w}"]`);
    if (!el && S.ikut && gulir !== false) { S.hal = halAyat(k.g); renderHal(`.nmf-k[data-g="${k.g}"][data-w="${k.w}"]`); el = root.querySelector(`.nmf-k[data-g="${k.g}"][data-w="${k.w}"]`); }
    if (el === S.sel) return;
    S.sel?.classList.remove('kini'); S.sel = el; if (!el) return;
    el.classList.add('kini');
    if (gulir !== false && S.ikut) { const r = el.getBoundingClientRect(), box = root.querySelector('.nmf-scroll').getBoundingClientRect(); if (r.top < box.top + 70 || r.bottom > box.bottom - 170) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  function tandaiBaca() { // perbarui sorotan ayat terbaca tanpa merender ulang halaman
    const baca = setBaca();
    for (const el of root.querySelectorAll('.nmf-k, .nmf-no')) { const g = +(el.dataset.g ?? el.dataset.no); el.classList.toggle('baca', baca.has(g)); }
  }
  function renderStatus() {
    const s = root.querySelector('.nmf-status-wadah'); if (!s) return;
    const fab = root.querySelector('.nmf-fab');
    if (fab) { fab.classList.toggle('on', S.fase === 'dengar' || S.fase === 'muat'); fab.innerHTML = S.fase === 'dengar' || S.fase === 'muat' ? ICON.stop : S.fase === 'tandai' ? '✓' : ICON.mic;
      fab.setAttribute('aria-label', S.fase === 'dengar' || S.fase === 'muat' ? 'Berhenti menyimak' : S.fase === 'tandai' ? 'Selesai menandai' : 'Mulai menyimak'); }
    if (S.fase === 'muat') s.innerHTML = `<div class="nmf-status" role="status"><span class="nmf-rec"></span><span style="flex:1">${esc(S.progres || 'Menyiapkan…')}</span><button type="button" class="nmf-btn ghost" style="color:#fff;border-color:#ffffff55;min-height:34px" data-a="henti">Batal</button></div>`;
    else if (S.fase === 'dengar') {
      const k = S.pel?.keadaan, st = k?.stabil;
      s.innerHTML = `<div class="nmf-status" role="status"><span class="nmf-rec"></span><span style="flex:1"><b>${LBL[S.jenis]} · ${esc(nmSantri())}</b><br>${st ? `${esc(A.SURAT[st.surah - 1][0])} ${st.ayah} · ${setBaca().size} ayat terbaca${k.status === 'ragu' ? ' · menahan posisi…' : ''}` : 'Mencari ayat yang dibaca…'}</span><span class="nmf-lv" aria-hidden="true"><i></i></span></div>`;
    } else if (S.fase === 'tandai') s.innerHTML = `<div class="nmf-status tandai" role="status"><span style="flex:1"><b>${LBL[S.jenis]} · ${esc(nmSantri())}</b><br>Ketuk nomor ayat awal lalu ayat akhir · ketuk kata untuk menandai kesalahan · ${setBaca().size} ayat</span><button type="button" class="nmf-btn ikon" style="min-height:34px;width:38px" data-a="dengar-lagi" aria-label="Simak dengan mikrofon">${ICON.mic}</button><button type="button" class="nmf-btn" style="min-height:34px" data-a="rekap">Selesai</button></div>`;
    else s.innerHTML = '';
  }
  const nmSantri = () => S.santri ? S.santri.nama : 'Belum pilih santri';
  function renderTop() {
    const t = root.querySelector('.nmf-top'); if (!t) return;
    t.innerHTML = `<button type="button" class="nmf-btn nmf-btn-santri" data-a="pilih-santri" aria-label="Pilih santri: ${esc(nmSantri())}">${ICON.orang}<span class="nmf-santri">${esc(nmSantri())}</span></button>
      <button type="button" class="nmf-info" data-a="cari" aria-label="Buka surat, juz, atau halaman"></button>
      <button type="button" class="nmf-btn ikon" data-a="cari" aria-label="Cari surat, juz, atau halaman">${ICON.cari}</button>`;
    renderInfo();
  }
  function renderMenu() {
    document.querySelector('.nmf-menu')?.remove();
    if (!S.menu) return;
    const m = document.createElement('div'); m.className = 'nmf-menu nmf-luar'; m.setAttribute('role', 'menu'); m.addEventListener('click', klik);
    const warna = { t: '#3b6fb6', z: '#158743', m: '#c98a12' };
    m.innerHTML = ['t', 'z', 'm'].map((j) => `<button type="button" role="menuitem" data-a="mulai" data-j="${j}"><span class="bul" style="background:${warna[j]}">${LBL[j][0]}</span><span>${LBL[j]}<small>${j === 't' ? 'Perbaikan bacaan' : j === 'z' ? 'Hafalan baru' : 'Mengulang hafalan'}</small></span></button>`).join('')
      + `<button type="button" role="menuitem" data-a="manual"><span class="bul" style="background:#6b7a71">${ICON.tangan}</span><span>Tandai manual<small>Tanpa mikrofon</small></span></button>`;
    document.body.append(m); m.querySelector('button')?.focus();
  }

  // ---------- lembar (santri, cari, rekap) ----------
  function bukaSheet(jenis) { S.sheet = jenis; renderSheet(); }
  function tutupSheet() { S.sheet = null; document.querySelector('.nmf-sheet-root')?.remove(); }
  function ringkas(r, k) { const L = r?.[KOL[k]]?.baris_total || 0, t = r?.[TEKS_KOL[k]] || '', n = r?.['nilai_' + KOL[k]] || ''; return t || L ? `${LBL[k]}: ${t || A.teksHB(L)}${n ? ' · ' + n : ''}` : ''; }
  function renderSheet() {
    document.querySelector('.nmf-sheet-root')?.remove();
    if (!S.sheet) return;
    const w = document.createElement('div'); w.className = 'nmf-sheet-root nmf-luar'; w.addEventListener('click', klik);
    let head = '', body = '', foot = '';
    if (S.sheet === 'santri') {
      head = `<h2>Pilih santri</h2><p>Setoran hari ini (${esc(S.tanggal)}) tercantum di bawah nama.</p>`;
      if (!S.rows) body = '<p class="nmf-muted">Memuat daftar santri…</p>';
      else {
        const q = S.cari.toLowerCase().trim();
        const list = [...S.rows.values()].filter((r) => !q || String(r.nama).toLowerCase().includes(q));
        body = `<input class="nmf-input" type="search" data-cari placeholder="Cari nama santri…" value="${esc(S.cari)}" aria-label="Cari nama santri">
          <div class="nmf-list">${list.map((r) => { const ch = ['t', 'z', 'm'].map((k) => ringkas(r, k)).filter(Boolean); return `<button type="button" class="nmf-item" data-a="santri" data-id="${esc(r.santri_id)}" aria-pressed="${S.santri?.santri_id === r.santri_id}"><span><b>${esc(r.nama)}</b><small>${esc([r.unit, r.tingkat ? 'tingkat ' + r.tingkat : '', r.program].filter(Boolean).join(' · '))}</small>${ch.length ? `<span class="nmf-chips">${ch.map((c) => `<span class="nmf-chip">${esc(c)}</span>`).join('')}</span>` : '<small>Belum ada setoran hari ini</small>'}</span></button>`; }).join('') || '<p class="nmf-muted">Tidak ada santri.</p>'}</div>`;
      }
      foot = `<button type="button" class="nmf-btn ghost" data-a="tutup-sheet">Tutup</button>`;
    } else if (S.sheet === 'cari') {
      const q = S.cari.toLowerCase().replace(/[^a-z0-9]/g, '');
      const sr = A.SURAT.map(([nm, n], i) => ({ nm, n, i: i + 1 })).filter((x) => !q || x.nm.toLowerCase().replace(/[^a-z0-9]/g, '').includes(q) || String(x.i) === q);
      head = `<h2>Buka mushaf</h2><p>Cari surat, pilih juz, atau ketik nomor halaman.</p>`;
      body = `<input class="nmf-input" type="search" data-cari placeholder="Nama/nomor surat, mis. mulk, 67" value="${esc(S.cari)}" aria-label="Cari surat">
        <div class="nmf-kotak"><h3>Halaman (1–604)</h3><div style="display:flex;gap:8px"><input class="nmf-input" inputmode="numeric" data-halaman value="${S.hal}" aria-label="Nomor halaman"><button type="button" class="nmf-btn pri" data-a="ke-hal">Buka</button></div></div>
        <div class="nmf-kotak"><h3>Juz</h3><div class="nmf-juz">${Array.from({ length: 30 }, (_, i) => `<button type="button" data-a="juz" data-j="${i + 1}">${i + 1}</button>`).join('')}</div></div>
        <div class="nmf-list">${sr.slice(0, 114).map((x) => `<button type="button" class="nmf-item" data-a="surat" data-n="${x.i}"><span><b>${x.i}. ${esc(x.nm)}</b><small>${x.n} ayat · hal. ${halAyat(A.idxAyat(x.i, 1))}</small></span></button>`).join('')}</div>`;
      foot = `<button type="button" class="nmf-btn ghost" data-a="tutup-sheet">Tutup</button>`;
    } else if (S.sheet === 'rekap') {
      const baca = [...setBaca()].sort((a, b) => a - b);
      const segs = []; for (const g of baca) { const { n, a } = dariIdx(g), p = segs[segs.length - 1]; if (p && p.m === n && p.b === a - 1) p.b = a; else if (p && A.idxAyat(p.m, p.b) + 1 === g) { p.m = n; p.b = a; } else segs.push({ n, a, m: n, b: a }); }
      const L = segs.length ? A.barisDari(A.rentangSeg(segs)) : 0;
      const sal = kesalahan(); const hit = { khafi: 0, jali: 0, lupa: 0 }; for (const j of sal.values()) hit[j]++;
      const pot = hit.khafi * POT.khafi + hit.jali * POT.jali + hit.lupa * POT.lupa, skor = Math.max(0, 100 - pot);
      const saran = skor >= 90 ? 'A' : skor >= 80 ? 'B+' : skor >= 70 ? 'B' : 'C';
      if (!S.nilai) S.nilai = saran;
      const r = S.santri, lama = r ? ringkas(r, S.jenis) : '';
      S.rekap = { segs, L };
      head = `<h2>Rekap ${LBL[S.jenis]} · ${esc(nmSantri())}</h2><p>Akan ditambahkan ke setoran hari ini (${esc(S.tanggal)}), sama seperti mengisi di Setor.</p>`;
      body = `<div class="nmf-kotak"><h3>Bacaan</h3>${segs.length ? `<b>${esc(A.teksSeg(segs))}</b><p class="nmf-muted">${baca.length} ayat · ${A.teksHB(L || 0)}</p>` : '<p class="nmf-galat">Belum ada ayat yang terbaca. Lanjut membaca, atau tandai manual (ketuk nomor ayat).</p>'}</div>
        ${lama ? `<div class="nmf-kotak"><h3>Sudah tercatat hari ini</h3><p class="nmf-muted">${esc(lama)}</p></div>` : ''}
        <div class="nmf-kotak"><h3>Kesalahan</h3><p class="nmf-muted">${hit.khafi} khafi (−0,5) · ${hit.jali} jali (−1) · ${hit.lupa} lupa (−3) → saran nilai <b>${saran}</b> (${String(skor).replace('.', ',')})</p><p class="nmf-muted">Ketuk kata di mushaf untuk menandai/menghapus kesalahan. Saran dari mesin dapat keliru; keputusan pada musyrif.</p></div>
        <div><h3 class="nmf-muted" style="margin:0 0 6px">Nilai ${LBL[S.jenis]}</h3><div class="nmf-nilai" role="group" aria-label="Nilai">${A.NILAI_H.map((h) => `<button type="button" data-a="nilai" data-h="${h}" aria-pressed="${S.nilai === h}">${h}</button>`).join('')}</div></div>
        <label class="nmf-muted" for="nmf-cat">Catatan (opsional)</label><textarea id="nmf-cat" class="nmf-input" rows="2" maxlength="300" data-catatan>${esc(S.catatan)}</textarea>`;
      foot = `<button type="button" class="nmf-btn ghost" data-a="buang">Buang</button><button type="button" class="nmf-btn" data-a="lanjut">Lanjut membaca</button><span style="flex:1"></span><button type="button" class="nmf-btn pri" data-a="simpan" ${!segs.length || S.simpan ? 'disabled' : ''}>${S.simpan ? 'Menyimpan…' : 'Simpan ke setoran'}</button>`;
    }
    w.innerHTML = `<div class="nmf-scrim" data-a="${S.sheet === 'rekap' ? 'lanjut' : 'tutup-sheet'}"></div><section class="nmf-sheet" role="dialog" aria-modal="true" aria-label="${S.sheet === 'santri' ? 'Pilih santri' : S.sheet === 'cari' ? 'Buka mushaf' : 'Rekap bacaan'}"><header>${head}</header><div class="nmf-body">${body}</div><footer>${foot}</footer></section>`;
    document.body.append(w);
    const inp = w.querySelector('[data-cari]'); if (inp) { inp.addEventListener('input', () => { S.cari = inp.value; const pos = inp.selectionStart; renderSheet(); const n = document.querySelector('.nmf-sheet-root [data-cari]'); n.focus(); try { n.setSelectionRange(pos, pos); } catch {} }); }
    w.querySelector('[data-catatan]')?.addEventListener('input', (e) => (S.catatan = e.target.value));
  }

  // ---------- menyimak ----------
  let mesinJanji = null;
  function ambilMesin() {
    return (mesinJanji ??= (async () => {
      const r = await A.ikutiAmbil('mesin');
      if (!r.ok) throw new Error(r.status === 403 ? 'Ikuti Bacaan tidak aktif untuk akun ini. Gunakan Tandai manual.' : 'Mesin pendengar gagal dimuat (cek koneksi).');
      const url = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
      try { return await import(url); } finally { URL.revokeObjectURL(url); }
    })().catch((e) => { mesinJanji = null; throw e; }));
  }
  function siapkanMic() {
    const md = navigator.mediaDevices;
    if (!window.isSecureContext) throw new Error('Halaman harus dibuka lewat HTTPS.');
    if (!md?.getUserMedia || typeof AudioWorkletNode === 'undefined' || typeof WebAssembly === 'undefined') throw new Error('Browser ini belum mendukung mikrofon untuk fitur ini. Gunakan Tandai manual.');
    const context = new AudioContext(); void context.resume().catch(() => {});
    const stream = md.getUserMedia(CONSTRAINTS); stream.catch(() => {});
    let lepas = false;
    return { context, stream, release() { if (lepas) return; lepas = true; void stream.then((s) => s.getTracks().forEach((t) => t.stop()), () => {}); void context.close().catch(() => {}); } };
  }
  function pesanGalat(e) {
    const n = e?.name || '', r = e?.reason || '';
    if (r === 'denied' || n === 'NotAllowedError' || n === 'SecurityError') return 'Izin mikrofon ditolak. Izinkan mikrofon di pengaturan browser, atau gunakan Tandai manual.';
    if (r === 'unavailable' || n === 'NotFoundError') return 'Mikrofon tidak ditemukan.';
    if (n === 'TilawaLoadError' || n === 'ModelIntegrityError' || /fetch|network|load/i.test(String(e?.message))) return 'Model pendengar gagal dimuat (cek koneksi; pemakaian pertama mengunduh ± 60 MB).';
    return e?.message ? String(e.message) : 'Mikrofon tidak dapat dijalankan di perangkat ini.';
  }
  function sesiBaru(jenis) {
    S.jenis = jenis; S.cek = new Map(); S.tandaManual = new Map(); S.ayatManual = new Map(); S.jangkar = -1; S.kini = null; S.nilai = ''; S.catatan = '';
    // Ziyadah/Tahsin/Murajaah: buka halaman lanjutan dari isian terakhir santri bila ada.
    const lalu = S.santri?.[KOL[jenis] + '_lalu'];
    const l = lalu && lalu.length ? A.lanjutAyat?.(lalu) : null;
    if (l && l.n) { const g = A.idxAyat(l.n, l.a); S.hal = halAyat(g); renderHal(`.nmf-k[data-g="${g}"][data-w="0"]`); }
  }
  /** Bekukan hasil sesi (ayat terbaca & kesalahan mesin) menjadi tanda manual, agar bisa dilanjutkan/disunting. */
  function bekukan() {
    if (S.pel) for (const g of setBaca()) if (!S.ayatManual.has(g)) S.ayatManual.set(g, true);
    for (const [k, j] of kesalahan()) if (!S.tandaManual.has(k)) S.tandaManual.set(k, j);
    S.pel = null; S.cek = new Map();
  }
  async function mulai(jenis, lanjut) {
    // Mikrofon disiapkan SINKRON di dalam ketukan (Safari iPhone).
    let siap;
    try { siap = siapkanMic(); } catch (e) { toast(pesanGalat(e), true); return; }
    S.menu = false; renderMenu();
    if (lanjut) bekukan(); else sesiBaru(jenis);
    S.siap = siap; S.fase = 'muat'; S.progres = 'Meminta izin mikrofon…'; S.ikut = true; renderStatus();
    try {
      await siap.stream;
      if (S.fase !== 'muat') { siap.release(); return; }
      S.progres = 'Memuat mesin pendengar…'; renderStatus();
      const modul = await A.ikutiSiapkan();
      if (!modul?._uji?.Pelacak) throw new Error('Ikuti Bacaan tidak aktif untuk akun ini. Gunakan Tandai manual.');
      const m = await ambilMesin();
      if (S.fase !== 'muat') { siap.release(); return; }
      S.pel = new modul._uji.Pelacak();
      const s = await m.dengar(siap, (e) => {
        if (e?.type === 'checker') { S.cek.set(e.id, e); jadwalTanda(); return; }
        if (S.pel.feed(e)) { const st = S.pel.keadaan.stabil; S.kini = st ? { g: A.idxAyat(st.surah, st.ayah), w: idxTampil(st.surah, st.ayah, st.kata) } : S.kini; jadwalTanda(); renderStatus(); }
        else if (e?.type === 'position' && e.state === 'locked' && S.pel.keadaan.status === 'stabil') { // kata maju di ayat yang sama
          const st = S.pel.keadaan.stabil, w = e.observed?.[0]?.word;
          if (st && w && w.surah === st.surah && w.ayah === st.ayah) { S.kini = { g: A.idxAyat(w.surah, w.ayah), w: idxTampil(w.surah, w.ayah, w.word) }; sorotKini(); }
        }
      }, (db) => { const b = root?.querySelector('.nmf-lv i'); if (b) b.style.width = `${Math.max(0, Math.min(100, (db + 70) * 2))}%`; },
      (q) => { S.progres = q.tahap === 'warmup' ? 'Menyiapkan model…' : `${q.tahap === 'model' ? 'Model' : 'Referensi'} ${q.dariCache ? '(dari cache) ' : ''}${q.persen}%`; renderStatus(); });
      S.siap = null;
      if (S.fase !== 'muat') { await s.stop(); return; }
      S.sesi = s; S.fase = 'dengar'; renderStatus();
    } catch (e) { siap.release(); S.siap = null; S.sesi = null; S.fase = 'diam'; renderStatus(); toast(pesanGalat(e), true); }
  }
  let antreTanda = 0;
  function jadwalTanda() { if (antreTanda) return; antreTanda = requestAnimationFrame(() => { antreTanda = 0; if (!root) return; tandaiBaca(); terapkanSalah(); sorotKini(); }); }
  function terapkanSalah() { const sal = kesalahan(); for (const el of root.querySelectorAll('.nmf-k')) { const e = sal.get(`${el.dataset.g}:${el.dataset.w}`); el.classList.toggle('e-khafi', e === 'khafi'); el.classList.toggle('e-jali', e === 'jali'); el.classList.toggle('e-lupa', e === 'lupa'); } }
  async function henti(keRekap = true) {
    S.siap?.release(); S.siap = null;
    const s = S.sesi; S.sesi = null;
    const tadi = S.fase;
    if (s) await s.stop().catch(() => {});
    if (tadi === 'dengar' && keRekap) { S.fase = 'rekap'; renderStatus(); bukaSheet('rekap'); }
    else { S.fase = 'diam'; renderStatus(); }
  }
  function mulaiManual() {
    S.menu = false; renderMenu();
    sesiBaru(S.pilihJenis || 'z'); S.pel = null; S.fase = 'tandai'; renderStatus(); tandaiBaca();
  }

  // ---------- simpan ke setoran harian ----------
  async function simpan() {
    if (S.simpan || !S.santri || !S.rekap?.segs.length) return;
    const r = S.santri, k = S.jenis, kol = KOL[k];
    const v = (x) => (x === '' || x == null ? '' : String(x));
    // Gabungkan dengan isian hari ini: rentang yang bisa dibaca ulang digabung tanpa ganda; teks bebas lama disambung.
    const lamaT = r[TEKS_KOL[k]] || '', lamaL = r[kol]?.baris_total || 0, lamaSeg = A.parseSeg(lamaT);
    let teks, L;
    if (lamaSeg && lamaSeg.length) {
      const set = new Set(); for (const g of [...lamaSeg, ...S.rekap.segs]) for (let i = A.idxAyat(g.n, g.a); i <= A.idxAyat(g.m || g.n, g.b); i++) set.add(i);
      const segs = []; for (const g of [...set].sort((a, b) => a - b)) { const { n, a } = dariIdx(g), p = segs[segs.length - 1]; if (p && A.idxAyat(p.m, p.b) + 1 === g) { p.m = n; p.b = a; } else segs.push({ n, a, m: n, b: a }); }
      teks = A.teksSeg(segs); L = A.barisDari(A.rentangSeg(segs)) || 0;
    } else { const baru = A.teksSeg(S.rekap.segs); teks = lamaT ? `${lamaT}; ${baru}` : baru; L = lamaL + (S.rekap.L || 0); }
    const Lc = (m) => (m === kol ? L : r[m]?.baris_total || 0);
    const hb = (m) => ({ [`${m}_hal`]: Math.floor(Lc(m) / 15), [`${m}_baris`]: Lc(m) % 15 });
    const catLama = String(r.catatan || '').trim(), catBaru = S.catatan.trim() ? `${LBL[k]} (Mushaf): ${S.catatan.trim()}` : '';
    const hadirAsli = r.ada && !r._hadirOtomatis; // belum ada isian hari ini → kehadiran diisi server (hadir penuh)
    const item = { santri_id: r.santri_id, hadir: hadirAsli ? v(r.hadir) : '', sakit: hadirAsli ? v(r.sakit) : '', izin: hadirAsli ? v(r.izin) : '', alfa: hadirAsli ? v(r.alfa) : '',
      ...hb('tahsin'), ...hb('ziyadah'), ...hb('murajaah'),
      nilai_tahsin: r.nilai_tahsin || '', nilai_ziyadah: r.nilai_ziyadah || '', nilai_murajaah: r.nilai_murajaah || '', nilai_makhraj: r.nilai_makhraj || '', nilai_tajwid: r.nilai_tajwid || '',
      tahsin_teks: r.tahsin_teks || '', ziyadah_surat: r.ziyadah_surat || '', murajaah_juz: r.murajaah_juz || '', catatan: [catLama, catBaru].filter(Boolean).join(' · ').slice(0, 1000) };
    item['nilai_' + kol] = S.nilai; item[TEKS_KOL[k]] = teks;
    S.simpan = true; renderSheet();
    const kirim = async (timpa) => A.mutApi('saveSetoranHarian', [S.tanggal, [item], timpa ? { timpa: true } : {}]);
    try {
      let h = await kirim(false);
      if (h && h.perlu_konfirmasi) {
        if (!confirm(`Catatan pekan ini untuk ${r.nama} sudah ditulis lewat mode pekanan.\n\nJika dilanjutkan, catatan pekanannya diganti dengan rekap dari setoran harian. Lanjutkan?`)) { S.simpan = false; renderSheet(); return; }
        h = await kirim(true);
      }
      // Perbarui salinan lokal agar isian berikutnya (juga saat offline) tergabung dengan benar.
      if (!r.ada) r._hadirOtomatis = true;
      r.ada = true; r[TEKS_KOL[k]] = teks; r[kol] = { ...(r[kol] || {}), baris_total: L }; r['nilai_' + kol] = S.nilai; r.catatan = item.catatan;
      S.simpan = false; S.fase = 'diam'; tutupSheet(); S.pel = null; S.cek = new Map(); S.tandaManual = new Map(); S.ayatManual = new Map(); S.kini = null; S.jangkar = -1;
      segarkan(); renderStatus();
      toast(h && h.offline ? `Tidak ada sinyal · ${LBL[k]} ${r.nama} disimpan di HP ini dan terkirim otomatis` : `${LBL[k]} ${r.nama} tersimpan: ${teks} · nilai ${S.nilai}`);
      try { window.dispatchEvent(new CustomEvent('nuris-offline-terkirim', { detail: { fn: 'saveSetoranHarian', sumber: 'mushaf' } })); } catch {}
      if (!(h && h.offline)) muatSantri().catch(() => {});
    } catch (e) { S.simpan = false; renderSheet(); toast(e.message || 'Gagal menyimpan.', true); }
  }

  // ---------- interaksi ----------
  function klik(e) {
    const t = e.target.closest('[data-a], .nmf-k, .nmf-no, .nmf-fab'); if (!t || !(root.contains(t) || t.closest('.nmf-luar'))) { if (S.menu && !e.target.closest('.nmf-menu')) { S.menu = false; renderMenu(); } return; }
    if (t.classList.contains('nmf-fab')) {
      if (S.fase === 'dengar' || S.fase === 'muat') { void henti(S.fase === 'dengar'); return; }
      if (S.fase === 'tandai') { S.fase = 'rekap'; renderStatus(); bukaSheet('rekap'); return; }
      if (S.fase === 'rekap') { bukaSheet('rekap'); return; }
      if (!S.santri) { S.setelahSantri = 'menu'; bukaSantri(); return; }
      S.menu = !S.menu; renderMenu(); return;
    }
    if (t.classList.contains('nmf-k')) {
      if (!['dengar', 'tandai', 'rekap'].includes(S.fase)) return;
      const kunci = `${t.dataset.g}:${t.dataset.w}`, kini = kesalahan().get(kunci) || '';
      const urut = ['', 'khafi', 'jali', 'lupa'], next = urut[(urut.indexOf(kini) + 1) % urut.length];
      S.tandaManual.set(kunci, next || null); terapkanSalah(); if (S.sheet === 'rekap') renderSheet(); return;
    }
    if (t.classList.contains('nmf-no')) {
      if (S.fase === 'diam') return;
      const g = +t.dataset.no, baca = setBaca();
      if (S.fase === 'tandai' && S.jangkar >= 0 && S.jangkar !== g) { const [a, b] = [Math.min(S.jangkar, g), Math.max(S.jangkar, g)]; for (let i = a; i <= b; i++) S.ayatManual.set(i, true); S.jangkar = -1; }
      else if (S.fase === 'tandai' && !baca.has(g)) { S.ayatManual.set(g, true); S.jangkar = g; }
      else { S.ayatManual.set(g, !baca.has(g)); S.jangkar = -1; }
      tandaiBaca(); root.querySelectorAll('.nmf-no.jangkar').forEach((x) => x.classList.remove('jangkar')); if (S.jangkar >= 0) t.classList.add('jangkar');
      renderStatus(); if (S.sheet === 'rekap') renderSheet(); return;
    }
    const a = t.dataset.a;
    if (a === 'fs-x') { S.fs = Math.max(18, Math.min(52, S.fs + +t.dataset.d)); ls.set('nmf-font', String(S.fs)); const h = root.querySelector('.nmf-hal'); if (h) h.style.setProperty('--nmf-fs', S.fs + 'px'); sorotKini(false); }
    else if (a === 'pilih-santri') { S.setelahSantri = ''; bukaSantri(); }
    else if (a === 'cari') { S.cari = ''; bukaSheet('cari'); }
    else if (a === 'tutup-sheet') tutupSheet();
    else if (a === 'santri') { S.santri = S.rows.get(t.dataset.id) || null; tutupSheet(); renderTop(); if (S.setelahSantri === 'menu') { S.menu = true; renderMenu(); } S.setelahSantri = ''; }
    else if (a === 'surat') { tutupSheet(); ke(halAyat(A.idxAyat(+t.dataset.n, 1))); }
    else if (a === 'juz') { tutupSheet(); const [n, ay] = A.AWAL_JUZ[+t.dataset.j - 1]; ke(halAyat(A.idxAyat(n, ay))); }
    else if (a === 'ke-hal') { const v = +document.querySelector('.nmf-sheet-root [data-halaman]')?.value; if (v >= 1 && v <= 604) { tutupSheet(); ke(v); } }
    else if (a === 'mulai') void mulai(t.dataset.j);
    else if (a === 'manual') { S.menu = false; renderMenu(); pilihJenisManual(); }
    else if (a === 'henti') void henti(false);
    else if (a === 'rekap') { S.fase = 'rekap'; renderStatus(); bukaSheet('rekap'); }
    else if (a === 'nilai') { S.nilai = t.dataset.h; renderSheet(); }
    else if (a === 'lanjut') { tutupSheet(); bekukan(); S.fase = 'tandai'; renderStatus(); }
    else if (a === 'dengar-lagi') void mulai(S.jenis, true);
    else if (a === 'buang') { if (!confirm('Buang hasil simakan ini? Tidak ada yang disimpan.')) return; tutupSheet(); S.fase = 'diam'; S.pel = null; S.cek = new Map(); S.tandaManual = new Map(); S.ayatManual = new Map(); S.kini = null; S.rekap = null; segarkan(); renderStatus(); }
    else if (a === 'simpan') void simpan();
  }
  function pilihJenisManual() {
    // Menu kecil untuk jenis setoran manual: pakai menu yang sama dengan tanda "manual".
    const m = document.createElement('div'); m.className = 'nmf-menu nmf-luar'; m.setAttribute('role', 'menu');
    m.innerHTML = '<p class="nmf-muted" style="padding:6px 10px 2px">Tandai manual untuk:</p>' + ['t', 'z', 'm'].map((j) => `<button type="button" role="menuitem" data-mj="${j}">${LBL[j]}</button>`).join('');
    document.body.append(m); m.querySelector('button').focus();
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-mj]'); if (!b) return; e.stopPropagation(); m.remove(); S.pilihJenis = b.dataset.mj; mulaiManual(); });
    setTimeout(() => document.addEventListener('click', function luar(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', luar, true); } }, true), 0);
  }
  async function bukaSantri() {
    S.cari = ''; bukaSheet('santri');
    if (!S.rows) { try { await muatSantri(); } catch (e) { toast(e.message || 'Daftar santri gagal dimuat (cek koneksi).', true); } if (S.sheet === 'santri') renderSheet(); }
  }
  function ke(p) { p = Math.max(1, Math.min(604, p | 0)); S.hal = p; S.ikut = S.fase !== 'dengar' || !S.kini ? true : halAyat(S.kini.g) === p; ls.set('nmf-hal', String(p)); renderHal(); }
  /** Render ulang halaman yang sedang tampil tanpa memindahkan posisi gulir (mis. setelah simpan/buang). */
  function segarkan() { const box = root?.querySelector('.nmf-scroll'); if (!box) return; const y = box.scrollTop; const lb = box.querySelector('.nmf-lembar'); if (!lb) return renderHal(); let h = ''; for (let q = S.r0; q <= S.r1; q++) h += htmlHal(q); lb.innerHTML = h; box.scrollTop = y; S.sel = null; sorotKini(false); }
  // ---- Cubit untuk memperbesar/memperkecil huruf (Ctrl + gulir di komputer). Kata di tengah cubitan tetap di tempatnya. ----
  const ZOOM_MAKS = 3;
  const aturFs = () => { root?.querySelector('.nmf-scroll')?.style.setProperty('--nmf-fs', S.fs + 'px'); terapkanMode(); };
  /** Lebih besar dari "pas satu halaman" → teks mengalir di dalam halaman (baris tidak lagi sama dengan cetakan). */
  function terapkanMode() { const lb = root?.querySelector('.nmf-lembar'); if (!lb) return; const alir = !!S.fit && S.fs > S.fit * 1.02; if (lb.classList.contains('alir') !== alir) { lb.classList.toggle('alir', alir); if (!alir) tandaiTengah(); } }
  const jarak = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  function jangkarDi(x, y) { const el = document.elementFromPoint(x, y)?.closest?.('.nmf-k, .nmf-no, .nmf-hal, .nmf-pisah'); return el && root.contains(el) ? { el, off: el.getBoundingClientRect().top - y, y } : null; }
  function ubahFs(fs, j) {
    const min = S.fit || 16, max = (S.fit || 26) * ZOOM_MAKS;
    fs = Math.max(min, Math.min(max, Math.round(fs * 10) / 10)); if (fs === S.fs) return;
    S.fs = fs; aturFs();
    if (j && j.el.isConnected) { const box = root.querySelector('.nmf-scroll'); box.scrollTop += j.el.getBoundingClientRect().top - (j.y + j.off); }
  }
  function pinchMulai(e) {
    if (e.touches.length !== 2 || S.sheet) return;
    const [a, b] = e.touches; S.pinch = { d0: jarak(e.touches), fs0: S.fs, j: jangkarDi((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2) };
  }
  let antrePinch = 0, rasioPinch = 1;
  function pinchGerak(e) {
    if (!S.pinch || e.touches.length !== 2) return;
    e.preventDefault(); rasioPinch = jarak(e.touches) / S.pinch.d0;
    if (!antrePinch) antrePinch = requestAnimationFrame(() => { antrePinch = 0; if (S.pinch) ubahFs(S.pinch.fs0 * rasioPinch, S.pinch.j); });
  }
  const simpanZoom = () => { if (S.fit) ls.set('nmf-zoom', String(Math.round((S.fs / S.fit) * 100) / 100)); };
  function pinchAkhir(e) { if (S.pinch && e.touches.length < 2) { S.pinch = null; simpanZoom(); diGulir(); } }
  function rodaZoom(e) { if (!e.ctrlKey) return; e.preventDefault(); const j = jangkarDi(e.clientX, e.clientY); ubahFs(S.fs * (e.deltaY < 0 ? 1.06 : 0.94), j); simpanZoom(); }
  const tombol = (e) => { if (e.key === 'Escape') { if (S.menu) { S.menu = false; renderMenu(); } else if (S.sheet && S.sheet !== 'rekap') tutupSheet(); } };
  const sembunyi = () => { if (document.visibilityState === 'hidden' && (S.fase === 'dengar' || S.fase === 'muat')) void henti(S.fase === 'dengar'); };

  async function buka(api, opsi = {}) {
    A = api; if (!KUM) { KUM = [0]; for (const [, n] of A.SURAT) KUM.push(KUM[KUM.length - 1] + n); }
    if (!document.getElementById('nmf-gaya')) { const g = document.createElement('style'); g.id = 'nmf-gaya'; g.textContent = CSS; document.head.append(g); }
    if (root) { root.hidden = false; posisi(); if (S.sheet) renderSheet(); return; }
    root = document.createElement('div'); root.className = 'nmf'; root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Mushaf');
    root.innerHTML = `<div class="nmf-top"></div><div class="nmf-status-wadah" aria-live="polite"></div><div class="nmf-scroll"><p class="nmf-muted" style="text-align:center;margin-top:40px">Memuat mushaf…</p></div><button type="button" class="nmf-fab" aria-label="Mulai menyimak" aria-haspopup="menu">${ICON.mic}</button>`;
    document.body.append(root);
    root.addEventListener('click', klik);
    const sc = root.querySelector('.nmf-scroll');
    sc.addEventListener('scroll', diGulir, { passive: true });
    sc.addEventListener('touchstart', pinchMulai, { passive: true }); sc.addEventListener('touchmove', pinchGerak, { passive: false });
    sc.addEventListener('touchend', pinchAkhir, { passive: true }); sc.addEventListener('touchcancel', pinchAkhir, { passive: true });
    sc.addEventListener('wheel', rodaZoom, { passive: false });
    for (const ev of ['gesturestart', 'gesturechange']) root.addEventListener(ev, (e) => e.preventDefault()); // Safari: jangan perbesar seluruh halaman
    aturFs();
    document.addEventListener('keydown', tombol); document.addEventListener('visibilitychange', sembunyi);
    addEventListener('resize', () => { posisi(); clearTimeout(S.tUkur); S.tUkur = setTimeout(() => { const z = S.fit ? S.fs / S.fit : 1; S.fit = 0; S.fs = 26 * z; aturFs(); requestAnimationFrame(hitungFit); }, 200); });
    posisi(); S.hal = Math.max(1, Math.min(604, +ls.get('nmf-hal', 582) || 582));
    renderTop(); renderStatus();
    try { await siapkanData(); renderHal(); if (ls.get('nmf-cubit', '') !== '1') { ls.set('nmf-cubit', '1'); toast('Cubit layar untuk memperbesar atau memperkecil huruf'); } } catch (e) { root.querySelector('.nmf-scroll').innerHTML = `<p class="nmf-galat" style="text-align:center;margin-top:40px">${esc(e.message)}</p>`; }
    muatSantri().catch(() => {});
  }
  function posisi() { if (!root) return; const as = document.querySelector('aside.kufi-pattern'); const r = as && as.offsetParent !== null ? as.getBoundingClientRect() : null; root.style.setProperty('--nmf-left', r && r.width && r.left < 10 ? Math.round(r.right) + 'px' : '0px'); }
  function tutup() { if (!root) return; if (S.fase === 'dengar' || S.fase === 'muat') void henti(S.fase === 'dengar'); root.hidden = true; S.menu = false; renderMenu(); if (S.sheet !== 'rekap') tutupSheet(); else document.querySelector('.nmf-sheet-root')?.remove(); }
  window.NurisMushaf = { buka, tutup, terbuka: () => !!root && !root.hidden, sibuk: () => S.fase === 'dengar' || S.fase === 'muat' || S.fase === 'tandai' || S.sheet === 'rekap' };
})();
