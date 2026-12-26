// Tugas isian musyrif/ah di Beranda portal (26 Des 2026).
// Daftar dihitung server (fungsi `tugas`, tanpa AI) sehingga selalu tepat; AI (Workers AI, /ai/bantu) hanya merangkai
// satu-dua kalimat pengingat dari judul & angka tugas, tanpa nama santri. Bila AI gagal/jatah habis, tampil ringkasan biasa.
(function () {
  if (window.NurisTugas) return;
  var API = 'https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/tugas/saya';
  var NAMA_TUGAS = { setoran: 'Setoran', absensi: 'Absensi', yaumiyyah: 'Yaumiyyah', akhlak: 'Akhlak', juz: 'Tanda juz' };
  var data = null, dimuat = 0, sedang = false, aiSeq = 0;
  var token = function () { try { return localStorage.getItem('mut_token') || ''; } catch (e) { return ''; } };
  var putri = function () { try { return /^(usth|ustadzah|ustz)\b/i.test(JSON.parse(localStorage.getItem('mut_user') || '{}').nama || ''); } catch (e) { return false; } };
  function el(tag, cls, teks) { var e = document.createElement(tag); if (cls) e.className = cls; if (teks != null) e.textContent = teks; return e; }
  function css() {
    if (document.getElementById('nt-css')) return;
    var s = document.createElement('style'); s.id = 'nt-css';
    s.textContent = '#nuris-tugas{margin:-18px 0 34px;border:1px solid var(--line,#d5e0d9);border-radius:18px;background:var(--surface,#fff);box-shadow:0 10px 28px -18px rgba(13,74,40,.35);overflow:hidden;position:relative}' +
      '#nuris-tugas:before{content:"";position:absolute;inset:0 auto 0 0;width:4px;background:#ee8a36}' +
      '#nuris-tugas .nt-kepala{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:18px 22px 6px 24px}' +
      '#nuris-tugas h2{margin:0;font-size:17px;color:var(--pine,#0d4a28)}#nuris-tugas .nt-waktu{font-size:12px;color:var(--muted,#52655b)}' +
      '#nuris-tugas .nt-ai{margin:4px 22px 10px 24px;font-size:14px;line-height:1.65;color:var(--ink,#172c23)}#nuris-tugas .nt-ai small{display:block;margin-top:2px;font-size:11px;color:var(--muted,#52655b)}' +
      '#nuris-tugas ul{list-style:none;margin:0;padding:0 0 6px}#nuris-tugas li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px;align-items:center;padding:12px 22px 12px 24px;border-top:1px solid var(--line,#d5e0d9)}' +
      '#nuris-tugas li b{font-size:14px;color:var(--ink,#172c23)}#nuris-tugas li p{margin:2px 0 0;font-size:13px;line-height:1.55;color:var(--ink,#172c23)}#nuris-tugas li small{display:block;font-size:12px;color:var(--muted,#52655b);margin-top:2px}' +
      '#nuris-tugas li a{white-space:nowrap;font-size:13px;font-weight:600;color:#fff;background:var(--leaf,#17873f);border-radius:999px;padding:8px 14px;text-decoration:none}#nuris-tugas li a:focus-visible{outline:3px solid #ee8a36;outline-offset:2px}' +
      '#nuris-tugas .nt-beres{padding:4px 22px 18px 24px;font-size:14px;color:var(--ink,#172c23);margin:0}' +
      '#nuris-tugas details{border-top:1px solid var(--line,#d5e0d9);padding:12px 22px 14px 24px}#nuris-tugas summary{cursor:pointer;font-size:14px;font-weight:600;color:var(--pine,#0d4a28)}' +
      '#nuris-tugas .nt-unit{margin:10px 0 4px;font-size:13px;color:var(--muted,#52655b)}#nuris-tugas .nt-tim{margin:8px 0 0;padding:0;list-style:none}#nuris-tugas .nt-tim li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px dashed var(--line,#d5e0d9);grid-template-columns:none}' +
      '#nuris-tugas .nt-tim li span{font-size:13px}#nuris-tugas .nt-tim li em{font-style:normal;font-size:12px;color:var(--muted,#52655b);text-align:right}' +
      '@media (max-width:640px){#nuris-tugas{margin:-26px 0 26px}#nuris-tugas li{grid-template-columns:1fr}#nuris-tugas li a{justify-self:start}}';
    document.head.append(s);
  }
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
  function kunciAI(t) { return new Date().toISOString().slice(0, 10) + '|' + t.map(function (x) { return x.id + ':' + x.jumlah; }).join(','); }
  function mintaAI(t, p) {
    var k = kunciAI(t), simpan = null;
    try { simpan = JSON.parse(localStorage.getItem('nuris_tugas_ai') || 'null'); } catch (e) {}
    if (simpan && simpan.k === k && simpan.saran) { tulisAI(p, simpan.saran); return; }
    var seq = ++aiSeq;
    fetch('/ai/bantu', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() },
      body: JSON.stringify({ jenis: 'ringkas-tugas', konteks: { putri: putri(), tugas: t.map(function (x) { return { judul: x.judul, jumlah: x.jumlah, satuan: x.satuan, rincian: x.rincian }; }) } }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (seq !== aiSeq || !j || !j.ok || !j.saran) return;
        try { localStorage.setItem('nuris_tugas_ai', JSON.stringify({ k: k, saran: j.saran })); } catch (e) {}
        tulisAI(p, j.saran);
      }).catch(function () {});
  }
  function tulisAI(p, saran) { p.replaceChildren(document.createTextNode(saran), el('small', '', 'Dirangkum AI dari daftar di bawah; angka pada daftar yang menjadi pegangan.')); }
  function gambar() {
    var home = document.getElementById('home'); if (!home || !data) return;
    css();
    var kartu = document.getElementById('nuris-tugas');
    if (!kartu) { kartu = el('section'); kartu.id = 'nuris-tugas'; kartu.setAttribute('aria-labelledby', 'nt-judul'); var h = home.querySelector('.home-heading'); if (h) h.after(kartu); else home.prepend(kartu); }
    kartu.replaceChildren();
    var t = data.tugas || [];
    var kepala = el('div', 'nt-kepala'), h2 = el('h2', '', t.length ? 'Tugas isian Anda' : 'Isian Anda sudah lengkap'); h2.id = 'nt-judul';
    kepala.append(h2, el('span', 'nt-waktu', 'per ' + String(data.jam || '').replace(':', '.') + ' WIB'));
    kartu.append(kepala);
    if (!t.length) kartu.append(el('p', 'nt-beres', 'Alhamdulillah, tidak ada isian santri yang tertunda saat ini. Jazakumullahu khairan.'));
    else {
      var p = el('p', 'nt-ai', ringkasanBiasa(t)); p.setAttribute('aria-live', 'polite'); kartu.append(p); mintaAI(t, p);
      var ul = el('ul');
      t.forEach(function (x) {
        var li = el('li'), isi = el('div'); isi.append(el('b', '', x.judul), el('p', '', x.rincian)); if (x.saran) isi.append(el('small', '', x.saran));
        var a = el('a', '', 'Isi sekarang'); a.href = '#' + x.tautan.split(':')[0]; a.addEventListener('click', function (e) { e.preventDefault(); buka(x.tautan); });
        a.setAttribute('aria-label', 'Isi sekarang: ' + x.judul); li.append(isi, a); ul.append(li);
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
    sedang = true;
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() }, body: '{}' })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) { data = j; dimuat = Date.now(); gambar(); } })
      .catch(function () {}).then(function () { sedang = false; });
  }
  function hapus() { data = null; var k = document.getElementById('nuris-tugas'); if (k) k.remove(); }
  addEventListener('hashchange', function () { var h = location.hash.slice(1); if (!h || h === 'beranda') muat(false); });
  addEventListener('storage', function (e) { if (e.key === 'mut_token' && !e.newValue) hapus(); });
  window.NurisTugas = { muat: muat, hapus: hapus };
  muat(true);
})();
