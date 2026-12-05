(()=>{'use strict';
 const version=/* BUILD_VERSION */; const tag='mt-handshake-v1';
 if(window.__MT_EXT__)return; Object.defineProperty(window,'__MT_EXT__',{value:Object.freeze({version,browser:'chromium'})});
 /* PREPAINT */
 const J={parse:JSON.parse,stringify:JSON.stringify}; let port,cache,started=false,ready=document.readyState!=='loading',seq=0; const reqs=new Map();
 const send=m=>port?.postMessage(J.stringify(m)); const clone=v=>v===undefined?v:J.parse(J.stringify(v));
 function GM_getValue(k,d){return cache&&Object.hasOwn(cache,k)?clone(cache[k]):d;}
 function GM_setValue(k,v){if(v===undefined)return GM_deleteValue(k);if(k==='__mt_snapshot'){send({t:'snap',snap:v});return;}cache[k]=clone(v);send({t:'set',key:k,value:v});}
 function GM_deleteValue(k){delete cache[k];send({t:'delete',key:k});}
 function GM_xmlhttpRequest(d){const id=++seq;reqs.set(id,d);send({t:'xhr',id,opts:{method:d.method||'GET',url:String(d.url),data:d.data,headers:d.headers,timeout:d.timeout}});return{abort(){reqs.delete(id);d.onabort?.({});}};}
 // Zlecanie synchronizacji rozszerzeniu: klucz i token zostają w sejfie (background), tu wraca tylko wynik.
 const syncReqs=new Map();let syncSeq=0;
 const MT_SYNC=Object.freeze({call(op,args){return new Promise(ok=>{const id=++syncSeq,t=setTimeout(()=>{syncReqs.delete(id);ok({error:'Serwer synchronizacji nie odpowiada'});},60000);syncReqs.set(id,r=>{clearTimeout(t);ok(r);});send({t:'sync',id,op,args});});}});
 const GM_info={script:{name:'OGame MultiTool',version},scriptHandler:'MultiTool',version};
 function core(GM_info,GM_getValue,GM_setValue,GM_deleteValue,GM_xmlhttpRequest,unsafeWindow,MT_SYNC){
 /* USERSCRIPT_CORE */
 }
 function start(){if(started||!cache||!ready)return;started=true;core(GM_info,GM_getValue,GM_setValue,GM_deleteValue,GM_xmlhttpRequest,window,MT_SYNC);}
 function incoming(e){let m;try{m=J.parse(e.data);}catch{return;}if(m.t==='data'&&!cache){cache=m.gm||{};start();}else if(m.t==='sync-res'){const f=syncReqs.get(m.id);syncReqs.delete(m.id);f?.(m.res||{});}else if(m.t==='xhr-res'){const d=reqs.get(m.id);reqs.delete(m.id);if(!d)return;const r=m.res||{};if(r.timeout)d.ontimeout?.({status:0});else if(r.error)d.onerror?.({status:0,error:r.error});else d.onload?.({...r,response:r.responseText,readyState:4});}}
 window.addEventListener('message',e=>{if(e.source!==window||e.origin!==location.origin||e.data?.__mt!==tag)return;e.stopImmediatePropagation();if(port||!e.ports[0])return;port=e.ports[0];port.onmessage=incoming;send({t:'ack'});},true);
 document.addEventListener('DOMContentLoaded',()=>{ready=true;start();},{once:true});document.dispatchEvent(new Event('mt:hello'));
})();
