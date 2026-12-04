'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),controls=path.resolve(__dirname,'../../../scripts/glob-bin-conformance'),upstream=path.dirname(require.resolve('glob-bin/package.json',{paths:[controls]}))+'/dist/esm/bin-min.mjs',vpm=root+'/cli.cjs';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vpm-glob-bin-bench-'));
for(let i=0;i<128;i++)fs.writeFileSync(tmp+'/file-'+String(i).padStart(3,'0')+'.txt','fixture');
fs.writeFileSync(tmp+'/args.cjs','console.log(JSON.stringify(process.argv.slice(2)));');
function run(file,args){const p=spawnSync(process.execPath,[file,...args],{cwd:tmp,encoding:'utf8',timeout:10000,env:{...process.env,SHELL:'unknown',NO_COLOR:'1'}});assert.ifError(p.error);assert.equal(p.status,0,p.stderr);return p.stdout;}
const cases=[
 {name:'complete help invocation',make:file=>()=>run(file,['--help']),validate:value=>assert(value.includes('--cmd')&&value.includes('--cwd'))},
 {name:'complete 128-file walk',make:file=>()=>run(file,['--all','--nodir','*.txt']),validate:value=>assert.equal(new Set(value.trim().split('\n')).size,128)},
 {name:'complete literal invocation',make:file=>()=>run(file,['file-001.txt','file-002.txt']),validate:value=>assert.equal(value,'file-001.txt\nfile-002.txt\n')},
 {name:'complete command and child',make:file=>()=>run(file,['-c',process.execPath,'-g',tmp+'/args.cjs','file-00?.txt']),validate:value=>assert.equal(JSON.parse(value).length,10)},
];
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['cli.cjs','options.cjs','bench/compare.cjs','../vglob/index.cjs','../vjackspeak/index.cjs','../vjackspeak/help.cjs','../visaacs-cliui/index.cjs','../visaacs-cliui/terminal.cjs','../vforeground-child/index.cjs','../../scripts/glob-bin-conformance/package-lock.json'],cleanup:()=>fs.rmSync(tmp,{recursive:true,force:true})}).catch(error=>{console.error(error);process.exitCode=1});
