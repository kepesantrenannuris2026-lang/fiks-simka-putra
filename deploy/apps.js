// Registri aplikasi Kepesantrenan Nuris. Aplikasi dengan `requires` memakai hak akses aplikasi induknya.
// Ujian semester tahfidz dan Rapor Al-Qur'an berada di dalam Mutabaah (menu Ujian Semester & Rapor semester), tidak lagi subaplikasi sendiri.
// Ujian Praktik Ibadah bergabung ke Mutabaah Yaumiyyah (24 Nov 2026): tautan lama #ujian-praktik dibuka di menu Ujian Praktik.
// SIMKA Putra & SIMKA Putri menjadi satu aplikasi SIMKA (24 Nov 2026): `varian` = bagian di dalamnya; akses cukup salah satu varian.
// `petak` = label pendek di Beranda (bila berbeda dari `short`). Deskripsi dihapus 28 Des 2026: Beranda ramping.
window.NURIS_APPS=[
 {id:'mutabaah',name:'Mutabaah Tahfidz',short:'Mutabaah',petak:'Tahfidz',path:'/mutabaah/',icon:'book'},
 {id:'yaumiyyah',name:'Mutabaah Yaumiyyah',short:'Yaumiyyah',path:'/yaumiyyah/',icon:'calendar'},
 {id:'rapor-pesantren',name:'Rapor Pesantren',short:'Rapor Pesantren',petak:'Rapor',path:'/rapor-pesantren/',requires:'mutabaah',nav:false,icon:'award'},
 {id:'simka',name:'SIMKA',short:'SIMKA',path:'/simka/',icon:'shield',varian:[{id:'simka',nama:'SIMKA Putra',path:'/simka/'},{id:'simka-putri',nama:'SIMKA Putri',path:'/simka-putri/'}]},
 {id:'tasmi-musyrif',name:"Tasmi' Musyrif/ah",short:"Tasmi'",path:'/tasmi-musyrif/',requires:'mutabaah',nav:false,icon:'book'},
 {id:'absensi',name:'Absensi Musyrif/ah',short:'Absensi',path:'/absensi/',requires:'mutabaah',nav:false,icon:'check'},
 {id:'monitoring',name:'Monitoring Kinerja',short:'Monitoring',path:'/monitoring/',hanya:['pimpinan'],nav:false,icon:'chart'},
 {id:'infrastruktur',name:'Infrastructure Manager',short:'Infrastruktur',path:'/infrastruktur/',admin:true,nav:false,icon:'server'}

];
// Tautan lama Beranda Portal (#ujian-praktik) → Mutabaah Yaumiyyah, menu Ujian Praktik.
(function(){
 if(location.pathname!=='/'&&location.pathname!=='/index.html')return;
 var fix=function(){if(location.hash!=='#ujian-praktik')return;history.replaceState(null,'','#yaumiyyah');
  try{sessionStorage.setItem('nuris_yaum_awal','peserta');}catch(e){}
  var f=document.querySelector('iframe[data-id="yaumiyyah"]');if(f)try{f.contentWindow.location.hash='peserta';}catch(e){}};
 fix();addEventListener('hashchange',fix,true);
})();
