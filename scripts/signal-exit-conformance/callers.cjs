'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const own=process.env.VPM_SIGNAL_EXIT_ENTRY||path.resolve(__dirname,'../../packages/vsignal-exit/index.cjs');
for(const kind of ['ionic','foreground']){const run=entry=>{const r=spawnSync(process.execPath,[__dirname+'/caller-child.cjs',entry,kind],{encoding:'utf8',timeout:8000});assert.ifError(r.error);return {status:r.status,signal:r.signal,out:r.stdout,err:r.stderr};};const control=require.resolve(kind==='ionic'?'signal-exit-legacy':'signal-exit');assert.deepEqual(run(own),run(control),kind);}
console.log('Unchanged Ionic exit cleanup and foreground-child lifecycle callers match their pinned controls.');
