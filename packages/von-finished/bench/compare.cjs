'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),{AsyncLocalStorage}=require('node:async_hooks');
const root=path.resolve(__dirname,'..');
function outgoing(){return Object.assign(new EventEmitter(),{writableEnded:false,finished:false,socket:Object.assign(new EventEmitter(),{readable:true,writable:true})});}
const cases=[
 {name:'pending response, one callback',make(file){const finish=require(file),m=outgoing();let n=0;const cb=()=>n++;return()=>{n=0;finish(m,cb);m.emit('finish');return n;};},validate(n){assert.equal(n,1);}},
 {name:'pending response, eight callbacks',make(file){const finish=require(file),m=outgoing();let n=0;const cb=()=>n++;return()=>{n=0;for(let i=0;i<8;i++)finish(m,cb);m.emit('finish');return n;};},validate(n){assert.equal(n,8);}},
 {name:'registration-time async context',make(file){const finish=require(file),m=outgoing(),storage=new AsyncLocalStorage();let result;const cb=()=>{result=storage.getStore();};return()=>{result=undefined;storage.run(42,()=>finish(m,cb));m.emit('finish');return result;};},validate(n){assert.equal(n,42);}},
 {name:'already finished, deferred callback',async:true,make(file){const finish=require(file),m=outgoing();m.writableEnded=m.finished=true;return()=>new Promise(resolve=>finish(m,(error,message)=>resolve(message===m&&!error)));},validate(n){assert.equal(n,true);}}
];
require('../../../scripts/bench-process.cjs').run({root,upstream:root+'/test/fixtures/on-finished-2.4.2.cjs',vpm:root+'/index.js',cases,files:['index.js','package.json','bench/compare.cjs','test/fixtures/on-finished-2.4.2.cjs','../vee-first/index.js','../vee-first/test/fixtures/ee-first-1.1.1.cjs']}).catch(error=>{console.error(error);process.exitCode=1;});
