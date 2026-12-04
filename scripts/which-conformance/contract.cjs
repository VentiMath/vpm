'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const entry=process.env.VPM_WHICH_ENTRY||require.resolve('../../packages/vwhich/index.cjs'),own=require(entry),upstream=require('which'),app=require('which-app');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vwhich-contract-'));let comparisons=0,hits=0;
 try{
  for(let i=0;i<6;i++){fs.mkdirSync(dir+'/'+i);for(let c=0;c<7;c++)if((c+i)%3){const file=dir+'/'+i+'/tool'+c;fs.writeFileSync(file,'fixture');fs.chmodSync(file,0o755)}}
  for(let n=0;n<160;n++){
   const options={path:Array.from({length:1+n%8},(_,j)=>dir+'/'+((n*13+j*7)%6)).join(path.delimiter),all:n%2===0,nothrow:true};
   const command='tool'+n%8;
   const expected=upstream.sync(command,options);if(expected!==null)hits++;
   assert.deepEqual(own.sync(command,options),expected);assert.deepEqual(await own(command,options),await upstream(command,options));assert.deepEqual(own.sync(command,options),app.sync(command,options));comparisons+=3;
  }
  assert.ok(hits>100,'generated matrix must exercise successful lookups');
  // Execute each unchanged lookup implementation in a Windows-shaped host.
  // Fake stat answers model extension/cwd order; no command is launched.
  const load=(file,ours)=>{
   const attempts=[],files=new Set(['C:\\one\\tool.EXE','C:\\two\\tool.cmd','C:\\work\\local.BAT']);
   const probe=p=>{attempts.push(p);return files.has(p)};
   const api={sync:probe,isexe:async p=>probe(p)};
   const context={module:{exports:{}},exports:{},process:{platform:'win32',env:{PATH:'C:\\one;C:\\two',PATHEXT:'.EXE;.CMD;.BAT'},cwd:()=> 'C:\\work'},require:id=>{
    if(id==='path'||id==='node:path')return {...path.win32,posix:path.posix,win32:path.win32};
    if(id==='isexe')return api;if(id==='visexe')return {win32:api,posix:api};throw Error(id);
   }};
   vm.runInNewContext(fs.readFileSync(file,'utf8'),context,{filename:file});return {api:context.module.exports,attempts};
  };
  const source=path.join(path.dirname(entry),'search.cjs');
  for(const command of ['tool','local','missing','tool.cmd','C:\\one\\tool.EXE','.\\local'])for(const all of [false,true]){
   const left=load(source,true),right=load(require.resolve('which'),false),options={all,nothrow:true};
   assert.equal(JSON.stringify(left.api.sync(command,options)),JSON.stringify(right.api.sync(command,options)));
   assert.deepEqual(left.attempts,right.attempts);comparisons++;
  }
  console.log(comparisons+' current/app lookup comparisons pass; Windows candidate and extension order matches current which.');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
