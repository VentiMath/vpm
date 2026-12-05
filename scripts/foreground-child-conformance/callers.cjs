'use strict';
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const own=process.env.VPM_FOREGROUND_CHILD_ENTRY||path.resolve(__dirname,'../../packages/vforeground-child/index.cjs'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-foreground-caller-'));
try{
 const glob=path.dirname(require.resolve('glob-app/package.json')),stage=temp+'/glob';fs.cpSync(glob,stage,{recursive:true});fs.symlinkSync(__dirname+'/node_modules',temp+'/node_modules',process.platform==='win32'?'junction':'dir');
 const file=stage+'/dist/esm/bin.mjs',source=fs.readFileSync(file,'utf8');assert(source.includes("from 'foreground-child'"));
 const work=temp+'/work';fs.mkdirSync(work);for(const name of ['a.txt','space value.txt','skip.js'])fs.writeFileSync(work+'/'+name,'fixture');
 const runner=temp+'/echo.cjs';fs.writeFileSync(runner,'console.log(JSON.stringify(process.argv.slice(2).sort()));process.exit(Number(process.env.VPM_CALLER_EXIT)||0)');
 const run=(entry,status)=>{fs.writeFileSync(file,source.replace("from 'foreground-child'","from "+JSON.stringify(pathToFileURL(entry).href)));const r=spawnSync(process.execPath,[file,'--cmd',process.execPath,'--cmd-arg',runner,'*.txt'],{cwd:work,env:{...process.env,VPM_CALLER_EXIT:String(status)},encoding:'utf8',timeout:10000});assert.ifError(r.error);return {status:r.status,signal:r.signal,out:r.stdout,err:r.stderr};};
 for(const status of [0,5])for(const control of ['foreground-child','foreground-child-app']){const actual=run(own,status);assert.deepEqual(actual,run(require.resolve(control),status));assert.equal(actual.status,status);assert.deepEqual(JSON.parse(actual.out),['a.txt','space value.txt']);}
 console.log('Unchanged app glob 10.5 CLI launches matched filenames and preserves child statuses against current/app controls.');
// Windows can briefly retain handles after the child has closed. Retry only
// transient filesystem cleanup errors; a persistent failure still fails CI.
}finally{fs.rmSync(temp,{recursive:true,force:true,maxRetries:10,retryDelay:50})}
