// Uji klien kartu Tugas isian (jsdom): node nuris-tugas.uji-klien.cjs [contoh.json]
let JSDOM; try { ({ JSDOM } = require('/tmp/pw/node_modules/jsdom')); } catch { ({ JSDOM } = require('jsdom')); }
const fs = require('fs'); const R = require('path').resolve(__dirname, '../..') + '/';
const src = fs.readFileSync(R + 'deploy/nuris-tugas.js', 'utf8');
const contoh = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/uji/lubna.json', 'utf8'));
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
let gagal = 0; const cek = (ok, m) => { console.log((ok ? 'LULUS ' : 'GAGAL ') + m); if (!ok) gagal++; };
async function halaman(tugas, ai) {
  const dom = new JSDOM('<!doctype html><html><head></head><body><main id="home"><div class="home-heading"><h1>Salam</h1></div><section id="app-grid"></section></main></body></html>', { url: 'https://contoh.workers.dev/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; w.localStorage.setItem('mut_token', 'tok123'); w.localStorage.setItem('mut_user', JSON.stringify({ nama: 'Usth. Contoh' }));
  w.__minta = [];
  w.fetch = async (u, o) => { w.__minta.push({ u, body: JSON.parse(o.body) }); const r = /ai\/bantu/.test(u) ? ai() : { ok: true, ...tugas }; return { ok: true, json: async () => r }; };
  w.eval(src); await tunggu(30); return w;
}
(async () => {
  let w = await halaman(contoh, () => ({ ok: true, saran: 'Ustadzah, mari dahulukan absensi hari ini.' }));
  const k = w.document.getElementById('nuris-tugas');
  cek(k && k.previousElementSibling.className === 'home-heading', 'kartu tampil tepat di bawah salam Beranda');
  cek(k.querySelectorAll(':scope > ul > li').length === contoh.tugas.length, 'semua tugas tampil sesuai daftar server (' + contoh.tugas.length + ')');
  cek(!w.__minta.some((m) => /ai\/bantu/.test(m.u)), 'AI tidak dipanggil sebelum diminta (hemat jatah)');
  k.querySelector('.nt-tanya').click(); await tunggu(30);
  cek(/mari dahulukan absensi/.test(k.querySelector('.nt-ai').textContent) && !k.querySelector('.nt-tanya'), 'Ringkas dengan AI: ringkasan tampil, tombolnya hilang');
  const ai = w.__minta.find((m) => /ai\/bantu/.test(m.u));
  cek(ai && ai.body.jenis === 'ringkas-tugas' && ai.body.konteks.putri === true && !/Usth|Contoh/.test(JSON.stringify(ai.body)), 'ke AI hanya judul & angka (tanpa nama)');
  cek(w.__minta[0].u.endsWith('/functions/v1/tugas/saya'), 'daftar diambil dari fungsi tugas');
  w.NurisTugas.muat(true); await tunggu(30); k.querySelector('.nt-tanya').click(); await tunggu(30);
  cek(w.__minta.filter((m) => /ai\/bantu/.test(m.u)).length === 1, 'AI tidak dipanggil ulang bila tugas sama pada hari yang sama');
  // tautan
  const tombol = [...k.querySelectorAll('li a')];
  const bSetor = tombol.find((a) => /Rekap setoran/.test(a.getAttribute('aria-label'))); bSetor.click(); cek(w.location.hash === '#setor', 'Isi sekarang (setoran) membuka #setor');
  const bJuz = tombol.find((a) => /juz/.test(a.getAttribute('aria-label'))); bJuz.click(); cek(w.location.hash === '#mutabaah', 'tanda juz membuka Mutabaah (menu Santri)');
  if (contoh.tim) cek(/SMP Akhwat/.test(k.querySelector('details summary').textContent) && k.querySelectorAll('.nt-tim li').length === contoh.tim.musyrif.filter((x) => x.total).length, 'koordinator melihat ringkasan musyrif/ah unitnya');
  // AI gagal → ringkasan biasa tetap
  w = await halaman(contoh, () => ({ ok: false, error: { message: 'Jatah AI gratis hari ini sudah habis.' } }));
  w.document.querySelector('.nt-tanya').click(); await tunggu(30);
  cek(/^Didahulukan: /.test(w.document.querySelector('#nuris-tugas .nt-ai').textContent), 'AI habis/gagal → ringkasan tanpa AI tetap tampil');
  // tidak ada tugas
  w = await halaman({ ...contoh, tugas: [], tim: undefined }, () => { throw new Error('tidak boleh'); });
  cek(/sudah lengkap/.test(w.document.getElementById('nuris-tugas').textContent) && !w.__minta.some((m) => /ai\/bantu/.test(m.u)), 'tanpa tugas: pesan lengkap, AI tidak dipanggil');
  // yaumiyyah
  w = await halaman({ ...contoh, tugas: [{ id: 'akhlak', judul: 'Penilaian akhlak semester', jumlah: 3, satuan: 'santri', rincian: 'x', tautan: 'yaumiyyah:akhlak' }] }, () => ({ ok: true, saran: 'ok' }));
  w.document.querySelector('#nuris-tugas li a').click();
  cek(!w.document.querySelector('.nt-tanya'), 'satu tugas: tanpa tombol AI');
  cek(w.location.hash === '#yaumiyyah' && w.sessionStorage.getItem('nuris_yaum_awal') === 'akhlak', 'akhlak membuka Mutabaah Yaumiyyah langsung ke menu Akhlak');
  w.NurisTugas.hapus(); cek(!w.document.getElementById('nuris-tugas'), 'keluar akun → kartu dihapus');
  console.log(gagal ? `\n${gagal} gagal` : '\nSemua uji klien lulus'); process.exit(gagal ? 1 : 0);
})();
