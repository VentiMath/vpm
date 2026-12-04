'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const own=require(process.env.VPM_CROSS_SPAWN_ENTRY||'../../packages/vcross-spawn');
const current=require('cross-spawn'),old=require('cross-spawn-app');
const sync=fn=>fn.spawnSync||fn.sync;
const clean=r=>({status:r.status,signal:r.signal,stdout:r.stdout?.toString(),stderr:r.stderr?.toString(),error:r.error?.code});
const trials=[['-e','process.stdout.write("ok")'],['-e','process.stderr.write("err");process.exit(13)'],['-e','process.stdout.write(JSON.stringify(process.argv.slice(1)))','--','space value','%PATH%','\\','"','&<>'],['-e','process.stdout.write(process.env.VPM_CROSS_VALUE)']];
let checks=0;
(async()=>{for(const args of trials)for(const encoding of [undefined,'utf8']){const opts={encoding,env:{...process.env,VPM_CROSS_VALUE:'custom env'}};for(const control of [current,old]){assert.deepEqual(clean(sync(own)(process.execPath,args,opts)),clean(sync(control)(process.execPath,args,opts)));checks++;}}
for(const control of [current,old]){assert.deepEqual(clean(sync(own)('vpm-command-missing-9125')),clean(sync(control)('vpm-command-missing-9125')));checks++;}
const collect=api=>new Promise((resolve,reject)=>{const child=(api.spawn||api)(process.execPath,['-e','process.stdout.write("out");process.stderr.write("err")']);let out='',err='';child.stdout.on('data',b=>out+=b);child.stderr.on('data',b=>err+=b);child.on('error',reject);child.on('close',(status,signal)=>resolve({out,err,status,signal}));});for(const control of [current,old]){assert.deepEqual(await collect(own),await collect(control));checks++;}console.log(checks+' real-process observations match cross-spawn 8 and app 7.');})().catch(e=>{console.error(e);process.exitCode=1});
