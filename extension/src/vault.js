// Sejf synchronizacji (service worker). Klucz AES (k), token zapisu (wt) i identyfikator konta (aid)
// żyją TYLKO tutaj i w chrome.storage.local pod kluczem mt_sync_acct. Do panelu (MAIN) wychodzą
// wyłącznie: nazwa konta, odcisk konta (fp = SHA-256(aid), nie da się z niego odtworzyć aid),
// odszyfrowane dane użytkownika i wynik operacji. Kryptografia jest identyczna jak w src/security/sync.js
// (PBKDF2-SHA256, 600000 iteracji, sól 'mtsync1|'+nazwa, AES-GCM, IV 12 B) — ten sam format na serwerze.
(()=>{'use strict';
const SRV='https://mt-czat.wujekkwas.workers.dev',ITER=600000,KEY='mt_sync_acct',CT_MAX=1200000;
const hex=u=>Array.from(u,b=>b.toString(16).padStart(2,'0')).join('');
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
class Known extends Error{}   // komunikat bezpieczny do pokazania w panelu; inne wyjątki dają komunikat ogólny
const NET='Brak połączenia z serwerem synchronizacji',TIMEOUT='Serwer synchronizacji nie odpowiada';

function createVault(env){
 const {storage,fetch,crypto}=env,enc=new TextEncoder();
 async function derive(name,pass){const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:ITER,salt:enc.encode('mtsync1|'+name)},base,768));
  return{name,aid:hex(bits.subarray(0,32)),wt:hex(bits.subarray(32,64)),k:b64(bits.subarray(64,96))};}
 const key=a=>crypto.subtle.importKey('raw',unb64(a.k),'AES-GCM',false,['encrypt','decrypt']);
 async function seal(a,obj){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(a),enc.encode(JSON.stringify(obj))));return{iv:b64(iv),ct:b64(ct)};}
 async function open(a,r){try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(r.iv)},await key(a),unb64(r.ct))));}catch{throw new Known('Nie da się odszyfrować danych (zmienione hasło?)');}}
 async function post(path,body){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),25000);
  try{const r=await fetch(SRV+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',signal:ctl.signal});
   let j={};try{j=JSON.parse(await r.text())||{};}catch{}return{status:r.status,j};}
  catch{throw new Known(ctl.signal.aborted?TIMEOUT:NET);}finally{clearTimeout(t);}}
 const fp=async a=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(a.aid))).subarray(0,8));
 // z odpowiedzi serwera zostaje tylko rev/now i krótki tekst błędu; sekrety konta są z niego wycinane
 const clean=(s,a)=>[a.aid,a.wt,a.k].filter(x=>typeof x==='string'&&x.length>=8).reduce((t,x)=>t.split(x).join('[ukryte]'),String(s).slice(0,200));
 const pub=(j,a)=>{const o={};if(typeof j.rev==='number')o.rev=j.rev;if(typeof j.now==='number')o.now=j.now;if(typeof j.error==='string')o.error=clean(j.error,a);return o;};
 const valid=a=>!!a&&typeof a==='object'&&['aid','wt','k'].every(x=>typeof a[x]==='string'&&a[x]);
 const load=async()=>{const a=await storage.get(KEY);return valid(a)?a:null;};
 const need=async()=>{const a=await load();if(!a)throw new Known('Brak konta synchronizacji — zaloguj się');return a;};
 const creds=(name,pass)=>{if(typeof name!=='string'||name.length<3||name.length>24)throw new Known('Nazwa musi mieć od 3 do 24 znaków.');if(typeof pass!=='string'||pass.length<10)throw new Known('Hasło musi mieć co najmniej 10 znaków.');};
 const ops={
  async status(){const a=await load();return a?{logged:true,name:a.name,fp:await fp(a)}:{logged:false};},
  async login({name,pass}){creds(name,pass);const a=await derive(name,pass),r=await post('/s/get',{aid:a.aid,wt:a.wt});
   if(r.status!==200)return{status:r.status,j:pub(r.j,a)};await open(a,r.j);await storage.set(KEY,a);return{status:200,j:pub(r.j,a),fp:await fp(a)};},
  async register({name,pass,blob}){creds(name,pass);if(!blob||typeof blob!=='object')throw new Known('Brak danych do założenia konta');
   const a=await derive(name,pass),sl=await seal(a,blob),r=await post('/s/new',{aid:a.aid,wt:a.wt,iv:sl.iv,ct:sl.ct});
   if(r.status!==200)return{status:r.status,j:pub(r.j,a)};await storage.set(KEY,a);return{status:200,j:pub(r.j,a),fp:await fp(a)};},
  async get(){const a=await need(),r=await post('/s/get',{aid:a.aid,wt:a.wt});if(r.status!==200)return{status:r.status,j:pub(r.j,a)};return{status:200,j:pub(r.j,a),blob:await open(a,r.j)};},
  async put({base,blob}){const a=await need();if(!blob||typeof blob!=='object')throw new Known('Brak danych do zapisu');
   const sl=await seal(a,blob);if(sl.ct.length>CT_MAX)throw new Known('Za dużo danych do synchronizacji ('+Math.round(sl.ct.length/1024)+' KB)');
   const r=await post('/s/put',{aid:a.aid,wt:a.wt,base,iv:sl.iv,ct:sl.ct});return{status:r.status,j:pub(r.j,a)};},
  async del(){const a=await need(),r=await post('/s/del',{aid:a.aid,wt:a.wt});if(r.status===200)await storage.remove(KEY);return{status:r.status,j:pub(r.j,a)};},
  async logout(){await storage.remove(KEY);return{ok:true};},
  // jednorazowa migracja konta zapisanego przez starszą wersję w gm (wywołuje wyłącznie loader, nigdy panel)
  async import({acct}){if(!valid(acct))return{ok:false};if(!await load())await storage.set(KEY,{name:String(acct.name||''),aid:acct.aid,wt:acct.wt,k:acct.k});return{ok:true};}
 };
 // operacje, które loader przekazuje z panelu (import tylko od loadera)
 const PANEL=['status','login','register','get','put','del','logout'];
 async function handle(op,args){if(!Object.hasOwn(ops,op))return{error:'Nieznana operacja'};
  try{return await ops[op](args&&typeof args==='object'?args:{});}catch(e){return{error:e instanceof Known?e.message:'Błąd synchronizacji'};}}
 return{handle,PANEL};
}
globalThis.MTVault={createVault,KEY};
})();
