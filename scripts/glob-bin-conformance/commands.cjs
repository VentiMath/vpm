'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {current,old,vpm,fixture,invoke}=require('./fixture.cjs');const f=fixture();let count=0;
try{
 const capture=['-c',process.execPath,'-g',f.dump];
 for(const control of [current,old]){
  for(const patterns of [['a.txt'],['absent*'],['*.txt'],['--all','[ab].txt'],['-g','fixed value','**/*.js']]){
   const a=invoke(vpm,[...capture,...patterns],f.dir),b=invoke(control,[...capture,...patterns],f.dir);assert.equal(a.code,0,a.err);assert.equal(b.code,0,b.err);
   const aa=JSON.parse(a.out),bb=JSON.parse(b.out);assert.equal(aa.cwd,bb.cwd);assert.deepEqual(aa.args.sort(),bb.args.sort());count++;
  }
  fs.writeFileSync(f.dir+'/exit.cjs','process.exit(7)');
  assert.equal(invoke(vpm,['-c',process.execPath,'-g',f.dir+'/exit.cjs','a.txt'],f.dir).code,7);
  assert.equal(invoke(control,['-c',process.execPath,'-g',f.dir+'/exit.cjs','a.txt'],f.dir).code,7);count++;
 }
 const missing=invoke(vpm,['-c','vpm-this-command-does-not-exist','a.txt'],f.dir);assert.equal(missing.code,1);assert.match(missing.err,/ENOENT|Executable not found/);count++;
 if(process.platform!=='win32'){
  const malicious=['$(touch VPM_INJECTION).txt',"quote's.txt",'double"quote.txt','semi;colon.txt','line\nbreak.txt'];
  for(const name of malicious)fs.writeFileSync(path.join(f.dir,name),'safe fixture');
  for(const shell of ['/bin/sh','/bin/bash','/bin/zsh','/usr/local/bin/fish','/opt/homebrew/bin/fish'].filter(fs.existsSync)){
   for(const explicit of [false,true]){
    const quote=s=>"'"+s.replace(/'/g,"'\\''")+"'";
    const args=['-c',explicit?process.execPath:quote(process.execPath)+' '+quote(f.dump),...(explicit?['--shell','-g',f.dump]:[]),'*.txt'];
    const a=invoke(vpm,args,f.dir,{SHELL:shell}),b=invoke(current,args,f.dir,{SHELL:shell});assert.equal(a.code,0,a.err);assert.equal(b.code,0,b.err);assert.deepEqual(JSON.parse(a.out).args.sort(),JSON.parse(b.out).args.sort());assert(!fs.existsSync(f.dir+'/VPM_INJECTION'));count++;
   }
  }
  const unsupported=invoke(vpm,[...capture,'--shell','*.txt'],f.dir,{SHELL:'/not/a/supported-shell'});assert.equal(unsupported.code,0,unsupported.err);assert.match(unsupported.err,/GLOB_SHELL/);assert(!fs.existsSync(f.dir+'/VPM_INJECTION'));count++;
  const signalFile=f.dir+'/signal.cjs';fs.writeFileSync(signalFile,"process.kill(process.pid,'SIGTERM')");
  for(const entry of [vpm,current])assert.equal(invoke(entry,['-c',process.execPath,'-g',signalFile,'a.txt'],f.dir).signal,'SIGTERM');count++;
 }
 console.log(count+' actual child command, argument, exit and shell checks pass.');
}finally{f.close();}
