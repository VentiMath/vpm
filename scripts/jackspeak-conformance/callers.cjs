'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const entry=process.env.VPM_JACKSPEAK_ENTRY||path.resolve(__dirname,'../../packages/vjackspeak/index.cjs'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-jack-callers-'));let count=0;
try{
 fs.symlinkSync(__dirname+'/node_modules',temp+'/node_modules',process.platform==='win32'?'junction':'dir');const stage=temp+'/glob';fs.cpSync(path.dirname(require.resolve('glob-app/package.json')),stage,{recursive:true});
 const cli=stage+'/dist/esm/bin.mjs',body=fs.readFileSync(cli,'utf8');assert(body.includes("from 'jackspeak'"));
 const work=temp+'/work';fs.mkdirSync(work);fs.mkdirSync(work+'/nested');for(const name of ['a.txt','space value.txt','ignored.js','nested/b.txt'])fs.writeFileSync(work+'/'+name,'fixture');
 const invoke=(replacement,args,width)=>{fs.writeFileSync(cli,body.replace("from 'jackspeak'","from "+JSON.stringify(pathToFileURL(replacement).href)));fs.writeFileSync(temp+'/width.mjs','process.stdout.columns='+width+';');const p=spawnSync(process.execPath,['--import',pathToFileURL(temp+'/width.mjs').href,cli,...args],{cwd:work,encoding:'utf8',timeout:10000});assert.ifError(p.error);return {status:p.status,signal:p.signal,out:p.stdout};};
 const control=require.resolve('jackspeak-app');
 for(const width of [30,40,80,120]){const a=invoke(entry,['--help'],width),b=invoke(control,['--help'],width);assert.deepEqual(a,b,'glob help '+width);assert.equal(a.status,0);count++;}
 for(const args of [['--version'],['*.txt'],['--include','unused'],['--all','**/*.txt'],['--max-depth=1','**/*.txt'],['--ignore=nested/**','**/*.txt'],['--dot-relative','*.txt'],['--no-nodir','*'],['--max-depth=bad'],['--unknown']]){const a=invoke(entry,args,80),b=invoke(control,args,80);assert.deepEqual(a,b,JSON.stringify(args));count++;}
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log(count+' unchanged app glob help and command observations pass.');
