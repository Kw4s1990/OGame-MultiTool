import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
const order = JSON.parse(fs.readFileSync(path.join(root,'src/order.json')));
if (new Set(order).size !== order.length || order.some(p=>!/^src\/[a-z0-9/-]+\.js$/.test(p))) throw Error('Invalid source manifest');
let code=Buffer.concat(order.map(p=>fs.readFileSync(path.join(root,p))));
const gfSource=code;   // wariant Greasy Fork zachowuje adresy aktualizacji z Greasy Fork (nie podmieniamy ich jak dla --github)
const version=/^\/\/ @version\s+([^\s]+)/m.exec(code.toString())[1];
if(process.argv.includes('--github')) {
 const base='https://github.com/Kw4s1990/OGame-MultiTool/releases/latest/download/';
 code=Buffer.from(code.toString().replace(/^\/\/ @downloadURL[^\r\n]*/m,'// @downloadURL '+base+'OGame-MultiTool.user.js').replace(/^\/\/ @updateURL[^\r\n]*/m,'// @updateURL '+base+'OGame-MultiTool.meta.js'));
}
const dir=path.join(root,'dist');fs.mkdirSync(dir,{recursive:true});
const dest=path.join(dir,'OGame-MultiTool.user.js');fs.writeFileSync(dest,code);
fs.writeFileSync(path.join(dir,'OGame-MultiTool.meta.js'),/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\r?\n/.exec(code.toString())[0]);
execFileSync(process.execPath,['--check',dest],{stdio:'inherit'});
console.log(`Built ${version}: ${order.length} fragments, ${code.length} bytes`);
if(process.argv.includes('--greasyfork')) {
 const { toGreasyFork, GF_LIMIT } = await import('./greasyfork.mjs');
 const gf=await toGreasyFork(gfSource), gfDest=path.join(dir,'OGame-MultiTool.greasyfork.user.js');
 fs.writeFileSync(gfDest,gf);execFileSync(process.execPath,['--check',gfDest],{stdio:'inherit'});
 console.log(`Greasy Fork ${version}: ${gf.length} znaków (limit ${GF_LIMIT})`);
}
