'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{current,old,vpm,fixture,invoke,lines}=require('./fixture.cjs');
const f=fixture();let count=0;
try{
 const base=[['*'],['**/*'],['**/*.txt'],['a.txt'],['a.txt','a.txt'],['[ab].txt'],['brace{1,2}.txt'],['space value.txt'],['absent*'],['--default=**/*.txt'],['--default=missing','a.txt'],['--','a.txt'],['--cwd=nested','**/*.txt'],['--root='+f.dir,'/nested/*.txt']];
 const options=[[],['--all'],['--nodir'],['--dot'],['--mark'],['--absolute'],['--dot-relative'],['--realpath'],['--stat'],['--match-base'],['--nobrace'],['--noext'],['--noglobstar'],['--nocase'],['--no-nocase'],['--max-depth=1'],['--max-depth=0'],['--ignore=nested/**'],['--ignore=**/*.js','--ignore=**/deep/**']];
 for(const control of [current,old]){
  for(const args of [...base,...options.flatMap(flags=>[['**/*.txt'],['*'],['@(a|b).txt']].map(p=>[...flags,...p]))]){
   const a=invoke(vpm,args,f.dir),b=invoke(control,args,f.dir);
   assert.equal(a.code,0,JSON.stringify({args,a}));assert.equal(b.code,0,JSON.stringify({args,b}));assert.deepEqual(lines(a),lines(b),JSON.stringify({args,control}));count++;
  }
  for(const args of [[],['--unknown'],['--max-depth=bad'],['--platform=unknown'],['--ignore'],['--dot=true']]){
   const a=invoke(vpm,args,f.dir),b=invoke(control,args,f.dir);assert.equal(a.code,1);assert.equal(b.code,1);assert(a.err.length&&b.err.length);count++;
  }
 }
 const help=invoke(vpm,['--help'],f.dir);assert.equal(help.code,0);for(const flag of ['--cmd','--default','--shell','--all','--cwd','--ignore','--windows-path-no-escape','--version'])assert(help.out.includes(flag));
 assert.equal(invoke(vpm,['--version'],f.dir).out.trim(),require('../../packages/vglob/package.json').version);count+=2;
 console.log(count+' CLI comparisons/contract checks pass (match order is unspecified).');
}finally{f.close();}
