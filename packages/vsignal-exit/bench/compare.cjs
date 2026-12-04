'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const cases=[
 {name:'subscribe/remove while loaded',make(file){const api=require(file);api.onExit(()=>{});return()=>{const off=api.onExit(()=>{});off();return process.listenerCount('SIGTERM')}},validate(n){assert(n<=1)}},
 {name:'load/unload signals',make(file){const api=require(file);api.unload();return()=>{api.load();api.unload();return process.listenerCount('SIGTERM')}},validate(n){assert.equal(n,0)}},
];
require('../../../scripts/bench-process.cjs').run({root,upstream:require.resolve('signal-exit',{paths:[path.resolve(__dirname,'../../../scripts/signal-exit-conformance')]}),vpm:root+'/index.cjs',cases,files:['index.cjs','signals.cjs','browser.cjs','bench/compare.cjs','../../scripts/signal-exit-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
