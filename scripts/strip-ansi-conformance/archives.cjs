'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-strip-ansi-archives-'));
const run=(bin,args,cwd=tmp,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:120000,env:{...process.env,npm_config_cache:tmp+'/npm-cache',BUN_INSTALL_CACHE_DIR:tmp+'/bun-cache',...env}});
try{
 const packed=JSON.parse(run('npm',['pack',root+'/packages/vstrip-ansi','--ignore-scripts','--json']))[0];assert(packed.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));
 for(const manager of ['npm','bun']){
  const dir=tmp+'/'+manager;fs.mkdirSync(dir);fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{'vstrip-ansi':'file:../'+packed.filename}}));
  run(manager,['install','--ignore-scripts'],dir);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],dir);
  assert.deepEqual(fs.readdirSync(dir+'/node_modules').filter(n=>n!=='.package-lock.json'),['vstrip-ansi']);
  const entry=dir+'/node_modules/vstrip-ansi/index.cjs',env={VPM_STRIP_ANSI_ENTRY:entry};
  fs.writeFileSync(dir+'/check.mjs',"import strip from 'vstrip-ansi';import assert from 'node:assert/strict';import {createRequire} from 'node:module';assert.equal(strip,createRequire(import.meta.url)('vstrip-ansi'));assert.equal(strip('\\x9dtitle\\x07x'),'x');");
  for(const runtime of ['node','bun']){run(runtime,['check.mjs'],dir);for(const file of ['contract.cjs','upstream.cjs','callers.cjs','regressions.cjs'])process.stdout.write(run(runtime,[__dirname+'/'+file],dir,env));process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/vstrip-ansi/test/strip.test.cjs'],dir,env));}
  const type=fs.readFileSync(root+'/packages/vstrip-ansi/test/types.ts','utf8').replace("'../index.cjs'","'vstrip-ansi'");fs.writeFileSync(dir+'/check.cts',type);fs.writeFileSync(dir+'/check.mts',type.replace("import stripAnsi = require('vstrip-ansi');","import stripAnsi from 'vstrip-ansi';"));
  const platform=require('../platform-types.cjs'),config=platform.configuration([dir+'/check.cts',dir+'/check.mts']);platform.clean(platform.compile(config));config.files=[dir+'/check.mts'];config.compilerOptions.module='ESNext';config.compilerOptions.moduleResolution='Bundler';platform.clean(platform.compile(config));
 }
 console.log('Fresh/frozen dependency-free npm+Bun archives, CJS/ESM identity, installed acceptance and TS7 consumers pass.');
}finally{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:50});}
