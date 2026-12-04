'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),path=require('node:path'),{spawn}=require('node:child_process');
const entry=process.env.VPM_FOREGROUND_CHILD_ENTRY||path.resolve(__dirname,'../index.cjs'),dir=path.dirname(entry);
const wait=(emitter,event)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('timeout '+event)),8000);emitter.once(event,(...args)=>{clearTimeout(timer);resolve(args)});});
test('proxy cleanup is idempotent and preserves unrelated listeners',()=>{const {proxySignals}=require(dir+'/proxy-signals.cjs'),child=new EventEmitter(),seen=[];child.kill=sig=>{seen.push(sig);return true};const prior=()=>{};process.on('SIGTERM',prior);const count=process.listenerCount('SIGTERM');const off=proxySignals(child);process.emit('SIGTERM');assert.deepEqual(seen,['SIGTERM']);child.emit('close');off();off();assert.equal(process.listenerCount('SIGTERM'),count);process.removeListener('SIGTERM',prior);});
test('watchdog terminates with child',async()=>{const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'}),dog=require(dir+'/watchdog.cjs').watchdog(child);try{await wait(dog,'message');const closed=wait(dog,'close'),childClosed=wait(child,'close');child.kill('SIGTERM');await Promise.all([closed,childClosed]);}finally{try{child.kill('SIGKILL');dog.kill('SIGKILL')}catch{}}});
test('watchdog detects abrupt parent death and kills its tracked child',{skip:process.platform==='win32',timeout:15000},async()=>{
 const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore',detached:true});
 // The test owns the watched process so it can observe its real exit rather
 // than inferring death from a failed process-table query or a recycled PID.
 const code=`const {EventEmitter}=require('node:events');const target=Object.assign(new EventEmitter(),{pid:${child.pid}});const dog=require(${JSON.stringify(dir+'/watchdog.cjs')}).watchdog(target);dog.once('message',()=>process.send({dog:dog.pid}));`;
 const parent=spawn(process.execPath,['-e',code],{stdio:['ignore','ignore','inherit','ipc']});let dogPid;
 try{const [ids]=await wait(parent,'message');dogPid=ids.dog;const childClosed=wait(child,'close'),parentClosed=wait(parent,'close');parent.kill('SIGKILL');await parentClosed;const [code,signal]=await childClosed;assert.equal(code,null);assert.equal(signal,'SIGKILL');}
 finally{try{parent.kill('SIGKILL');child.kill('SIGKILL')}catch{}if(dogPid)try{process.kill(dogPid,'SIGKILL')}catch{}}
});
test('IPC forwarding keeps existing parent listeners and removes only its bridge',async()=>{
 const runner=path.resolve(__dirname,'../../../scripts/foreground-child-conformance/scenario.cjs');const parent=spawn(process.execPath,[runner,entry,'ipc'],{stdio:['ignore','pipe','pipe','ipc']});let out='',err='';parent.stdout.on('data',b=>out+=b);parent.stderr.on('data',b=>err+=b);const messages=[];parent.on('message',m=>{messages.push(m);if(m.ready)parent.send('ping');});const [status]=await wait(parent,'close');assert.equal(status,0,err);assert.deepEqual(messages,[{ready:true},{echo:'ping'}]);const rows=out.trim().split('\n').map(x=>JSON.parse(x));assert(rows.includes('existing IPC listener'));const result=rows.at(-1);assert.equal(result.listeners.message,result.before.message+1);for(const key of ['exit','SIGTERM','SIGINT'])assert.equal(result.listeners[key],result.before[key],key);
});
test('handled spawn errors and rejected cleanup remove owned hooks',()=>{
 for(const mode of ['missing','reject']){
  const code=`const fs=require('node:fs'),{foregroundChild}=require(${JSON.stringify(entry)});const snapshot=()=>Object.fromEntries(['SIGTERM','SIGINT','exit','message'].map(e=>[e,process.listenerCount(e)]));const before=snapshot();const report=()=>setTimeout(()=>fs.writeSync(1,JSON.stringify({before,after:snapshot()})),30);if(${JSON.stringify(mode)}==='missing'){const c=foregroundChild('vpm-absent-process-535',[],()=>false);c.on('error',report);}else{process.on('unhandledRejection',report);foregroundChild(process.execPath,['-e','process.exit(0)'],async()=>{throw Error('expected cleanup failure')});}`;
  const r=require('node:child_process').spawnSync(process.execPath,['-e',code],{encoding:'utf8',timeout:8000});assert.ifError(r.error);assert.equal(r.status,0,r.stderr);const seen=JSON.parse(r.stdout);assert.deepEqual(seen.after,seen.before,mode);
 }
});
