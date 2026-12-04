'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const current=path.dirname(require.resolve('glob-bin/package.json'))+'/dist/esm/bin-min.mjs';
const old=path.dirname(require.resolve('glob-ten/package.json'))+'/dist/esm/bin.mjs';
const vpm=process.env.VPM_GLOB_BIN_ENTRY||path.resolve(__dirname,'../../packages/vglob-bin/cli.cjs');
function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-glob-bin-'));
 for(const name of ['a.txt','b.txt','upper.TXT','space value.txt','[ab].txt','brace{1,2}.txt','.hidden.txt','nested/c.txt','nested/skip.js','nested/deep/d.txt','other/x.js','literal\\name.txt']){
  if(process.platform==='win32'&&name.includes('\\'))continue;
  const file=path.join(dir,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'fixture');
 }
 fs.mkdirSync(path.join(dir,'empty'));
 fs.mkdirSync(path.join(dir,'elsewhere'));fs.writeFileSync(path.join(dir,'elsewhere','[xy].txt'),'x');fs.writeFileSync(path.join(dir,'elsewhere','x.txt'),'x');
 const dump=path.join(dir,'args.cjs');fs.writeFileSync(dump,"console.log(JSON.stringify({args:process.argv.slice(2),cwd:process.cwd()}));");
 return {dir,dump,close(){fs.rmSync(dir,{recursive:true,force:true});}};
}
function invoke(entry,args,cwd,env={}){
 const p=spawnSync(process.execPath,[entry,...args],{cwd,env:{...process.env,SHELL:'unknown',NO_COLOR:'1',...env},encoding:'utf8',timeout:10000,maxBuffer:8*1024*1024});assert.ifError(p.error);
 return {code:p.status,signal:p.signal,out:p.stdout.replace(/\r\n/g,'\n'),err:p.stderr.replace(/\r\n/g,'\n')};
}
const lines=p=>p.out.trimEnd().split('\n').filter(Boolean).sort();
module.exports={current,old,vpm,fixture,invoke,lines};
