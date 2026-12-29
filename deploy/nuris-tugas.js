// Tugas isian musyrif/ah di Beranda portal (26 Des 2026; diringkas 28 Des 2026).
// Daftar dihitung server (fungsi `tugas`, tanpa AI) sehingga selalu tepat. Satu baris = satu tugas, seluruh baris bisa diketuk.
// Ringkasan AI (Workers AI, /ai/bantu) hanya diminta saat tombolnya diketuk dan bila tugas ≥ 2: hemat jatah gratis, dan satu tugas
// tidak perlu dirangkum. AI hanya menerima judul & angka tugas, tanpa nama santri. Bila AI gagal/jatah habis, tampil ringkasan biasa.
(function () {
  if (window.NurisTugas) return;
  var API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/tugas/saya';
  var NAMA_TUGAS = { setoran: 'Setoran', absensi: 'Absensi', yaumiyyah: 'Yaumiyyah', akhlak: 'Akhlak', juz: 'Tanda juz' };
  var data = null, dimuat = 0, sedang = false, aiSeq = 0;
  var token = function () { try { return localStorage.getItem('mut_token') || ''; } catch (e) { return ''; } };
  var putri = function () { try { return /^(usth|ustadzah|ustz)\b/i.test(JSON.parse(localStorage.getItem('mut_user') || '{}').nama || ''); } catch (e) { return false; } };
  function el(tag, cls, teks) { var e = document.createElement(tag); if (cls) e.className = cls; if (teks != null) e.textContent = teks; return e; }
  // Tautan langsung ke tempat isian.
  function buka(tujuan) {
    var p = tujuan.split(':'), app = p[0], bagian = p[1];
    if (app === 'yaumiyyah') {
      try { sessionStorage.setItem('nuris_yaum_awal', bagian); } catch (e) {}
      var fy = document.querySelector('iframe[data-id="yaumiyyah"]'); if (fy) try { fy.contentWindow.location.hash = bagian; } catch (e) {}
      location.hash = 'yaumiyyah'; return;
    }
    if (app === 'mutabaah') {
      var kirim = function (f) { try { f.contentWindow.postMessage({ type: 'nuris:tool', tool: bagian }, location.origin); } catch (e) {} };
      var fm = document.querySelector('iframe[data-id="mutabaah"]');
      location.hash = 'mutabaah';
      if (fm) kirim(fm);
      else setTimeout(function () { var f = document.querySelector('iframe[data-id="mutabaah"]'); if (f) f.addEventListener('load', function () { [600, 1800].forEach(function (ms) { setTimeout(function () { kirim(f); }, ms); }); }, { once: true }); }, 0);
      return;
    }
    location.hash = app;
  }
  function ringkasanBiasa(t) {
    var a = t[0];
    return 'Didahulukan: ' + a.judul.toLowerCase() + '. ' + a.rincian + (t.length > 1 ? ' Ada ' + (t.length - 1) + ' tugas lain di bawah.' : '');
  }
  // Keterangan sebaris: jumlah + hal yang menentukan (batas jam, jumlah pekan). Rincian lengkap tetap ada di label pembaca layar.
  function singkat(x) {
    if (x.id === 'absensi') { var j = /pukul (\d{2}[.:]\d{2})/.exec(x.rincian || ''); return j ? 'Ditutup pukul ' + j[1].replace(':', '.') : 'Belum diisi'; }
    return x.jumlah + ' ' + x.satuan + (x.pekan > 1 ? ' · ' + x.pekan + ' pekan' : '');
  }
  function kunciAI(t) { return new Date().toISOString().slice(0, 10) + '|' + t.map(function (x) { return x.id + ':' + x.jumlah; }).join(','); }
  function mintaAI(t, p, selesai) {
    var k = kunciAI(t), simpan = null;
    try { simpan = JSON.parse(localStorage.getItem('nuris_tugas_ai') || 'null'); } catch (e) {}
    if (simpan && simpan.k === k && simpan.saran) { tulisAI(p, simpan.saran); selesai(); return; }
    var seq = ++aiSeq;
    fetch('/ai/bantu', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() },
      body: JSON.stringify({ jenis: 'ringkas-tugas', konteks: { putri: putri(), tugas: t.map(function (x) { return { judul: x.judul, jumlah: x.jumlah, satuan: x.satuan, rincian: x.rincian }; }) } }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (seq !== aiSeq) return;
        if (!j || !j.ok || !j.saran) throw new Error('kosong');
        try { localStorage.setItem('nuris_tugas_ai', JSON.stringify({ k: k, saran: j.saran })); } catch (e) {}
        tulisAI(p, j.saran); selesai();
      }).catch(function () { if (seq === aiSeq) { tulisAI(p, ringkasanBiasa(t)); selesai(); } });
  }
  function tulisAI(p, saran) { p.textContent = saran; p.hidden = false; }
  function wadah() {
    var home = document.getElementById('home'), kartu = document.getElementById('nuris-tugas'); if (!home) return null;
    if (!kartu) { kartu = el('section'); kartu.id = 'nuris-tugas'; kartu.setAttribute('aria-labelledby', 'nt-judul'); var h = home.querySelector('.home-heading'); if (h) h.after(kartu); else home.prepend(kartu); }
    kartu.replaceChildren(); return kartu;
  }
  function kepalaKartu(n) { var k = el('div', 'nt-kepala'), h = el('h2', '', 'Tugas Anda'); h.id = 'nt-judul'; k.append(h); if (n) k.append(el('span', 'nt-n', String(n))); return k; }
  /** Kartu sudah ada sejak awal supaya tata letak tidak melompat; bila gagal dimuat, ada tombol coba lagi. */
  function gambarStatus(gagal) {
    var kartu = wadah(); if (!kartu) return;
    kartu.append(kepalaKartu());
    if (!gagal) { var t = el('div', 'nt-tunggu'); t.setAttribute('role', 'status'); t.setAttribute('aria-label', 'Memuat tugas'); t.append(el('i'), el('i')); kartu.append(t); return; }
    var p = el('p', 'nt-gagal', 'Tugas belum dapat dimuat.'), b = el('button', '', 'Coba lagi'); b.type = 'button'; b.addEventListener('click', function () { muat(true); }); p.append(b); kartu.append(p);
  }
  function gambar() {
    if (!data) return; var kartu = wadah(); if (!kartu) return;
    var t = data.tugas || [];
    kartu.title = 'Diperbarui pukul ' + String(data.jam || '').replace(':', '.') + ' WIB';
    if (!t.length) {
      kartu.append(kepalaKartu());
      var beres = el('p', 'nt-beres'), teks = el('span', '', 'Isian Anda sudah lengkap');
      beres.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
      beres.append(teks); kartu.append(beres);
    } else {
      var kepala = kepalaKartu(t.length); kartu.append(kepala);
      if (t.length > 1) {
        var tanya = el('button', 'nt-tanya', 'Ringkas dengan AI'), p = el('p', 'nt-ai'); tanya.type = 'button'; p.hidden = true; p.setAttribute('aria-live', 'polite');
        tanya.addEventListener('click', function () { tanya.disabled = true; tanya.textContent = 'Merangkum…'; mintaAI(t, p, function () { tanya.remove(); }); });
        kepala.append(tanya); kartu.append(p);
      }
      var ul = el('ul');
      t.forEach(function (x) {
        var li = el('li'), a = el('a', 'nt-baris'), isi = el('span', 'nt-isi'); isi.append(el('b', '', x.judul), el('small', '', singkat(x)));
        var ik = window.NurisIkon && window.NurisIkon(x.tautan.split(':')[0]);
        if (ik) { var ic = el('i', 'nt-ikon'); ic.style.setProperty('--app-warna', ik.warna); ic.innerHTML = ik.svg; a.append(ic); }
        a.append(isi, el('span', 'nt-isi-btn', 'Isi')); a.href = '#' + x.tautan.split(':')[0]; a.addEventListener('click', function (e) {
          e.preventDefault();
          // Tanda juz: Mutabaah langsung membuka daftar santri yang belum ditandai (lihat vhDariTugas di nuris-shell.js).
          if (x.id === 'juz') try { sessionStorage.setItem('nuris_mut_buka', 'juz'); } catch (err) {}
          buka(x.tautan);
        });
        a.setAttribute('aria-label', 'Isi sekarang: ' + x.judul + '. ' + x.rincian + (x.saran ? ' ' + x.saran : '')); li.append(a); ul.append(li);
      });
      kartu.append(ul);
    }
    if (data.tim && data.tim.musyrif && data.tim.musyrif.length) {
      var d = el('details'), m = data.tim.musyrif, belum = m.filter(function (x) { return x.total; }).length;
      d.append(el('summary', '', (data.tim.cakupan === 'semua' ? 'Seluruh musyrif/ah' : 'Musyrif/ah unit ' + data.tim.cakupan.join(', ')) + ': ' + belum + ' dari ' + m.length + ' masih punya tugas'));
      Object.keys(data.tim.unit).forEach(function (u) {
        var o = data.tim.unit[u], r = Object.keys(o.tugas).map(function (k) { return NAMA_TUGAS[k] + ' ' + o.tugas[k]; }).join(' · ');
        d.append(el('p', 'nt-unit', u + ': ' + o.belum + '/' + o.musyrif + ' belum tuntas' + (r ? ' (' + r + ')' : '')));
      });
      var tim = el('ul', 'nt-tim');
      m.filter(function (x) { return x.total; }).forEach(function (x) {
        var li = el('li'); li.append(el('span', '', x.nama), el('em', '', Object.keys(x.tugas).map(function (k) { return NAMA_TUGAS[k] + ' ' + x.tugas[k]; }).join(' · ')));
        tim.append(li);
      });
      d.append(tim); kartu.append(d);
    }
  }
  function muat(paksa) {
    if (!token() || sedang) return;
    if (!paksa && data && Date.now() - dimuat < 300000) { gambar(); return; }
    sedang = true; if (!data) gambarStatus(false);
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: '{}' })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error('gagal'); data = j; dimuat = Date.now(); gambar(); })
      .catch(function () { if (!data) gambarStatus(true); }).then(function () { sedang = false; });
  }
  function hapus() { data = null; var k = document.getElementById('nuris-tugas'); if (k) k.remove(); }
  addEventListener('hashchange', function () { var h = location.hash.slice(1); if (!h || h === 'beranda') muat(false); });
  addEventListener('storage', function (e) { if (e.key === 'mut_token' && !e.newValue) hapus(); });
  window.NurisTugas = { muat: muat, hapus: hapus };
  muat(true);
})();
