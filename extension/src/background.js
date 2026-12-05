const api=chrome;let writes=Promise.resolve();importScripts('vault.js');
const vault=MTVault.createVault({storage:{get:async k=>(await api.storage.local.get(k))[k],set:(k,v)=>api.storage.local.set({[k]:v}),remove:k=>api.storage.local.remove(k)},fetch:(...a)=>fetch(...a),crypto});
const SECRET_GM='ogc_sync_acct';   // konto synchronizacji nie może wrócić do gm (loader wypycha gm do MAIN)
const allowed=new Set(['forum.pl.ogame.gameforge.com','update.greasyfork.org','mt-czat.wujekkwas.workers.dev','api.github.com']);
function game(sender){try{const u=new URL(sender.url);return u.protocol==='https:'&&u.hostname.endsWith('.ogame.gameforge.com')&&u.pathname.startsWith('/game/');}catch{return false;}}
async function xhr(o){let u;try{u=new URL(o.url);}catch{return{error:'Invalid URL'};}if(u.protocol!=='https:'||!allowed.has(u.hostname)||u.username||u.password||u.port)return{error:'Host not allowed'};
 const method=String(o.method||'GET').toUpperCase();if(!['GET','HEAD','POST'].includes(method)||method==='POST'&&u.hostname!=='mt-czat.wujekkwas.workers.dev')return{error:'Method not allowed'};
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),Math.min(60000,Math.max(1000,Number(o.timeout)||25000)));
 try{const r=await fetch(u,{method,headers:o.headers||{},body:method==='POST'?o.data:undefined,credentials:'omit',cache:'no-store',redirect:'error',signal:ctl.signal});return{status:r.status,statusText:r.statusText,responseText:await r.text(),responseHeaders:[...r.headers].map(([k,v])=>k+': '+v).join('\r\n'),finalUrl:r.url};}catch(e){return ctl.signal.aborted?{timeout:true}:{error:String(e.message)};}finally{clearTimeout(timer);}}
api.runtime.onMessage.addListener((m,s,reply)=>{if(!m||!game(s))return false;
 if(m.type==='mt-xhr'){xhr(m.opts||{}).then(reply);return true;}
 if(m.type==='mt-sync'){(vault.PANEL.includes(m.op)?vault.handle(m.op,m.args):Promise.resolve({error:'Nieznana operacja'})).then(reply);return true;}
 if(m.type==='mt-sync-import'){vault.handle('import',m.args).then(reply);return true;}
 if(m.type==='mt-store'){if(m.key===SECRET_GM&&m.op!=='delete'){reply({ok:false});return false;}writes=writes.catch(()=>{}).then(async()=>{const {gm={}}=await api.storage.local.get('gm');if(m.op==='delete')delete gm[m.key];else Object.defineProperty(gm,m.key,{value:m.value,enumerable:true,writable:true,configurable:true});await api.storage.local.set({gm});});writes.then(()=>reply({ok:true}),()=>reply({ok:false}));return true;}
 if(m.type==='mt-snap'){(api.storage.session||api.storage.local).set({snap:m.snap});const e=m.snap?.slots?.e;api.action.setBadgeText({text:m.snap?.hostile?'!':e&&e[1]>e[0]?String(e[1]-e[0]):''});return false;}return false;});
