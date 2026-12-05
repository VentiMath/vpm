'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-eaw-archives-'));
const run=(bin,args,cwd=tmp,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:120000,env:{...process.env,npm_config_cache:tmp+'/npm-cache',BUN_INSTALL_CACHE_DIR:tmp+'/bun-cache',...env}});
try{
 const packed=JSON.parse(run('npm',['pack',root+'/packages/vget-east-asian-width','--ignore-scripts','--json']))[0];assert(packed.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));assert(packed.files.some(f=>f.path==='UNICODE-LICENSE'));assert(packed.files.some(f=>f.path==='width-data.cjs'));
 for(const manager of ['npm','bun']){
  const dir=tmp+'/'+manager;fs.mkdirSync(dir);fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{'vget-east-asian-width':'file:../'+packed.filename}}));
  run(manager,['install','--ignore-scripts'],dir);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],dir);
  assert.deepEqual(fs.readdirSync(dir+'/node_modules').filter(n=>n!=='.package-lock.json'),['vget-east-asian-width']);
  const entry=dir+'/node_modules/vget-east-asian-width/index.cjs',env={VPM_EAW_ENTRY:entry};
  fs.writeFileSync(dir+'/check.mjs',"import * as api from 'vget-east-asian-width';import assert from 'node:assert/strict';import {createRequire} from 'node:module';assert.equal(api.eastAsianWidth,createRequire(import.meta.url)('vget-east-asian-width').eastAsianWidth);assert.equal(api.eastAsianWidth(0x4e00),2);");
  for(const runtime of ['node','bun']){run(runtime,['check.mjs'],dir);for(const file of ['contract.cjs','upstream.cjs','callers.cjs'])process.stdout.write(run(runtime,[__dirname+'/'+file],dir,env));process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/vget-east-asian-width/test/width.test.cjs'],dir,env));}
  const type=fs.readFileSync(root+'/packages/vget-east-asian-width/test/types.ts','utf8').replace("'../index.cjs'","'vget-east-asian-width'");fs.writeFileSync(dir+'/check.cts',type);fs.writeFileSync(dir+'/check.mts',type);
  const platform=require('../platform-types.cjs'),config=platform.configuration([dir+'/check.cts',dir+'/check.mts']);platform.clean(platform.compile(config));config.files=[dir+'/check.mts'];config.compilerOptions.module='ESNext';config.compilerOptions.moduleResolution='Bundler';platform.clean(platform.compile(config));
 }
 console.log('Fresh/frozen dependency-free npm+Bun archives, CJS/ESM identity, installed acceptance and TS7 consumers pass.');
}finally{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:50});}
