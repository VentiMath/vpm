'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-which-archives-'));
const run=(bin,args,cwd=temp,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:120000,env:{...process.env,npm_config_cache:temp+'/npm-cache',BUN_INSTALL_CACHE_DIR:temp+'/bun-cache',...env}});
try{
 const dependency=JSON.parse(run('npm',['pack',root+'/packages/visexe','--json','--ignore-scripts']))[0];
 const stage=temp+'/stage';fs.cpSync(root+'/packages/vwhich',stage,{recursive:true,filter:p=>!p.includes('/node_modules')});
 const metadata=JSON.parse(fs.readFileSync(stage+'/package.json'));metadata.dependencies.visexe='file:'+temp+'/'+dependency.filename;fs.writeFileSync(stage+'/package.json',JSON.stringify(metadata));
 const packed=JSON.parse(run('npm',['pack',stage,'--json','--ignore-scripts']))[0];assert(packed.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));
 for(const manager of ['npm','bun']){
  const dir=temp+'/'+manager;fs.mkdirSync(dir);fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{'vwhich':'file:../'+packed.filename}}));
  run(manager,['install','--ignore-scripts'],dir);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],dir);
  const pkg=dir+'/node_modules/vwhich';assert.equal(require(pkg+'/package.json').name,'vwhich');assert.equal(require(dir+'/node_modules/visexe/package.json').name,'visexe');assert.ok(fs.existsSync(dir+'/node_modules/.bin/vwhich'));
  fs.writeFileSync(dir+'/entry.mjs',`import which,{sync} from 'vwhich';import {createRequire} from 'node:module';import assert from 'node:assert/strict';assert.equal(which,createRequire(import.meta.url)('vwhich'));assert.equal(sync,which.sync);assert.equal(sync('no-such-vpm-tool',{path:'/missing',nothrow:true}),null);`);
  for(const runtime of ['node','bun']){run(runtime,['entry.mjs'],dir);for(const file of ['contract.cjs','callers.cjs'])process.stdout.write(run(runtime,[__dirname+'/'+file],dir,{VPM_WHICH_ENTRY:pkg+"/index.cjs"}));process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/vwhich/test/search.test.cjs'],dir,{VPM_WHICH_ENTRY:pkg+"/index.cjs"}));}
  const types=fs.readFileSync(root+'/packages/vwhich/test/types.ts','utf8').replace("'../index.cjs'","'vwhich'");for(const suffix of ['cts','mts'])fs.writeFileSync(dir+'/check.'+suffix,suffix==='mts'?types.replace("import which = require('vwhich');","import which from 'vwhich';"):types);
  const platform=require('../platform-types.cjs'),config=platform.configuration([dir+'/check.cts',dir+'/check.mts']);platform.clean(platform.compile(config));config.files=[dir+'/check.mts'];config.compilerOptions.module='ESNext';config.compilerOptions.moduleResolution='Bundler';platform.clean(platform.compile(config));
 }
 console.log('vwhich: fresh/frozen npm+Bun installs, CJS/ESM identity, upstream/app callers and strict TS7 pass.');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
