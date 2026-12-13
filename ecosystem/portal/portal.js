(() => {
 'use strict';
 const API='https://yvcqcgbzdsrjkskvcmqq.supabase.co/functions/v1/kepesantrenan';
 const $=id=>document.getElementById(id);
 let session=null, desired=location.hash.slice(1)||'beranda', busy=false, toastTimer;
 const icons={server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',award:'<circle cx="12" cy="9" r="6"/><path d="m8.5 14 -1.5 7 5-3 5 3-1.5-7"/>',check:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 12 3 3 5-6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',book:'<path d="M12 6C9 4 5 3 2 4v15c3-1 7 0 10 2 3-2 7-3 10-2V4c-3-1-7 0-10 2zm0 0v15"/>',shield:'<path d="M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7z"/><path d="m8 12 3 3 5-6"/>'};
 const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>';
 async function request(path,body={},token=localStorage.getItem('mut_token')||'') {
  const res=await fetch(API+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const r=await res.json();
  if(!res.ok)throw Object.assign(new Error(r.error?.message||'Tidak dapat terhubung. Periksa koneksi lalu coba lagi.'),{status:res.status});
  return r;
 }
 function clearData(){for(const key of Object.keys(localStorage))if(key==='mut_token'||key==='mut_user'||key.startsWith('simka_'))localStorage.removeItem(key);sessionStorage.removeItem('simka_session');session=null;$('frames').replaceChildren();}
 function showLogin(message='') {
  document.body.classList.remove('module-open');$('loading').hidden=true;$('workspace').hidden=true;$('login').hidden=false;
  document.querySelector('.skip-link').href='#main-content';$('login-error').hidden=!message;
  if(message){$('login-error').textContent=message;$('login-error').focus();}
 }
 function toast(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;const box=$('toast');reveal(box);
  toastTimer=setTimeout(()=>{
   const exit=play(box,[{opacity:1},{opacity:0,translate:'0 6px'}],130);
   if(exit)exit.finished.then(()=>{if(running.get(box)===exit)box.hidden=true;}).catch(()=>{});else box.hidden=true;
  },5000);}
 // Aplikasi bervarian (SIMKA: Putra & Putri dalam satu aplikasi). Akses = salah satu varian; varian terakhir diingat.
 // Aplikasi khusus akun tertentu (`hanya`, mis. Monitoring Kinerja untuk akun pimpinan; 12 Des 2026).
 const uname=()=>{try{return String(session?.mutabaahUser?.username||JSON.parse(localStorage.getItem('mut_user')||'{}').username||'');}catch{return '';}};
 const allowedOf=app=>app.hanya?app.hanya.includes(uname()):app.varian?app.varian.some(v=>session.apps[v.id]):session.apps[app.requires||app.id];
 const VARIAN_KEY='nuris_varian_';
 function pathOf(app){if(!app.varian)return app.path;let pick='';try{pick=localStorage.getItem(VARIAN_KEY+app.id)||'';}catch{}const ok=app.varian.filter(v=>session.apps[v.id]);const v=ok.find(x=>x.id===pick)||ok[0]||app.varian[0];return v.path;}
 const appOfId=id=>window.NURIS_APPS.find(a=>a.id===id||(a.varian||[]).some(v=>v.id===id));
 // Warna khas tiap aplikasi (sama dengan logo & nuris-shell): kartu Beranda diberi tepi kanan & bawah berwarna seperti tombol 3D (12 Des 2026).
 const WARNA_APP={mutabaah:'#1d5fa8',yaumiyyah:'#0b7285','rapor-pesantren':'#6f42a6',simka:'#b3343a',infrastruktur:'#52606d',absensi:'#9a5b13',monitoring:'#3b4a8c'};
 (function(){if(document.getElementById('kartu-3d'))return;const st=document.createElement('style');st.id='kartu-3d';st.textContent=
  '#app-grid .app-card[data-app-id]{position:relative;border:1.5px solid color-mix(in srgb,var(--app-warna) 45%,#fff)!important;border-radius:22px!important;box-shadow:6px 7px 0 0 var(--app-warna),0 10px 22px -12px color-mix(in srgb,var(--app-warna) 55%,transparent)!important;margin:0 6px 8px 0;transition:transform .12s ease,box-shadow .12s ease,background-color .15s ease!important}'+
  '#app-grid .app-card[data-app-id] .label{color:var(--app-warna)!important;font-weight:700}'+
  '#app-grid .app-card[data-app-id] .card-action{color:var(--app-warna)!important}'+
  '#app-grid .app-card[data-app-id] .icon{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--app-warna) 35%,#fff)}'+
  '#app-grid .app-card[data-app-id][href]:hover{background:color-mix(in srgb,var(--app-warna) 7%,#fff)!important;transform:translate(-1px,-1px);box-shadow:7px 8px 0 0 var(--app-warna),0 14px 26px -12px color-mix(in srgb,var(--app-warna) 60%,transparent)!important}'+
  '#app-grid .app-card[data-app-id][href]:active{transform:translate(5px,6px);box-shadow:1px 1px 0 0 var(--app-warna)!important;background:color-mix(in srgb,var(--app-warna) 10%,#fff)!important}'+
  '#app-grid .app-card[data-app-id][href]:focus-visible{outline:3px solid var(--app-warna);outline-offset:3px}'+
  '#app-grid .app-card.disabled[data-app-id]{box-shadow:6px 7px 0 0 #d5dbd7!important;border-color:#e3e8e5!important;opacity:.85}'+
  '@media (prefers-reduced-motion:reduce){#app-grid .app-card[data-app-id]{transition:none!important}#app-grid .app-card[data-app-id][href]:hover,#app-grid .app-card[data-app-id][href]:active{transform:none}}';
  document.head.append(st);})();
 function navLink(id,name,svg){const a=document.createElement('a');a.className='nav-link';a.href='#'+id;a.innerHTML=icon(svg)+'<span></span>';a.querySelector('span').textContent=name;a.dataset.app=id;return a;}
 // Keep navigation synchronous. Motion is decorative and can be interrupted.
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const running=new Map();
 function play(el,frames,duration=220,delay=0,easing='cubic-bezier(.2,.8,.2,1)'){
  if(!el?.animate)return;
  running.get(el)?.cancel();
  if(reduced.matches){frames=[{opacity:.78},{opacity:frames.at(-1).opacity??1}];duration=85;delay=0;}
  const effect=el.animate(frames,{duration,delay,easing,fill:'backwards'});
  running.set(el,effect);
  effect.onfinish=effect.oncancel=()=>{if(running.get(el)===effect)running.delete(el);};
  return effect;
 }
 reduced.addEventListener?.('change',()=>running.forEach(a=>a.cancel()));
 function reveal(el,i=0){
  play(el,[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],210,Math.min(i,5)*40);
 }
 function spring(el){
  play(el,[{scale:'.8'},{scale:'1.12',offset:.62},{scale:'1'}],245);
 }
 const submitLabel=$('submit').cloneNode(true);
 const grid=$('app-grid'), search=$('app-search'), count=$('app-count');
 // Integrasi 13 Des 2026: tetap aman bila HTML lama (tanpa kolom cari/penghitung) masih termuat.
 const kosongAwal=$('apps-empty')?.textContent||'Belum ada aplikasi yang tersedia. Hubungi pimpinan Kepesantrenan untuk memeriksa penugasan Anda.';
 function filterCards(initial=false){
  const query=(search?.value||'').trim().toLowerCase(), cards=[...grid.children];
  const before=new Map();
  if(!initial)for(const c of cards)if(!c.hidden)before.set(c,c.getBoundingClientRect());
  for(const c of cards){
   c.hidden=!!query&&!(c.querySelector('h3')?.textContent||'').toLowerCase().includes(query)
    && !(c.querySelector('.label')?.textContent||'').toLowerCase().includes(query);
  }
  const visible=cards.filter(c=>!c.hidden);
  $('apps-empty').hidden=!!visible.length;
  $('apps-empty').textContent=cards.length?'Aplikasi tidak ditemukan. Coba nama lain.':kosongAwal;
  if(!count)return initial?undefined:animateCards(visible,before);
  const old=count.dataset.value;count.dataset.value=String(visible.length);
  count.textContent=String(visible.length);
  if(!initial && old!==count.textContent && !reduced.matches){
   const prior=document.createElement('span');
   prior.textContent=old;prior.setAttribute('aria-hidden','true');
   const digit=document.createElement('span');digit.textContent=count.textContent;
   count.replaceChildren(digit,prior);
   const dir=visible.length>Number(old)?1:-1;
   play(digit,[{translate:'0 '+dir*100+'%'},{translate:'0 0'}],180);
   const roll=play(prior,[{translate:'0 0'},{translate:'0 '+(-dir*100)+'%'}],160);
   if(roll)roll.finished.catch(()=>{}).then(()=>prior.remove());else prior.remove();
  }
  if(initial)return;
  animateCards(visible,before);
 }
 function animateCards(visible,before){
  let i=0;
  for(const c of visible){
   const rect=c.getBoundingClientRect(), prev=before.get(c);
   if(!prev)reveal(c,i++);
   else if(prev.left!==rect.left||prev.top!==rect.top)
    play(c,[{translate:(prev.left-rect.left)+'px '+(prev.top-rect.top)+'px'},{translate:'0 0'}]);
  }
 }
 search?.addEventListener('input',()=>filterCards());
 function animateRoute(active,origin,previous){
  const nav=[...document.querySelectorAll('.nav-link[aria-current]')].find(a=>a.offsetWidth);
  spring(nav?.querySelector('svg'));
  if(previous && nav){
   const r=nav.getBoundingClientRect();
   play(nav,[{translate:(previous.left-r.left)+'px 0',opacity:.5},{translate:'0 0',opacity:1}],190);
  }
  if(active==='beranda'){
   [...grid.children].filter(c=>!c.hidden).forEach(reveal);
   reveal(document.querySelector('.home-heading > div'));
   return;
  }
  const stage=$('app-stage'), r=stage.getBoundingClientRect();
  if(!origin||origin.bottom<r.top||origin.top>r.bottom){reveal(stage);return;}
  const inset=[origin.top-r.top,r.right-origin.right,r.bottom-origin.bottom,origin.left-r.left]
   .map(v=>Math.max(0,v)+'px').join(' ');
  play(stage,[{clipPath:'inset('+inset+' round 22px)',opacity:.55},
              {clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1}],250);
 }
 function mount() {
  session.apps.infrastruktur=['pimpinan','admin'].includes(String(session.mutabaahUser.role||'').toLowerCase());$('login').hidden=true;$('loading').hidden=true;$('workspace').hidden=false;document.querySelector('.skip-link').href='#home';
  $('user-name').textContent=session.mutabaahUser.nama;
  $('user-role').textContent=['pimpinan','admin'].includes(session.mutabaahUser.role)?'Pimpinan Kepesantrenan':'Musyrif / Musyrifah';
  const first=session.mutabaahUser.nama.replace(/^(ustadzah|ustadz|usth|ustz|ust)\.?\s+/i,'').split(',')[0];
  $('greeting').textContent='Assalamu’alaikum, '+first+'.';
  for(const nav of [$('desktop-nav'),$('mobile-nav')]){nav.replaceChildren(navLink('beranda','Beranda','home'));for(const app of window.NURIS_APPS.filter(a=>a.nav!==false))nav.append(navLink(app.id,app.short,app.icon));}
  $('app-grid').replaceChildren();$('apps-empty').hidden=window.NURIS_APPS.length>0;
  for(const app of window.NURIS_APPS.filter(a=>(!a.admin||session.apps[a.id])&&(!a.hanya||allowedOf(a)))){
   const allowed=allowedOf(app), card=document.createElement(allowed?'a':'article');
   card.className='app-card'+(allowed?'':' disabled');if(allowed)card.href='#'+app.id;card.dataset.appId=app.id;card.style.setProperty('--app-warna',WARNA_APP[app.id]||'#0d4a28');
   card.innerHTML='<div class="icon app-logo"><img src="/logo-app/'+app.id+'.svg?v=20261124d" alt="" width="34" height="34" decoding="async"></div><div class="label"></div><h3></h3><p></p><div class="card-action"></div>';
   card.querySelector('.label').textContent=app.label;card.querySelector('h3').textContent=app.name;card.querySelector('p').textContent=app.description;
   card.querySelector('.card-action').textContent=allowed?'Buka '+app.short:'Belum ada penugasan. Hubungi pimpinan.';
   $('app-grid').append(card);
  }
  if(search)search.value='';filterCards(true);
  route();
 }
 function route() {
  if(!session)return;
  const rawId=location.hash.slice(1)||desired,sub=window.NURIS_APPS.find(a=>a.id===rawId&&a.path.startsWith('/mutabaah/?tool=')),legacyExam=rawId==='ujian-tahfidz'||!!sub,subPath=sub?sub.path:'/mutabaah/?tool=ujian',subTool=new URL(subPath,location.origin).searchParams.get('tool'),id=legacyExam?'mutabaah':rawId;if(legacyExam)history.replaceState(null,'','#mutabaah');desired='beranda';const app=appOfId(id);
  if(app&&app.id!==id){const v=app.varian.find(x=>x.id===id);try{localStorage.setItem(VARIAN_KEY+app.id,id);}catch{}history.replaceState(null,'','#'+app.id);const ex=document.querySelector('iframe[data-id="'+app.id+'"]');if(ex&&v&&!ex.src.includes(v.path))ex.src=v.path;}
  if(app&&!allowedOf(app)){toast('Akses '+app.name+' belum ditugaskan. Hubungi pimpinan untuk memeriksa akses Anda.');location.hash='beranda';return;}
  const active=app?app.id:'beranda';
  const origin=!$('home').hidden && app ? [...grid.children].find(c=>!c.hidden&&c.dataset.appId===active)?.getBoundingClientRect():null;
  const previous=[...document.querySelectorAll('.nav-link[aria-current]')].find(a=>a.offsetWidth)?.getBoundingClientRect();
  document.querySelectorAll('[data-app]').forEach(a=>{if(a.dataset.app===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.body.classList.toggle('module-open',!!app);$('home').hidden=!!app;$('app-stage').hidden=!app;
  document.title=app?app.name+' · Kepesantrenan Nuris':'Kepesantrenan Nuris';
  for(const f of $('frames').children)f.hidden=f.dataset.id!==active;
  const existingFrame=document.querySelector('iframe[data-id="mutabaah"]');if(legacyExam&&existingFrame)existingFrame.contentWindow.postMessage({type:'nuris:tool',tool:subTool},location.origin);
  if(app&&!document.querySelector('iframe[data-id="'+app.id+'"]')) {
   const f=document.createElement('iframe');f.src=legacyExam?subPath:pathOf(app);f.title=app.name;f.dataset.id=app.id;f.referrerPolicy='same-origin';
   f.addEventListener('load',()=>{f.dataset.ready='1';if(!f.hidden&&f.isConnected)$('frame-loading').hidden=true;});
   $('frame-loading').hidden=false;$('frames').append(f);
  }
  $('frame-loading').hidden=!app||!!$('frames').querySelector('iframe:not([hidden])[data-ready]');
  document.querySelector('.skip-link').href=app?'#app-stage':'#home';
  try{animateRoute(active,origin,previous);}catch{} // animasi hanya hiasan: galatnya tidak boleh menghentikan navigasi
 }
 async function signOut(){if(busy)return;busy=true;$('logout').disabled=true;try{await request('mutabaah',{fn:'logout',args:[]});}catch{}finally{clearData();showLogin();busy=false;$('logout').disabled=false;$('username').focus();}}
 $('login-form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;busy=true;$('submit').disabled=true;$('submit').textContent='Memeriksa akun…';$('login-form').setAttribute('aria-busy','true');$('login-error').hidden=true;
  try {
   const r=await request('mutabaah',{fn:'login',args:[$('username').value.trim(),$('password').value]},'');
   if(!r.ok||!r.data?.ok)throw new Error(r.data?.msg||r.error?.message||'Username atau password salah. Periksa kembali akun Anda.');
   clearData();localStorage.setItem('mut_token',r.data.token);localStorage.setItem('mut_user',JSON.stringify(r.data.user));$('password').value='';session=await request('session');
   const start=$('submit').getBoundingClientRect();
   mount();
   if(!$('home').hidden)try{
    $('home').focus({preventScroll:true});
    // Produksi tidak punya lencana "Akun terhubung"; salam beranda yang "terbang" dari tombol Masuk.
    const badge=document.querySelector('.connection')||$('greeting');
    if(badge){const end=badge.getBoundingClientRect();
     play(badge,[{translate:(start.left-end.left+(start.width-end.width)/2)+'px '+(start.top-end.top)+'px',opacity:.4,scale:'.9'},
                 {translate:'0 0',opacity:1,scale:'1'}],250);
     spring(badge.querySelector('i'));}
   }catch{} // login sudah berhasil; animasi gagal tidak boleh dianggap gagal masuk
  }catch(e){showLogin(e.message||'Koneksi terputus. Periksa koneksi lalu coba masuk kembali.');}
  finally{busy=false;$('submit').disabled=false;$('submit').replaceChildren(...submitLabel.cloneNode(true).childNodes);$('login-form').removeAttribute('aria-busy');}
 });
 $('toggle-password').addEventListener('click',()=>{
  spring($('toggle-password'));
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
  if(localStorage.getItem('mut_token'))await verify();else showLogin();
 }
 void startup();
})();

