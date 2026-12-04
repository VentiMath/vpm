'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const own=process.env.VPM_PACKAGE_JSON_FROM_DIST_ENTRY||path.resolve(__dirname,'../../packages/vpackage-json-from-dist/index.cjs'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-dist-callers-'));
try{
 fs.symlinkSync(__dirname+'/node_modules',temp+'/node_modules',process.platform==='win32'?'junction':'dir');const work=temp+'/work';fs.mkdirSync(work);for(const name of ['a.txt','space value.txt','ignored.js'])fs.writeFileSync(work+'/'+name,'fixture');let count=0;
 for(const [name,version] of [['glob-app','10.5.0'],['rimraf-app','6.1.3']])for(const installed of [false,true]){
  const upstream=path.dirname(require.resolve(name+'/package.json')),stage=temp+(installed?'/installed/node_modules/@scope/':'/source/')+name;fs.cpSync(upstream,stage,{recursive:true});const file=stage+'/dist/esm/bin.mjs',source=fs.readFileSync(file,'utf8');assert(source.includes("from 'package-json-from-dist'"));
  const run=(entry,args)=>{fs.writeFileSync(file,source.replace("from 'package-json-from-dist'","from "+JSON.stringify(pathToFileURL(entry).href)));const r=spawnSync(process.execPath,[file,...args],{cwd:work,encoding:'utf8',timeout:10000});assert.ifError(r.error);return {status:r.status,signal:r.signal,out:r.stdout,err:r.stderr};};
  for(const args of [['--version'],['--help'],...(name==='glob-app'?[['*.txt']]:[])]){const actual=run(own,args);assert.deepEqual(actual,run(require.resolve('package-json-from-dist'),args));assert.equal(actual.status,0,actual.err);if(args[0]==='--version')assert(actual.out.includes(version));if(args[0]==='*.txt')assert.deepEqual(actual.out.trim().split(/\r?\n/).sort(),['a.txt','space value.txt']);count++;}
 }
 console.log(count+' unchanged glob/rimraf CLI observations match from source/dist and scoped installs; rimraf checks read only help/version.');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
