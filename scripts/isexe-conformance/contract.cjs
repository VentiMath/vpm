'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const own=require(process.env.VPM_ISEXE_ENTRY||'../../packages/visexe/index.cjs'),current=require('isexe'),legacy=require('isexe-app');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'visexe-contract-')),file=dir+'/tool';let comparisons=0;
 try{
  fs.writeFileSync(file,'fixture');const {uid,gid}=fs.statSync(file);
  for(let mode=0;mode<512;mode++){
   fs.chmodSync(file,mode);
   for(const ids of [{uid,gid,groups:[]},{uid:uid+10,gid:gid+10,groups:[]},{uid:uid+10,gid:gid+10,groups:[gid]},{uid:0,gid:gid+10,groups:[]}]){
    assert.equal(own.posix.sync(file,ids),current.posix.sync(file,ids));comparisons++;
    if(mode%17===0){assert.equal(await own.posix.isexe(file,ids),await current.posix.isexe(file,ids));comparisons++;}
   }
   assert.equal(own.sync(file),!!legacy.sync(file));comparisons++;
  }
  let observed;
  for(const name of [file,dir,dir+'/missing'])for(const ignoreErrors of [true,false]){
   for(const api of [own,current]){let answer;try{answer=await api.isexe(name,{ignoreErrors})}catch(e){answer=e.code}if(api===own)observed=answer;else assert.equal(answer,observed);comparisons++;}
  }
  if(process.platform!=='win32'){const windowsFile=dir+'/windows.EXE';fs.writeFileSync(windowsFile,'fixture');assert.equal(current.win32.sync(windowsFile,{pathExt:'.COM;.EXE'}),false);assert.equal(own.win32.sync(windowsFile,{pathExt:'.COM;.EXE'}),true);}
  console.log(comparisons+' permission/error comparisons pass isexe 4.0.0 and app 2.0.0.');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
