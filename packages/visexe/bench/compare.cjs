'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'visexe-bench-'));
const publicFile=dir+'/public',ownerFile=dir+'/owner',groupFile=dir+'/group';
for(const [file,mode]of [[publicFile,0o755],[ownerFile,0o700],[groupFile,0o610]]){fs.writeFileSync(file,'fixture');fs.chmodSync(file,mode)}
const {uid,gid}=fs.statSync(ownerFile);
const cases=[['public executable',publicFile,{},false],['owner executable',ownerFile,{},false],['supplementary group',groupFile,{uid:uid+10,gid:gid+10,groups:[gid]},false],['missing ignored',dir+'/missing',{ignoreErrors:true},false],['async executable',publicFile,{},true]].map(([name,file,options,async])=>({name,async,make(entry){const api=require(entry);return()=>api[async?'isexe':'sync'](file,options)},validate(value){assert.equal(value,name!=='missing ignored')}}));
require('../../../scripts/bench-process.cjs').run({root,upstream:require.resolve('isexe',{paths:[path.resolve(__dirname,'../../../scripts/isexe-conformance')]}),vpm:root+'/index.cjs',cases,files:['index.cjs','bench/compare.cjs','../../scripts/isexe-conformance/package-lock.json'],cleanup:()=>fs.rmSync(dir,{recursive:true,force:true})}).catch(e=>{console.error(e);process.exitCode=1});
