'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const api=require(process.env.VPM_ISEXE_ENTRY||'../index.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'visexe-test-'));
require('node:test').after(()=>fs.rmSync(dir,{recursive:true,force:true}));
const file=path.join(dir,'test.EXE');fs.writeFileSync(file,'synthetic executable');
test('POSIX execute bits, ownership, supplementary groups and root, sync and async',async()=>{
 const {uid,gid}=fs.statSync(file);
 for(let mask=0;mask<8;mask++){
  fs.chmodSync(file,0o600|((mask&4)?0o100:0)|((mask&2)?0o010:0)|(mask&1));
  for(const who of [{uid,gid,groups:[]},{uid:uid+100,gid:gid+100,groups:[]},{uid:uid+100,gid:gid+100,groups:[gid]},{uid:0,gid:gid+100,groups:[]}]){
   const want=!!(mask&1||(mask&4)&&(who.uid===uid||who.uid===0)||(mask&2)&&(who.gid===gid||who.groups.includes(gid)||who.uid===0));
   assert.equal(api.posix.sync(file,who),want);assert.equal(await api.posix.isexe(file,who),want);
  }
 }
});
test('regular files, symlinks and live permission changes',async()=>{
 fs.chmodSync(file,0o755);const link=path.join(dir,'link');fs.symlinkSync(file,link);
 assert.equal(api.sync(link),true);assert.equal(await api(dir),false);
 fs.chmodSync(file,0o600);assert.equal(api.sync(link),false);fs.unlinkSync(link);fs.symlinkSync(path.join(dir,'missing'),link);
 assert.throws(()=>api.sync(link),{code:'ENOENT'});assert.equal(await api(link,{ignoreErrors:true}),false);
});
test('Windows PATHEXT uses semicolons and case-insensitive suffixes on every host',async()=>{
 for(const [pathExt,want]of [['.COM;.exe',true],['.CMD;.BAT',false],['',true],['.CMD;',true],['.E',false]]){
  assert.equal(api.win32.sync(file,{pathExt}),want);assert.equal(await api.win32.isexe(file,{pathExt}),want);
 }
 assert.equal(api.win32.sync(dir,{pathExt:''}),false);
});
test('missing file errors and ignored errors match sync, promise and callback entries',async()=>{
 const missing=path.join(dir,'absent');assert.throws(()=>api.sync(missing),{code:'ENOENT'});
 await assert.rejects(api(missing),{code:'ENOENT'});assert.equal(api.sync(missing,{ignoreErrors:true}),false);
 const error=await new Promise(resolve=>api(missing,resolve));assert.equal(error.code,'ENOENT');
 const answer=await new Promise((resolve,reject)=>api(missing,{ignoreErrors:true},(e,value)=>e?reject(e):resolve(value)));assert.equal(answer,false);
});
test('ESM and platform entries share the same implementation',async()=>{
 const {pathToFileURL}=require('node:url');const entry=process.env.VPM_ISEXE_ENTRY||require.resolve('../index.cjs');
 const esm=await import(pathToFileURL(path.join(path.dirname(entry),'index.mjs')));
 assert.equal(esm.isexe,api.isexe);assert.equal(esm.default,api);assert.equal(require(path.join(path.dirname(entry),'posix.cjs')),api.posix);
});
