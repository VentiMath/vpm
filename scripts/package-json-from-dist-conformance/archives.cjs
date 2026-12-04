'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),name="vpackage-json-from-dist",temporary=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-'+name+'-archives-'));
const run=(bin,args,cwd=temporary,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:120000,env:{...process.env,npm_config_cache:temporary+'/npm-cache',BUN_INSTALL_CACHE_DIR:temporary+'/bun-cache',...env}});
try{
 const archives={};
 for(const item of ["vpackage-json-from-dist"]){const stage=temporary+'/stage-'+item;fs.cpSync(root+'/packages/'+item,stage,{recursive:true,filter:p=>!p.includes('/node_modules')});const m=JSON.parse(fs.readFileSync(stage+'/package.json'));for(const dependency of Object.keys(m.dependencies||{})){assert(archives[dependency]);m.dependencies[dependency]='file:'+temporary+'/'+archives[dependency];}fs.writeFileSync(stage+'/package.json',JSON.stringify(m));const packed=JSON.parse(run('npm',['pack',stage,'--json','--ignore-scripts']))[0];assert(packed.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));archives[item]=packed.filename;}
 for(const manager of ['npm','bun']){
  const dir=temporary+'/'+manager;fs.mkdirSync(dir);fs.writeFileSync(dir+'/package.json',JSON.stringify({private:true,type:'module',dependencies:{[name]:'file:../'+archives[name]}}));run(manager,['install','--ignore-scripts'],dir);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],dir);
  const pkg=dir+'/node_modules/'+name,env={VPM_PACKAGE_JSON_FROM_DIST_ENTRY:pkg+'/index.cjs'};for(const item of ["vpackage-json-from-dist"])assert.equal(require(dir+'/node_modules/'+item+'/package.json').name,item);
  fs.writeFileSync(dir+'/entry.mjs',"import {findPackageJson,loadPackageJson} from 'vpackage-json-from-dist';import {createRequire} from 'node:module';import assert from 'node:assert/strict';const cjs=createRequire(import.meta.url)('vpackage-json-from-dist');assert.equal(findPackageJson,cjs.findPackageJson);assert.equal(loadPackageJson,cjs.loadPackageJson);assert.equal(loadPackageJson(import.meta.url,'./package.json').private,true);");
  for(const runtime of ['node','bun']){run(runtime,['entry.mjs'],dir);for(const file of ['contract.cjs','callers.cjs'])process.stdout.write(run(runtime,[__dirname+'/'+file],dir,env));process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/'+name+'/test/paths.test.cjs'],dir,env));}
  const types=fs.readFileSync(root+'/packages/'+name+'/test/types.ts','utf8').replace("'../index.cjs'",JSON.stringify(name));for(const suffix of ['cts','mts'])fs.writeFileSync(dir+'/check.'+suffix,suffix==='mts'?types.replace(/import exit = require\((.*?)\);/, 'import exit from $1;'):types);
  const platform=require('../platform-types.cjs'),config=platform.configuration([dir+'/check.cts',dir+'/check.mts']);platform.clean(platform.compile(config));config.files=[dir+'/check.mts'];config.compilerOptions.module='ESNext';config.compilerOptions.moduleResolution='Bundler';platform.clean(platform.compile(config));
 }
 console.log(name+': fresh/frozen npm+Bun, exact closure, CJS/ESM/subpaths, installed contracts and TS7 consumers pass.');
}finally{fs.rmSync(temporary,{recursive:true,force:true})}
