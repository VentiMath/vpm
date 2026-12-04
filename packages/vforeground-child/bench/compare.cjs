'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{EventEmitter}=require('node:events');
const root=path.resolve(__dirname,'..'),upstream=require.resolve('foreground-child',{paths:[path.resolve(__dirname,'../../../scripts/foreground-child-conformance')]});
const cases=[
 {name:'normalize invocation',make(file){const api=require(file),args=['node',['-e',''],{cwd:'/tmp'},()=>false];return()=>api.normalizeFgArgs(args)},validate(value){assert.equal(value[0],'node');assert.equal(value[2].cwd,'/tmp')}},
 {name:'signal proxy install/remove',make(file){const sub=file===upstream?path.dirname(file)+'/proxy-signals.js':root+'/proxy-signals.cjs',{proxySignals}=require(sub),child=new EventEmitter();child.kill=()=>true;return()=>{const off=proxySignals(child);off();child.removeAllListeners();return process.listenerCount('SIGTERM')}},validate(n){assert.equal(n,0)}},
 {name:'complete foreground lifecycle',make(file){const script=`require(${JSON.stringify(file)}).foregroundChild(process.execPath,['-e','process.exit(0)'],()=>false)`;return()=>spawnSync(process.execPath,['-e',script],{encoding:'utf8',timeout:10000})},validate(r){assert.ifError(r.error);assert.equal(r.status,0,r.stderr)}},
];
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm:root+'/index.cjs',cases,files:['index.cjs','proxy-signals.cjs','watchdog.cjs','watchdog-worker.cjs','../vsignal-exit/index.cjs','../vsignal-exit/signals.cjs','bench/compare.cjs','../../scripts/foreground-child-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
