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
 function clearData(){for(const key of Object.keys(localStorage))if(key==='mut_token'||key==='mut_user'||key.startsWith('simka_'))localStorage.removeItem(key);sessionStorage.removeItem('simka_session');session=null;$('frames').replaceChildren();document.getElementById('fab-setor')?.remove();window.NurisTugas?.hapus();localStorage.removeItem('nuris_tugas_ai');}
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
 // Ikon dwinada: bidang .r tipis (18%), garis penuh; satu set, satu tebal garis.
 const IKON_APP={
  mutabaah:'<path class="r" d="M12 6.5C9.5 4.6 6 4 3 4.5v14c3-.5 6.5.1 9 2 2.5-1.9 6-2.5 9-2v-14c-3-.5-6.5.1-9 2Z"/><path d="M12 6.5v14"/><path d="M6.5 9c1 0 2 .2 2.8.6M17.5 9c-1 0-2 .2-2.8.6"/>',
  yaumiyyah:'<rect class="r" x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="m9 15 2.2 2.2L15.5 13"/>',
  'rapor-pesantren':'<path class="r" d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14.5 3.5V8H19"/><path d="M9.5 12.5h6M9.5 16.5h4"/>',
  simka:'<path class="r" d="M12 3 4.5 6v5.5c0 4.7 3.2 7.9 7.5 9.5 4.3-1.6 7.5-4.8 7.5-9.5V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.6"/>',
  'tasmi-musyrif':'<rect class="r" x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>',
  absensi:'<circle class="r" cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.3 2"/>',
  monitoring:'<path class="r" d="M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z"/><path d="M3 20h18"/>',
  infrastruktur:'<rect class="r" x="3.5" y="4" width="17" height="7" rx="2"/><rect class="r" x="3.5" y="13" width="17" height="7" rx="2"/><path d="M7.5 7.5h.01M7.5 16.5h.01"/>'};
 const GEMBOK='<svg class="kunci" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
 (function(){if(document.getElementById('beranda-ramping'))return;const st=document.createElement('style');st.id='beranda-ramping';st.textContent=
  '.home{max-width:760px;padding:28px 24px 24px}.home-heading{margin-bottom:16px}.home h1{font-size:22px;line-height:1.3;letter-spacing:-.4px;margin:0}.home-heading p{font-size:13px;line-height:1.5;margin-top:2px}'+
  '.home .account-note,.home .section-heading{display:none}.home footer{display:block;margin-top:20px;padding:0;border:0;text-align:center}.home footer>span+span{display:none}'+
  '#app-grid{display:grid;grid-template-columns:repeat(var(--kolom,3),minmax(0,1fr));gap:20px 8px;padding:20px 12px;background:var(--surface);border:1px solid var(--line);border-radius:20px}'+
  '#app-grid .petak{appearance:none;display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;padding:4px 2px;border:0;border-radius:16px;background:none;color:var(--ink);font:inherit;text-align:center;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
  '#app-grid .petak i{position:relative;display:grid;place-items:center;width:60px;height:60px;border-radius:50%;background:color-mix(in srgb,var(--app-warna) 13%,#fff);color:var(--app-warna);transition:background-color .15s ease,color .15s ease,transform .12s ease}'+
  '#app-grid .petak svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}#app-grid .petak svg .r{fill:currentColor;fill-opacity:.18}'+
  '#app-grid .petak span{max-width:100%;font-size:13px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}'+
  '@media (hover:hover){#app-grid .petak:not(.tutup):hover i{background:var(--app-warna);color:#fff}}#app-grid .petak:active i{transform:scale(.94)}'+
  '#app-grid .petak:focus-visible{outline:3px solid var(--app-warna);outline-offset:2px}'+
  '#app-grid .petak.tutup{color:var(--muted)}#app-grid .petak.tutup i{background:#eef1ef;color:#8a978f}#app-grid .petak .kunci{position:absolute;right:-2px;bottom:-2px;width:22px;height:22px;padding:4px;border-radius:50%;background:#fff;color:var(--muted);stroke-width:2.2;box-shadow:0 0 0 1px var(--line)}'+
  '@media (max-width:760px){.topbar{min-height:64px;padding:8px 16px}.topbar .profile>div:not([class]){display:none}.home{padding:20px 16px 104px}}'+
  '@media (prefers-reduced-motion:reduce){#app-grid .petak i{transition:none}#app-grid .petak:active i{transform:none}}';
  document.head.append(st);})();
 function navLink(id,name,svg){const a=document.createElement('a');a.className='nav-link';a.href='#'+id;a.innerHTML=icon(svg)+'<span></span>';a.querySelector('span').textContent=name;a.dataset.app=id;return a;}
 // Tugas isian musyrif/ah (26 Des 2026): kartu di Beranda dari /nuris-tugas.js (daftar dari server, ringkasan AI).
 function pasangTugas(){if(window.NurisTugas){window.NurisTugas.muat(true);return;}if(document.getElementById('nuris-tugas-js'))return;const sc=document.createElement('script');sc.id='nuris-tugas-js';sc.src='/nuris-tugas.js?v=20261228b';sc.defer=true;document.head.append(sc);}
 // Pintasan Setor (15 Des 2026): tombol bulat di pojok kanan bawah Beranda → Mutabaah langsung ke halaman Isi setoran.
 function pasangFabSetor(){
  let a=document.getElementById('fab-setor');const boleh=(()=>{try{const m=appOfId('mutabaah');return !!(m&&allowedOf(m));}catch{return false;}})();
  if(!boleh){if(a)a.remove();return;}
  if(!document.getElementById('fab-setor-css')){const st=document.createElement('style');st.id='fab-setor-css';st.textContent=
   '#fab-setor{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(var(--fab-bawah,22px) + env(safe-area-inset-bottom));z-index:60;width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:#1d5fa8;color:#fff;box-shadow:0 10px 24px -8px rgba(29,95,168,.7),0 2px 6px rgba(0,0,0,.18);text-decoration:none;transition:transform .15s ease,box-shadow .15s ease;-webkit-tap-highlight-color:transparent}'+
   '#fab-setor svg{width:28px;height:28px}#fab-setor:hover{transform:translateY(-2px);box-shadow:0 14px 28px -8px rgba(29,95,168,.75),0 3px 8px rgba(0,0,0,.2)}#fab-setor:active{transform:scale(.94)}'+
   '#fab-setor:focus-visible{outline:3px solid #f2b705;outline-offset:3px}body.module-open #fab-setor,#workspace[hidden]~#fab-setor{display:none}'+
   '@media (prefers-reduced-motion:reduce){#fab-setor{transition:none}}';document.head.append(st);}
  if(!a){a=document.createElement('a');a.id='fab-setor';a.href='#setor';a.title='Isi setoran';a.setAttribute('aria-label','Isi setoran hafalan (Mutabaah)');
   a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';document.body.append(a);}
  // Bila tab bar bawah (ponsel) tampil, tombol diletakkan di atasnya.
  const atur=()=>{const n=document.getElementById('mobile-nav');const h=n&&n.offsetParent!==null&&getComputedStyle(n).position==='fixed'?n.getBoundingClientRect().height:0;a.style.setProperty('--fab-bawah',(h?h+14:22)+'px');};
  atur();if(!pasangFabSetor.r){pasangFabSetor.r=1;addEventListener('resize',atur);}
 }
 function mount() {
  session.apps.infrastruktur=['pimpinan','admin'].includes(String(session.mutabaahUser.role||'').toLowerCase());$('login').hidden=true;$('loading').hidden=true;$('workspace').hidden=false;document.querySelector('.skip-link').href='#home';
  $('user-name').textContent=session.mutabaahUser.nama;
  $('user-role').textContent=['pimpinan','admin'].includes(session.mutabaahUser.role)?'Pimpinan Kepesantrenan':'Musyrif / Musyrifah';
  const first=session.mutabaahUser.nama.replace(/^(ustadzah|ustadz|usth|ustz|ust)\.?\s+/i,'').split(',')[0];
  $('greeting').textContent='Assalamu’alaikum, '+first;
  const peran=document.querySelector('.home-heading p');if(peran)peran.textContent=$('user-role').textContent;
  for(const nav of [$('desktop-nav'),$('mobile-nav')]){nav.replaceChildren(navLink('beranda','Beranda','home'));for(const app of window.NURIS_APPS.filter(a=>a.nav!==false))nav.append(navLink(app.id,app.short,app.icon));}
  $('app-grid').replaceChildren();$('apps-empty').hidden=window.NURIS_APPS.length>0;
  const tampil=window.NURIS_APPS.filter(a=>(!a.admin||session.apps[a.id])&&(!a.hanya||allowedOf(a)));
  $('app-grid').setAttribute('aria-label','Aplikasi');$('app-grid').style.setProperty('--kolom',tampil.length>6?4:3);
  for(const app of tampil){
   const allowed=allowedOf(app),petak=document.createElement(allowed?'a':'button');
   petak.className='petak'+(allowed?'':' tutup');petak.dataset.appId=app.id;petak.style.setProperty('--app-warna',WARNA_APP[app.id]||'#0d4a28');petak.title=app.name;
   petak.innerHTML='<i><svg viewBox="0 0 24 24" aria-hidden="true">'+(IKON_APP[app.id]||icons.book)+'</svg>'+(allowed?'':GEMBOK)+'</i><span></span>';
   petak.querySelector('span').textContent=app.petak||app.short;petak.setAttribute('aria-label',app.name+(allowed?'':', belum ditugaskan'));
   if(allowed)petak.href='#'+app.id;else{petak.type='button';petak.addEventListener('click',()=>toast(app.name+' belum ditugaskan untuk akun Anda. Hubungi pimpinan.'));}
   $('app-grid').append(petak);
  }
  pasangFabSetor();pasangTugas();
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
