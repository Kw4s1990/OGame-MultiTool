import fs from 'node:fs'; import assert from 'node:assert/strict'; import crypto from 'node:crypto';
const base=fs.readFileSync(new URL('../baseline/OGame-MultiTool-55.321.user.js',import.meta.url));
const expected=fs.readFileSync(new URL('../baseline/SHA256.txt',import.meta.url),'utf8').split(' ')[0];
assert.equal(crypto.createHash('sha256').update(base).digest('hex'),expected);
const order=JSON.parse(fs.readFileSync(new URL('../src/order.json',import.meta.url)));
const result=Buffer.concat(order.map(p=>fs.readFileSync(new URL('../'+p,import.meta.url))));
assert.ok(result.equals(base),'Source differs from frozen baseline (expected after intentional edits; do not overwrite baseline)'); console.log('Baseline identical byte for byte: '+expected);
