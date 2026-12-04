'use strict';
const {test,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const entry=process.env.VPM_WHICH_ENTRY||require.resolve('../index.cjs'),which=require(entry);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vwhich-test-'));
after(()=>fs.rmSync(dir,{recursive:true,force:true}));
for(const folder of ['first','space dir','last'])fs.mkdirSync(dir+'/'+folder);
function executable(file){fs.writeFileSync(file,'synthetic fixture');fs.chmodSync(file,0o755);return file}
const a=executable(dir+'/first/tool'),b=executable(dir+'/last/tool'),space=executable(dir+'/space dir/with space');
const search=[dir+'/first',dir+'/space dir',dir+'/last'].join(path.delimiter);
test('first/all results retain search order and duplicates; sync and async agree',async()=>{
 assert.equal(which.sync('tool',{path:search}),a);assert.equal(await which('tool',{path:search}),a);
 assert.deepEqual(which.sync('tool',{path:search,all:true}),[a,b]);assert.deepEqual(await which('tool',{path:search,all:true}),[a,b]);
 assert.deepEqual(which.sync('tool',{path:[dir+'/last',dir+'/first',dir+'/last'].join(path.delimiter),all:true}),[b,a,b]);
 assert.equal(which.sync('with space',{path:'"'+dir+'/space dir"'}),space);
});
test('missing, directories, nonexecutables, stale mode changes and symlinks',async()=>{
 fs.mkdirSync(dir+'/first/folder');fs.writeFileSync(dir+'/first/plain','fixture');
 for(const command of ['absent','folder','plain']){
  assert.throws(()=>which.sync(command,{path:search}),{code:'ENOENT'});await assert.rejects(which(command,{path:search}),{code:'ENOENT'});
  assert.equal(which.sync(command,{path:search,nothrow:true,all:true}),null);assert.equal(await which(command,{path:search,nothrow:true}),null);
 }
 const file=executable(dir+'/first/live');assert.equal(which.sync('live',{path:search}),file);fs.chmodSync(file,0o600);
 assert.equal(which.sync('live',{path:search,nothrow:true}),null);
 fs.symlinkSync(a,dir+'/first/link');assert.equal(which.sync('link',{path:search}),dir+'/first/link');
 fs.symlinkSync(dir+'/missing',dir+'/first/broken');assert.equal(which.sync('broken',{path:search,nothrow:true}),null);
});
test('explicit paths bypass PATH; relative prefixes, empty segments and custom delimiters',async()=>{
 const previous=process.cwd();try{
  process.chdir(dir+'/first');assert.equal(which.sync('./tool',{path:dir+'/last'}),'./tool');assert.equal(await which('../last/tool'), '../last/tool');
  assert.equal(which.sync('tool',{path:''}),'tool');assert.equal(which.sync('tool',{path:':'+dir+'/last'}),'tool');
  assert.equal(which.sync('tool',{path:dir+'/missing|'+dir+'/last',delimiter:'|'}),b);assert.equal(which.sync(a,{path:dir+'/missing'}),a);
 }finally{process.chdir(previous)}
});
test('callback compatibility and fresh environment reads',async()=>{
 assert.equal(await new Promise((resolve,reject)=>which('tool',{path:search},(err,result)=>err?reject(err):resolve(result))),a);
 const previous=process.env.PATH;try{process.env.PATH=dir+'/first';assert.equal(which.sync('tool'),a);process.env.PATH=dir+'/last';assert.equal(await which('tool'),b)}finally{if(previous===undefined)delete process.env.PATH;else process.env.PATH=previous}
});
test('CLI handles literal commands after -- and preserves partial-failure status',()=>{
 const cli=path.join(path.dirname(entry),'bin/vwhich.cjs'),flag=executable(dir+'/first/-literal');
 const run=args=>spawnSync(process.execPath,[...(process.versions.bun?['run','--bun',cli,'--']:[cli]),...args],{env:{...process.env,PATH:search},encoding:'utf8'});
 assert.equal(run(['--','-literal']).stdout,flag+'\n');assert.equal(run(['--','-literal']).status,0);
 assert.equal(run(['-a','tool']).stdout,a+'\n'+b+'\n');assert.equal(run(['-s','tool']).stdout,'');
 const partial=run(['tool','absent']);assert.equal(partial.status,1);assert.equal(partial.stdout,a+'\n');
 assert.equal(run([]).status,1);assert.equal(run(['--']).status,1);assert.equal(run(['-z','tool']).status,1);
});
