'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process');
const own=process.env.VPM_FOREGROUND_CHILD_ENTRY||path.resolve(__dirname,'../../packages/vforeground-child/index.cjs');
const controls=[require.resolve('foreground-child'),require.resolve('foreground-child-app')];
const clean=r=>({status:r.status,signal:r.signal,rows:r.stdout.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line))});
function run(file,mode){const result=spawnSync(process.execPath,[__dirname+'/scenario.cjs',file,mode],{encoding:'utf8',timeout:10000});assert.ifError(result.error);return clean(result);}
for(const control of controls)for(const mode of ['normal','code','async',...(process.platform==='win32'?[]:['signal-child','signal-result','forward'])])assert.deepEqual(run(own,mode),run(control,mode),mode+' '+control);
const kept=run(own,'keep');assert.equal(kept.status,0);assert.deepEqual(kept.rows.at(-1).listeners,kept.rows.at(-1).before,'retained parent has no leaked hooks');
const cb=()=>false,api=require(own);let combinations=0;
for(const control of controls)for(const program of ['node',['node','--version']])for(const tail of [[],[cb],[{},cb],[['--version'],cb],[['--version'],{cwd:'/tmp'},cb],[undefined,{},cb],[undefined,cb],[undefined,undefined,cb]]){const a=api.normalizeFgArgs([program,...tail]),b=require(control).normalizeFgArgs([program,...tail]);assert.deepEqual(a.slice(0,3),b.slice(0,3));assert.equal(a[3]===cb,b[3]===cb);combinations++;}
console.log('Real foreground exit/async/signal modes match current 4.0.3 and app 3.3.1; '+combinations+' argument overloads match; parent retained without leaked listeners.');
