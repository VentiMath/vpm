'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-glob-bin-archives-'));
const run=(bin,args,cwd=tmp,env={})=>execFileSync(bin,args,{cwd,encoding:'utf8',timeout:180000,maxBuffer:4*1024*1024,env:{...process.env,npm_config_cache:tmp+'/npm-cache',BUN_INSTALL_CACHE_DIR:tmp+'/bun-cache',...env}});
try{
 const archives={};
 function pack(name){
  if(archives[name])return;const original=root+'/packages/'+name,metadata=JSON.parse(fs.readFileSync(original+'/package.json'));
  for(const dependency of Object.keys(metadata.dependencies||{})){assert(dependency.startsWith('v'));pack(dependency);metadata.dependencies[dependency]='file:'+tmp+'/'+archives[dependency];}
  const stage=tmp+'/stage-'+name;fs.cpSync(original,stage,{recursive:true,filter:p=>!p.includes('/node_modules')});fs.writeFileSync(stage+'/package.json',JSON.stringify(metadata));
  const data=JSON.parse(run('npm',['pack',stage,'--ignore-scripts','--json']))[0];assert(data.files.every(f=>!f.path.startsWith('test/')&&!f.path.startsWith('bench/')));archives[name]=data.filename;
 }
 pack('vglob-bin');assert.equal(Object.keys(archives).length,12);
 for(const manager of ['npm','bun']){
  const cwd=tmp+'/'+manager;fs.mkdirSync(cwd);fs.writeFileSync(cwd+'/package.json',JSON.stringify({private:true,dependencies:{'vglob-bin':'file:../'+archives['vglob-bin']}}));
  run(manager,['install','--ignore-scripts'],cwd);run(manager,manager==='npm'?['ci','--ignore-scripts']:['install','--frozen-lockfile','--ignore-scripts'],cwd);
  for(const name of Object.keys(archives))assert.equal(require(cwd+'/node_modules/'+name+'/package.json').name,name);
  assert.deepEqual(fs.readdirSync(cwd+'/node_modules').filter(n=>n!=='.bin'&&n!=='.package-lock.json').sort(),Object.keys(archives).sort());
  const entry=cwd+'/node_modules/vglob-bin/cli.cjs',env={VPM_GLOB_BIN_ENTRY:entry};
  const manifest=require(cwd+'/node_modules/vglob-bin/package.json');assert.deepEqual(Object.keys(manifest.bin),['vglob','vglob-bin']);
  for(const executable of ['vglob','vglob-bin'])assert.equal(run(cwd+'/node_modules/.bin/'+executable,['--version'],cwd).trim(),require(root+'/packages/vglob/package.json').version);
  for(const runtime of ['node','bun']){
   for(const file of ['contract.cjs','commands.cjs','regressions.cjs'])process.stdout.write(run(runtime,[__dirname+'/'+file],cwd,env));
   process.stdout.write(run(runtime,[runtime==='node'?'--test':'test',root+'/packages/vglob-bin/test/cli.test.cjs'],cwd,env));
  }
 }
 console.log('12-package VPM-only closure: fresh/frozen npm+Bun installs, both v-prefixed executables, installed contracts, real commands and regressions pass.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
