(()=>{'use strict';const api=chrome;let port,loaded;const tag='mt-handshake-v1';
 const send=m=>port?.postMessage(JSON.stringify(m));const push=()=>{if(port&&loaded)send({t:'data',gm:loaded});};
 function handshake(){if(port)return;const c=new MessageChannel();c.port1.onmessage=async e=>{let m;try{m=JSON.parse(e.data);}catch{return;}if(m.t==='ack'&&!port){port=c.port1;push();return;}if(port!==c.port1)return;
 if(m.t==='set'||m.t==='delete'){if(typeof m.key!=='string')return;await api.runtime.sendMessage({type:'mt-store',op:m.t,key:m.key,value:m.value});}
 else if(m.t==='xhr'){let res;try{res=await api.runtime.sendMessage({type:'mt-xhr',opts:m.opts});}catch{res={error:'Bridge unavailable'};}send({t:'xhr-res',id:m.id,res});}
 else if(m.t==='snap')await api.runtime.sendMessage({type:'mt-snap',snap:m.snap});};window.postMessage({__mt:tag},location.origin,[c.port2]);}
 document.addEventListener('mt:hello',handshake);handshake();api.storage.local.get('gm').then(r=>{loaded=r.gm||{};push();},()=>{loaded={};push();});
})();
