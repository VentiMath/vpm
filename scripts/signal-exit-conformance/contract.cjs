'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process');
const own=process.env.VPM_SIGNAL_EXIT_ENTRY||path.resolve(__dirname,'../../packages/vsignal-exit/index.cjs'),upstream=require.resolve('signal-exit');
function run(entry,kind,other){const r=spawnSync(process.execPath,[__dirname+'/scenario.cjs',entry,kind,...(other?[other]:[])],{encoding:'utf8',timeout:8000});assert.ifError(r.error);return {status:r.status,signal:r.signal,output:r.stdout.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line))};}
const cases=['natural','remove','order','exit','throw',...(process.platform==='win32'?[]:['signal','handled','listener'])];
const nativeOutputs={natural:[[0,null]],remove:['kept'],order:['native',['regular',0,null],['last',0,null]],throw:[[1,null]],listener:['user',['exit',0,null]]};
for(const kind of cases){const actual=run(own,kind),control=run(upstream,kind);if(process.versions.bun && nativeOutputs[kind]){assert.equal(actual.status,control.status,kind);assert.equal(actual.signal,control.signal,kind);assert.deepEqual(actual.output,nativeOutputs[kind],kind);assert.deepEqual(control.output,kind==='order'?['native']:kind==='listener'?['user']:[], 'upstream Bun native-exit baseline '+kind);}else assert.deepEqual(actual,control,kind);}
if(process.platform!=='win32')for(const other of [upstream,require.resolve('signal-exit-legacy')])for(const first of [true,false]){const r=run(first?own:other,'mixed',first?other:own);assert.equal(r.signal,'SIGTERM');assert.equal(r.output.length,2);assert.deepEqual(new Set(r.output.map(x=>x[0])),new Set(['first','second']));}
console.log(cases.length+' isolated exit modes verified (Bun native-exit callbacks intentionally fixed); mixed current/legacy copies preserve both callbacks and signal termination.');

for(const [kind,expected,baseline] of [['self-remove',['first','second'],['first']],['duplicate',['kept'],[]]]){assert.deepEqual(run(own,kind).output,expected);assert.deepEqual(run(upstream,kind).output,process.versions.bun?[]:baseline);}console.log('Recorded upstream self-removal and duplicate-unsubscribe failures; VPM preserves the remaining cleanup.');
