import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'extension/dist/chromium');
const raw=fs.readFileSync(path.join(root,'dist/OGame-MultiTool.user.js'),'utf8');
const version=/^\/\/ @version\s+([^\s]+)/m.exec(raw)[1];
const body=raw.replace(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\r?\n/,'');
// Keep original prepaint guard at document_start; remove it from delayed core.
const start=body.indexOf('(function __ogcPlanetPrepaint()'); const end=body.indexOf('function __ogcMain()',start);
const pre=start>=0&&end>start?body.slice(start,end):'';
const core=pre?body.slice(0,start)+body.slice(end):body;
fs.rmSync(out,{recursive:true,force:true});fs.cpSync(path.join(root,'extension/src'),out,{recursive:true});
const mf=JSON.parse(fs.readFileSync(path.join(out,'manifest.json')));mf.version=version;fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(mf,null,2));
const main=fs.readFileSync(path.join(out,'main.js'),'utf8').replace('/* BUILD_VERSION */',JSON.stringify(version)).replace('/* PREPAINT */',()=>pre).replace('/* USERSCRIPT_CORE */',()=>core);
fs.writeFileSync(path.join(out,'main.js'),main);execFileSync(process.execPath,['--check',path.join(out,'main.js')],{stdio:'inherit'});console.log('Extension built: '+out);
