'use strict';
const path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const adapter = () => ({colors: [1], useColors: () => false, formatArgs() {}, log() {}, save() {}, load() {}, destroy() {}});
const inputs = Array.from({length: 32}, (_, i) => 'app:handler:' + i);
const cases = [];
for (const [name, filters, values, expected] of [
  ['prefix wildcard', 'app:*', inputs, true], ['middle wildcard', 'app:*dler:*', inputs, true],
  ['excluded namespace', 'app:*,-app:handler:*', inputs, false],
  ['repeated-prefix failure', '*aaaaaaaab*tail', Array.from({length: 32}, (_, i) => 'a'.repeat(64+i)+'tail'), false],
]) cases.push({name, make(file) {const debug = require(file)(adapter()); debug.enable(filters); let i=0; return () => debug.enabled(values[i++ % values.length]);}, validate(value) {assert.equal(value, expected);}});
cases.push({name: 'cached disabled call', make(file) {const debug = require(file)(adapter()), log=debug('disabled'); log.log=()=>{throw Error('disabled output');}; return () => {log('hello %s', 'world'); return log.curr;};}, validate(value) {assert.equal(value, undefined);}});
cases.push({name: 'enabled call without I/O', make(file) {const debug=require(file)(adapter());debug.enable('enabled');const log=debug('enabled');let result; log.log=(...args)=>{result=args;};return ()=>{log('hello %s','world');return result;};}, validate(value) {assert.deepEqual(value,['hello %s','world']);}});
cases.push({name: 'configure ten patterns', make(file) {const debug=require(file)(adapter());let i=0;return ()=>{const tag=i++ % 32;debug.enable(Array.from({length:10},(_,j)=>'app'+tag+':'+j+':*').join(','));return debug.names.length;};}, validate(value) {assert.equal(value,10);}});
require('../../../scripts/bench-process.cjs').run({root, upstream:path.resolve(root,'../../scripts/debug-conformance/node_modules/debug/src/common.js'),vpm:path.join(root,'common.js'),cases,
  files:['common.js','node.js','browser.js','index.js','package.json','../vms/index.js','bench/process.cjs','../../scripts/debug-conformance/package-lock.json','../../scripts/debug-conformance/node_modules/debug/src/common.js'],
}).catch(error=>{console.error(error);process.exitCode=1;});
