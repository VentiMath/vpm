'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-cross-spawn-archives-'));
const run=(bin,args,cwd=temp,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:120000,env:{...process.env,npm_config_cache:temp+'/npm-cache',BUN_INSTALL_CACHE_DIR:temp+'/bun-cache',...env}});
try{
 const archives={};
 for(const name of ['vpath-key','vshebang-regex','vshebang-command','vcross-spawn']){
  const stage=temp+'/stage-'+name;fs.cpSync(root+'/packages/'+name,stage,{recursive:true,filter:p=>!p.includes('/node_modules')});
  const metadata=JSON.parse(fs.readFileSync(stage+'/package.json'));for(const dependency of Object.keys(metadata.dependencies||{})){assert(archives[dependency],dependency);metadata.dependencies[dependency]='file:'+temp+'/'+archives[dependency];}fs.writeFileSync(stage+'/package.json',JSON.stringify(metadata));
  const packed=JSON.parse(run('npm',['pack',stage,'--json','--ignore-scripts']))[0];assert(packed.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));archives[name]=packed.filename;
 }
 for(const manager of ['npm','bun']){
  const dir=temp+'/'+manager;fs.mkdirSync(dir);fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{'vcross-spawn':'file:../'+archives['vcross-spawn']}}));
  run(manager,['install','--ignore-scripts'],dir);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],dir);
  const pkg=dir+'/node_modules/vcross-spawn';for(const name of Object.keys(archives))assert.equal(require(dir+'/node_modules/'+name+'/package.json').name,name);
  fs.writeFileSync(dir+'/entry.mjs',`import spawn,{spawn as named,spawnSync,sync} from 'vcross-spawn';import {createRequire} from 'node:module';import assert from 'node:assert/strict';assert.equal(spawn,createRequire(import.meta.url)('vcross-spawn'));assert.equal(spawn,named);assert.equal(spawnSync,sync);assert.equal(spawnSync(process.execPath,['-e','process.stdout.write("installed")'],{encoding:'utf8'}).stdout,'installed');`);
  for(const runtime of ['node','bun']){run(runtime,['entry.mjs'],dir);for(const file of ['contract.cjs','windows.cjs','callers.cjs'])process.stdout.write(run(runtime,[__dirname+'/'+file],dir,{VPM_CROSS_SPAWN_ENTRY:pkg+'/index.cjs'}));process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/vcross-spawn/test/process.test.cjs'],dir,{VPM_CROSS_SPAWN_ENTRY:pkg+'/index.cjs'}));}
  const types=fs.readFileSync(root+'/packages/vcross-spawn/test/types.ts','utf8').replace("'../index.cjs'","'vcross-spawn'");for(const suffix of ['cts','mts'])fs.writeFileSync(dir+'/check.'+suffix,suffix==='mts'?types.replace("import spawn = require('vcross-spawn');","import spawn from 'vcross-spawn';"):types);
  const platform=require('../platform-types.cjs'),config=platform.configuration([dir+'/check.cts',dir+'/check.mts']);platform.clean(platform.compile(config));config.files=[dir+'/check.mts'];config.compilerOptions.module='ESNext';config.compilerOptions.moduleResolution='Bundler';platform.clean(platform.compile(config));
 }
 console.log('vcross-spawn: complete four-package closure, fresh/frozen npm+Bun, CJS/ESM, strict TS7 and installed process/caller contracts pass.');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
