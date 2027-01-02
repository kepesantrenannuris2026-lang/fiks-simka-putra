(() => {
 'use strict';
 const API='https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/kepesantrenan';
 const $=id=>document.getElementById(id);
 // Akun tamu (tamu1–tamu3) hidup di situs demo terpisah berisi santri fiktif; tidak pernah menyentuh data asli.
 const DEMO='https://nuris-demo.kepesantrenannuris.workers.dev',diDemo=location.origin===DEMO;
 let session=null, desired=location.hash.slice(1)||'beranda', busy=false, toastTimer;
 const icons={server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',award:'<circle cx="12" cy="9" r="6"/><path d="m8.5 14 -1.5 7 5-3 5 3-1.5-7"/>',check:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 12 3 3 5-6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',book:'<path d="M12 6C9 4 5 3 2 4v15c3-1 7 0 10 2 3-2 7-3 10-2V4c-3-1-7 0-10 2zm0 0v15"/>',shield:'<path d="M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7z"/><path d="m8 12 3 3 5-6"/>'};
 const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
 async function request(path,body={},token=localStorage.getItem('mut_token')||'') {
  const res=await fetch(API+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const r=await res.json();
  if(!res.ok)throw Object.assign(new Error(r.error?.message||'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'),{status:res.status});
  return r;
 }
 function clearData(){for(const key of Object.keys(localStorage))if(key==='mut_token'||key==='mut_user'||key.startsWith('simka_'))localStorage.removeItem(key);sessionStorage.removeItem('simka_session');session=null;$('frames').replaceChildren();document.getElementById('fab-setor')?.remove();window.NurisTugas?.hapus();window.NurisAsisten?.hapus();localStorage.removeItem('nuris_tugas_ai');sessionStorage.removeItem('nuris_asisten');}
 function showLogin(message='') {
  document.body.classList.remove('module-open');$('loading').hidden=true;$('workspace').hidden=true;$('login').hidden=false;
  document.querySelector('.skip-link').href='#main-content';$('login-error').hidden=!message;
  if(message){$('login-error').textContent=message;$('login-error').focus();}
 }
 function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,5000);}
 // Aplikasi bervarian (SIMKA: Putra & Putri dalam satu aplikasi). Akses = salah satu varian; varian terakhir diingat.
 // Aplikasi khusus akun tertentu (`hanya`, mis. Monitoring Kinerja untuk akun pimpinan; 12 Des 2026).
 const uname=()=>{try{return String(session?.mutabaahUser?.username||JSON.parse(localStorage.getItem('mut_user')||'{}').username||'');}catch{return '';}};
 const allowedOf=app=>app.hanya?app.hanya.includes(uname()):app.varian?app.varian.some(v=>session.apps[v.id]):session.apps[app.requires||app.id];
 const VARIAN_KEY='nuris_varian_';
 function pathOf(app){if(!app.varian)return app.path;let pick='';try{pick=localStorage.getItem(VARIAN_KEY+app.id)||'';}catch{}const ok=app.varian.filter(v=>session.apps[v.id]);const v=ok.find(x=>x.id===pick)||ok[0]||app.varian[0];return v.path;}
 const appOfId=id=>window.NURIS_APPS.find(a=>a.id===id||(a.varian||[]).some(v=>v.id===id));
 // Beranda ramping (28 Des 2026): petak ikon tanpa deskripsi. Warna = warna khas aplikasi (sama dengan PALET di nuris-shell.js).
 const WARNA_APP={mutabaah:'#1d5fa8',yaumiyyah:'#0b7285','rapor-pesantren':'#6f42a6',simka:'#b3343a','tasmi-musyrif':'#0d4a28',absensi:'#9a5b13',monitoring:'#3b4a8c',infrastruktur:'#52606d'};
 // Ikon: Phosphor Icons 2.1.1 duotone (paket resmi @phosphor-icons/core, lisensi MIT), viewBox 256.
 const IKON_APP={
  'mutabaah':'<path d="M232,56V200H160a32,32,0,0,0-32,32V88a32,32,0,0,1,32-32Z" opacity=".3"/><path d="M232,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64ZM160,88h40a8,8,0,0,1,0,16H160a8,8,0,0,1,0-16Zm48,40a8,8,0,0,1-8,8H160a8,8,0,0,1,0-16h40A8,8,0,0,1,208,128Zm0,32a8,8,0,0,1-8,8H160a8,8,0,0,1,0-16h40A8,8,0,0,1,208,160Z"/>',
  'yaumiyyah':'<path d="M208,128H48c0-64,80-72,80-104C128,56,208,64,208,128Z" opacity=".3"/><path d="M224,128a23.84,23.84,0,0,0-8,1.38V128c0-41.78-31.07-62.46-53.76-77.56C148.16,41.06,136,33,136,24a8,8,0,0,0-16,0c0,9-12.16,17.06-26.24,26.44C71.07,65.54,40,86.22,40,128v1.38A24,24,0,0,0,8,152v56a8,8,0,0,0,8,8H80a8,8,0,0,0,8-8V176a8,8,0,0,1,16,0v32a8,8,0,0,0,8,8h32a8,8,0,0,0,8-8V176a8,8,0,0,1,16,0v32a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V152A24,24,0,0,0,224,128ZM40,200H24V152a8,8,0,0,1,16,0ZM102.63,63.76c9.67-6.44,19-12.68,25.37-20,6.34,7.35,15.7,13.59,25.37,20,20,13.32,42.48,28.29,46.11,56.24h-143C60.15,92.05,82.6,77.08,102.63,63.76ZM200,200H184V176a24,24,0,0,0-48,0v24H120V176a24,24,0,0,0-48,0v24H56V136H200Zm32,0H216V152a8,8,0,0,1,16,0Z"/>',
  'rapor-pesantren':'<path d="M224,56V90.06h0a44,44,0,1,0-56,67.88h0V192H40a8,8,0,0,1-8-8V56a8,8,0,0,1,8-8H216A8,8,0,0,1,224,56Z" opacity=".3"/><path d="M128,136a8,8,0,0,1-8,8H72a8,8,0,0,1,0-16h48A8,8,0,0,1,128,136Zm-8-40H72a8,8,0,0,0,0,16h48a8,8,0,0,0,0-16Zm112,65.47V224A8,8,0,0,1,220,231l-24-13.74L172,231A8,8,0,0,1,160,224V200H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216a16,16,0,0,1,16,16V86.53a51.88,51.88,0,0,1,0,74.94ZM160,184V161.47A52,52,0,0,1,216,76V56H40V184Zm56-12a51.88,51.88,0,0,1-40,0v38.22l16-9.16a8,8,0,0,1,7.94,0l16,9.16Zm16-48a36,36,0,1,0-36,36A36,36,0,0,0,232,124Z"/>',
  'simka':'<path d="M216,56v56c0,96-88,120-88,120S40,208,40,112V56a8,8,0,0,1,8-8H208A8,8,0,0,1,216,56Z" opacity=".3"/><path d="M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm0,72c0,37.07-13.66,67.16-40.6,89.42A129.3,129.3,0,0,1,128,223.62a128.25,128.25,0,0,1-38.92-21.81C61.82,179.51,48,149.3,48,112l0-56,160,0ZM82.34,141.66a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32l-56,56a8,8,0,0,1-11.32,0Z"/>',
  'tasmi-musyrif':'<path d="M168,108a60,60,0,1,1-60-60A60,60,0,0,1,168,108Z" opacity=".3"/><path d="M144,165.68a68,68,0,1,0-71.9,0c-20.65,6.76-39.23,19.39-54.17,37.17a8,8,0,0,0,12.25,10.3C50.25,189.19,77.91,176,108,176s57.75,13.19,77.88,37.15a8,8,0,1,0,12.25-10.3C183.18,185.07,164.6,172.44,144,165.68ZM56,108a52,52,0,1,1,52,52A52.06,52.06,0,0,1,56,108ZM207.36,65.6a108.36,108.36,0,0,1,0,84.8,8,8,0,0,1-7.36,4.86,8,8,0,0,1-7.36-11.15,92.26,92.26,0,0,0,0-72.22,8,8,0,0,1,14.72-6.29ZM248,108a139,139,0,0,1-11.29,55.15,8,8,0,0,1-14.7-6.3,124.43,124.43,0,0,0,0-97.7,8,8,0,1,1,14.7-6.3A139,139,0,0,1,248,108Z"/>',
  'absensi':'<path d="M224,128a95.6,95.6,0,0,1-9.09,40.82A24,24,0,1,0,191.5,200l0,0a33.15,33.15,0,0,0-29,17.6A96,96,0,1,1,224,128Z" opacity=".3"/><path d="M136,72v43.05l36.42-18.21a8,8,0,0,1,7.16,14.31l-48,24A8,8,0,0,1,120,128V72a8,8,0,0,1,16,0Zm-8,144a88,88,0,1,1,88-88,8,8,0,0,0,16,0A104,104,0,1,0,128,232a8,8,0,0,0,0-16Zm103.73,5.94a8,8,0,1,1-15.46,4.11C213.44,215.42,203.46,208,192,208s-21.44,7.42-24.27,18.05A8,8,0,0,1,160,232a8.15,8.15,0,0,1-2.06-.27,8,8,0,0,1-5.67-9.79,40,40,0,0,1,17.11-23.32,32,32,0,1,1,45.23,0A40,40,0,0,1,231.73,221.94ZM176,176a16,16,0,1,0,16-16A16,16,0,0,0,176,176Z"/>',
  'monitoring':'<path d="M224,64V208H32V48H208A16,16,0,0,1,224,64Z" opacity=".3"/><path d="M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V48a8,8,0,0,1,16,0V156.69l50.34-50.35a8,8,0,0,1,11.32,0L128,132.69,180.69,80H160a8,8,0,0,1,0-16h40a8,8,0,0,1,8,8v40a8,8,0,0,1-16,0V91.31l-58.34,58.35a8,8,0,0,1-11.32,0L96,123.31l-56,56V200H224A8,8,0,0,1,232,208Z"/>',
  'infrastruktur':'<path d="M216,152v48a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V152a8,8,0,0,1,8-8H208A8,8,0,0,1,216,152ZM208,48H48a8,8,0,0,0-8,8v48a8,8,0,0,0,8,8H208a8,8,0,0,0,8-8V56A8,8,0,0,0,208,48Z" opacity=".3"/><path d="M208,136H48a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V152A16,16,0,0,0,208,136Zm0,64H48V152H208v48Zm0-160H48A16,16,0,0,0,32,56v48a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V56A16,16,0,0,0,208,40Zm0,64H48V56H208v48ZM192,80a12,12,0,1,1-12-12A12,12,0,0,1,192,80Zm0,96a12,12,0,1,1-12-12A12,12,0,0,1,192,176Z"/>'};
 const IKON_PENSIL='<path d="M221.66,90.34,192,120,136,64l29.66-29.66a8,8,0,0,1,11.31,0L221.66,79A8,8,0,0,1,221.66,90.34Z" opacity=".3"/><path d="M227.32,73.37,182.63,28.69a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H216a8,8,0,0,0,0-16H115.32l112-112A16,16,0,0,0,227.32,73.37ZM48,163.31l88-88L180.69,120l-88,88H48Zm144-54.62L147.32,64l24-24L216,84.69Z"/>';
 const svgIkon=(isi)=>'<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">'+isi+'</svg>';
 // Dipakai juga oleh kartu tugas (/nuris-tugas.js).
 window.NurisIkon=(id)=>({warna:WARNA_APP[id]||'#0d4a28',svg:svgIkon(IKON_APP[id]||IKON_APP.mutabaah)});
 const GEMBOK='<svg class="kunci" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
 // Tampilan Beranda (29 Des 2026) ada di /beranda.css. Dimuat di sini karena index.html dipakai bersama halaman masuk.
 (function(){if(document.getElementById('beranda-css'))return;const l=document.createElement('link');l.id='beranda-css';l.rel='stylesheet';l.href='/beranda.css?v=20270102';document.head.append(l);})();
 /** Pita pembuka: tanggal, salam, pintasan Setor (layar lebar) di atas foto Masjid As-Salam (dari situs resmi nurista.sch.id); logo resmi di kaki halaman. */
 function pasangPita(nama){
  const h=document.querySelector('.home-heading');if(!h)return;
  const hari=new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(new Date());
  const kiri=h.firstElementChild,p=kiri.querySelector('p');p.className='tanggal';p.textContent=hari;kiri.prepend(p);$('greeting').textContent='Assalamu’alaikum, '+nama;
  const kaki=document.querySelector('#home>footer');if(kaki&&!kaki.querySelector('img')){const k=document.createElement('img');k.src='/logo-pesantren.webp';k.width=640;k.height=145;k.alt='Pesantren Nurul Islam Tengaran';k.loading='lazy';kaki.replaceChildren(k);}
  let b=kiri.querySelector('.pita-setor');const boleh=allowedOf(appOfId('mutabaah'));
  if(!boleh)b?.remove();else if(!b){b=document.createElement('a');b.className='pita-setor';b.href='#setor';b.innerHTML=svgIkon(IKON_PENSIL)+'<span>Isi setoran</span>';kiri.append(b);}
 }
 function navLink(id,name,svg){const a=document.createElement('a');a.className='nav-link';a.href='#'+id;a.innerHTML=icon(svg)+'<span></span>';a.querySelector('span').textContent=name;a.dataset.app=id;return a;}
 // Tugas isian musyrif/ah (26 Des 2026): kartu di Beranda dari /nuris-tugas.js (daftar dari server).
 function pasangTugas(){if(window.NurisTugas){window.NurisTugas.muat(true);return;}if(document.getElementById('nuris-tugas-js'))return;const sc=document.createElement('script');sc.id='nuris-tugas-js';sc.src='/nuris-tugas.js?v=20270101';sc.defer=true;document.head.append(sc);}
 // Asisten (1 Jan 2027): tombol AI di samping lonceng (Beranda dan bilah atas tiap aplikasi) dari /nuris-asisten.js; jawaban AI bawaan Cloudflare (/ai/tanya) dari panduan aplikasi.
 function pasangAsisten(){if(window.NurisAsisten){window.NurisAsisten.pasang();return;}if(document.getElementById('nuris-asisten-js'))return;const sc=document.createElement('script');sc.id='nuris-asisten-js';sc.src='/nuris-asisten.js?v=20270102';sc.defer=true;document.head.append(sc);}
 // Pintasan Setor (15 Des 2026): tombol bulat di pojok kanan bawah Beranda → Mutabaah langsung ke halaman Isi setoran.
 function pasangFabSetor(){
  let a=document.getElementById('fab-setor');const boleh=(()=>{try{const m=appOfId('mutabaah');return !!(m&&allowedOf(m));}catch{return false;}})();
  if(!boleh){if(a)a.remove();return;}
  if(!document.getElementById('fab-setor-css')){const st=document.createElement('style');st.id='fab-setor-css';st.textContent=
   '#fab-setor{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(var(--fab-bawah,22px) + env(safe-area-inset-bottom));z-index:60;width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:#ee8a35;color:#25160a;box-shadow:0 8px 20px -8px rgba(37,22,10,.45);text-decoration:none;transition:transform .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent}'+
   '#fab-setor svg{width:28px;height:28px}#fab-setor:hover{background:#f29a4c}#fab-setor:active{transform:scale(.94)}'+
   '@media(min-width:761px){#fab-setor{display:none}}#fab-setor:focus-visible{outline:3px solid #0d4a28;outline-offset:3px}body.module-open #fab-setor,#workspace[hidden]~#fab-setor{display:none}'+
   '@media (prefers-reduced-motion:reduce){#fab-setor{transition:none}}';document.head.append(st);}
  if(!a){a=document.createElement('a');a.id='fab-setor';a.href='#setor';a.title='Isi setoran';a.setAttribute('aria-label','Isi setoran hafalan (Mutabaah)');
   a.innerHTML=svgIkon(IKON_PENSIL);document.body.append(a);}
  // Bila tab bar bawah (ponsel) tampil, tombol diletakkan di atasnya.
  const atur=()=>{const n=document.getElementById('mobile-nav');const h=n&&n.offsetParent!==null&&getComputedStyle(n).position==='fixed'?n.getBoundingClientRect().height:0;a.style.setProperty('--fab-bawah',(h?h+14:22)+'px');};
  atur();if(!pasangFabSetor.r){pasangFabSetor.r=1;addEventListener('resize',atur);}
 }
 function mount() {
  session.apps.infrastruktur=['pimpinan','admin'].includes(String(session.mutabaahUser.role||'').toLowerCase());$('login').hidden=true;$('loading').hidden=true;$('workspace').hidden=false;document.querySelector('.skip-link').href='#home';
  $('user-name').textContent=session.mutabaahUser.nama;
  $('user-role').textContent=['pimpinan','admin'].includes(session.mutabaahUser.role)?'Pimpinan Kepesantrenan':'Musyrif / Musyrifah';
  const first=session.mutabaahUser.nama.replace(/^(ustadzah|ustadz|usth|ustz|ust)\.?\s+/i,'').split(',')[0];
  pasangPita(first);
  const av=document.querySelector('.profile .avatar')||document.createElement('i');av.className='avatar';av.setAttribute('aria-hidden','true');av.textContent=first.split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();$('user-name').parentElement.before(av);
  $('apps-heading').textContent='Aplikasi';
  for(const nav of [$('desktop-nav'),$('mobile-nav')]){nav.replaceChildren(navLink('beranda','Beranda','home'));for(const app of window.NURIS_APPS.filter(a=>a.nav!==false))nav.append(navLink(app.id,app.short,app.icon));}
  $('app-grid').replaceChildren();$('apps-empty').hidden=window.NURIS_APPS.length>0;
  const tampil=window.NURIS_APPS.filter(a=>(!a.admin||session.apps[a.id])&&(!a.hanya||allowedOf(a)));
  $('app-grid').setAttribute('aria-label','Aplikasi');$('app-grid').style.setProperty('--kolom',tampil.length>6?4:3);
  for(const app of tampil){
   const allowed=allowedOf(app),petak=document.createElement(allowed?'a':'button');
   petak.className='petak'+(allowed?'':' tutup');petak.dataset.appId=app.id;petak.style.setProperty('--app-warna',WARNA_APP[app.id]||'#0d4a28');petak.title=app.name;
   petak.innerHTML='<i>'+svgIkon(IKON_APP[app.id]||IKON_APP.mutabaah)+(allowed?'':GEMBOK)+'</i><span></span>';
   petak.querySelector('span').textContent=app.petak||app.short;petak.setAttribute('aria-label',app.name+(allowed?'':', belum ditugaskan'));
   if(allowed)petak.href='#'+app.id;else{petak.type='button';petak.addEventListener('click',()=>toast(app.name+' belum ditugaskan untuk akun Anda. Hubungi pimpinan.'));}
   $('app-grid').append(petak);
  }
  pasangFabSetor();pasangAsisten();pasangTugas();
  route();
 }
 function route() {
  if(!session)return;
  const rawId=location.hash.slice(1)||desired,sub=rawId==='setor'?{path:'/mutabaah/?tool=setor'}:window.NURIS_APPS.find(a=>a.id===rawId&&a.path.startsWith('/mutabaah/?tool=')),legacyExam=rawId==='ujian-tahfidz'||!!sub,subPath=sub?sub.path:'/mutabaah/?tool=ujian',subTool=new URL(subPath,location.origin).searchParams.get('tool'),id=legacyExam?'mutabaah':rawId;if(legacyExam)history.replaceState(null,'','#mutabaah');desired='beranda';const app=appOfId(id);
  if(app&&app.id!==id){const v=app.varian.find(x=>x.id===id);try{localStorage.setItem(VARIAN_KEY+app.id,id);}catch{}history.replaceState(null,'','#'+app.id);const ex=document.querySelector('iframe[data-id="'+app.id+'"]');if(ex&&v&&!ex.src.includes(v.path))ex.src=v.path;}
  if(app&&!allowedOf(app)){toast('Akses '+app.name+' belum ditugaskan. Hubungi pimpinan untuk memeriksa akses Anda.');location.hash='beranda';return;}
  const active=app?app.id:'beranda';
  document.querySelectorAll('[data-app]').forEach(a=>{if(a.dataset.app===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.body.classList.toggle('module-open',!!app);$('home').hidden=!!app;$('app-stage').hidden=!app;
  document.title=app?app.name+' · Kepesantrenan Nuris':'Kepesantrenan Nuris';
  for(const f of $('frames').children)f.hidden=f.dataset.id!==active;
  const existingFrame=document.querySelector('iframe[data-id="mutabaah"]');if(legacyExam&&existingFrame)existingFrame.contentWindow.postMessage({type:'nuris:tool',tool:subTool},location.origin);
  if(app&&!document.querySelector('iframe[data-id="'+app.id+'"]')) {
   const f=document.createElement('iframe');f.src=legacyExam?subPath:pathOf(app);f.title=app.name;f.dataset.id=app.id;f.referrerPolicy='same-origin';
   f.addEventListener('load',()=>{$('frame-loading').hidden=true;});
   $('frame-loading').hidden=false;$('frames').append(f);
  }
 }
 async function signOut(){if(busy)return;busy=true;$('logout').disabled=true;try{await request('mutabaah',{fn:'logout',args:[]});}catch{}finally{clearData();showLogin();busy=false;$('logout').disabled=false;$('username').focus();}}
 $('login-form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const tamu=$('username').value.trim().toLowerCase();
  if(!diDemo&&/^tamu[1-3]$/.test(tamu)){$('submit').textContent='Membuka mode tamu…';location.assign(DEMO+'/#'+new URLSearchParams({tamu,kunci:$('password').value}));setTimeout(()=>{$('submit').textContent='Masuk ke Kepesantrenan';},4000);return;}
  busy=true;$('submit').disabled=true;$('submit').textContent='Memeriksa akun…';$('login-form').setAttribute('aria-busy','true');$('login-error').hidden=true;
  try {
   const r=await request('mutabaah',{fn:'login',args:[$('username').value.trim(),$('password').value]},'');
   if(!r.ok||!r.data?.ok)throw new Error(r.data?.msg||r.error?.message||'Username atau password salah. Periksa kembali akun Anda.');
   clearData();localStorage.setItem('mut_token',r.data.token);localStorage.setItem('mut_user',JSON.stringify(r.data.user));$('password').value='';session=await request('session');mount();$('home').focus();
  }catch(e){showLogin(e.message||'Koneksi terputus. Periksa koneksi lalu coba masuk kembali.');}
  finally{busy=false;$('submit').disabled=false;$('submit').textContent='Masuk ke Kepesantrenan';$('login-form').removeAttribute('aria-busy');}
 });
 $('toggle-password').addEventListener('click',()=>{
  const hidden=$('password').type==='password';$('password').type=hidden?'text':'password';
  $('toggle-password').textContent=hidden?'Sembunyikan':'Lihat';$('toggle-password').setAttribute('aria-label',hidden?'Sembunyikan password':'Tampilkan password');$('toggle-password').setAttribute('aria-pressed',String(hidden));
 });
 $('logout').addEventListener('click',signOut);window.addEventListener('hashchange',route);
 window.addEventListener('storage',e=>{if(e.key==='mut_token'&&!e.newValue){clearData();showLogin();}if(e.key==='mut_token'&&e.newValue)void verify();});
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||!Array.from($('frames').children).some(f=>f.contentWindow===e.source))return;
  if(e.data?.type==='nuris:navigate'&&(e.data.app==='beranda'||appOfId(e.data.app)))location.hash=e.data.app;
  if(e.data?.type==='nuris:logout')void signOut();if(e.data?.type==='nuris:session-ended')void verify();
 });
 async function verify(){try{session=await request('session');mount();}catch(e){if(e.status===401){clearData();showLogin('Sesi berakhir. Silakan masuk kembali.');}else showLogin('Belum dapat terhubung ke server. Periksa koneksi lalu coba masuk kembali.');}}
 async function startup(){
  const params=new URLSearchParams(location.hash.slice(1)),code=params.get('transfer');
  if(code){
   const target=appOfId(params.get('app'))?params.get('app'):'beranda';history.replaceState(null,'','#'+target);desired=target;
   try{const r=await request('redeem',{code},'');clearData();localStorage.setItem('mut_token',r.token);localStorage.setItem('mut_user',JSON.stringify(r.user));await verify();}catch(e){showLogin(e.message);}return;
  }
  if(diDemo&&params.has('tamu')){
   history.replaceState(null,'','#beranda');desired='beranda';clearData();showLogin();$('username').value=params.get('tamu');$('password').value=params.get('kunci')||'';
   if($('password').value)$('login-form').requestSubmit();return;
  }
  if(localStorage.getItem('mut_token'))await verify();else showLogin();
 }
 void startup();
})();
