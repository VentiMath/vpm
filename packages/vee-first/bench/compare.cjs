'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const root=path.resolve(__dirname,'..');
const cases=[
 {name:'two events, completion',make(file){const first=require(file),e=new EventEmitter();let n=0;const callback=()=>n++;return()=>{n=0;first([[e,'finish','close']],callback);e.emit('finish');return n;};},validate(n){assert.equal(n,1);}},
 {name:'two events, cancellation',make(file){const first=require(file),e=new EventEmitter();return()=>{const h=first([[e,'finish','close']],()=>{});h.cancel();return e.listenerCount('finish')+e.listenerCount('close');};},validate(n){assert.equal(n,0);}},
 {name:'two emitters, six events',make(file){const first=require(file),a=new EventEmitter(),b=new EventEmitter();let n=0;const callback=(error,emitter,event,args)=>{n=args[0];};return()=>{n=0;first([[a,'end','finish','close'],[b,'error','close','end']],callback);b.emit('close',42);return n;};},validate(n){assert.equal(n,42);}},
 {name:'deferred callback assignment',make(file){const first=require(file),e=new EventEmitter();let n=0;const cb=()=>n++;return()=>{n=0;const h=first([[e,'finish','close']]);h(cb);e.emit('finish');return n;};},validate(n){assert.equal(n,1);}}
];
require('../../../scripts/bench-process.cjs').run({root,upstream:root+'/test/fixtures/ee-first-1.1.1.cjs',vpm:root+'/index.js',cases,files:['index.js','package.json','bench/compare.cjs','test/fixtures/ee-first-1.1.1.cjs']}).catch(error=>{console.error(error);process.exitCode=1;});
