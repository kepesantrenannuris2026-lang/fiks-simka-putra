const { JSDOM } = require('/tmp/pw/node_modules/jsdom');
const fs = require('fs'); const R = '/home/claude/fiks-simka-putra/';
const src = fs.readFileSync(R + 'deploy/nuris-ai.js', 'utf8');
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
let gagal = 0; const cek = (ok, m) => { console.log((ok ? 'LULUS ' : 'GAGAL ') + m); if (!ok) gagal++; };
async function halaman(html, path, respons) {
  const dom = new JSDOM(`<!doctype html><html><head></head><body>${html}</body></html>`, { url: 'https://contoh.workers.dev' + path, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; w.localStorage.setItem('mut_token', 'tok123');
  w.__minta = [];
  w.fetch = async (u, o) => { w.__minta.push({ u, o: { ...o, body: JSON.parse(o.body) } }); const r = respons(); return { ok: r.status === 200, status: r.status, json: async () => r.body }; };
  w.eval(src); return w;
}
(async () => {
  // 1. Rapor: kolom di tabel, sebaris, konteks dari aplikasi, Pakai memicu input & tidak memicu handler dokumen lain.
  let w = await halaman('<table><tr><td><textarea data-ai="catatan-rapor" data-ai-tempat="sebaris" data-s="x1" maxlength="800"></textarea></td></tr></table><button id="lain">lain</button>', '/rapor-pesantren/', () => ({ status: 200, body: { ok: true, saran: 'Ananda rajin.' } }));
  let d = w.document, ta = d.querySelector('textarea'), masuk = [], klikDok = 0;
  w.NurisAIKonteks = { 'catatan-rapor': (el) => ({ kelas: '8', id: el.dataset.s }) };
  d.addEventListener('input', (e) => masuk.push(e.target.value)); d.addEventListener('click', () => klikDok++);
  let chip = d.querySelector('.nai-chip');
  cek(chip && chip.parentElement.classList.contains('nai-inline') && chip.parentElement.previousElementSibling === ta, 'tombol langsung tampil sebaris di bawah kolom tanpa perlu disentuh');
  cek(chip.textContent.trim() === 'AI' && chip.classList.contains('nai-kecil') && /Bantu tulis/.test(chip.title), 'di tabel tombolnya kecil "AI" (keterangan Bantu tulis)');
  ta.focus();
  chip.click(); await tunggu(20);
  const m = w.__minta[0];
  cek(m && m.u === '/ai/bantu' && m.o.headers.authorization === 'Bearer tok123' && m.o.body.jenis === 'catatan-rapor' && m.o.body.konteks.id === 'x1', 'permintaan ke /ai/bantu membawa token & konteks santri');
  cek(d.querySelector('.nai-text').textContent === 'Ananda rajin.', 'saran tampil di panel');
  cek(ta.value === '', 'kolom belum berubah sebelum Pakai (tidak otomatis)');
  d.querySelector('[data-nai=pakai]').click();
  cek(ta.value === 'Ananda rajin.' && masuk.at(-1) === 'Ananda rajin.', 'Pakai mengisi kolom & memicu event input (tercatat di aplikasi)');
  cek(klikDok === 0, 'klik tombol AI tidak diteruskan ke handler klik aplikasi');
  cek(!d.querySelector('.nai-panel') && d.activeElement === ta, 'panel tertutup setelah Pakai, fokus kembali ke kolom');
  // readonly tidak dapat chip
  w = await halaman('<textarea data-ai="catatan-rapor" readonly></textarea>', '/rapor-pesantren/', () => ({ status: 200, body: { ok: true, saran: 'x' } }));
  w.document.querySelector('textarea').focus(); cek(!w.document.querySelector('.nai-chip'), 'kolom hanya-baca tidak mendapat tombol AI');
  // tabel digambar ulang (innerHTML) → tombol ikut muncul lagi, tidak dobel
  w = await halaman('<div id="g"></div>', '/rapor-pesantren/', () => ({ status: 200, body: { ok: true, saran: 'x' } }));
  d = w.document; const g = d.getElementById('g');
  g.innerHTML = '<textarea data-ai="catatan-rapor" data-ai-tempat="sebaris"></textarea><textarea data-ai="catatan-rapor" data-ai-tempat="sebaris"></textarea>'; await tunggu(40);
  cek(d.querySelectorAll('.nai-chip').length === 2, 'kolom yang baru digambar langsung mendapat tombol');
  g.innerHTML = '<textarea data-ai="catatan-rapor" data-ai-tempat="sebaris"></textarea>'; await tunggu(40);
  cek(d.querySelectorAll('.nai-chip').length === 1, 'gambar ulang tidak membuat tombol dobel');
  // 2. Jendela kecil (pop) yang menyimpan saat diketuk di luar: menekan chip/panel tidak boleh dianggap "di luar".
  w = await halaman('<div class="rp-pop"><label>Catatan<textarea data-ai="catatan-rapor" data-ai-tempat="sebaris">poin: rajin</textarea></label></div>', '/rapor-pesantren/', () => ({ status: 200, body: { ok: true, saran: 'Rapi.' } }));
  d = w.document; const pop = d.querySelector('.rp-pop'); let luar = 0, esc = 0;
  d.addEventListener('pointerdown', (ev) => { if (!pop.contains(ev.target)) luar++; });
  pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') esc++; });
  chip = d.querySelector('.nai-chip');
  cek(chip.textContent.trim() === 'Rapikan dengan AI', 'label "Rapikan dengan AI" saat sudah ada poin');
  cek(pop.contains(chip), 'tombol AI berada di dalam jendela kecil');
  chip.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true })); chip.click(); await tunggu(20);
  cek(luar === 0, 'menekan tombol AI tidak memicu simpan-otomatis jendela kecil');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  d.querySelector('.nai-panel') ? null : null;
  cek(!d.querySelector('.nai-panel') && esc === 0, 'Esc menutup saran saja, jendela kecil tetap terbuka');
  // 3. SIMKA (React terkendali) dikenali dari placeholder; teks terlalu pendek ditolak tanpa memanggil server.
  w = await halaman('<div id="root"></div>', '/simka/', () => ({ status: 429, body: { ok: false, error: { message: 'Jatah AI gratis hari ini sudah habis.' } } }));
  d = w.document;
  global.window = w; global.document = d; global.navigator = w.navigator; global.HTMLElement = w.HTMLElement; global.IS_REACT_ACT_ENVIRONMENT = false;
  const React = require(R + 'node_modules/react'); const { createRoot } = require(R + 'node_modules/react-dom/client');
  let nilai = '';
  function App() { const [v, set] = React.useState(''); nilai = v; return React.createElement('textarea', { value: v, onChange: (e) => set(e.target.value), placeholder: 'Jelaskan detail kejadian, saksi, barang bukti, atau kesepakatan pembinaan...' }); }
  createRoot(d.getElementById('root')).render(React.createElement(App)); await tunggu(50);
  await tunggu(40); const st = d.querySelector('textarea'); chip = d.querySelector('.nai-chip');
  cek(chip && chip.classList.contains('nai-float') && d.body.contains(chip), 'SIMKA: tombol "Rapikan dengan AI" tampil tanpa perlu menyentuh kolom');
  chip.click(); await tunggu(20);
  cek(w.__minta.length === 0 && /Tulis dulu/.test(d.querySelector('.nai-text').textContent), 'SIMKA: catatan kosong tidak dikirim ke AI');
  // isi lewat React lalu minta; server menjawab jatah habis
  const set = Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, 'value').set;
  set.call(st, 'tadi malam keluar asrama jam 11 tanpa izin, saksi ustadz ali'); st.dispatchEvent(new w.Event('input', { bubbles: true })); await tunggu(20);
  d.querySelector('[data-nai=ulang]').click(); await tunggu(20);
  cek(w.__minta.at(-1)?.o.body.jenis === 'rapikan-pelanggaran' && /habis/.test(d.querySelector('.nai-text').textContent), 'SIMKA: pesan jatah habis tampil dengan rapi');
  cek(nilai.startsWith('tadi malam'), 'SIMKA: tulisan pengguna tetap utuh saat AI gagal');
  // berhasil → Pakai memperbarui state React
  w.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, saran: 'Santri keluar asrama pukul 23.00 tanpa izin.' }) });
  d.querySelector('[data-nai=ulang]').click(); await tunggu(20);
  d.querySelector('[data-nai=pakai]').click(); await tunggu(30);
  cek(nilai === 'Santri keluar asrama pukul 23.00 tanpa izin.', 'SIMKA: Pakai memperbarui isian React (tersimpan saat pengguna menekan Simpan)');
  console.log(gagal ? `\n${gagal} uji gagal` : '\nSemua uji klien lulus'); process.exit(gagal ? 1 : 0);
})();
