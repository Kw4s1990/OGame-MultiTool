(()=>{'use strict';const api=chrome;let port,loaded;const tag='mt-handshake-v1';const SYNC_OPS=['status','login','register','get','put','del','logout'],SECRET_GM='ogc_sync_acct';
 const send=m=>port?.postMessage(JSON.stringify(m));const push=()=>{if(port&&loaded)send({t:'data',gm:loaded});};
 function handshake(){if(port)return;const c=new MessageChannel();c.port1.onmessage=async e=>{let m;try{m=JSON.parse(e.data);}catch{return;}if(m.t==='ack'&&!port){port=c.port1;push();return;}if(port!==c.port1)return;
 if(m.t==='set'||m.t==='delete'){if(typeof m.key!=='string')return;await api.runtime.sendMessage({type:'mt-store',op:m.t,key:m.key,value:m.value});}
 else if(m.t==='sync'){let res;if(!SYNC_OPS.includes(m.op))res={error:'Nieznana operacja'};else try{res=await api.runtime.sendMessage({type:'mt-sync',op:m.op,args:m.args});}catch{res={error:'Bridge unavailable'};}send({t:'sync-res',id:m.id,res});}
 else if(m.t==='xhr'){let res;try{res=await api.runtime.sendMessage({type:'mt-xhr',opts:m.opts});}catch{res={error:'Bridge unavailable'};}send({t:'xhr-res',id:m.id,res});}
 else if(m.t==='snap')await api.runtime.sendMessage({type:'mt-snap',snap:m.snap});};window.postMessage({__mt:tag},location.origin,[c.port2]);}
 document.addEventListener('mt:hello',handshake);handshake();// konto synchronizacji ze starszej wersji: przenoszę do sejfu (background), a z gm usuwam, zanim cokolwiek trafi do MAIN
 async function scrub(gm){if(!Object.hasOwn(gm,SECRET_GM))return gm;let a=gm[SECRET_GM];delete gm[SECRET_GM];try{if(typeof a==='string')a=JSON.parse(a);const r=await api.runtime.sendMessage({type:'mt-sync-import',args:{acct:a}});if(r&&r.ok){await api.runtime.sendMessage({type:'mt-store',op:'delete',key:SECRET_GM});}}catch{}return gm;}
 api.storage.local.get('gm').then(r=>scrub(r.gm||{})).then(g=>{loaded=g;push();},()=>{loaded={};push();});
})();
