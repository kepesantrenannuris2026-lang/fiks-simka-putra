const months=['jan','feb','mar','apr','mei','jun','jul','agu','sep','okt','nov','des'];
export function caseDateToISO(value:string):string {
 const s=String(value||'').trim();
 // Postgres mengirim pecahan detik hingga 6 digit (mis. .907813) dan kadang tanpa "T" / dengan "+00": dipangkas ke milidetik.
 const pg=s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)(?:\.(\d+))?(Z|[+-]\d{2}(?::?\d{2})?)$/);
 if(pg){const z=pg[4]==='Z'?'Z':pg[4].length===3?pg[4]+':00':pg[4].replace(/^([+-]\d{2})(\d{2})$/,'$1:$2');const d=new Date(`${pg[1]}T${pg[2]}${pg[3]?'.'+pg[3].slice(0,3).padEnd(3,'0'):''}${z}`);if(!isNaN(d.valueOf()))return d.toISOString();}
 let m=s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
 if(!m){const id=s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),?\s+(\d{1,2})[.:](\d{2})(?:\s+WIB)?$/i);if(id){const month=months.indexOf(id[2].slice(0,3).toLowerCase())+1;if(month)m=['',id[3],String(month).padStart(2,'0'),id[1].padStart(2,'0'),id[4].padStart(2,'0'),id[5],'00'];}}
 if(m){const [y,mo,d,h,mi,se]=m.slice(1).map(Number);const t=new Date(Date.UTC(y,mo-1,d,h,mi,se||0));if(y>=1900&&t.getUTCFullYear()===y&&t.getUTCMonth()===mo-1&&t.getUTCDate()===d&&t.getUTCHours()===h&&t.getUTCMinutes()===mi)return new Date(t.valueOf()-7*3600000).toISOString();}
 throw new Error('Tanggal tidak valid. Pilih tanggal dan waktu kejadian (WIB).');
}
export function caseDateInput(value:string):string {try{return new Date(new Date(caseDateToISO(value)).valueOf()+7*3600000).toISOString().slice(0,16);}catch{return '';}}
export function caseDateDisplay(value:string):string {return new Date(caseDateToISO(value)).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB';}
